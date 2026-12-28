"""Build the LaTeX manuscripts outside the checkout and reject unresolved output."""
from __future__ import annotations

import argparse
import os
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[1]
SLUGS = ("technical-report", "recourse-study")


def build(slug: str, output: Path) -> Path:
    source = ROOT / "manuscripts" / slug
    target = (output / slug).resolve()
    if target.is_relative_to(ROOT):
        raise ValueError("Manuscript build output must be outside the checkout")
    target.mkdir(parents=True, exist_ok=True)
    env = {**os.environ, "BIBINPUTS": str(source) + os.pathsep + os.environ.get("BIBINPUTS", "") + os.pathsep}

    def run(args):
        result = subprocess.run(args, cwd=source, env=env, capture_output=True, text=True, errors="replace", check=False)
        if result.returncode:
            raise RuntimeError("\n".join((result.stdout + result.stderr).splitlines()[-20:]))

    latex = ["pdflatex", "-disable-installer", "-interaction=nonstopmode", "-halt-on-error",
             f"-output-directory={target}", "main.tex"]
    run(latex)
    run(["bibtex", str(target / "main")])
    run(latex)
    run(latex)
    log = (target / "main.log").read_text(encoding="utf-8", errors="replace")
    if any(marker in log for marker in ("Overfull", "undefined references", "undefined citations", "Citation ", "Reference ",
                                        "destination with the same", "duplicate ignored")):
        raise RuntimeError(f"{slug}: unresolved references or overfull output; inspect {target / 'main.log'}")
    return target / "main.pdf"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--slug", choices=SLUGS, action="append")
    args = parser.parse_args()
    for slug in args.slug or SLUGS:
        print(build(slug, args.output))


if __name__ == "__main__":
    main()
