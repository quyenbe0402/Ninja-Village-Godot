#!/usr/bin/env python3
"""Run all runtime test suites with sentinel save-data protection (G9).

Creates an isolated sentinel user profile (1 saved formation, 1 history record,
EXPERIMENTAL mode), runs every suite with NINJA_VILLAGE_USER_DIR pointing at it,
and verifies byte-for-byte that the sentinel profile and the real player files are
unchanged. Also runs an abrupt-termination test to prove leftover temp storage can
never touch player data.
"""
import argparse
import hashlib
import json
import os
import platform
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

SCRIPT = Path(__file__).resolve()
PHASE = SCRIPT.parents[1]
PROJECT = SCRIPT.parents[3]
GODOT_DIR = PHASE / "godot"
REVIEW_DIR = PROJECT / "review" / "phase03-2-runtime-corrections"
DEFAULT_GODOT = "/home/hieu/tools/Godot_v4.8-stable_linux.x86_64"


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def snapshot(base: Path, recursive: bool = False) -> dict[str, str]:
    out: dict[str, str] = {}
    if not base.exists():
        return out
    paths = base.rglob("*") if recursive else base.iterdir()
    for p in sorted(paths):
        if p.is_file():
            out[p.relative_to(base).as_posix()] = sha256_file(p)
    return out


def real_user_dir() -> Path:
    name = "Ninja Village BattleLab"
    project = (GODOT_DIR / "project.godot").read_text(encoding="utf-8")
    for line in project.splitlines():
        if line.strip().startswith("config/name="):
            name = line.split("=", 1)[1].strip().strip('"')
            break
    system = platform.system()
    if system == "Linux":
        base = Path(os.environ.get("XDG_DATA_HOME", Path.home() / ".local/share")) / "godot" / "app_userdata"
    elif system == "Darwin":
        base = Path.home() / "Library/Application Support/Godot/app_userdata"
    else:
        base = Path(os.environ.get("APPDATA", Path.home())) / "Godot/app_userdata"
    return base / name


def make_sentinel() -> Path:
    d = Path(tempfile.mkdtemp(prefix="ninja-village-sentinel-"))
    formations = {
        "schema": "ninja-village/phase03/formations/v1",
        "formations": [{
            "name": "sentinel-existing-player-formation",
            "maxRounds": 10,
            "allies": [{"instanceId": "allies_1", "heroId": "10100", "rootHeroId": "10100", "stageIndex": 0, "level": 10, "equipment": []}],
            "enemies": [{"instanceId": "enemies_1", "heroId": "10101", "rootHeroId": "10101", "stageIndex": 0, "level": 10, "equipment": []}],
        }],
    }
    history = {
        "schema": "ninja-village/phase03/history/v1",
        "records": [{"id": "sentinel-existing-battle", "outcome": "max_rounds"}],
    }
    settings = {"mode": "EXPERIMENTAL", "type13Model": "B", "playbackSpeed": 1}
    (d / "formations.json").write_text(json.dumps(formations, indent=2), encoding="utf-8")
    (d / "history.json").write_text(json.dumps(history, indent=2), encoding="utf-8")
    (d / "settings.json").write_text(json.dumps(settings, indent=2), encoding="utf-8")
    return d


