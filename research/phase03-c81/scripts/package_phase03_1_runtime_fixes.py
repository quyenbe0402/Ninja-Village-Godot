#!/usr/bin/env python3
"""Package Phase 03.1 runtime fixes review archive with completeness check + SHA-256.

Creates NinjaVillage-C81-Runtime-Fixes-review.zip in the project root.
Checks that every file under research/phase03-c81 (except .godot cache) is included.
"""
import hashlib
import json
import zipfile
from pathlib import Path

SCRIPT = Path(__file__).resolve()
PROJECT = SCRIPT.parents[3]
ZIP_NAME = "NinjaVillage-C81-Runtime-Fixes-review.zip"
ZIP_PATH = PROJECT / ZIP_NAME
SHA_PATH = PROJECT / (ZIP_NAME + ".sha256")
REVIEW_DIR = PROJECT / "review" / "phase03-1-runtime-fixes"
PHASE_DIR = PROJECT / "research" / "phase03-c81"


def sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def collect_files() -> list[tuple[str, Path]]:
    """Return (archive_path, source_path) pairs. Preserve on-disk content exactly."""
    files: dict[str, Path] = {}

    def add_file(path: Path) -> None:
        if not path.is_file():
            return
        rel = path.relative_to(PROJECT).as_posix()
        if rel == ZIP_NAME or rel == ZIP_NAME + ".sha256":
            return
        files[rel] = path

    def add_tree(base: Path, skip_dirs: tuple[str, ...] = (), suffixes: tuple[str, ...] | None = None) -> None:
        if not base.exists():
            return
        for p in sorted(base.rglob("*")):
            if not p.is_file():
                continue
            rel = p.relative_to(PROJECT).as_posix()
            parts = p.relative_to(PROJECT).parts
            if any(part in skip_dirs for part in parts):
                continue
            if suffixes is not None and p.suffix not in suffixes:
                continue
            add_file(p)

    for name in ("AGENTS.md", "README.md"):
        add_file(PROJECT / name)
    add_tree(PROJECT / "docs")
    # Complete active runtime + engine + tests + scripts + reports (exclude Godot cache only).
    add_tree(PHASE_DIR, skip_dirs=(".godot",))
    # Source of the equipment table copied into runtime data.
    add_file(PROJECT / "03-godot" / "data" / "EquipmentInfo_En.json")
    # Audit reference documents (text only; zip archives excluded).
    add_tree(PROJECT / "review" / "full-project-audit", suffixes=(".md", ".sha256", ".proposed"))
    # This review folder (report, before/after, logs, probe JSON, differential after).
    add_tree(REVIEW_DIR, skip_dirs=(".godot",))

    return sorted(files.items())


def main() -> None:
    entries = collect_files()
    archive_paths = {rel for rel, _ in entries}

    # Completeness check for the active phase tree.
    expected_phase = sorted(
        p.relative_to(PROJECT).as_posix()
        for p in PHASE_DIR.rglob("*")
        if p.is_file() and ".godot" not in p.relative_to(PROJECT).parts
    )
    missing = [rel for rel in expected_phase if rel not in archive_paths]
    if missing:
        raise SystemExit("INCOMPLETE PACKAGE, missing files:\n" + "\n".join(missing))

    manifest_lines = []
    for rel, path in entries:
        manifest_lines.append(f"{sha256_file(path)}  {rel}")
    manifest_text = "\n".join(manifest_lines) + "\n"

    completeness = {
        "schema": "ninja-village/phase03.1/source-completeness/v1",
        "generatedAt": "2026-12-20",
        "phaseTree": "research/phase03-c81",
        "phaseTreeFilesExcludingGodotCache": len(expected_phase),
        "phaseTreeIncluded": len(expected_phase) - len(missing),
        "missingFromArchive": missing,
        "archiveFileCount": len(entries) + 2,
        "categoryCounts": {
            "engine": sum(1 for r in archive_paths if r.startswith("research/phase03-c81/engine/")),
            "tests": sum(1 for r in archive_paths if "/tests/" in r),
            "scripts": sum(1 for r in archive_paths if r.startswith("research/phase03-c81/scripts/")),
            "ghidraScripts": sum(1 for r in archive_paths if r.startswith("research/phase03-c81/scripts/ghidra/")),
            "reports": sum(1 for r in archive_paths if r.startswith("research/phase03-c81/reports/")),
            "logs": sum(1 for r in archive_paths if "/logs/" in r),
            "godotScripts": sum(1 for r in archive_paths if r.startswith("research/phase03-c81/godot/scripts/")),
            "docs": sum(1 for r in archive_paths if r.startswith("docs/")),
        },
        "complete": len(missing) == 0,
    }
    completeness_text = json.dumps(completeness, ensure_ascii=False, indent=2) + "\n"

    if ZIP_PATH.exists():
        ZIP_PATH.unlink()
    with zipfile.ZipFile(ZIP_PATH, "w", zipfile.ZIP_DEFLATED, compresslevel=6) as z:
        for rel, path in entries:
            z.write(path, rel)
        z.writestr("MANIFEST.sha256", manifest_text)
        z.writestr("SOURCE_COMPLETENESS.json", completeness_text)

    zip_sha = sha256_file(ZIP_PATH)
    SHA_PATH.write_text(f"{zip_sha}  {ZIP_NAME}\n", encoding="utf-8")

    # Verify byte-for-byte that every file in the zip matches its source (except generated files).
    with zipfile.ZipFile(ZIP_PATH) as z:
        bad = z.testzip()
        if bad is not None:
            raise SystemExit("ZIP CRC error at " + bad)
        names = set(z.namelist())
        if "MANIFEST.sha256" not in names or "SOURCE_COMPLETENESS.json" not in names:
            raise SystemExit("missing generated metadata in zip")
        for rel, path in entries:
            if rel not in names:
                raise SystemExit("missing in zip: " + rel)
            if sha256_bytes(z.read(rel)) != sha256_file(path):
                raise SystemExit("content mismatch in zip: " + rel)

    print(json.dumps({
        "zip": str(ZIP_PATH),
        "zipSha256": zip_sha,
        "zipSizeBytes": ZIP_PATH.stat().st_size,
        "archiveFiles": len(entries) + 2,
        "completeness": completeness,
    }, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
