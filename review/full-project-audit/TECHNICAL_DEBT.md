# TECHNICAL_DEBT — Nợ kỹ thuật

## 1. Nợ cao (ưu tiên trước khi mở repo công khai)

| # | Nợ | Ảnh hưởng | Đề xuất |
|---|---|---|---|
| T1 | **Không có Git repository** (`.git` không tồn tại ở dự án hoặc thư mục cha) | Không có lịch sử commit, khó review/diff/rollback | Khởi tạo repo mới sau khi áp dụng `.gitignore` đề xuất; commit đầu tiên từ trạng thái audit này |
| T2 | **Kích thước repo thô 4,5 GB / 15.690 file** | GitHub giới hạn 100 MB/file, khuyến nghị repo < 1–5 GB; nhiều video/APK/Ghidra DB/cache | Chỉ commit source/docs/data đã lọc; dùng `.gitignore`; archive release riêng |
| T3 | **Tài liệu trùng lặp/không nhất quán** | `README.md` mô tả remake 03-godot; BattleLab hiện tại nằm ở `research/phase03-c81`; nhiều báo cáo cùng chủ đề qua các phase | Thêm README gốc mục "Current implementation" trỏ về gói audit + phase03-c81 |
| T4 | **Không có quản lý phụ thuộc** (không `package.json`, `requirements.txt`, `pyproject.toml`) | Không pin phiên bản Node/Python/Godot; script dùng Pillow/jsonschema/ffmpeg/adb | Tạo `package.json` tối thiểu (type module, test script) và `requirements-audit.txt`; ghi phiên bản Godot |
| T5 | **Bản sao dữ liệu trùng** `godot/data/*` ↔ `research/phase03-c81/*.json`; catalog phase03 và phase03.1 giống nhau 1.15 MB | Sửa một bên dễ lệch; tăng kích thước | Chọn một nguồn chuẩn (phase03-c81), thêm script sync/checksum hoặc symlink; giữ bản sao chỉ khi cần archive Godot |
| T6 | **Dữ liệu nhạy cảm/riêng tư cần loại khỏi repo** | `research/capture-dgktqf2b/inspection.private.json` (metadata phiên bắt private), IP server trong `hwMagicConfig.json`/báo cáo mạng, tên máy/tài khoản trong log (vd. `/home/hieu`, `hieu-HP-...`), APK binary, keystore/cert nếu có | Không commit; đã loại khỏi archive; rà lại trước khi push |

## 2. Nợ trung bình

| # | Nợ | Chi tiết |
|---|---|---|
| T7 | **Nhiều thế hệ engine song song** | Phase 03 TypeScript, Recovery 01/02 JS, phase03-c81 JS + GDScript. Chỉ giữ phase03-c81 làm active; còn lại archive rõ ràng (đã ghi trong docs) |
| T8 | **Code chết/prototype** | `research/phase04` (2 file), nhiều script one-off trong `research/tools`, `research/phase0x/tools`, bản `phase03-android` (APK/asset), `research/collection` scripts không nối runtime |
| T9 | **Bằng chứng nặng** | `research/phase01..03.1/*-review.zip` (40–138 MB), video/APK/ffmpeg output, ảnh chụp từng bước (`evidence/**/*.png`), Ghidra DB 400+ MB |
| T10 | **Tên file/thư mục tiếng Việt + khoảng trắng** (`Dự án`, `Bản tải về`, `02-du-lieu`) | Dễ lỗi shell/CI trên Linux/macOS; script dùng đường dẫn tuyệt đối `/home/hieu/...` |
| T11 | **Đường dẫn tuyệt đối hard-code** trong script/báo cáo | Không portable; cần thay bằng biến môi trường/tương đối |
| T12 | **Test cũ không chạy lại tự động** | phase01/02/03 cần ffmpeg/adb/APK; chưa có CI script tổng |
| T13 | **Không có CI/lint/typecheck** | Không có workflow, eslint/ruff/gdformat; GDScript chỉ test headless thủ công |
| T14 | **Log/dẫn chứng lớn trong gói** | `logs/js_differential_results.jsonl` 22 MB; nên nén hoặc chỉ giữ summary |

## 3. Nợ thấp / vệ sinh

- Nhiều `__pycache__`, `.pyc`, `.godot/` cache, `.uid` sinh tự động (không nên commit `.godot/`, `__pycache__/`).
- Tên thư mục không đồng nhất: `phase03.1` vs `phase03-c81`, `skill-effect-recovery-02` chứa cả 02.1/02.2.
- Một số báo cáo ghi "69/69", "80/80", "86/86" ở các mốc khác nhau; cần đọc theo ngữ cảnh phase (hiện tại 88 test phase03-c81; 86 test recovery 02.2).
- Không có bản dịch tài liệu kiến trúc sang tiếng Anh (GPT review có thể đọc tiếng Việt + code).
- `README.md` có ghi chú pháp lý fan game phi thương mại; cần giữ khi public (không phát hành APK/OBB gốc).

## 4. Ước lượng repository đề xuất

- Nguồn + dữ liệu + tài liệu đã lọc (xem gói `NinjaVillage-FULL-SOURCE-REVIEW.zip`): xem kích thước thực tế trong `GITHUB_READINESS.md` / `FINAL_REPORT.md`.
- Không đưa vào Git: `00-nguon/` (499 MB APK + video), `01-boc-tach/` (73 MB), `02-du-lieu/` (73 MB, sinh lại từ APK), `03-godot/build/` (68 MB APK), `03-godot/egret/` (16 MB asset copy), `03-godot/.godot`, các ZIP review/APK/video/evidence/work 3,7 GB trong `research/`.
- Có thể đưa vào Git: source code, data JSON cần thiết, fixtures, docs, tests, manifests, scripts nhỏ.
