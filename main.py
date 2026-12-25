"""One-Line Cheeseburger Recipe.

Writes the single-line entry text to entry.txt under MAKEFUN_OUTPUT_DIR
(default: /output) and prints the same line.
"""

import os
from pathlib import Path

MAX_CHARS = 160
TEXT = (
    "Toast a soft sesame bun; griddle a thin 2-oz beef patty 1 min a side, "
    "melt a slice of American cheese, add pickles, diced onion, ketchup, "
    "mustard; serve hot."
)

assert len(TEXT) <= MAX_CHARS - 1, "entry must fit the 160-character gate with headroom"


def main() -> None:
    out_dir = Path(os.environ.get("MAKEFUN_OUTPUT_DIR", "/output"))
    out_dir.mkdir(parents=True, exist_ok=True)
    with open(out_dir / "entry.txt", "w", encoding="utf-8", newline="\n") as entry:
        entry.write(TEXT + "\n")
    print(TEXT)


if __name__ == "__main__":
    main()
