#!/usr/bin/env python3
"""Negative regression tests for the G13 abort-termination validator.

Run: python3 test_abort_validation.py
"""
import tempfile
import unittest
from pathlib import Path

from run_runtime_tests import ABORT_CHECKPOINT_MARKER, snapshot, validate_termination

ABORT_SPEC = {
    "expectZero": False,
    "expectedSignal": 9,
    "checkpointMarker": ABORT_CHECKPOINT_MARKER,
}
GOOD_LOG = f"storage_abort_test: wrote files\n{ABORT_CHECKPOINT_MARKER} dir=/tmp/x\n"


class ProfileSnapshotTests(unittest.TestCase):
    def test_ignore_only_the_runtime_lock_in_player_profile(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            for name in ("history.json", "history.json.pending", "history.json.corrupt", ".other"):
                (root / name).write_bytes(b"original")
            before = snapshot(root, player_profile=True)
            self.assertEqual(len(before), 4)
            (root / ".recovery_mode_lock").touch()
            self.assertEqual(snapshot(root, player_profile=True), before)
            self.assertIn(".recovery_mode_lock", snapshot(root, recursive=True))
            (root / "history.json").write_bytes(b"changed")
            self.assertNotEqual(snapshot(root, player_profile=True), before)


class AbortTerminationValidationTests(unittest.TestCase):
    def test_script_error_even_with_clean_exit_or_checkpoint(self):
        log = "SCRIPT ERROR: Invalid call" + GOOD_LOG
        self.assertFalse(validate_termination(0, log, {}, "Linux")["ok"])
        self.assertFalse(validate_termination(-9, log, ABORT_SPEC, "Linux")["ok"])

    def test_accepts_sigkill_with_checkpoint(self):
        result = validate_termination(-9, GOOD_LOG, ABORT_SPEC, "Linux")
        self.assertTrue(result["ok"], result)

    def test_rejects_clean_exit_zero(self):
        result = validate_termination(0, GOOD_LOG, ABORT_SPEC, "Linux")
        self.assertFalse(result["ok"])
        self.assertIn("clean exit", result["reason"])

    def test_rejects_unexpected_crash_exit_one(self):
        result = validate_termination(1, GOOD_LOG, ABORT_SPEC, "Linux")
        self.assertFalse(result["ok"])
        self.assertIn("expected signal -9", result["reason"])

    def test_rejects_other_signal(self):
        result = validate_termination(-15, GOOD_LOG, ABORT_SPEC, "Linux")
        self.assertFalse(result["ok"])

    def test_rejects_sigkill_without_checkpoint(self):
        result = validate_termination(-9, "storage_abort_test: starting\n", ABORT_SPEC, "Linux")
        self.assertFalse(result["ok"])
        self.assertIn("checkpoint marker missing", result["reason"])

    def test_rejects_compile_error_crash(self):
        log = "SCRIPT ERROR: Parse Error\n" + ABORT_CHECKPOINT_MARKER
        result = validate_termination(1, log, ABORT_SPEC, "Linux")
        self.assertFalse(result["ok"])

    def test_normal_step_requires_exit_zero(self):
        self.assertTrue(validate_termination(0, "", {"expectZero": True}, "Linux")["ok"])
        self.assertFalse(validate_termination(-9, "", {"expectZero": True}, "Linux")["ok"])
        self.assertFalse(validate_termination(1, "", {"expectZero": True}, "Linux")["ok"])


if __name__ == "__main__":
    unittest.main(verbosity=2)
