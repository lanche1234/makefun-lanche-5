"""Decode one run-length encoded line.

Reads /input/<id>.in (the only file in the input directory) and writes the
decoded string plus a single LF to /output/<id>.out.  The input and output
directories can be overridden with MAKEFUN_INPUT_DIR / MAKEFUN_OUTPUT_DIR for
local testing; the defaults are the grader's /input and /output.
"""

import _operator
import os

_INPUT_DIR = os.environ.get("MAKEFUN_INPUT_DIR") or "/input"
_OUTPUT_DIR = os.environ.get("MAKEFUN_OUTPUT_DIR") or "/output"

_LETTERS = b"abcdefghijklmnopqrstuvwxyz"
_TO_SPACES = bytes.maketrans(_LETTERS, b" " * 26)
_DIGITS_AND_LF = b"0123456789\n"
# Every letter, as a one-byte bytes object, ready to be repeated.
_ONE_BYTE = [bytes((code,)) if 97 <= code <= 122 else b"" for code in range(256)]
# The C multiply behind the standard library's operator module.
_MUL = _operator.mul


def main() -> None:
    name = os.listdir(_INPUT_DIR)[0]
    with open(os.path.join(_INPUT_DIR, name), "rb") as handle:
        data = handle.read()

    # Letters: drop digits and the final LF.  Counts: turn letters into spaces
    # and split.  Both passes, the int conversions, the repeats and the join
    # run in C.
    letters = data.translate(None, _DIGITS_AND_LF)
    counts = map(int, data.translate(_TO_SPACES).split())
    out = b"".join(map(_MUL, map(_ONE_BYTE.__getitem__, letters), counts))

    out_path = os.path.join(_OUTPUT_DIR, name[:-2] + "out")
    with open(out_path, "wb") as handle:
        handle.write(out)
        handle.write(b"\n")


main()
