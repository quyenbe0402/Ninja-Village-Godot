# CHANGELOG

## 2026-12-20 — Phase 03.1 Runtime Integration Rework

- Bỏ fallback skill bịa trong `AppState`; 5 thẻ Genin giữ `skills: []` (G2).
- Nạp bảng trang bị gốc `EQUIPMENT_DATA.json`; formation chọn trang bị; tính `gearPower` runtime (G3).
- Truyền `gender`, `isNaruto`, `isCommemSusanooSasuke` từ dữ liệu form vào unit scenario (G4).
- Đồng bộ replay với status khởi tạo, power/alive, statusesAfter và outcome theo event (G5).
- Formation UI hỗ trợ chọn bậc tiến hóa và tải formation đã lưu (G6, G7).
- Thêm probe G1–G7 và test hồi quy; mở rộng UI smoke thành end-to-end với formation thật từ UI.
- Đóng gói lại archive đầy đủ kèm kiểm tra completeness và SHA-256 (G8).
- Không đổi dữ liệu gốc, không thay đổi luật engine, không ép kết quả trận.
