# SENSITIVE_SCAN_REPORT — Quét dữ liệu nhạy cảm trước khi đóng gói

- Thời điểm: 2026-12-20
- Số file được quét nội dung: 937 (file text ≤3 MB trong tập đóng gói)
- Tập đóng gói đã loại: APK nhị phân, video, ảnh frame/evidence, cache `.godot`/`__pycache__`/`node_modules`, Ghidra DB/work, ZIP cũ, thư viện bên thứ ba, pseudo-C giải dịch, private capture.

## 1. Kết quả quét mẫu nhạy cảm

| Mẫu | Số file có khớp | Đánh giá |
|---|---:|---|
| `private_key` | 0 | Không phát hiện private key. |
| `aws_access_key` | 0 | Không phát hiện AWS key. |
| `github_token` | 0 | Không phát hiện GitHub token. |
| `openai_style_key` | 0 | Không phát hiện API key dạng sk-. |
| `generic_secret_assign` | 0 | Không phát hiện secret gán trực tiếp. |
| `password_assign` | 0 | Các khớp là tên skin game (ModifyPasswordWindowSkin) — không phải mật khẩu. |
| `email` | 5 | Không phát hiện email cá nhân (nếu có là placeholder/example). |
| `home_path` | 33 | Đường dẫn tuyệt đối chứa username `hieu` xuất hiện trong script/báo cáo — không phải secret; cần lưu ý khi public. |
| `private_ip` | 4 | IP LAN nội bộ (192.168.x) trong log/báo cáo — không phải credential; nên lọc nếu muốn ẩn mạng gia đình. |
| `public_ip` | 16 | IP server game/công khai trong báo cáo mạng — không phải credential nhưng gắn với nghiên cứu server. |
| `cookie_header` | 0 | Có thể có header Cookie/Set-Cookie trong bằng chứng mạng — đã loại private capture; kiểm tra thủ công nếu còn. |

## 2. Chi tiết file khớp (tối đa 10 mỗi mẫu)

### email
- `03-godot/data/StringResources_En.json` — `gfinder_gm02@outlook.com`
- `research/phase01/SKILL_REGISTRY.json` — `gfinder_gm02@outlook.com`
- `research/phase03-android/results/20261217-145829-842336/audio.txt` — `android.media.AudioManager@ab7d37corg.chromium.content.browser.AudioFocusDelegate`
- `review/full-project-audit/GITHUB_READINESS.md` — `gfinder_gm02@outlook.com`
- `review/full-project-audit/SENSITIVE_SCAN_REPORT.md` — `gfinder_gm02@outlook.com`

### home_path
- `research/collection/HERO_COLLECTION_DATA_COVERAGE_REPORT.md` — `/home/hieu`
- `research/phase03-c81/RESOURCE_INVENTORY.json` — `/home/hieu`
- `research/phase03-c81/logs/before.tap` — `/home/hieu`
- `research/phase03-c81/scripts/build_reports.py` — `/home/hieu`
- `research/phase03-c81/scripts/package.py` — `/home/hieu`
- `research/skill-effect-recovery-01/BATTLE_FORMULA_RECOVERY.md` — `/home/hieu`
- `research/skill-effect-recovery-01/BOND_SYSTEM_REPORT.md` — `/home/hieu`
- `research/skill-effect-recovery-01/CLIENT_SERVER_RESPONSIBILITY.md` — `/home/hieu`
- `research/skill-effect-recovery-01/RESOURCE_INVENTORY.json` — `/home/hieu`
- `research/skill-effect-recovery-01/SKILL_EFFECT_RECOVERY_REPORT.md` — `/home/hieu`
- … và 23 file khác

### private_ip
- `README.md` — `192.168.1.68`
- `research/phase03-android/test-game` — `10.53.27.8`
- `research/phase03-android/test_run.py` — `10.53.27.8`
- `review/full-project-audit/SENSITIVE_SCAN_REPORT.md` — `192.168.1.68`

### public_ip
- `research/collection/HERO_COLLECTION_DATA_COVERAGE_REPORT.md` — `47.75.231.164`
- `research/live-server/SERVER_STATUS_REPORT.md` — `8.216.131.160`
- `research/live-server/tools/capture.py` — `8.216.131.160`
- `research/phase03-c81/SKILL_DATABASE_C81.json` — `8.216.131.201`
- `research/phase03-c81/godot/data/SKILL_DATABASE_C81.json` — `8.216.131.201`
- `research/phase03.1/ANDROID_RUNTIME_REPORT.md` — `0.3.1.1`
- `research/phase03.1/android/AndroidManifest.xml` — `0.3.1.1`
- `research/skill-effect-recovery-01/SKILL_DATABASE_C81.json` — `8.216.131.201`
- `research/skill-effect-recovery-01/data/decoded_EN/config.json` — `112.124.0.158`
- `research/skill-effect-recovery-01/data/decoded_ID/config.json` — `112.124.0.158`
- … và 6 file khác

## 3. File/thư mục riêng tư đã loại khỏi archive

- `research/capture-dgktqf2b/inspection.private.json` (metadata phiên bắt private), `hwMagicConfig.json` (IP/config server).
- `research/capture-dgktqf2b/` toàn bộ thư mục.
- `research/live-server*/raw/`, `research/live-server*/evidence/` (network capture/raw response).
- `00-nguon/` (APK gốc + video), `01-boc-tach/`, `02-du-lieu/` (asset/code bóc từ APK bên thứ ba).
- `03-godot/build/` (APK build), `03-godot/egret/` (asset copy), `.godot/`, `__pycache__/`.
- `research/work/`, `research/collection/work/`, `research/gameplay-runtime/work/`, `research/gameplay-reference/work/`, `research/*/work/` (APK/Ghidra DB/thư viện/video).
- `research/decompiled/` và `evidence/pseudo_c` (pseudo-C giải dịch bên thứ ba).
- Các file ZIP review/APK cũ, file `.apk`, video `.mp4`, ảnh evidence, `.so`, `.dex`.

## 4. Kết luận

- **Không tìm thấy private key, API key, token, keystore, chứng chỉ, mật khẩu thật** trong tập đóng gói.
- Còn **đường dẫn tuyệt đối chứa username** và **IP LAN/công khai** trong báo cáo/log — không phải credential nhưng nên rà lại khi public repo; không tự sửa để giữ nguyên bằng chứng gốc.
- Không có dữ liệu cá nhân (cookies, tài khoản, email cá nhân, danh bạ) trong tập đóng gói.
