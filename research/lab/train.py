#!/usr/bin/env python3
"""Sole mutable experiment script for research/lab.

Fail-closed while research/program.md is DRAFT/BLOCKED.
This process does not train, does not invent a metric, does not read or
write research/raw, and does not append to research/lab/results.tsv.

Results columns, once a human has approved the program and a real run
exists, are tab-separated: commit, metric, memory_gb, status, description.
"""

import sys

MESSAGE = """\
UNCONFIGURED
role: research/lab/train.py (sole mutable experiment script)
program: DRAFT/BLOCKED
approvals missing: objective, metric, dataset, harness, time, memory
metric: unset
results.tsv: not modified
raw: not acquired and not altered
exit: 2
"""


def main() -> int:
    sys.stderr.write(MESSAGE)
    return 2


if __name__ == "__main__":
    sys.exit(main())
