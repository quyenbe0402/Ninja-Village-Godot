# UNKNOWN_MECHANICS — Cơ chế chưa xác minh

Tổng hợp từ `research/skill-effect-recovery-02/UNKNOWN_MECHANICS.md`, `skill-effect-recovery-01/UNKNOWN_MECHANICS.md`, `research/phase01/UNKNOWN_MECHANICS_UPDATED.md` và ghi chú engine hiện tại.

## 1. Mức tin cậy bằng chứng

| Nhãn | Ý nghĩa |
|---|---|
| `VERIFIED_DATA` | Đọc trực tiếp từ bảng `.enc` đã giải mã và đối chiếu số đếm |
| `VERIFIED_CODE` | Đọc từ ARM64 `libgame.so` của APK C 8.1 (pseudo-C chỉ tham chiếu, không phải mã gốc) |
| `VERIFIED_GAMEPLAY` | Quan sát gameplay (không dùng cho kết luận mới trong phase 02) |
| `INFERRED` | Suy ra từ mô tả kỹ năng/bảng dữ liệu; chưa xác nhận server |
| `UNKNOWN` | Chưa có bằng chứng |

## 2. Công thức chiến đấu (26/26 loại)

- **Không có công thức kích hoạt/tính hiệu ứng nào được xác minh từ client C 8.1** — 0/498 skill, 0/26 loại. Tất cả chỉ ở mức INFERRED từ mô tả.
- Rounding trong chiến đấu (floor/round/truncate từng bước) — UNKNOWN; chỉ có rounding hiển thị (cắt int về 0) là VERIFIED_CODE.
- RNG gốc (kiểu RNG, seed, phân bố, thứ tự draw, xử lý phần trăm thập phân) — UNKNOWN.
- Duration, cooldown, stack rules, priority, điều kiện kích hoạt chính xác — UNKNOWN.
- Immunity/counter/negate (type 15, 16, 34, 41, 42) — UNKNOWN; chỉ có mô tả.
- Thời điểm chết/hồi sinh (type 10, 30, 19, 20) — UNKNOWN chi tiết; type 19/20 chưa rõ điều kiện.
- Type 13: 63 ID có `y>0, z=0`; chưa rõ công thức đúng (model A/B đều EXPERIMENTAL_ONLY).
- Type 42: danh sách biến thể Naruto/Sasuke hợp lệ ngoài `isNaruto === true` / `isCommemSusanooSasuke` — UNKNOWN.
- Next-turn debt: thời điểm trừ, làm tròn, tương tác buff/giảm BP, áp dụng một lần hay nhiều lần — UNKNOWN.
- Kết quả thắng/thua khi cả hai bên cùng chết hoặc BP về 0 cùng lúc — UNKNOWN; mô phỏng quy ước `draw`.

## 3. Vòng đời trạng thái và nhiều lượt

- Thời hạn gốc của `seal`, `silence`, `ninjutsuNegated`, `ninjutsuDisabled`, `berserk`, `immuneNinjutsu`, `copiedNinjutsu` — UNKNOWN. Policy mô phỏng: 2 tick cuối vòng cho seal/silence/ninjutsuNegated; bền đến hết trận cho trạng thái còn lại.
- Stack/refresh/xoá trạng thái, thứ tự tick cuối vòng, thứ tự ưu tiên khi nhiều trạng thái cùng tồn tại — UNKNOWN.
- Poison có gây sát thương theo lượt, giảm BP hay chỉ chặn hồi sinh — UNKNOWN; mô phỏng chỉ mô hình hoá cộng dồn và chặn hồi sinh.
- Counter: nguồn gốc, số lần chặn, phản đòn, tương tác với miễn nhiễm — UNKNOWN; mô phỏng chỉ có trạng thái đầu vào thử nghiệm chặn một hiệu ứng địch.
- Copy/negate Ninjutsu: thời điểm, phạm vi, kỹ năng nào được copy/negate, thứ tự phản ứng, tiêu thụ — UNKNOWN.
- Đồng bộ chết/hồi sinh: thứ tự chọn đồng minh chết, xử lý nhiều trigger cùng lúc, giới hạn hàng đợi và độ sâu trigger gốc — UNKNOWN.

## 4. Kỹ năng / dữ liệu cụ thể

- 5.979 ID ngoài direct chưa được phục hồi chi tiết; bị từ chối trong mọi chế độ.
- Một số mô tả đa ngôn ngữ/mơ hồ, thiếu ký hiệu; mô tả không bảo đảm xác suất hiệu dụng.
- 77 ID direct dùng tham số thập phân — quy tắc hiển thị đã ghi nhưng áp dụng chiến đấu vẫn INFERRED.
- Bond: chỉ condition type 0,1,2,9 được hỗ trợ INFERRED; các loại khác UNSUPPORTED_CONDITION; strict không áp dụng bond.
- Thống kê: `bond_entries` 3.415; 873 form; 437 bước tiến hoá; chưa xác minh đầy đủ hiệu ứng từng bond.

## 5. Giới hạn bằng chứng ngoài engine

- Không có quyền truy cập server thật/công thức gốc; không mở khoá thẻ.
- Video gameplay chỉ là bằng chứng quan sát, không chứng minh opcode/thuật toán.
- Không chạy lại phân tích video trong audit này; kết quả Phase 01 được kế thừa nguyên trạng.

## 6. Nguyên tắc engine

Mọi cơ chế UNKNOWN **không được tự bịa trong STRICT**. Engine hiện tại mặc định STRICT (từ chối), chỉ mô phỏng trong EXPERIMENTAL với nhãn rõ ràng. Khi có bằng chứng mới, cần thêm test hồi quy và cập nhật báo cáo coverage; không thăng cấp UNKNOWN → VERIFIED nếu thiếu bằng chứng code/server/gameplay.
