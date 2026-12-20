# Simulates abnormal test termination after writing save data. Run by
# scripts/run_runtime_tests.py with a sentinel user dir; it must never touch it.
# Run: godot --headless --path . res://tests/storage_abort_test.tscn
extends Node

func _ready() -> void:
	AppState.save_formation({"name": "abort-sentinel", "maxRounds": 10, "allies": [], "enemies": []})
	AppState.add_history({"id": "abort-sentinel"})
	AppState.set_mode("EXPERIMENTAL")
	print("storage_abort_test: wrote to " + AppState.storage_dir + " then terminating abruptly")
	OS.kill(OS.get_process_id())
