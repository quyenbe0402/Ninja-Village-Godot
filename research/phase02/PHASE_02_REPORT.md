# Phase 02 · Hồ sơ gửi GPT Chief Reviewer

**Đề nghị kiểm định từng hạng mục. Task 03 còn thiếu đối chiếu trực tiếp Godot và trình duyệt.** Phase 01 được kế thừa theo verdict PASS. Không tuyên bố hoàn thành Battle Simulator hoặc khôi phục server. Toàn bộ công việc mới nằm trong research/phase02. Nguồn A giữ [SHA-256](evidence/source.sha256) cũ. Không chạy APK gốc, kết nối production hay sửa project 03-godot.

[Xem video 67 giây](evidence/battle.mp4) · [Mở prototype web sau khi giải nén](prototypes/web/index.html) · [Ảnh trận](evidence/frames/0_03.png) · [Ảnh sandbox](evidence/frames/1_01.png)

|Task|Kết quả|Điểm reviewer cần lưu ý|
|---|---|---|
|01 [Sai lệch](SKILL_EFFECT_INVESTIGATION.md)|336 phép thử. Giả thuyết bàn thờ khớp 7/7 ca trong trận.|INFERRED, chưa biết cấp thực tế và vị trí floor.|
|02 [DBMV](ANIMATION_PIPELINE.md)|114 đường dẫn, 115 clip theo đường dẫn, 18 sheet. Đã kiểm tra va chạm tên tệp.|[Danh mục](ASSET_COVERAGE.json). 178 tick so được với APNG, sai số lớn nhất 1/255.|
|03 [So sánh](ENGINE_COMPARISON.md)|GJS/Cairo và Java2D đã kết xuất cùng dữ liệu. Có project Godot và bản web. [Tạm chọn JS](ENGINE_DECISION.md).|GJS/Cairo 87,42 và Java2D 57,31 hình/giây trung vị ngoài màn hình. Thiếu Godot Linux và trình duyệt chạy được. Không so FPS Godot bằng số thay thế.|
|04 [Hiển thị](BATTLE_PROTOTYPE_REPORT.md)|39 bước, 14 vòng. Có hoạt ảnh DBMV, hồi sinh, khắc hệ, thay người, điều khiển.|GJS kết xuất cả trận. Đã build [APK debug](BattleLab-debug.apk) WebView, xác minh chữ ký, chưa thử thiết bị.|
|05 [Sandbox](COMBAT_SANDBOX_REPORT.md)|Trận độc lập 4 lượt, cùng chết ở lượt 2, instance 103 thắng với 120.|Bỏ kỹ năng và thú. Hòa cuối UNKNOWN.|
|06 [Schema](EXECUTABLE_SKILL_SCHEMA.json)|Registry A gốc tách riêng, 2 mẫu thực thi viết tay có nguồn đến từng trường.|Tách thử nghiệm, chưa bật vào simulation.|
|07 [Đặc tả](MASTER_GAME_SPEC.md)|Kiến trúc và [giới hạn](UNKNOWN_MECHANICS_UPDATED.md) đã cập nhật.|Quyết định engine chỉ áp dụng prototype.|

## Kiểm định độc lập sau khi giải nén

Chạy từ thư mục chứa hồ sơ. Dùng Python 3, Pillow, jsonschema, Node.js. Kiểm tra manifest trước khi tạo lại tệp. Các bài thử có sẵn trong ZIP, không cần thư mục Phase 01.

```sh
sha256sum -c MANIFEST.sha256 --quiet
python3 -B -m unittest discover -s tests -v
node tests/player.js
python3 -B tools/combat.py teams.json
python3 -B tools/investigate.py
```

[25 kiểm thử Python](evidence/tests.log) gồm 250 đội ngẫu nhiên với seed cố định, 1.000 lượt, trường hợp biên, schema, đối chiếu nguồn, toàn bộ clip, timeline và nội dung APK. [Hai nhóm JS](evidence/player.log) kiểm tra liên tục trạng thái, nút, cue, đường dẫn và adapter Canvas với DOM mô phỏng. Kiểm tra Java, GJS, Godot theo ENGINE_COMPARISON. APK mới chỉ dùng để kiểm định riêng, không phát hành. Khóa debug tạm không nằm trong gói.

## Sinh lại khi có workspace gốc

Để sinh lại toàn bộ từ tài nguyên A đã giải nén, đặt phase02 cạnh phase01 như workspace gốc. Không cần lặp các phase trước.

```sh
python3 -B tools/dbmv.py
python3 -B tools/bundle.py
python3 -B tools/skills.py
node tools/bake.js
gjs tools/render.js shots
python3 -B tools/video.py
python3 -B tools/compare.py
bash tools/android.sh
```

dbmv và bundle cần 02-du-lieu/resource/assets. compare cần APNG Phase 01 và ảnh Java/GJS. Video cần GJS, FFmpeg có libx264. Công cụ Android tạo APK thử mới bằng SDK cục bộ. ZIP gồm video, ảnh, nguồn, APK thử và dữ liệu cần kiểm định, không kèm hai APK gốc hoặc khóa ký. Chưa có địa chỉ nhận trực tiếp của GPT Chief Reviewer.
