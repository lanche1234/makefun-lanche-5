"""One line for Phone at 1%: The Funniest Excuse."""
import os
from pathlib import Path

LINE = "I'm dying at 1% because you clicked 'install now' at 11:52 p.m. It said two more minutes. I believed it. Don't unplug me. Don't unpl—"
assert len(LINE) <= 140


def main():
    out = Path(os.environ.get("MAKEFUN_OUTPUT_DIR", "/output"))
    out.mkdir(parents=True, exist_ok=True)
    (out / "entry.txt").write_text(LINE + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
