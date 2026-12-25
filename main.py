"""Entry program: a 100 g kitchen perfume formula inspired by Santal 33."""

import os
from pathlib import Path

TEXT = """Inspired-by Santal 33, 100 g kitchen batch (20% EDP)

Concentrate, weigh into a glass beaker:
Top: cardamom EO 1.2 g, violet leaf absolute 0.4 g
Heart: orris (iris) absolute 0.6 g, papyrus (cyperus) EO 1.0 g, Virginia cedarwood EO 3.5 g, Iso E Super 2.3 g
Base: sandalwood EO 7.0 g, ambrox 2.5 g, leather accord 1.5 g
Concentrate total 20.0 g.

Dilution: add 80.0 g perfumer's alcohol (190-proof ethanol) to make 100 g of 20% EDP.

Mix: swirl gently until clear; no heat.
Macerate: cap airtight, store cool and dark, shake daily for 7 days then weekly. After 4 weeks chill 12 h, filter through a coffee filter into a spray bottle, then mature 4 more weeks.

Patch test: dab 1 drop of the finished EDP on the inner forearm, wait 24 h; do not wear if redness, itching or rash appears. Never apply undiluted. Keep from eyes, broken skin, children and flame (flammable); do not ingest; ventilate and wear gloves."""

assert len(TEXT) <= 999, len(TEXT)


def main() -> None:
    out_dir = Path(os.environ.get("MAKEFUN_OUTPUT_DIR", "/output"))
    out_dir.mkdir(parents=True, exist_ok=True)
    with (out_dir / "entry.txt").open("w", encoding="utf-8", newline="\n") as fh:
        fh.write(TEXT + "\n")
    print(TEXT)


if __name__ == "__main__":
    main()
