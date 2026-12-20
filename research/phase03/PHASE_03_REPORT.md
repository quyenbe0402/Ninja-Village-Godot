# Phase 03 · Hồ sơ GPT Chief Reviewer

**Đề nghị kiểm định Battle Core. Task 10 chưa đạt kiểm chứng runtime Android.** Giữ nguyên các phase đã duyệt và project Godot cũ. [SHA-256 nguồn A](evidence/source.sha256) trùng mã đã ghi nhận. Không chạy APK gốc, cài ứng dụng lên điện thoại hoặc kết nối server game.

[Mở ứng dụng sau khi giải nén](app/index.html) · [APK debug](BattleLab-Phase03-debug.apk) · [SHA-256 APK](BattleLab-Phase03-debug.apk.sha256) · [Video Linux](evidence/preview.mp4) · [Trận sinh mới](evidence/generated.json)

|Task|Kết quả|
|---|---|
|01 [Kiến trúc](BATTLE_CORE_ARCHITECTURE.md)|14 thành phần, một bộ luật TypeScript dùng chung.|
|02 [Tích hợp A](evidence/provenance.json)|211 ninja và 94 hàng trang bị, kỹ năng, magic, duyên, thú, XP, thuộc tính, công trình. Schema và kiểm tra nguồn.|
|03 [Chỉ số](STAT_CALCULATOR_REPORT.md)|Tách cơ số UI với đầu vào thực, giữ hai vị trí floor. Giới hạn trang bị cấp 1.|
|04 [Điều phối](src/core.ts)|Sinh log mới, thứ tự cấu hình, xử lý loại, hồi sinh và điều kiện dừng.|
|05 [Khắc hệ](ELEMENT_SYSTEM_REPORT.md)|Đủ vòng 5 hệ, Super, Kage và nhãn trường hợp chưa rõ.|
|06 [Kỹ năng](SKILL_ENGINE_REPORT.md)|[22 strict, 1 experimental và 323 unsupported](SKILL_IMPLEMENTATION_COVERAGE.json). Mỗi định nghĩa có ca riêng.|
|07 [Vĩ thú](BEAST_SYSTEM_REPORT.md)|8 active, 5 passive. Altar mặc định tắt.|
|08 [RNG](RNG_SPEC.md)|Seed hoặc script, ghi số rút, kiểm 0% và 100%.|
|09 [Ứng dụng](BATTLE_INTEGRATION_REPORT.md)|Đội, cấp, hệ, trang bị, seed, chế độ, skip, restart và log trong ứng dụng. Đã chạy engine và adapter với môi trường test.|
|10 [Android](ANDROID_RUNTIME_REPORT.md)|Đã build và ký v2/v3, không có quyền Internet. Thiếu thiết bị, emulator và ADB khả dụng. Chưa đo FPS hoặc RAM trên Android.|
|[Đặc tả](MASTER_GAME_SPEC.md)|[Giới hạn còn lại](UNKNOWN_MECHANICS_UPDATED.md) và phân loại chứng cứ.|

## Kết quả kiểm tra

- [42 kiểm thử lõi](evidence/core-tests.log) gồm 23 định nghĩa, 180 cấu hình sinh từ seed, điều kiện biên và đối chiếu giữa TypeScript trong Node với bundle JavaScript.
- [3 kiểm thử tương tác mô phỏng](evidence/app-tests.log) trên adapter web. [4 kiểm thử gói](evidence/verify.log) kiểm nội dung APK, dữ liệu, schema và texture. [627 tick khớp](evidence/texture-check.json) với Phase 02.
- [GJS](evidence/render.log) và Node sinh log giống nhau từ [seed 106](example.json). Bên thủ thắng sau 5 vòng, Tsunade #102 còn 532. Video là bản vẽ sân đấu của GJS/Cairo, không phải quay thiết bị. Chưa chạy trình duyệt thật, WebView hoặc Godot.
- Dùng Node 24.22.3 và stripTypeScriptTypes sẵn có. Môi trường không có tsc nên chưa kiểm kiểu tĩnh. Mã trình duyệt đã sinh sẵn. Không cần cài gói npm hoặc dịch lại để chơi.

## Kiểm định độc lập

Giải nén và chạy tại thư mục chứa manifest. Node 24, Python với Pillow và jsonschema. Đã thử Python 3.14, Pillow 12.1.1, jsonschema 4.19.2.

```sh
sha256sum -c MANIFEST.sha256 --quiet
sha256sum -c BattleLab-Phase03-debug.apk.sha256
node tests/core.mjs
node tests/app.mjs
python3 -B tests/verify.py
node tools/run.mjs example.json > /tmp/phase03-check.json
cmp /tmp/phase03-check.json evidence/generated.json
```

## Dựng lại khi cần

Trên bản sao kiểm định, node tools/build.mjs sinh lại JS và độ phủ từ src. Lệnh bash tools/preview.sh cần GJS, FFmpeg. Lệnh bash tools/android.sh cần JDK, Android SDK 36, build-tools 36.1.0 và zip. Tệp khóa chỉ nằm ngoài gói. Chạy lại build Android sẽ thay mã băm. tools/import_a.py và tools/check_pages.py chỉ dùng khi có workspace gốc để nạp lại tài sản, không cần cho các kiểm thử độc lập.
