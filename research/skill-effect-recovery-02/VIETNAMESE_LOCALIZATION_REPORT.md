# Tin cậy bằng chứng

- `VERIFIED_DATA`: đọc trực tiếp từ bảng `.enc` đã giải mã và đối chiếu số đếm; không suy diễn.
- `VERIFIED_CODE`: đọc từ mã ARM64 `libgame.so` của APK C 8.1 (địa chỉ VA; pseudo-C chỉ là tham chiếu, không phải mã gốc).
- `VERIFIED_GAMEPLAY`: quan sát gameplay; phase này không chạy game nên không dùng nhãn này cho kết luận mới.
- `INFERRED`: suy ra từ mô tả kỹ năng/bảng dữ liệu; chưa xác nhận bằng công thức server.
- `UNKNOWN`: chưa có bằng chứng trong phạm vi đã phân tích.

## Nguồn chính

- APK C 8.1: `/home/hieu/Bản tải về/com.pn.web-8.1.apk` (chỉ đọc).
- `libgame.so` ARM64: `research/skill-effect-recovery-01/work/libgame.so`, SHA-256 `cdd88080fa3680c243db9353b4906e82a8a9a3f2ac56564cb09821b6e9191de0`. VA == file offset theo `readelf -SW`; pseudo-C của Ghidra dùng image base `0x100000` nên `UNK_00xxxxxx` phải trừ `0x100000`.
- Bảng dữ liệu giải mã từ cache AVD `staticEnc` bằng `research/collection/recovery02/scripts/decode_static.py` (XOR seed `0x213f0c9`), lưu ở `data/decoded_EN`, `data/decoded_VN`, `data/decoded_ID`.
- Không sửa APK, không mở khóa thẻ, không gửi request server, không trộn dữ liệu APK A/B.

# VIETNAMESE LOCALIZATION REPORT

## 1. Phạm vi và phương pháp

So sánh ba bộ giải mã EN/VN/ID (cùng key sets) bằng `scripts/localization_scan.py`; EN dùng làm cấu trúc chính, VN là bản địa hóa tham chiếu. Không dùng chuỗi VN/ID làm nguồn cơ chế khi lệch cấu trúc.

## 2. Kết quả đối chiếu

| Hạng mục | EN vs VN | EN vs ID |
|---|---:|---:|
| Key set skill (6,477) khớp | true | true |
| Key set hero (948) khớp | true | true |
| Dòng skill khác text (name/description) | 6,401 | 6,477 |
| Dòng skill khác trường phi text (bỏ name/description/anime) | **1** (skill 25707) | **1** (skill 25707) |
| Hero khác trường phi text | 0 | 0 |
| Hero khác nhãn `skill0` nhưng cùng điều kiện/bonus | 791 | 753 |
| Hero khác cấu trúc `skill0` (điều kiện/bonus) | 0 | 0 |
| `skill_desc` giống hệt EN | 6/161 (types 23,24,25,26,27,81) | 6/161 (types 23,24,25,26,27,81) |
| `skill_desc` giống chuỗi token placeholder | 156/161 | 159/161 |
| `skill_desc` giống tập chỉ số placeholder | 157/161 | 160/161 |
| `base_skill_desc` giống hệt EN | 0/10 | 0/10 |

## 3. Lệch cấu trúc skill 25707

| Trường | EN | VN | ID |
|---|---:|---:|---:|
| `type` | 21 | 7 | 7 |
| `anime` | 49A | 75A | 75A |
| `position` | 0 | 1 | 1 |
| `x`,`y`,`z` | 50, 36, 0 | 50, 36, 0 | 50, 36, 0 |
| `level` | 4 | 4 | 4 |
| `name` | Susanoo | Susanoo | Susano'o |
| `description` | Susanoo: A very useful skill. | tên nhân vật của người ta đó | Uchiha Madara |

Đây là bất nhất dữ liệu bản địa hóa; không có bằng chứng để chọn type 21 hay 7. Engine dùng EN làm chuẩn cấu trúc; báo cáo cảnh báo rõ.

## 4. Lỗi placeholder VN

- Lệch thứ tự placeholder so với EN: type **44, 46, 51, 52, 91**.
- Lệch tập chỉ số placeholder: type **44, 46, 52, 91**.
- Type 44: `... hồi sinh {@ 3 | ORANGE | Bold | 9} Ninjas` — token sai cú pháp (có khoảng trắng trong `{@ 3 | ...}`).
- Type 46, 91: EN có `{@1},{@2},{@3}`; VN chỉ có `{@1},{@2}` (mất placeholder 3).
- Type 51: EN thứ tự `2,1,3`; VN `1,2,3`.
- Type 52: EN `1,2`; VN `2,2` (lặp placeholder).
- Type 38: `{@1|ORA％NGE|Bold|9}` (ký tự `％` lẫn trong style) và thiếu `％` sau placeholder `{@2|...}`.
- ID: lệch thứ tự type 6, 132; lệch tập chỉ số type 6 (thiếu `{@1}`).

Các lỗi này nằm ngoài 26 loại trực tiếp (trừ khi kiểm tra kỹ), nhưng cho thấy mô tả VN/ID không nên dùng làm bằng chứng công thức.

## 5. Khuyến nghị

- Giữ EN làm canonical cho key/field; lưu VN như bản địa hóa tham chiếu.
- Trước khi dùng VN cho người chơi, sửa các mẫu 38, 44, 46, 51, 52, 91 (và ID 6, 132) và xác nhận lại skill 25707 với nguồn phát hành.
