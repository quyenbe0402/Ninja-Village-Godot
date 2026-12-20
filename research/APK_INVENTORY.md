# Phase 00 · Kiểm kê nguồn

**VERIFIED** — Kiểm tra trực tiếp trên hai tệp trong `../00-nguon/`. [Kích thước, SHA-256, CRC và số mục](evidence/inventory.txt). Đếm mục ZIP theo central directory, không cộng các tệp trong ZIP lồng.

| Mã | A | B |
|---|---|---|
| APK | Ninja+Coming-Strategy+Card+Ninja+Games_1.0.6_APKPure.apk | com.dygame.hzyz.apk |
| Package, versionName, versionCode | [com.gfinder.ninja · 1.0.6 · 7](evidence/A-badging.txt) | [com.dygame.hzyz · 8.1 · 13](evidence/B-badging.txt) |
| Byte | 88 951 309 | 266 221 984 |
| SHA-256 | `14770eab8c6c65d3e884e552377377298098e82ca20cd6046071ea13f96c2dab` | `9b9a2565e06a9275b28437bd57e92a7eb67d718cde3251f4a16706cfbe186ede` |
| Mục ZIP / tên duy nhất | 1 410 / 1 410 | 4 116 / 4 116 |
| Tổng byte giải nén | 134 725 557 | 302 033 417 |
| CRC, apksigner | Đạt, [v1/v2/v3](evidence/A-signature.txt) | Đạt, [v1/v2](evidence/B-signature.txt) |
| DEX · số lớp | [1 977](evidence/A-classes.dex.txt) | [3 356](evidence/B-classes.dex.txt) |
| Cây giải nén · chỉ mục | [work/A](work/A/) · [TSV](evidence/A-files.tsv) | [work/B](work/B/) · [TSV](evidence/B-files.tsv) |

**VERIFIED** — SHA-256 A khớp bản ghi trong `../06-tai-lieu/nguon-apk-1.0.6.md` §1. Hai chứng thư có SHA-256 khác nhau theo dòng “Signer #1 certificate SHA-256 digest” của hai log trên. **UNKNOWN** — Chưa có mốc SHA-256 độc lập cho B hoặc danh tính nhà phát hành được đối chứng. Chữ ký hợp lệ chỉ chứng minh gói vượt qua xác minh với chứng thư đính kèm.

## Nguồn thực thi và dữ liệu

- **VERIFIED · A** — [Danh mục A](evidence/A-files.tsv) có libegret.so ở arm64-v8a, armeabi-v7a, armeabi và x86. Không thấy libgame.so. `assets/egret-game/game_code_190307215722.zip` chứa [main.min.js và all.manifest](evidence/A-code.txt). [Mã giải nén](tools/a.py) kiểm CRC ZIP lồng, khớp tên v_s và kích thước cho [1 009 ánh xạ](evidence/A-map.tsv). Đọc bản đầy đủ trong `work/A-code/` và `work/A-resolved/resource/json/`.
- **VERIFIED · B** — [Danh mục B](evidence/B-files.tsv) có hai libgame.so. ARM64 dài 17 417 864 byte, SHA-256 `99c7d2d37a69459799a9947af4f0a3ec4b5c8ea64a9ab11e202ae4aec062e3df`. ARMv7 dài 10 018 076 byte, SHA-256 `b8cf375f9369b9cef740b09967bbac44dcee9e9ef7cbeecd1955de6e73d69dae`. [Các bảng JSON](evidence/tables.tsv) nằm trong assets, gồm metafile/gamebase.json.
- **UNKNOWN** — Quan hệ phát hành, cùng mã nguồn hay chung máy chủ giữa A và B. Không suy ra từ tên game hoặc hình ảnh.

## Video

**VERIFIED** — [videos.tsv](evidence/videos.tsv) ghi ID, tên, thời lượng giây, SHA-256 và tám thời điểm lấy mẫu của từng tệp. [Ảnh tổng hợp](evidence/contact.jpg) xếp V1–V8 từ trên xuống, theo thời gian từ trái sang phải. V5 và V6 có thời lượng bằng nhau nhưng hash khác. [Chuỗi cận cảnh](evidence/zoom.jpg) là V3 giây 60–70, mỗi giây một ảnh. [Script](tools/video.py) dùng FFmpeg tại máy. **UNKNOWN** — Bản build của từng video, đặc biệt V7 có tên Pocket Ninja. Không gán chúng cho A hay B.
