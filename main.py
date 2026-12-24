"""One line for The Resolution I Already Broke: One Funny Line."""
import os
from pathlib import Path

LINE = "My New Year's resolution was to stop eating after midnight. I started this cake at 11:58 p.m., so it doesn't count, and neither do the next three slices."
assert len(LINE) <= 160


def main():
    out = Path(os.environ.get("MAKEFUN_OUTPUT_DIR", "/output"))
    out.mkdir(parents=True, exist_ok=True)
    (out / "entry.txt").write_text(LINE + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