def run_step(name: str, cmd, cwd: Path, env: dict, log_dir: Path, expect_zero: bool = True) -> dict:
    log_path = log_dir / f"{name}.log"
    with log_path.open("w", encoding="utf-8") as log:
        proc = subprocess.run(cmd, cwd=str(cwd), env=env, stdout=log, stderr=subprocess.STDOUT, timeout=600)
    ok = (proc.returncode == 0) if expect_zero else True
    print(f"[{'PASS' if ok else 'FAIL'}] {name} (exit={proc.returncode}) -> {log_path}")
    return {"name": name, "exitCode": proc.returncode, "expectedZero": expect_zero, "ok": ok, "log": str(log_path)}


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--godot", default=os.environ.get("GODOT", DEFAULT_GODOT))
    ap.add_argument("--skip-differential", action="store_true")
    args = ap.parse_args()
    godot = args.godot
    if not Path(godot).exists():
        print(f"Godot binary not found: {godot}", file=sys.stderr)
        return 2
    log_dir = REVIEW_DIR / "logs"
    log_dir.mkdir(parents=True, exist_ok=True)
    real_dir = real_user_dir()
    real_before = snapshot(real_dir)
    sentinel = make_sentinel()
    sentinel_before = snapshot(sentinel, recursive=True)
    env = os.environ.copy()
    env["NINJA_VILLAGE_USER_DIR"] = str(sentinel)
    env.pop("NINJA_VILLAGE_TEST_STORAGE", None)
    env.pop("NINJA_VILLAGE_TEST_SAVE_DIR", None)
    steps = []
    try:
        steps.append(run_step("js_tests", ["bash", "-lc", "node --test tests/*.test.mjs"], PHASE, env, log_dir))
        steps.append(run_step("gd_engine_tests", [godot, "--headless", "--path", str(GODOT_DIR), "--script", "tests/engine_tests.gd"], PROJECT, env, log_dir))
        steps.append(run_step("app_state_tests", [godot, "--headless", "--path", str(GODOT_DIR), "res://tests/app_state_tests.tscn"], PROJECT, env, log_dir))
        steps.append(run_step("ui_smoke", [godot, "--headless", "--path", str(GODOT_DIR), "res://tests/ui_smoke.tscn"], PROJECT, env, log_dir))
        steps.append(run_step("runtime_probe", [godot, "--headless", "--path", str(GODOT_DIR), "res://tests/runtime_probe.tscn"], PROJECT, env, log_dir))
        equip_out = log_dir / "EQUIPMENT_EFFECT_RESULTS.json"
        steps.append(run_step("equipment_effect_validation", [godot, "--headless", "--path", str(GODOT_DIR), "--script", "tests/equipment_effect_validation.gd", "--", f"--out={equip_out}"], PROJECT, env, log_dir))
        steps.append(run_step("storage_abort_test", [godot, "--headless", "--path", str(GODOT_DIR), "res://tests/storage_abort_test.tscn"], PROJECT, env, log_dir, expect_zero=False))
        if not args.skip_differential:
            diff_out = Path(tempfile.mkstemp(prefix="nv-godot-diff-", suffix=".jsonl")[1])
            steps.append(run_step("differential_godot", [godot, "--headless", "--path", str(GODOT_DIR), "--script", "tools/diff_runner.gd", "--", "--in", "res://fixtures/scenarios.json", "--out", str(diff_out)], PROJECT, env, log_dir))
            steps.append(run_step("differential_compare", ["node", "scripts/compare_differential.mjs", str(diff_out), "DIFFERENTIAL_TEST_RESULTS.json"], PHASE, env, log_dir))
            after_diff = PHASE / "DIFFERENTIAL_TEST_RESULTS.json"
            if after_diff.exists():
                shutil.copyfile(after_diff, REVIEW_DIR / "DIFFERENTIAL_TEST_RESULTS.after.json")
            try:
                diff_out.unlink()
            except OSError:
                pass
    finally:
        sentinel_after = snapshot(sentinel, recursive=True)
        real_after = snapshot(real_dir)
        sentinel_preserved = sentinel_before == sentinel_after
        real_preserved = real_before == real_after
        summary = {
            "schema": "ninja-village/phase03-2/save-data-isolation-check/v1",
            "sentinelDir": str(sentinel),
            "sentinelFiles": sentinel_before,
            "sentinelPreservedByteForByte": sentinel_preserved,
            "realUserDataDir": str(real_dir),
            "realPlayerFilesBefore": real_before,
            "realPlayerFilesAfter": real_after,
            "realPlayerFilesPreservedByteForByte": real_preserved,
            "steps": steps,
        }
        (REVIEW_DIR / "SAVE_DATA_ISOLATION_CHECK.json").write_text(json.dumps(summary, indent=2) + "\n", encoding="utf-8")
        print(f"[{'PASS' if sentinel_preserved else 'FAIL'}] sentinel player profile byte-for-byte preserved")
        print(f"[{'PASS' if real_preserved else 'FAIL'}] real player files byte-for-byte preserved")
        shutil.rmtree(sentinel, ignore_errors=True)
    ok = all(s["ok"] for s in steps) and sentinel_preserved and real_preserved
    print("run_runtime_tests:", "PASSED" if ok else "FAILED")
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
