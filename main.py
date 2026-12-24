"""One line for One Line From Your Suitcase After the Trip."""
import os
from pathlib import Path

LINE = "You came home with a snow globe. I came home with a herniated wheel."
assert len(LINE) <= 160


def main():
    out = Path(os.environ.get("MAKEFUN_OUTPUT_DIR", "/output"))
    out.mkdir(parents=True, exist_ok=True)
    (out / "entry.txt").write_text(LINE + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
