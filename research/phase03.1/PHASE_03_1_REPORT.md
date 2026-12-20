# Phase 03.1 · Battle Core Hardening

Ngày 17/12/2026. Đề nghị reviewer kiểm định Task 01–05. Task 06 còn chờ chạy APK mới trên Android. Giữ nguyên [dấu vết bản được duyệt có điều kiện](evidence/phase03-reference.sha256), không thay đổi Phase 03 hoặc dự án Godot.

| Hạng mục | Kết quả |
|---|---|
| 01 [Khóa theo cấp](SKILL_UNLOCK_FIX_REPORT.md) | Đã tái hiện và sửa. 211 mẫu × 4 cấp, gồm 199 mẫu có kỹ năng. API từ chối ép chiêu khóa và chiêu chưa rõ cấp. 50116 không rút RNG ở cấp 1 và 29. |
| 02 [Nhóm hiệu ứng](SKILL_EFFECT_GROUPS.md) | Đã phân loại 323 dòng cũ. Thêm 238 cặp có mô tả phù hợp. Strict 22 → 260 trên 346. Experimental 1. Còn 85 chưa hỗ trợ. |
| 03 [Nguồn từng thuộc tính](SKILL_IMPLEMENTATION_COVERAGE.json) | Có provenance cho cả 261 định nghĩa, giữ nguyên 23 luật cũ. Mỗi dòng chưa hỗ trợ có lý do. Chi tiết tại [đặc tả](MASTER_GAME_SPEC.md). |
| 04 [Biên chiến đấu](BATTLE_EDGE_CASES_REPORT.md) | Đủ 12 nhóm yêu cầu, gồm 14 đấu 14, trùng nhân vật, chuỗi RNG, nhiều lần hồi sinh và bảo vệ miền số nguyên. |
| 05 [TypeScript 5.8.3](evidence/tsc.log) | Strict đạt. [42 ca lõi](evidence/core-tests.log), [4 ca giao diện](evidence/app-tests.log) gồm 3 ca cũ, [4 ca gói](evidence/verify.log) và [273 ca bổ sung](evidence/hardening.log) đều đạt. Tổng 323 ca tự động. |
| 06 [Android](ANDROID_RUNTIME_REPORT.md) | ADB khả dụng. [APK](BattleLab-Phase03.1-debug.apk) và [SHA-256](BattleLab-Phase03.1-debug.apk.sha256) đã tạo. Chưa xác nhận runtime bản mới. |

## Tái lập kết quả

- [Seed 106](evidence/generated.json) vẫn khớp từng byte với Phase 03. SHA-256 của JSON thụt dòng và ký tự xuống dòng cuối là `1add6c400faf726f88c834b878e35b35897e7e9275c0073517029dec54d18475`. Đội mẫu đã ở cấp 30 và 12 kỹ năng của đội đã có luật từ trước.
- [Chín seed](evidence/seed-checks.json) và trận 14 đấu 14 seed 431 khớp toàn bộ JSON giữa Node và [Chromium ngoại tuyến](evidence/browser.log). Mã băm ở hai tệp này dùng JSON gọn. [627 tick](evidence/texture-check.json) trên 37 trang của 17 clip đối chiếu bằng byte RGBA. Không tính FPS của trình duyệt thành FPS điện thoại.
- Strict là tập luật remake đang trình duyệt. Các tỷ lệ mô tả gốc và ranh giới suy diễn đã được tách trong danh mục. Chưa có bằng chứng máy chủ về mọi thời điểm, cơ số và cách cộng dồn. Các cảnh báo về nội tại thú 9 vẫn được giữ.

## Kiểm định độc lập

Chạy tại thư mục đã giải nén. Dùng Node 24.22.3, TypeScript 5.8.3 trên PATH, Python 3 với Pillow và jsonschema. Kiểm tra SHA-256 của ZIP từ thư mục chứa ZIP trước khi giải nén. Các lệnh dưới đây không cài APK.

```sh
sha256sum -c MANIFEST.sha256 --quiet
sha256sum -c BattleLab-Phase03.1-debug.apk.sha256
(cd android-test && sha256sum -c BattleCheck.apk.sha256)
tsc --noEmit --strict --target ES2022 --module nodenext --allowImportingTsExtensions src/*.ts
node tests/core.mjs
node tests/app.mjs
node tests/hardening.mjs
python3 -B tests/verify.py
node tools/run.mjs example.json | cmp - evidence/generated.json
node tools/build.mjs
node tools/audit.mjs
sha256sum -c MANIFEST.sha256 --quiet
```

Để kiểm tra trình duyệt thật trên bản sao, dùng Playwright 1.66.0 cùng Chromium headless shell và chạy `node tests/browser.mjs`. Biến PLAYWRIGHT_MODULE nhận đường dẫn thư mục module nếu cài bên ngoài. Lệnh tạo lại ảnh trong evidence. Dựng APK bằng `bash tools/android.sh`, sau đó `bash android-test/build.sh` với JDK, Android SDK 36, build-tools 36.1.0 và zip. Dựng lại thay đổi mã băm và có thể đổi chứng thư ở máy khác. Không đóng gói khóa ký. tools/import_a.py và tools/check_pages.py chỉ dành cho workspace chứa dữ liệu A và Phase 02. Chạy `python3 -B tools/package.py` để tạo gói mới và tự kiểm tra sau giải nén.
