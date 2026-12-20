# Phase 00 · Báo cáo kiểm định

**Trạng thái — Chờ kiểm định.** Đã hoàn tất báo cáo phân tích tĩnh trên dữ liệu được cung cấp. Phần thiết lập JADX còn vướng môi trường. Chưa bắt đầu lập trình game, không chạy APK, không kết nối máy chủ game và không sửa nguồn. Dự án Godot cũ được giữ nguyên, phần nghiên cứu mới nằm riêng trong research.

## Kết luận cần kiểm trước tiên

1. **VERIFIED** — A tính chỉ số đội hình trong GroupSkillUtil và đọc fr/bce khi phát trận. B tính chỉ số bằng ReturnBaseData nhưng đọc user_is_win tại 0x77492c, trước khi gọi getWarsProcessData. [Luồng dữ liệu](BATTLE_PROTOCOL.md) · [Công thức](BATTLE_FORMULAS.md).
2. **VERIFIED** — A có [mẫu 14 vòng, 39 hành động](evidence/A-stats.json). B có [bảng quan hệ 106 dòng](evidence/B-style.json). Chưa có phép ánh xạ chung giữa hai cấu trúc.
3. **OBSERVED** — [V3 giây 60–70](evidence/zoom.jpg) có chuỗi hiệu ứng, thay đổi ATK/DEF và hiển thị tên chiêu. [Đối chiếu theo giây](SKILL_MECHANICS.md).
4. **INFERRED** — Với các luồng đã kiểm, dữ liệu đầu vào đã quyết định phần đáng kể của diễn biến trận. **UNKNOWN** — Thuật toán tổng quát sinh sát thương, RNG và thứ tự ưu tiên thực tế. [Danh sách giới hạn](UNKNOWN_MECHANICS.md).

## Đối chiếu yêu cầu

| Hạng mục | Trạng thái và bằng chứng |
|---|---|
| SHA-256, CRC, chữ ký và tách APK | **VERIFIED** · [Kiểm kê](APK_INVENTORY.md), [hash sau nghiên cứu](evidence/recheck.sha256) |
| Công cụ | **VERIFIED** · [Môi trường](evidence/environment.txt). Ghidra Headless 12.2, OpenJDK 25, Python 3.14, GNU binutils, Capstone, Android build-tools. JADX không có trên PATH và DNS GitHub không khả dụng. Dùng dexdump để kiểm kê lớp, chưa dịch ngược DEX. |
| Symbol | **VERIFIED** · [Chỉ mục hai ABI](FUNCTION_INDEX.md) cho 60 984 mục .dynsym kể cả mục 0 mỗi bảng. Không tuyên bố hiểu hết ngữ nghĩa từng hàm. |
| 11 tên ưu tiên | **VERIFIED** · [Danh sách](evidence/targets.tsv) và [chỉ mục liên kết](FUNCTION_INDEX.md) gồm 144 mã giả ARM64 và bản lệnh tương ứng. Có đủ 11 tên, kể cả khác lớp và overload. |
| JSON, enum, hằng, hàm phụ thuộc | **VERIFIED** trong phạm vi đã ghi · [Schema](DATA_SCHEMA.md), [bảng nhảy](evidence/jumps.tsv), [cạnh gọi](evidence/calls.tsv), [hằng](evidence/constants.tsv). Các mã chưa xác định được để trống nghĩa nghiệp vụ. |
| Vĩ thú, duyên, buff, khắc hệ | [Cơ chế và quan sát](SKILL_MECHANICS.md) phân biệt hành vi thực thi với nội dung mô tả. |
| Kiểm tra chéo | [Kết quả kiểm tra tại máy](evidence/checks.txt) · [script](tools/check.py). Không có phép thử kết nối game. |

## Cách đọc bằng chứng

VERIFIED dùng cho mệnh đề có bằng chứng trực tiếp và chỉ trong phạm vi nêu kèm. OBSERVED dùng cho khung hình gameplay. INFERRED là suy luận có cơ sở. UNKNOWN là chưa xác định. Địa chỉ B là ELF VA ARM64. Offset A được mô tả trong [FUNCTION_INDEX](FUNCTION_INDEX.md). Tệp .c là **mã giả do Ghidra tạo**, không phải nguồn nguyên bản hoặc mã có thể biên dịch.

- [Log quét](evidence/ghidra-all.log) và [log tập trung](evidence/refine.log) có cảnh báo p-code. [Bounds](tools/bounds/Bounds.java) chỉ định nhánh đuôi tại 0x50d7d8, kết thúc nhánh unwind tại 0x52a550 và phục hồi đích switch từ bảng 0xd7df48. [Tails](tools/tails/Tails.java) giới hạn nhánh đuôi ở các hàm giao diện. [Log Bounds](evidence/bounds.log) · [Log Tails](evidence/tails.log). Các can thiệp chỉ áp dụng lên cơ sở dữ liệu phân tích Ghidra.
- Chế độ -noanalysis dùng script disassemble có mục tiêu. Kiểu tham số ẩn, các lệnh nhảy gián tiếp, mã giả phụ và liên kết thư viện ngoài có thể không đầy đủ. [Cảnh báo còn trong mã giả](evidence/warnings.tsv). Ưu tiên lệnh máy, bảng byte và dữ liệu có thể kiểm trực tiếp.
- Gói ZIP kiểm định kèm báo cáo, bằng chứng, mã giả, script và một số tệp tham chiếu. Không chứa hai APK, toàn bộ tài nguyên giải nén, video gốc hoặc cơ sở dữ liệu Ghidra. Các liên kết đến thư mục work/A và work/B đầy đủ dùng trên máy phân tích.

## Tái lập ngoại tuyến

Các lệnh dưới đây dành cho bản sao nghiên cứu mới, bên cạnh thư mục 00-nguon. Script Ghidra có tùy chọn ghi đè project phân tích cùng tên. Không cần chạy lại để đọc kết quả.

```bash
cd research
mkdir -p evidence decompiled work/ghidra
bash tools/env.sh >evidence/environment.txt 2>&1
python3 tools/inventory.py >evidence/inventory.txt
bash tools/verify.sh
python3 tools/a.py >evidence/A-code.txt
node --expose-internals tools/js.cjs
python3 tools/data.py
python3 tools/video.py >evidence/videos.tsv
python3 tools/select.py | sort -u >evidence/targets.tsv
grep -E '^(50d664|50c5bc|773df0|50a620|52a198|4fb298|7715c4|76d0b4|52a03c|52b660|4fb8d0|76f404|5126f8|5140f8)[[:space:]]' evidence/targets.tsv >evidence/focus.tsv
python3 tools/jumps.py
readelf -Wr work/B/lib/arm64-v8a/libgame.so | grep JUMP_SLOT >evidence/plt.txt
PYCS="$HOME/.local/share/rea/pwntools-venv/bin/python"
"$PYCS" tools/native.py >evidence/symbol-counts.txt
bash tools/gh.sh
bash tools/refine.sh
bash tools/bounds.sh
bash tools/tails.sh
"$PYCS" tools/native.py >evidence/symbol-counts.txt
python3 tools/index.py
sha256sum ../00-nguon/*.apk >evidence/recheck.sha256
python3 tools/check.py
```
