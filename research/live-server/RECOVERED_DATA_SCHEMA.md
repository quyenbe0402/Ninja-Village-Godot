# Bảng và đường đọc dữ liệu

VERIFIED_DATA · A có 59 JSON theo ánh xạ Phase 00, B có 7 và C có 13 JSON dưới assets. raw/C giữ nguyên byte 13 JSON. Danh mục ghi đường dẫn ZIP, tên logic, SHA-256, số phần tử gốc, loại và các khóa chọn lọc. Với ELF, số trong fields là offset byte của lần đầu tìm thấy chuỗi kết thúc NUL, −1 là không khớp. Các phát hiện theo mã dùng bản lib/arm64-v8a/libgame.so của nguồn ghi tại từng mục. SHA-256 tệp dẫn xuất trong MANIFEST.sha256.

C có ba bộ localization_EN, localization_ID, localization_VN. Mỗi bộ gồm gamebase.json (object 23 khóa), exchangeInfor.json (array 2 mục) và word.json (object 350 khóa). Ba lang.json có 16 khóa mỗi tệp. ninjaNames.json chứa surnames, male và female. Tên locale không đảm bảo bản dịch hoàn chỉnh. resource_internal.lst ánh xạ đường dẫn đến mảng MD5, độ dài và đường dẫn máy build. Đã kiểm 9/9 MD5 và độ dài, bỏ thông tin máy build khỏi trích xuất evidence/manifest-check.json.

## VERIFIED_CODE · C · NJStatic::init 0x52f51c

| staticEnc | Thành viên | Đọc qua | Giới hạn |
|---|---|---|---|
| config.enc | +0x1b0 | getConfigJson 52a210 | Chưa có giá trị |
| item.enc | +0x288 | getItemJson 52a130 | Chưa ánh xạ ID trang bị A |
| hero.enc | +0x1c8 | getHeroJson 52a190 | Có tham chiếu mark, style, godCondition |
| user.enc | +0x300 | getLevelJson 52a208 | 4fbbf0 dùng level−1, heroSlots |
| skill.enc | +0x330 | getSkillMeta 52b644 | Chưa có hiệu ứng |
| exp.enc | +0x3f8 | getCurrStarOfCardExp 52b8a4 | Hai chỉ số trừ một, chưa có bảng |

evidence/static-paths.json chứa 70 tên, không có mục ZIP trùng hậu tố đường dẫn trong C. Không loại trừ đóng gói khác hoặc cache. Không có dữ liệu runtime. Các trường heroExp_itemExp trong gamebase chỉ là chú thích về EXP khi nâng cấp và tiêu thụ thẻ.
