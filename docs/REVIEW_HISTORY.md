# REVIEW_HISTORY — Lịch sử review và kết quả xử lý

| Ngày | Reviewer | Phạm vi | Findings chính | Trạng thái xử lý | Bằng chứng |
|---|---|---|---|---|---|
| 19/12/2026 | Review độc lập (Recovery 02.1) | Engine JS 02, coverage, state | instanceId trùng, consumed state, coverage gộp sai, ID ngoài direct lọt nhánh thử nghiệm, log bị mutate, RNG > 2^32 | Đã sửa + test hồi quy | `research/skill-effect-recovery-02/PHASE_02_1_REWORK_REPORT.md`, `REVIEW_FIXES.md`, test 80 → 86 |
| 19/12/2026 | Hardening 02.2 | P0/P1 | trùng lịch hành động, validate schedule/input, instanceId toàn cục, stress 10k + 40k invalid | Đã sửa + test | `PHASE_02_2_REPORT.md`, 86 test PASS |
| 20/12/2026 | Audit nội bộ toàn dự án | 283 file nguồn, mọi phase | 17 tài liệu kiểm toán; archive thiếu 11 file nguồn chỉ mục | 11 file đã đưa vào Git baseline | `review/full-project-audit/`, `docs/KNOWN_BUGS.md` G8 |
| 20/12/2026 | GPT review độc lập (báo cáo qua chủ dự án) | Runtime phase03-c81 | G1 100 trận 3v3 mặc định chạm `max_rounds`; G2 5 thẻ không skill nhận fallback skill; G3 thiếu dữ liệu trang bị; G4 thiếu gender/eligibility; G5 replay lệch đồng bộ trạng thái; G6 hạn chế chọn stage tiến hoá; G7 hạn chế load formation; G8 archive thiếu test dependency | G1–G7 OPEN (chưa sửa, chờ tái hiện); G8 RESOLVED trong repo | `docs/KNOWN_BUGS.md` mục 2 |

## Quy ước ghi nhận review mới

1. Thêm dòng vào bảng trên (ngày, reviewer, phạm vi, findings).
2. Với mỗi finding: tạo mục trong `docs/KNOWN_BUGS.md` (mã G/P/R…), ghi mức độ và trạng thái `OPEN` / `IN_PROGRESS` / `RESOLVED`.
3. Khi sửa: thêm test hồi quy, ghi commit SHA và cập nhật trạng thái.
4. Không thăng cấp `INFERRED`/`UNKNOWN` thành `VERIFIED` nếu thiếu bằng chứng code/server/gameplay.
