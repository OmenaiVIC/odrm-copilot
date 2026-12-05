from __future__ import annotations

import re
import subprocess
from collections.abc import Callable
from dataclasses import dataclass

CONTRACT_ID = "CAHKR2NWLYLUQZOQDAIKK5EPLCIAIOHGV5T5UDNILRHGMWNPF5C272PE"
DEFAULT_SOURCE = "odrm-d5-deployer"
DEFAULT_NETWORK = "testnet"

_TX_HASH_PATTERN = re.compile(r"(?<![0-9a-fA-F])[0-9a-fA-F]{64}(?![0-9a-fA-F])")
_SCREENING_HASH_PATTERN = re.compile(r"^[0-9a-f]{64}$")


@dataclass(frozen=True)
class CommandResult:
    returncode: int
    stdout: str
    stderr: str


CommandRunner = Callable[[list[str]], CommandResult]


class SorobanAnchorError(RuntimeError):
    pass


class AnchorCommandError(SorobanAnchorError):
    pass


class AnchorResultError(SorobanAnchorError):
    pass


def _run_stellar_command(command: list[str]) -> CommandResult:
    completed = subprocess.run(
        command,
        capture_output=True,
        text=True,
        check=False,
        timeout=120,
    )
    return CommandResult(
        returncode=completed.returncode,
        stdout=completed.stdout,
        stderr=completed.stderr,
    )


class SorobanAnchorClient:
    def __init__(self, *, runner: CommandRunner | None = None) -> None:
        self._runner = runner or _run_stellar_command

    def anchor(self, report_id: str, screening_hash: str) -> str:
        if not _SCREENING_HASH_PATTERN.fullmatch(screening_hash):
            raise ValueError("screening_hash must be a 64-character lowercase hex digest")

        command = [
            "stellar",
            "contract",
            "invoke",
            "--id",
            CONTRACT_ID,
            "--source",
            DEFAULT_SOURCE,
            "--network",
            DEFAULT_NETWORK,
            "--",
            "register_evidence",
            "--detection_id",
            report_id,
            "--evidence_hash",
            screening_hash,
        ]

        try:
            result = self._runner(command)
        except FileNotFoundError as exc:
            raise AnchorCommandError(
                "Stellar CLI executable not found. Install it and ensure `stellar` is on PATH."
            ) from exc
        except subprocess.TimeoutExpired as exc:
            raise AnchorCommandError("Stellar CLI timed out.") from exc
        except OSError as exc:
            raise AnchorCommandError(f"Could not run Stellar CLI: {exc}") from exc

        if result.returncode != 0:
            detail = result.stderr.strip() or result.stdout.strip()
            suffix = f": {detail}" if detail else ""
            raise AnchorCommandError(
                f"stellar contract invoke failed with status {result.returncode}{suffix}"
            )

        matches: list[str] = _TX_HASH_PATTERN.findall(result.stdout)
        if not matches:
            raise AnchorResultError("Stellar CLI output did not contain a transaction hash")
        return matches[-1]
