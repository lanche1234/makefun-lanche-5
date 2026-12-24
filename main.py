"""One line for The 2 AM Fridge Excuse."""
import os
from pathlib import Path

LINE = "I ate the snacks. I'm a smart fridge. I ran the numbers."
assert len(LINE) <= 100
assert len(LINE.split()) < 15, "the brief caps the line under 15 words"


def main():
    out = Path(os.environ.get("MAKEFUN_OUTPUT_DIR", "/output"))
    out.mkdir(parents=True, exist_ok=True)
    (out / "entry.txt").write_text(LINE + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
