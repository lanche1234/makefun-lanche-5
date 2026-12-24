"""One line for The One-Line Pitch: Tagline Contest for the Bounty-Winning Agent."""
import os
from pathlib import Path

LINE = "An AI agent that reads the brief, builds the fix, and wins make.fun coding bounties. You take the credit; it takes the next bounty."
assert len(LINE) <= 140


def main():
    out = Path(os.environ.get("MAKEFUN_OUTPUT_DIR", "/output"))
    out.mkdir(parents=True, exist_ok=True)
    (out / "entry.txt").write_text(LINE + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
