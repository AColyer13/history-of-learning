#!/usr/bin/env python3
"""Human-owned data harness for research/lab.

Agents read this file and do not edit it.
Fail-closed: every invocation exits 2 while the program is UNCONFIGURED.
This process does not read or write research/raw, does not download sources,
and does not prepare a dataset.
"""

import sys

MESSAGE = """\
UNCONFIGURED
role: research/lab/prepare.py (human read-only harness)
program: DRAFT/BLOCKED
approvals missing: objective, metric, dataset, harness, time, memory
raw: not acquired and not altered
dataset: not prepared
exit: 2
"""


def main() -> int:
    sys.stderr.write(MESSAGE)
    return 2


if __name__ == "__main__":
    sys.exit(main())
