"""Command-line interface for Eri."""

from __future__ import annotations

import argparse
from collections.abc import Sequence
from pathlib import Path

from eri.verify import verify_file


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="eri",
        description="Open Evidence Envelope tools",
    )
    subparsers = parser.add_subparsers(dest="command", required=True)
    verify_parser = subparsers.add_parser(
        "verify",
        help="Verify an OEE envelope JSON file",
    )
    verify_parser.add_argument(
        "path",
        type=Path,
        help="Path to the envelope JSON file",
    )
    return parser


def main(argv: Sequence[str] | None = None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)

    if args.command != "verify":
        parser.error(f"unknown command: {args.command}")

    result = verify_file(args.path)
    if result.valid:
        print(f"VALID {result.subject_id}")
        return 0
    print(f"INVALID {result.subject_id}: {result.reason}")
    return 1
