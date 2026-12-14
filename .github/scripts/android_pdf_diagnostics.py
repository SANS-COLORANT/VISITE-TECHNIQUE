"""Bounded, read-only diagnostics for the disposable PDF benchmark emulator.

No database, report HTML, source photos, environment variables or credentials are read.
Only the synthetic benchmark process installs the ADB observers below.
"""
from collections import deque
from datetime import datetime, timezone
import hashlib
import json
import math
from pathlib import Path
import re
import subprocess
import time


REPORT_TRACE_BYTES = 2 * 1024 * 1024
REPORT_TRACE_LINES = 2048
REPORT_TRACE_LINE_BYTES = 8192


def report_event_message(line):
    """Keep complete technical events only, never arbitrary application text."""
    match = re.search(r"\bMETRA_REPORT_(PROGRESS|METRICS|NATIVE_PRINT) ", line)
    if not match:
        return None
    message = line[match.start():].strip()
    if len(message.encode("utf-8")) > REPORT_TRACE_LINE_BYTES:
        return None
    payload = message.split(" ", 1)[1]
    if match[1] == "NATIVE_PRINT":
        return message if re.fullmatch(r"event=[a-z-]+ elapsedMs=\d+", payload) else None
    try:
        values = json.loads(payload)
    except (ValueError, TypeError):
        return None
    if not isinstance(values, dict):
        return None
    for key, value in values.items():
        if not re.fullmatch(r"[A-Za-z][A-Za-z0-9_]{0,80}", key):
            return None
        if value is None or isinstance(value, bool):
            continue
        if isinstance(value, int) or isinstance(value, float) and math.isfinite(value):
            continue
        if key in {"style", "phase", "event", "code", "orientation"} and isinstance(value, str) and re.fullmatch(r"[A-Za-z][A-Za-z0-9_-]{0,100}", value):
            continue
        return None
    return message


class ReportTrace:
    """An on-disk ring of whole events from logcat reads already performed."""
    def __init__(self, path, tag, *, max_bytes=REPORT_TRACE_BYTES, max_lines=REPORT_TRACE_LINES):
        if not re.fullmatch(r"[a-z0-9_-]{1,60}", tag) or max_bytes < 1024 or max_lines < 1:
            raise ValueError("Invalid report trace limits/tag")
        self.path, self.tag = Path(path), tag
        self.max_bytes, self.max_lines = max_bytes, max_lines
        self.lines, self.seen = deque(), set()
        self.bytes = self.dropped = 0
        self.dirty = True

    def observe(self, output):
        for line in text(output).splitlines():
            message = report_event_message(line)
            if message is None:
                continue
            identity = hashlib.sha256(line.encode("utf-8")).digest()
            if identity in self.seen:
                continue
            stamp = re.search(r"(?:\d{2}-\d{2} )?\d{2}:\d{2}:\d{2}\.\d+", line[:line.index("METRA_REPORT_")])
            entry = {"export": self.tag, "observedAtUtc": datetime.now(timezone.utc).isoformat(),
                     "logTime": stamp[0] if stamp else None, "line": message}
            encoded = (json.dumps(entry, ensure_ascii=False) + "\n").encode("utf-8")
            if len(encoded) > self.max_bytes - 512:
                continue
            self.lines.append((identity, encoded))
            self.seen.add(identity)
            self.bytes += len(encoded)
            while len(self.lines) > self.max_lines or self.bytes > self.max_bytes - 512:
                old_id, old_line = self.lines.popleft()
                self.seen.remove(old_id)
                self.bytes -= len(old_line)
                self.dropped += 1
            self.dirty = True
        if self.dirty:
            header = {"export": self.tag, "maxBytes": self.max_bytes, "maxLines": self.max_lines,
                      "retainedLines": len(self.lines), "droppedLines": self.dropped}
            data = (json.dumps(header) + "\n").encode("utf-8") + b"".join(record for _, record in self.lines)
            self.path.parent.mkdir(parents=True, exist_ok=True)
            temporary = self.path.with_suffix(".tmp")
            temporary.write_bytes(data)
            temporary.replace(self.path)
            self.dirty = False


def text(value):
    return value.decode("utf-8", errors="replace") if isinstance(value, bytes) else ("" if value is None else str(value))


