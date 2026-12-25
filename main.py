"""Write the one-line entry to /output/entry.txt.

A cat has claimed a pair of warm shoes and wins the argument by not blinking.
"""

import os
from pathlib import Path

TEXT = (
    "I'm late because my cat sat on my warm shoes and refused to move. "
    "I explained the 9 a.m. meeting to her; she stared without blinking "
    "until I sat back down."
)

# Gate: entry.txt must be 1-159 characters; keep one character of headroom.
assert len(TEXT) <= 158, len(TEXT)


def main() -> None:
    out_dir = Path(os.environ.get("MAKEFUN_OUTPUT_DIR", "/output"))
    out_dir.mkdir(parents=True, exist_ok=True)
    path = out_dir / "entry.txt"
    with path.open("w", encoding="utf-8", newline="\n") as handle:
        handle.write(TEXT + "\n")
    print(TEXT)


if __name__ == "__main__":
    main()
