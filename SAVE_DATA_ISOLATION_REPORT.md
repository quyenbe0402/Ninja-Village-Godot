# BÁO CÁO G9 — CÔ LẬP DỮ LIỆU LƯU TRỮ KHI CHẠY TEST

Ngày: 2026-12-20 · Nhánh: `fix/gpt-review-runtime-fixes` · Phạm vi: `research/phase03-c81/godot/`

## 1. Nguyên nhân lỗi (đã xác định trong mã nguồn)

GPT tái hiện được: một hồ sơ người chơi có sẵn 1 formation, 1 bản ghi history và mode `EXPERIMENTAL` bị sửa thành 0 formation, 0 history, `STRICT`, nhưng test vẫn báo `PASSED`.

Nguyên nhân trực tiếp trong baseline `b689c91`:

| Vị trí | Hành vi phá dữ liệu |
|---|---|
| `godot/scripts/app_state.gd` | Mọi đường dẫn lưu cố định `user://formations.json`, `user://history.json`, `user://settings.json`; không có chế độ test. |
| `godot/tests/ui_smoke.gd` | Gọi `AppState.set_mode("EXPERIMENTAL")`, `_save_formation()`, `_start_battle()` (ghi history) rồi cuối test gọi `clear_history()` và `formations = []; save_formations()` — xoá sạch hồ sơ thật. |
| `godot/tests/runtime_probe.gd` | `_probe_g7_saved_formation()` backup rồi ghi đè/khôi phục trực tiếp `user://formations.json`; nếu test bị dừng giữa chừng thì file thật bị thay bằng dữ liệu probe. |
| `godot/tests/engine_tests.gd` | Ghi/xoá `user://formations_test.json` trong thư mục người dùng thật. |
| `godot/tools/diff_runner.gd` | Mặc định ghi `user://godot_results.jsonl`. |

Không thể chỉ dựa vào backup/restore: nếu tiến trình test bị kill giữa ghi/khôi phục, dữ liệu người chơi vẫn bị hỏng hoặc mất.

## 2. Thiết kế đã triển khai

- `AppState` có `storage_dir`, mặc định `user://` cho game thật.
- Tự nhận diện ngữ cảnh test (`NINJA_VILLAGE_TEST_STORAGE=1`, `--test-save-dir=...`, hoặc tham số/đường dẫn chứa `res://tests/`, `/tests/`, `tests/`). Khi là test:
  - Tạo thư mục riêng dưới thư mục tạm của hệ điều hành:
    `/tmp/ninja-village-test-storage/<pid>-<ticks>/`.
  - Mọi file lưu trữ đi qua `storage_file_path()` / `formations_path()` / `history_path()` / `settings_path()`.
  - Không đọc, không ghi, không xoá `user://` của người chơi.
- Hỗ trợ `NINJA_VILLAGE_USER_DIR` cho harness kiểm thử sentinel (chỉ dùng ngoài chế độ test); mặc định vẫn là `user://`.
- `cleanup_test_storage()` chỉ xoá thư mục tạm do chính tiến trình test tạo (kiểm tra tiền tố thư mục tạm + `ninja-village-test-storage`), không bao giờ chạm `user://`.
- Dù test kết thúc bất thường, dữ liệu test chỉ nằm ở thư mục tạm; file người chơi không bị thay đổi.
- Danh sách file cần bảo vệ: `PROTECTED_FILES = ["formations.json", "history.json", "settings.json"]`. Mọi file lưu trữ tương lai phải dùng `storage_file_path()` và thêm vào danh sách này.
- Đã sửa các test/tool:
  - `ui_smoke.gd`: bỏ toàn bộ khối xoá dữ liệu; thêm kiểm tra đang chạy trên storage cô lập.
  - `runtime_probe.gd`: bỏ backup/restore `user://`; G7 chỉ round-trip trong storage cô lập; thêm probe G9/G10/G11.
  - `engine_tests.gd`: file tạm chuyển sang thư mục tạm riêng.
  - `diff_runner.gd`: mặc định ghi vào thư mục tạm.

## 3. Kiểm thử hồi quy và dữ liệu sentinel

Harness: `research/phase03-c81/scripts/run_runtime_tests.py`.

Harness tạo một hồ sơ sentinel riêng gồm đúng 3 file byte-for-byte:
- `formations.json`: 1 formation đã lưu.
- `history.json`: 1 bản ghi trận.
- `settings.json`: mode `EXPERIMENTAL`.

Sau đó chạy **toàn bộ** bộ test với `NINJA_VILLAGE_USER_DIR=<sentinel>`:
JS tests, GDScript engine tests, AppState tests, UI smoke, runtime probe, equipment validation, differential, và một test kết thúc bất thường (`storage_abort_test.gd` gọi `OS.kill` sau khi ghi formation/history/settings).

Bằng chứng: `review/phase03-2-runtime-corrections/SAVE_DATA_ISOLATION_CHECK.json`
- `sentinelPreservedByteForByte: true` (SHA-256 của cả 3 file trước = sau).
- `realPlayerFilesPreservedByteForByte: true` — 3 file người chơi thật trong `~/.local/share/godot/app_userdata/Ninja Village BattleLab/` giữ nguyên SHA-256 trước/sau toàn bộ các bộ test.
- `storage_abort_test` kết thúc bằng tín hiệu kill (exit `-9`), sentinel và file thật vẫn giữ nguyên byte-for-byte.
- `godot/tests/app_state_tests.gd` (194 check, 0 lỗi) kiểm tra trực tiếp: `testStorage == true`, đường dẫn nằm ngoài `user://`, đường dẫn file lưu trữ dùng thư mục cô lập, ghi sentinel chỉ vào thư mục tạm, file thật giữ nguyên.

## 4. Kết quả chạy

Lệnh: `python3 research/phase03-c81/scripts/run_runtime_tests.py`
- JS tests: PASS (exit 0).
- GDScript engine tests: 200 check, 0 lỗi.
- AppState tests: 194 check, 0 lỗi.
- UI smoke: PASSED (có kiểm tra storage cô lập).
- Runtime probe: PASS (G2–G7, G9–G11 resolved).
- Equipment effect validation: PASS (71/71 kỹ năng).
- Differential: 1200/1200 khớp, 26/26 type, 498/498 skill.
- Sentinel và file người chơi thật: giữ nguyên byte-for-byte.
- `run_runtime_tests: PASSED`.

Logs: `review/phase03-2-runtime-corrections/logs/`.

## 5. Giới hạn còn lại

- Tiến trình bị kill bất thường có thể để lại thư mục rỗng/thư mục test trong `/tmp/ninja-village-test-storage/`; dữ liệu người chơi không bị ảnh hưởng. Việc dọn thư mục tạm cũ chưa tự động.
- Việc nhận diện test dựa trên tham số dòng lệnh/đường dẫn test; nếu sau này thêm một test không nằm trong `res://tests/` thì phải đặt `NINJA_VILLAGE_TEST_STORAGE=1` hoặc dùng `--test-save-dir=`.
- Chưa kiểm tra trên Windows/macOS; đường dẫn thư mục tạm dùng `OS.get_temp_dir()` nên dự kiến hoạt động đa nền tảng.
