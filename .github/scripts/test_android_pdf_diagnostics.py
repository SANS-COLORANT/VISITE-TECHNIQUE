#!/usr/bin/env python3
"""Deterministic PDF diagnostic tests: no emulator or app process required."""
import json
import ast
from pathlib import Path
import subprocess
import tempfile
from types import SimpleNamespace
import unittest

from android_pdf_diagnostics import AdbDiagnostics, ReportTrace, bounded_text, install_adb_recording, report_event_message


PACKAGE = "com.visitetechnique.tablet"
PNG = b"\x89PNG\r\n\x1a\nsynthetic-screenshot-bytes"


def qa_fixture(run):
    qa = SimpleNamespace(run=run, ui=SimpleNamespace(adb=lambda *a, **k: "original UI"))

    def adb(*args, check=True, timeout=100):
        return qa.run("adb", *args, check=check, timeout=timeout).stdout.decode("utf-8", errors="replace")
    qa.adb = adb
    return qa


class DiagnosticsTest(unittest.TestCase):
    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory()
        self.addCleanup(self.temporary.cleanup)
        self.directory = Path(self.temporary.name) / "diagnostics"

    def test_check_false_keeps_returncode_and_stderr_for_both_wrappers(self):
        calls = []

        def run(*args, **kwargs):
            calls.append((args, kwargs))
            return subprocess.CompletedProcess(args, 1, b"", b"adb: device offline\n")

        qa = qa_fixture(run)
        original_ui = qa.ui.adb
        diagnostics = AdbDiagnostics(self.directory, PACKAGE)
        restore = install_adb_recording(qa, diagnostics)
        self.assertEqual(qa.adb("shell", "dumpsys", "window", check=False), "")
        self.assertEqual(qa.ui.adb("shell", "uiautomator", "dump", check=False), "")
        self.assertEqual([r["returncode"] for r in diagnostics.recent], [1, 1])
        self.assertTrue(all(r["stderr"] == "adb: device offline" for r in diagnostics.recent))
        self.assertTrue(all(r["stdoutBytes"] == 0 for r in diagnostics.recent))
        self.assertEqual([kwargs["timeout"] for _, kwargs in calls], [100, 35])
        with self.assertRaisesRegex(RuntimeError, "Command failed:.*adb.*device offline"):
            qa.adb("get-state")
        with self.assertRaisesRegex(RuntimeError, "adb get-state: adb: device offline"):
            qa.ui.adb("get-state")
        restore()
        self.assertIs(qa.run, run)
        self.assertIs(qa.ui.adb, original_ui)

    def test_timeout_keeps_original_exception_and_does_not_log_command_payload(self):
        error = subprocess.TimeoutExpired(["adb", "shell", "input", "text", "private-input"], 12,
                                          output=b"partial", stderr=b"transport stalled")

        def run(*args, **kwargs):
            raise error

        qa = qa_fixture(run)
        diagnostics = AdbDiagnostics(self.directory, PACKAGE)
        install_adb_recording(qa, diagnostics)
        for action in (qa.adb, qa.ui.adb):
            with self.assertRaises(subprocess.TimeoutExpired) as caught:
                action("shell", "input", "text", "private-input", check=False, timeout=12)
            self.assertIs(caught.exception, error)
        record = diagnostics.recent[-1]
        self.assertEqual(record["stderr"], "transport stalled")
        self.assertEqual(record["stdoutBytes"], 7)
        self.assertEqual(record["timeoutSeconds"], 12)
        self.assertTrue(record["timedOut"])
        self.assertIsNone(record["returncode"])
        self.assertNotIn("private-input", json.dumps(list(diagnostics.recent)))
        self.assertNotIn("partial", json.dumps(list(diagnostics.recent)))

    def test_successful_wrappers_keep_text_and_completed_process_contracts(self):
        result = subprocess.CompletedProcess([], 0, "Écran prêt\n".encode("utf-8"), b"")
        qa = qa_fixture(lambda *args, **kwargs: result)
        diagnostics = AdbDiagnostics(self.directory, PACKAGE)
        install_adb_recording(qa, diagnostics)
        self.assertIs(qa.run("adb", "get-state"), result)
        self.assertEqual(qa.adb("get-state"), "Écran prêt\n")
        self.assertEqual(qa.ui.adb("get-state"), "Écran prêt\n")

    def test_partial_logcat_survives_timeout_with_its_transport_metadata(self):
        def runner(args, **kwargs):
            if args[1] == "logcat":
                raise subprocess.TimeoutExpired(args, kwargs["timeout"],
                                                output=b"E AndroidRuntime: partial evidence", stderr=b"transport stalled")
            return subprocess.CompletedProcess(args, 0, b"", b"")

        diagnostics = AdbDiagnostics(self.directory, PACKAGE, runner=runner)
        result = diagnostics.capture("logcat-timeout")
        probe = next(p for p in result["probes"] if p["probe"] == "logcat-all")
        self.assertTrue(probe["partial"])
        self.assertTrue(probe["timedOut"])
        self.assertEqual(probe["stderr"], "transport stalled")
        self.assertIn("partial evidence", (self.directory / diagnostics.snapshots[0] / probe["file"]).read_text())

    def test_failed_probe_does_not_prevent_logcat_memory_focus_or_screenshot(self):
        calls = []

        def runner(args, **kwargs):
            calls.append(args)
            if args[1] == "get-state":
                raise subprocess.TimeoutExpired(args, kwargs["timeout"], stderr=b"transport timeout")
            if args[1:3] == ["shell", "ps"]:
                return subprocess.CompletedProcess(args, 1, b"", b"permission denied")
            if args[1:3] == ["exec-out", "screencap"]:
                return subprocess.CompletedProcess(args, 0, PNG, b"")
            if args[1] == "logcat":
                return subprocess.CompletedProcess(args, 0, b"I System: frame\nE AndroidRuntime: diagnostic\nI ReactNativeJS: step", b"")
            return subprocess.CompletedProcess(args, 0, b"synthetic state\n", b"")

        diagnostics = AdbDiagnostics(self.directory, PACKAGE, runner=runner)
        result = diagnostics.capture("failed", {"errorType": "TimeoutError"})
        probes = {p["probe"]: p for p in result["probes"]}
        self.assertEqual(len(calls), 10)
        self.assertTrue(probes["adb-state"]["timedOut"])
        self.assertEqual(probes["adb-state"]["stderr"], "transport timeout")
        self.assertEqual(probes["processes"]["returncode"], 1)
        self.assertEqual(probes["processes"]["stderr"], "permission denied")
        path = self.directory / diagnostics.snapshots[0]
        self.assertEqual((path / "screenshot.png").read_bytes(), PNG)
        self.assertIn("I System: frame", (path / "logcat-all.txt").read_text())
        for name in ("windows-focus", "activity-processes", "app-memory", "system-memory", "last-anr"):
            self.assertEqual(probes[name]["returncode"], 0)
            self.assertTrue((path / (name + ".txt")).is_file())
        self.assertEqual(json.loads((path / "manifest.json").read_text())["probes"], result["probes"])
        self.assertTrue(all(kwargs not in " ".join(arg) for arg in calls for kwargs in ("force-stop", "monkey", "kill", "reboot")))

    def test_collection_cannot_mask_the_original_failure_even_when_output_is_unwritable(self):
        self.directory.write_text("a file, not a directory")
        diagnostics = AdbDiagnostics(self.directory, PACKAGE,
                                     runner=lambda *a, **k: self.fail("No ADB call when output is unavailable"))
        original = AssertionError("original PDF failure")

        def failing_export():
            try:
                raise original
            except Exception:
                self.assertIsNone(diagnostics.capture("failed"))
                raise

        with self.assertRaises(AssertionError) as caught:
            failing_export()
        self.assertIs(caught.exception, original)

    def test_probe_exceptions_remain_evidence_while_original_failure_is_rethrown(self):
        def runner(*args, **kwargs):
            raise OSError("ADB executable unavailable")

        diagnostics = AdbDiagnostics(self.directory, PACKAGE, runner=runner)
        original = TimeoutError("PDF export exceeded 30 minutes")
        def failing_export():
            try:
                raise original
            except TimeoutError:
                result = diagnostics.capture("failed")
                self.assertTrue(all(p["error"] == "OSError" for p in result["probes"]))
                raise

        with self.assertRaises(TimeoutError) as caught:
            failing_export()
        self.assertIs(caught.exception, original)

    def test_collection_has_a_total_time_budget_without_waiting_in_real_time(self):
        now = [0]
        calls = []

        def runner(args, **kwargs):
            calls.append(kwargs["timeout"])
            now[0] += kwargs["timeout"]
            raise subprocess.TimeoutExpired(args, kwargs["timeout"], stderr=b"offline")

        diagnostics = AdbDiagnostics(self.directory, PACKAGE, runner=runner, clock=lambda: now[0], budget_seconds=5)
        result = diagnostics.capture("stalled")
        self.assertEqual(calls, [4, 1])
        self.assertEqual(now[0], 5)
        self.assertEqual(sum("skipped" in p for p in result["probes"]), 8)

    def test_retained_metadata_and_outputs_are_bounded_and_exclude_payloads(self):
        private = ("I first\nAuthorization: Bearer hidden-token\npassword=hidden-password\n"
                   "URL https://example.invalid/?sig=hidden-signature\n"
                   "data:image/png;base64," + "Z" * 250 + "\n<html>\nprivate report content\n</html>\nI final")
        sanitized = bounded_text(private, 4096)
        for forbidden in ("hidden-token", "hidden-password", "hidden-signature", "data:image", "private report content", "<html>"):
            self.assertNotIn(forbidden, sanitized)
        self.assertIn("I final", sanitized)
        self.assertLessEqual(len(bounded_text("é" * 1000, 9).encode("utf-8")), 9)
        diagnostics = AdbDiagnostics(self.directory, PACKAGE)
        for _ in range(200):
            diagnostics.note(["adb", "shell", "input", "text", "private-input"], diagnostics.clock(),
                             result=subprocess.CompletedProcess([], 1, b"<html>private output</html>", b"x " * 5000))
        self.assertEqual(len(diagnostics.recent), 160)
        self.assertTrue(all(len(item["stderr"].encode("utf-8")) <= 2048 for item in diagnostics.recent))
        self.assertNotIn("private", json.dumps(list(diagnostics.recent)))

    def test_complete_report_phases_survive_overlapping_reads_and_new_export(self):
        values = {"style": "premium", "phase": "print-start", "printJob": 14,
                  "photosPreparees": 70, **{f"measure{i}Ms": i for i in range(25)}}
        message = "METRA_REPORT_PROGRESS " + json.dumps(values)
        self.assertGreater(len(message), 160)
        native = "METRA_REPORT_NATIVE_PRINT event=write elapsedMs=50"
        first = "12-14 11:00:00.001 I ReactNativeJS: " + message
        second = "12-14 11:00:01.001 I MetraPdf: " + native
        diagnostics = AdbDiagnostics(self.directory, PACKAGE)
        diagnostics.begin_report_trace("candidate-premium")
        first_path = diagnostics.report_trace.path
        diagnostics.report_trace.observe(first)
        diagnostics.report_trace.observe(first + "\n" + second)
        saved = first_path.read_bytes()
        records = [json.loads(line) for line in saved.splitlines()]
        self.assertEqual(records[0]["retainedLines"], 2)
        self.assertEqual(records[1]["line"], message)
        self.assertEqual(records[1]["logTime"], "12-14 11:00:00.001")
        self.assertEqual(records[2]["line"], native)
        self.assertTrue(all(record["export"] == "candidate-premium" for record in records))
        diagnostics.begin_report_trace("candidate-warm")
        diagnostics.report_trace.observe(second)
        self.assertEqual(first_path.read_bytes(), saved, "a later export cannot erase an earlier trace")
        self.assertNotEqual(first_path, diagnostics.report_trace.path)

    def test_report_trace_evicts_whole_events_with_explicit_memory_and_file_caps(self):
        trace = ReportTrace(self.directory / "bounded.jsonl", "candidate-cold", max_bytes=1024, max_lines=3)
        for i in range(20):
            trace.observe("METRA_REPORT_PROGRESS " + json.dumps({"phase": "print-start", "printJob": i, "elapsedMs": i * 10}))
        content = trace.path.read_bytes()
        self.assertLessEqual(len(content), 1024)
        self.assertLessEqual(trace.bytes, 1024 - 512)
        self.assertLessEqual(len(trace.lines), 3)
        self.assertEqual(len(trace.seen), len(trace.lines))
        records = [json.loads(line) for line in content.splitlines()]
        self.assertGreater(records[0]["droppedLines"], 0)
        self.assertEqual(json.loads(records[-1]["line"].split(" ", 1)[1])["printJob"], 19)
        self.assertTrue(all(record["line"].startswith("METRA_REPORT_PROGRESS {") for record in records[1:]))

    def test_report_observation_reuses_reads_and_write_failure_keeps_adb_result(self):
        calls = []
        valid = 'METRA_REPORT_PROGRESS {"phase":"read-start","bytes":100}'
        unsafe = 'METRA_REPORT_PROGRESS {"phase":"read-start","client":"private-client"}'
        payload = (valid + "\n" + unsafe + '\nMETRA_REPORT_PROGRESS {"html":"<html>private</html>"}').encode()

        def runner(*args, **kwargs):
            calls.append(args)
            return subprocess.CompletedProcess(args, 0, payload, b"")

        diagnostics = AdbDiagnostics(self.directory, PACKAGE)
        diagnostics.begin_report_trace("candidate-cold")
        qa = qa_fixture(runner)
        install_adb_recording(qa, diagnostics)
        self.assertEqual(qa.adb("logcat", "-d", check=False), payload.decode())
        self.assertEqual(len(calls), 1, "tracing cannot introduce another ADB read")
        data = diagnostics.report_trace.path.read_text()
        self.assertIn("read-start", data)
        self.assertNotIn("private", data)
        self.assertNotIn("html", data)
        # A trace file error must not suppress the existing rc/stderr observer.
        diagnostics.report_trace.path = self.directory / "missing-parent-file" / "trace.jsonl"
        diagnostics.report_trace.path.parent.write_text("not a directory")
        diagnostics.report_trace.dirty = True
        self.assertEqual(qa.ui.adb("logcat", "-d", check=False), payload.decode())
        self.assertEqual(len(calls), 2)
        self.assertEqual(diagnostics.recent[-1]["returncode"], 0)

    def test_export_state_preserves_phase_prefix_and_complete_json_with_existing_probe(self):
        # Execute the two authored benchmark functions without importing PIL,
        # pypdf or starting an emulator. This covers the old [-160:] defect.
        source = (Path(__file__).parent / "android_report_benchmark.py").read_text()
        tree = ast.parse(source)
        selected = [node for node in tree.body if isinstance(node, ast.FunctionDef) and node.name in {"report_log", "export_state"}]
        message = "METRA_REPORT_PROGRESS " + json.dumps({"style": "premium", "phase": "parse-start", **{f"metric{i}": i for i in range(30)}})
        calls = []

        def adb(*args, **kwargs):
            calls.append(args)
            return "12-14 11:00:00.001 I ReactNativeJS: " + message if args[0] == "logcat" else ""

        namespace = {"qa": SimpleNamespace(adb=adb, ui=SimpleNamespace(DUMP_ERROR=[""])),
                     "json": json, "pdf_sizes": lambda: {}, "report_event_message": report_event_message}
        exec(compile(ast.Module(body=selected, type_ignores=[]), "android_report_benchmark.py", "exec"), namespace)
        self.assertIn(message, namespace["export_state"](set()))
        logcat_calls = [args for args in calls if args[0] == "logcat"]
        self.assertEqual(len(logcat_calls), 1)
        self.assertIn("MetraPdf:*", logcat_calls[0])


if __name__ == "__main__":
    unittest.main()
