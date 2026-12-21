"""Read-only snapshot and termination checks for isolated storage tests."""
import hashlib
import platform
from pathlib import Path

ABORT_CHECKPOINT_MARKER = "STORAGE_ABORT_CHECKPOINT_REACHED"


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def snapshot(base: Path, recursive: bool = False, *, player_profile: bool = False) -> dict[str, str]:
    out: dict[str, str] = {}
    if not base.exists():
        return out
    paths = base.rglob("*") if recursive else base.iterdir()
    for p in sorted(paths):
        # A parallel Godot launch may create or remove this empty editor lock.
        # Do not ignore it in the sentinel, or skip backups and pending saves.
        if player_profile and p == base / ".recovery_mode_lock":
            continue
        if p.is_file():
            out[p.relative_to(base).as_posix()] = sha256_file(p)
    return out


def validate_termination(returncode: int, log_text: str, spec: dict, system_name: str | None = None) -> dict:
    """Validate a step's actual termination against an explicit expectation (G13).

    A normal step must exit 0. An abnormal-termination step must match the expected
    signal (strict SIGKILL check on Linux) and print the pre-termination checkpoint
    marker. Clean exits, unexpected crashes and missing checkpoints all fail.
    """
    if "SCRIPT ERROR:" in log_text or "Parse Error:" in log_text:
        return {"ok": False, "reason": "Godot reported a script error"}
    system_name = system_name or platform.system()
    if spec.get("expectZero", True):
        if returncode == 0:
            return {"ok": True, "reason": "expected clean exit 0"}
        return {"ok": False, "reason": f"expected exit 0, got {returncode}"}
    if returncode == 0:
        return {"ok": False, "reason": "expected abnormal termination, got clean exit 0"}
    expected_signal = spec.get("expectedSignal")
    if expected_signal is not None:
        if system_name == "Linux":
            wanted = -int(expected_signal)
            if returncode != wanted:
                return {"ok": False, "reason": f"expected signal {wanted} (signal {int(expected_signal)}), got exit {returncode}"}
        elif returncode <= 0:
            return {"ok": False, "reason": f"expected abnormal crash exit, got exit {returncode} on {system_name}"}
    marker = spec.get("checkpointMarker")
    if marker and marker not in (log_text or ""):
        return {"ok": False, "reason": f"pre-termination checkpoint marker missing: {marker}"}
    return {"ok": True, "reason": "expected abnormal termination and checkpoint marker observed"}
