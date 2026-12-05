#!/usr/bin/env python3
"""Publish a short, readable failure summary of a native scenario as GitHub
annotations.

Job logs and artifacts of this repository need a signed-in GitHub account,
but check-run annotations are readable through the public API. Without this
summary nobody could tell a broken emulator harness from a real application
regression in the qualify-restore jobs.

Only disposable synthetic fixtures run on the emulator; the summary keeps
error messages, the last steps and fatal logcat lines, never whole logs.
"""
import json
import re
import sys
from pathlib import Path

MAX_CHARS = 3500
MAX_ANNOTATIONS = 9
FATAL = re.compile(
    r"FATAL EXCEPTION|AndroidRuntime|ReactNativeJS.*(Error|Exception|Invariant)|"
    r"E ReactNative|E unknown:React|SIGSEGV|SIGABRT|Abort message|"
    r"has died|ANR in|Process .* died|Caused by:|Error: |TypeError|ReferenceError|"
    r"visitetechnique.*(Start proc|Killing|died|crash|exit|signal)|"
    r"(Start proc|Killing|Kill |died|crash|signal).*visitetechnique|lowmemorykiller|lmkd",
)


def escape(text):
    # Workflow command escaping (see GitHub "workflow commands" docs).
    return text.replace("%", "%25").replace("\r", "").replace("\n", "%0A")


def emit(title, lines):
    body = "\n".join(lines)
    if len(body) > MAX_CHARS:
        body = body[:MAX_CHARS] + "\n…"
    print(f"::error title={escape(title).replace(',', ';').replace(':', ' ')}::{escape(body)}", flush=True)


def summaries(root):
    for path in sorted(root.rglob("*.json")):
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
        except Exception:
            continue
        if not isinstance(data, dict):
            continue
        steps = data.get("steps") if isinstance(data.get("steps"), list) else []
        error = data.get("error")
        if not error and not any(isinstance(s, dict) and s.get("status") not in (None, "PASS") for s in steps):
            continue
        lines = [f"error: {error}"] if error else []
        for step in steps[-8:]:
            if isinstance(step, dict):
                lines.append(f"{step.get('status', '?')} {step.get('name', '')} {step.get('detail', '')}".strip())
        yield f"{path.relative_to(root)}", lines
    output = root / "scenario-output.log"
    tail = []
    if output.exists():
        lines = output.read_text(encoding="utf-8", errors="replace").splitlines()
        tail = lines[-30:]
        # GitHub cuts an annotation at about 4 KB. Long WAIT-MISS screen dumps
        # filled the tail in run #101 and hid the final lines: shorten each one.
        yield "scenario output (last lines)", [line[:220] + ("…" if len(line) > 220 else "") for line in tail]
        # Optional probes also miss on purpose, so a WAIT-MISS is not a failure
        # cause by itself. The last one shows the screen where the run stopped,
        # in full, in its own annotation.
        misses = [line.strip() for line in lines if line.startswith("WAIT-MISS")]
        if misses:
            yield "last unmet wait (can be an optional probe)", misses[-1:]
        # Each line is shortened so six of them fit in one 4 KB annotation.
        diag = [line.strip()[:600] for line in lines if line.startswith(("STARTUP-DIAG", "HOME-DIAG", "EXPORT-", "STORAGE-", "SCROLL-"))]
        if diag:
            storage = [line for line in diag if line.startswith("STORAGE-")]
            yield "diagnostics", storage[:6] + [line for line in diag if not line.startswith("STORAGE-")][-6:]
    for path in sorted(list(root.rglob("*logcat*.txt")) + list(root.rglob("*.log"))):
        try:
            text = path.read_text(encoding="utf-8", errors="replace")
        except Exception:
            continue
        # The output tail is already published above; do not repeat it.
        skip = set(tail) if path == output else set()
        fatal = [line.strip() for line in text.splitlines() if FATAL.search(line) and line not in skip]
        if fatal:
            yield f"{path.relative_to(root)} (fatal lines)", fatal[-40:]


def main():
    root = Path(sys.argv[1] if len(sys.argv) > 1 else "audit-results")
    scenario = sys.argv[2] if len(sys.argv) > 2 else "scenario"
    if not root.exists():
        emit(f"{scenario} no evidence", [f"{root} is missing: the scenario failed before writing any result."])
        return
    count = 0
    for title, lines in summaries(root):
        if count >= MAX_ANNOTATIONS:
            break
        emit(f"{scenario} {title}", lines or ["(empty)"])
        count += 1
    if not count:
        files = sorted(str(p.relative_to(root)) for p in root.rglob("*") if p.is_file())[:40]
        emit(f"{scenario} no failure detail", ["No error field or fatal log line found. Files:"] + files)


if __name__ == "__main__":
    main()