def bounded_text(value, limit):
    """Keep diagnostic text, excluding accidental credentials/HTML/data URIs."""
    lines = []
    html = False
    for line in text(value).splitlines():
        markup = re.search(r"</?(?:html|head|body|div|span|table|tr|td|img|script|style|svg|p)(?:\s|>)|<!doctype", line, re.I)
        if markup or html:
            if not html:
                lines.append("[HTML payload omitted]")
            html = "</html>" not in line.lower() and not re.search(r"</(?:div|p|table|svg)>\s*$", line, re.I)
            continue
        if re.search(r"\b(?:authorization|password|passwd|secret|access_token|refresh_token|api[_-]?key|token|sig|signature|x-amz-credential)[\"']?\s*[:=]", line, re.I):
            lines.append("[credential-bearing diagnostic line omitted]")
            continue
        line = re.sub(r"data:[^\s,]+,[^\s]+", "[data URI omitted]", line, flags=re.I)
        line = re.sub(r"\b[A-Za-z0-9+/=_-]{160,}\b", "[encoded payload omitted]", line)
        lines.append(line)
    safe = "\n".join(lines).encode("utf-8")
    return safe[-limit:].decode("utf-8", errors="ignore")


def command_label(args):
    """Command shape only: do not record input text, SQL, file contents or args."""
    if not args or Path(str(args[0])).name != "adb":
        return "non-ADB command"
    operation = str(args[1]) if len(args) > 1 else ""
    if operation in ("shell", "exec-out"):
        first = str(args[2]).split()[0] if len(args) > 2 and str(args[2]).split() else ""
        allowed = {"dumpsys", "pidof", "ps", "find", "cat", "stat", "input", "uiautomator", "screencap",
                   "getprop", "id", "wm", "svc", "am", "pm", "monkey", "rm", "mkdir", "chmod", "chown", "restorecon"}
        return "adb " + operation + " " + (first if first in allowed else "[command omitted]") + " [arguments omitted]"
    return "adb " + (operation if operation in {"logcat", "get-state", "devices", "root", "wait-for-device", "install", "uninstall", "push", "pull"} else "[command omitted]")


