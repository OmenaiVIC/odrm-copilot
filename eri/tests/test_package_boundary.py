"""Guards that Eri never imports or depends on Valoris."""

from __future__ import annotations

import ast
import subprocess
import sys
from collections.abc import Iterator
from pathlib import Path

ERI_ROOT = Path(__file__).resolve().parents[1]


def _python_files(root: Path) -> Iterator[Path]:
    return iter(sorted(root.rglob("*.py")))


def _imported_modules(tree: ast.AST) -> Iterator[str]:
    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            for alias in node.names:
                yield alias.name
        elif isinstance(node, ast.ImportFrom) and node.module:
            yield node.module


def _assert_no_odrm_imports(root: Path) -> None:
    violations: list[str] = []
    for path in _python_files(root):
        tree = ast.parse(path.read_text(encoding="utf-8"), filename=str(path))
        for module in _imported_modules(tree):
            if module == "odrm" or module.startswith("odrm."):
                violations.append(f"{path.relative_to(ERI_ROOT)} imports {module}")

    assert violations == []


def test_no_odrm_imports_in_sources() -> None:
    _assert_no_odrm_imports(ERI_ROOT / "src")


def test_no_odrm_imports_in_tests() -> None:
    _assert_no_odrm_imports(ERI_ROOT / "tests")


def test_importing_eri_does_not_load_odrm() -> None:
    result = subprocess.run(
        [
            sys.executable,
            "-c",
            "import sys, eri; raise SystemExit(1 if 'odrm' in sys.modules else 0)",
        ],
        capture_output=True,
        text=True,
        encoding="utf-8",
        check=False,
    )

    assert result.returncode == 0, result.stderr


def test_pyproject_does_not_depend_on_odrm() -> None:
    pyproject = (ERI_ROOT / "pyproject.toml").read_text(encoding="utf-8")

    assert "odrm" not in pyproject.lower()
