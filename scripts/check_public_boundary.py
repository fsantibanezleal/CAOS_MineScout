#!/usr/bin/env python3
"""Fail when public product sources contain local identities, private work paths, internal project names or credentials."""
from __future__ import annotations

import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent
SKIP = {'.git', 'node_modules', 'dist', '.venv', '__pycache__'}
SELF = {'scripts/check_public_boundary.py', 'tests/test_public_boundary.py', 'scripts/check_notebooks.py', 'tests/test_check_notebooks.py'}
TEXT = {'.md', '.txt', '.json', '.py', '.ts', '.tsx', '.js', '.mjs', '.yml', '.yaml', '.toml', '.svg', '.html', '.css', '.ipynb', '.tex', '.bib', '.sh', '.ps1', '.cfg'}
RULES = [
    ('internal project reference', re.compile(r'CAOS_(?:PRODUCT_TEMPLATE|RiskValidation|SoftQP(?:_Engine)?|Contraste|OreFlow|ChancaDEM|RESEARCH)\b')),
    ('other product reference', re.compile(r'\bOMEGA\b', re.I)),
    ('personal name or email', re.compile(r'project contributor\s+Santib[aá]ñez(?:-Leal)?|fsantibanez@gmail\.com', re.I)),
    ('private machine path', re.compile(r'(?i)(?:[A-Z]:\\(?:_Repos|Users|_Temp)|\\Users\\[^\\\s]+|/home/[^/\s]+)')),
    ('credential-like value', re.compile(r'\b(?:ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|sk-[A-Za-z0-9_-]{20,}|AKIA[0-9A-Z]{16}|xox[abprs]-[A-Za-z0-9-]{10,})')),
]

def main() -> int:
    findings: list[str] = []
    try:
        names = subprocess.run(['git', 'ls-files', '--cached', '--others', '--exclude-standard'], cwd=ROOT, capture_output=True, text=True, check=True).stdout.splitlines()
    except (OSError, subprocess.CalledProcessError):
        names = [p.relative_to(ROOT).as_posix() for p in ROOT.rglob('*') if p.is_file()]
    for name in names:
        path = ROOT / name
        if not path.is_file() or path.suffix.lower() not in TEXT or any(part in SKIP or part.startswith('.venv') for part in path.parts):
            continue
        rel = Path(name).as_posix()
        if rel in SELF:
            continue
        try:
            lines = path.read_text(encoding='utf-8').splitlines()
        except (UnicodeDecodeError, OSError):
            continue
        for number, line in enumerate(lines, 1):
            for name, pattern in RULES:
                if pattern.search(line):
                    findings.append(f'{rel}:{number}: {name}')
    if findings:
        print('PUBLIC BOUNDARY FAILED:')
        print('\n'.join(f'  {f}' for f in findings))
        return 1
    print('PUBLIC BOUNDARY PASSED: no configured private or internal markers found.')
    return 0

if __name__ == '__main__':
    raise SystemExit(main())
