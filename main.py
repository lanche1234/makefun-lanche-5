"""One line for Santa's Backup Reindeer: The One-Line Naming Contest."""
import os
from pathlib import Path

LINE = "Santa's backup reindeer is Smudge, on light duty since the chimney incident."
assert len(LINE) <= 160


def main():
    out = Path(os.environ.get("MAKEFUN_OUTPUT_DIR", "/output"))
    out.mkdir(parents=True, exist_ok=True)
    (out / "entry.txt").write_text(LINE + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
