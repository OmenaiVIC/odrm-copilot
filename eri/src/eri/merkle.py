"""RFC 6962-style Merkle roots over SHA-256 digests."""

from __future__ import annotations

import hashlib
from collections.abc import Sequence

LEAF_PREFIX = b"\x00"
NODE_PREFIX = b"\x01"


def _leaf_node(value: str) -> bytes:
    return hashlib.sha256(LEAF_PREFIX + bytes.fromhex(value)).digest()


def _parent_node(left: bytes, right: bytes) -> bytes:
    return hashlib.sha256(NODE_PREFIX + left + right).digest()


def _next_level(level: list[bytes]) -> list[bytes]:
    parents = [
        _parent_node(level[index], level[index + 1])
        for index in range(0, len(level) - 1, 2)
    ]
    if len(level) % 2:
        parents.append(level[-1])
    return parents


def merkle_root(hashes: Sequence[str]) -> str:
    """Return the Merkle root for hex-encoded SHA-256 leaves.

    A lone leaf is returned after the leaf transform. Odd nodes are promoted
    unchanged to the next level.
    """
    if not hashes:
        raise ValueError("Cannot build a Merkle root for an empty batch.")

    level = [_leaf_node(value) for value in hashes]
    while len(level) > 1:
        level = _next_level(level)
    return level[0].hex()