class AdbDiagnostics:
    def __init__(self, directory, package, *, runner=None, clock=None, budget_seconds=25):
        self.directory = Path(directory)
        self.package = package
        self.runner = runner or subprocess.run
        self.clock = clock or time.monotonic
        self.budget_seconds = budget_seconds
        self.recent = deque(maxlen=160)
        self.snapshots = []
        self.sequence = 0
        self.report_trace = None
        self.report_trace_sequence = 0

    def begin_report_trace(self, tag):
        try:
            self.report_trace_sequence += 1
            path = self.directory / f"report-trace-{self.report_trace_sequence:02d}-{tag}.jsonl"
            self.report_trace = ReportTrace(path, tag)
            self.report_trace.observe("")
        except Exception:
            # Recording must never change the benchmark outcome.
            pass

    def note(self, args, started, *, result=None, error=None):
        """Best effort observer: never change the original ADB return/exception."""
        try:
            if not args or Path(str(args[0])).name != "adb":
                return
            stdout = getattr(result, "stdout", None) if result is not None else getattr(error, "stdout", None)
            stderr = getattr(result, "stderr", None) if result is not None else getattr(error, "stderr", None)
            self.recent.append({
                "atUtc": datetime.now(timezone.utc).isoformat(),
                "command": command_label(args),
                "returncode": getattr(result, "returncode", None),
                "elapsedMs": round((self.clock() - started) * 1000),
                "stdoutBytes": len(stdout or b""),
                "stderr": bounded_text(stderr, 2048),
                # TimeoutExpired.__str__ includes raw command arguments.
                "error": type(error).__name__ if error else None,
                "timedOut": isinstance(error, subprocess.TimeoutExpired),
                "timeoutSeconds": getattr(error, "timeout", None),
            })
            if len(args) > 1 and args[1] == "logcat" and self.report_trace is not None:
                self.report_trace.observe(stdout)
        except Exception:
            pass

    def capture(self, label, context=None):
        """Collect failures as evidence; collecting must never replace a failure."""
        try:
            return self._capture(label, context or {})
        except Exception as error:
            # Even an unavailable output directory must leave the caller's
            # original assertion/timeout intact.
            try:
                print("PDF-DIAGNOSTIC unavailable: " + bounded_text(str(error), 600), flush=True)
            except Exception:
                pass
            return None

    def _capture(self, label, context):
        self.sequence += 1
        name = f"{self.sequence:02d}-" + re.sub(r"[^a-zA-Z0-9_-]+", "-", str(label))[:90]
        directory = self.directory / name
        directory.mkdir(parents=True, exist_ok=True)
        deadline = self.clock() + self.budget_seconds
        manifest = {"atUtc": datetime.now(timezone.utc).isoformat(), "scope": "synthetic PDF benchmark emulator",
                    "context": {str(k): bounded_text(v, 2048) for k, v in context.items()},
                    "recentAdb": list(self.recent), "probes": []}
        if self.report_trace is not None:
            manifest["reportTrace"] = self.report_trace.path.name
        # All logcat tags/buffers, with both a line limit and an artifact byte
        # limit. Other probes read state only; no restart, signal or UI action.
        probes = [
            ("adb-state", ["get-state"], 4096),
            ("screenshot", ["exec-out", "screencap", "-p"], 4 * 1024 * 1024),
            ("adb-devices", ["devices", "-l"], 8192),
            ("logcat-all", ["logcat", "-d", "-b", "all", "-v", "threadtime", "-t", "4000"], 1024 * 1024),
            ("processes", ["shell", "ps", "-A"], 128 * 1024),
            ("windows-focus", ["shell", "dumpsys", "window", "windows"], 256 * 1024),
            ("activity-processes", ["shell", "dumpsys", "activity", "processes"], 256 * 1024),
            ("app-memory", ["shell", "dumpsys", "meminfo", self.package], 128 * 1024),
            ("system-memory", ["shell", "cat", "/proc/meminfo"], 32 * 1024),
            ("last-anr", ["shell", "dumpsys", "activity", "lastanr"], 128 * 1024),
        ]
        for probe, args, limit in probes:
            entry = {"probe": probe, "command": command_label(["adb", *args])}
            manifest["probes"].append(entry)
            remaining = deadline - self.clock()
            if remaining <= 0:
                entry["skipped"] = "diagnostic time budget exhausted"
                continue
            started = self.clock()
            try:
                result = self.runner(["adb", *args], capture_output=True, timeout=min(4, remaining))
                self.note(["adb", *args], started, result=result)
                entry.update(returncode=result.returncode, elapsedMs=round((self.clock() - started) * 1000),
                             stderr=bounded_text(result.stderr, 2048), stdoutBytes=len(result.stdout or b""))
                if probe == "screenshot":
                    payload = result.stdout or b""
                    if result.returncode == 0 and isinstance(payload, bytes) and payload.startswith(b"\x89PNG\r\n\x1a\n") and len(payload) <= limit:
                        (directory / "screenshot.png").write_bytes(payload)
                        entry["file"] = "screenshot.png"
                    else:
                        entry["imageSaved"] = False
                else:
                    content = bounded_text(result.stdout, limit)
                    (directory / (probe + ".txt")).write_text(content, encoding="utf-8")
                    entry["file"] = probe + ".txt"
                    entry["truncated"] = len(text(result.stdout).encode("utf-8")) > limit
            except Exception as error:
                if "returncode" not in entry:
                    self.note(["adb", *args], started, error=error)
                entry.setdefault("returncode", None)
                entry.update(elapsedMs=round((self.clock() - started) * 1000),
                             error=type(error).__name__, stderr=entry.get("stderr", bounded_text(getattr(error, "stderr", None), 2048)),
                             timedOut=isinstance(error, subprocess.TimeoutExpired))
                partial = getattr(error, "stdout", None)
                entry["stdoutBytes"] = len(partial or b"")
                if partial and probe != "screenshot":
                    try:
                        (directory / (probe + ".txt")).write_text(bounded_text(partial, limit), encoding="utf-8")
                        entry.update(file=probe + ".txt", partial=True)
                    except Exception as write_error:
                        entry["writeError"] = type(write_error).__name__
        (directory / "manifest.json").write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        self.snapshots.append(name)
        print("PDF-DIAGNOSTIC " + name + " | " + " / ".join(
            item["probe"] + ":" + str(item.get("returncode", item.get("skipped", item.get("error", "unknown"))))
            for item in manifest["probes"]), flush=True)
        return manifest


def install_adb_recording(qa, diagnostics):
    """Instrument this benchmark only, preserving both existing wrapper APIs."""
    original_run, original_ui_adb = qa.run, qa.ui.adb

    def recorded_run(*args, check=True, timeout=100):
        started = diagnostics.clock()
        try:
            result = original_run(*args, check=False, timeout=timeout)
        except Exception as error:
            diagnostics.note(args, started, error=error)
            raise
        diagnostics.note(args, started, result=result)
        if check and result.returncode:
            raise RuntimeError("Command failed: " + str(args[:4]) + " " + text(result.stderr)[-800:])
        return result

    def recorded_ui_adb(*args, timeout=35, check=True):
        result = recorded_run("adb", *args, check=False, timeout=timeout)
        stdout, stderr = text(result.stdout), text(result.stderr)
        if check and result.returncode:
            raise RuntimeError("adb " + " ".join(args) + ": " + (stderr or stdout)[-600:])
        return stdout

    qa.run, qa.ui.adb = recorded_run, recorded_ui_adb

    def restore():
        qa.run, qa.ui.adb = original_run, original_ui_adb
    return restore
