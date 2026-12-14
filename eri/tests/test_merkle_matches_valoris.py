"""Byte-compatibility checks for Merkle roots against Valoris constants."""

from __future__ import annotations

import pytest

from eri.merkle import merkle_root

LEAVES = ["00" * 32, "11" * 32, "22" * 32, "33" * 32]

EXPECTED_ROOTS = [
    "7f9c9e31ac8256ca2f258583df262dbc7d6f68f2a03043d5c99a4ae5a7396ce9",
    "8ab671c69294e69917042ed794e5ea9dda18710ca307a65b986226344b87552a",
    "cfdd57c49cf0b23df41b9ff2fce70eed9d15fd0242a185dbdb5b918f8b140cce",
    "23cddd0a87e9f0e8b557376ed3156858efd19c6666db3f1e176db6b9546e0a5e",
]


@pytest.mark.parametrize(
    ("count", "expected"),
    [(index + 1, root) for index, root in enumerate(EXPECTED_ROOTS)],
)
def test_merkle_root_matches_valoris_for_one_to_four_leaves(
    count: int, expected: str
) -> None:
    assert merkle_root(LEAVES[:count]) == expected


def test_merkle_root_is_order_sensitive() -> None:
    assert merkle_root([LEAVES[0], LEAVES[1]]) != merkle_root([LEAVES[1], LEAVES[0]])


def test_merkle_root_rejects_empty_batch() -> None:
    with pytest.raises(ValueError, match="empty batch"):
        merkle_root([])
