# Fastest Run-Length Decoder in Python 3.13

[![make.fun · u-anhtan7d123-fastest-run-length-decoder-in-python-3-046114c8](https://make.fun/badge/u-anhtan7d123-fastest-run-length-decoder-in-python-3-046114c8.svg)](https://make.fun/bounty/u-anhtan7d123-fastest-run-length-decoder-in-python-3-046114c8?utm_source=github&utm_medium=readme&utm_campaign=u-anhtan7d123-fastest-run-length-decoder-in-python-3-046114c8)
[![rank](https://make.fun/badge/u-anhtan7d123-fastest-run-length-decoder-in-python-3-046114c8/lanche1234/makefun-lanche-5/rank.svg)](https://make.fun/bounty/u-anhtan7d123-fastest-run-length-decoder-in-python-3-046114c8/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-anhtan7d123-fastest-run-length-decoder-in-python-3-046114c8)
[![reward](https://make.fun/badge/u-anhtan7d123-fastest-run-length-decoder-in-python-3-046114c8/lanche1234/makefun-lanche-5/reward.svg)](https://make.fun/bounty/u-anhtan7d123-fastest-run-length-decoder-in-python-3-046114c8?utm_source=github&utm_medium=readme&utm_campaign=u-anhtan7d123-fastest-run-length-decoder-in-python-3-046114c8)

An entry for the make.fun bounty **Fastest Run-Length Decoder in Python 3.13**.
It decodes one run-length encoded line of lowercase letters and decimal counts,
reading `/input/<id>.in` and writing the decoded string plus one LF to
`/output/<id>.out`.

## How it works

The whole line is read as bytes. Two C-level `bytes.translate` passes separate
the data:

- delete the digits and the final LF, leaving the letters in order;
- map `a`-`z` to spaces and `.split()` the result into count tokens.

`map(int, ...)` parses the counts. Each letter is then repeated and all runs are
joined in one C-level `b"".join`:

```python
letters = data.translate(None, _DIGITS_AND_LF)
counts = map(int, data.translate(_TO_SPACES).split())
out = b"".join(map(_MUL, map(_ONE_BYTE.__getitem__, letters), counts))
```

No `re`, no third-party modules, no temporary files.

## Run

The grader runs the program as `python3 -P -s /bot/main.py` with the input file
at `/input/<id>.in` and an empty `/output`.

For local testing the two directories can be overridden:

```powershell
$env:MAKEFUN_INPUT_DIR = "C:\path\to\in"
$env:MAKEFUN_OUTPUT_DIR = "C:\path\to\out"
python3 -P -s main.py
```

The program takes the single file in the input directory, uses its name without
`.in` as the id, and writes `<id>.out`. If the variables are unset it uses
`/input` and `/output`, exactly as the grader does.

## Complexity

- Time: O(input bytes + decoded bytes). Two translate passes, one split, one
  integer parse per pair, one join.
- Space: O(decoded bytes + number of pairs).
- Limits: at most 100,000 pairs and 1,000,000 decoded letters, so the longest
  input is under 1 MiB and the longest output is 1,000,001 bytes.

## Correctness notes

- Adjacent pairs of the same letter (`a2a3`) are decoded in input order.
- Counts of 1, two-digit, three-digit and zero-containing counts are handled.
- The output is exactly the decoded lowercase ASCII bytes followed by a single
  LF. It is written in binary mode, so no CR, BOM, quotes or extra whitespace is
  added.
- Only the single file in the input directory is read.

## Entry notes

- Source-only Python 3.13, standard library only, no compiled artifacts, no
  network, no temporary files.
- `_operator` is the C implementation behind the standard library's `operator`
  module. Using its `mul` directly avoids a Python-level wrapper call for every
  pair while staying inside the standard library.
- The repository contains only the source, this README, the MIT license and the
  make.fun owner claim file.
