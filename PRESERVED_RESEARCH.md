# Bản đồ nghiên cứu được bảo toàn

Giữ nguyên đường dẫn tham chiếu nếu có thể. Tài nguyên riêng ở máy chủ dự án và trong bản sao lưu. Một bản clone Git đơn thuần không có đủ các nguồn này.

| Nội dung | Vị trí |
|---|---|
| APK, video, sổ tay gốc | `00-nguon/`, APK C trong thư mục tải về. Tên gói và phân loại ở [kiểm kê](ORIGINAL_DATA_INVENTORY.md). |
| Tệp trích xuất, ảnh, âm thanh, UI, atlas, hoạt ảnh | `01-boc-tach/`, `02-du-lieu/`, `03-godot/data/`, `06-tai-lieu/`, `research/work/` |
| Kiểm kê APK, schema và phân tích tĩnh | `research/APK_INVENTORY.md`, `research/DATA_SCHEMA.md`, `research/FUNCTION_INDEX.md`, `research/evidence/`, `research/decompiled/` |
| Giao thức, công thức và kỹ năng | `research/BATTLE_PROTOCOL.md`, `research/BATTLE_FORMULAS.md`, `research/SKILL_MECHANICS.md`, `research/UNKNOWN_MECHANICS.md` |
| Quan sát và giới hạn | `ORIGINAL_COMBAT_INVESTIGATION.md`, `COMBAT_EVIDENCE_PROVENANCE.md`, `VIDEO_BATTLE_OBSERVATIONS.json`, `COLLISION_REGRESSION_RESULTS.json`, `UNKNOWN_COMBAT_MECHANICS.md` |
| Nhân vật, trang bị, duyên | `CHARACTER_VALIDATION_REPORT.md`, `EQUIPMENT_EFFECT_VALIDATION.md`, `research/collection/recovery02/`, `research/skill-effect-recovery-02/` gồm UNIT_IDENTITY_REPORT, BOND_SYSTEM_REPORT và RESOURCE_INVENTORY |
| Hoạt ảnh, bố cục và ảnh đối chiếu | `research/phase01/ANIMATION_FEASIBILITY.md`, `research/phase02/ANIMATION_PIPELINE.md`, `research/gameplay-reference/`, `research/collection/images/` |
| Công cụ và lịch sử | `tools/`, `research/tools/`, các thư mục scripts, `review/`, `docs/`, hai lần skill-effect-recovery, các gói ZIP và manifest riêng |
| Đo lường thử nghiệm | `research/phase03-c81/`, các báo cáo SEQUENTIAL, fixture, replay và log của các lần kiểm tra trước. Ảnh trong docs/visual-battle thuộc bản thử nghiệm. |

Hồ sơ phân tích giữ nguyên nhãn tin cậy tại thời điểm thu thập. Tách dữ liệu nguồn khỏi diễn giải theo [AGENTS.md](AGENTS.md). Mẫu 14 vòng của APK A và video khác phiên bản không đủ để xác minh thuật toán của C. Báo cáo tự kiểm thử chỉ mô tả mã thử nghiệm.

Thư mục riêng `research/phase03-c81/local-pre-reset/` lưu các phiên bản khác nền theo đường dẫn cũ, gồm cả số liệu, fixture, cấu hình, script và tài liệu. Để khảo sát đúng tổ hợp đang chỉnh sửa ban đầu, dùng bản khôi phục đầy đủ ở ngoài repo. Không đưa bản riêng vào Git.
