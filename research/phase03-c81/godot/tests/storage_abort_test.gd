# Simulates abnormal test termination after writing save data. Run by
# scripts/run_runtime_tests.py with a sentinel user dir; it must never touch it.
# G13: the harness requires both the SIGKILL exit (-9 on Linux) and the checkpoint
# marker printed below, so a normal exit or an early crash fails the test.
# Run: godot --headless --path . res://tests/storage_abort_test.tscn
extends Node

const CHECKPOINT_MARKER := "STORAGE_ABORT_CHECKPOINT_REACHED"

func _ready() -> void:
	AppState.save_formation({"name": "abort-sentinel", "maxRounds": 10, "allies": [], "enemies": []})
	AppState.add_history({"id": "abort-sentinel"})
	AppState.set_mode("EXPERIMENTAL")
	var paths: Array = [AppState.formations_path(), AppState.history_path(), AppState.settings_path()]
	var all_written := true
	for path in paths:
		if not FileAccess.file_exists(path) or FileAccess.get_file_as_string(path).length() == 0:
			all_written = false
	if not all_written:
		print("storage_abort_test: write failed in " + AppState.storage_dir)
		get_tree().quit(7)
		return
	# Pre-termination checkpoint: writes are confirmed on disk and flushed before SIGKILL.
	print("storage_abort_test: wrote to " + AppState.storage_dir + " then terminating abruptly")
	print("%s dir=%s files=formations.json,history.json,settings.json" % [CHECKPOINT_MARKER, AppState.storage_dir])
	OS.kill(OS.get_process_id())
