#!/usr/bin/env python3
"""Versioned migration for legacy Expo FileSystem imports (SDK 51 -> 54).

Only namespace imports (``import * as FileSystem from 'expo-file-system'``)
use the legacy API and move to 'expo-file-system/legacy'. Named imports such
as ``import { File } from 'expo-file-system'`` use the current API: the legacy
entry point has no File class, so rewriting them gives undefined at runtime
(premium report export failed with "Cannot read property 'prototype' of
undefined").
"""
from pathlib import Path
import re
import subprocess

NAMESPACE_IMPORT = re.compile(r"(import\s+\*\s+as\s+\w+\s+from\s+)(['\"])expo-file-system\2")

files = subprocess.check_output(
    ['git', 'ls-files', '--', '*.js', '*.jsx', '*.ts', '*.tsx'],
    text=True,
).splitlines()
changed = []
for name in files:
    if name.startswith(('.github/', 'node_modules/', 'dist/', 'android/', 'ios/')):
        continue
    path = Path(name)
    if not path.is_file():
        continue
    before = path.read_text(encoding='utf-8')
    after = NAMESPACE_IMPORT.sub(lambda m: m.group(1) + m.group(2) + 'expo-file-system/legacy' + m.group(2), before)
    if after != before:
        path.write_text(after, encoding='utf-8')
        changed.append(name)

print('Expo SDK 54 legacy file-system imports migrated:', len(changed))
for name in changed:
    print(' -', name)
