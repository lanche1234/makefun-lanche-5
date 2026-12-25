"""Late Again: The One-Line Excuse Contest.

Writes the single-line entry text to entry.txt under MAKEFUN_OUTPUT_DIR
(default: /output) and prints the same line.
"""

import os
from pathlib import Path

MAX_CHARS = 160
TEXT = (
    "I'm late because the new coffee machine at the gas station made me verify my email "
    "before it would pour a cup, and I'm still waiting on the link."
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
