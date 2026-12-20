# APK A 1.0.6 và Battle Core 03.1

**9/9 bảng khớp theo giá trị JSON.** Đọc trực tiếp từ APK A, kiểm SHA-256 theo inventory cũ và so với src/catalog.json. [Kết quả](evidence/comparison.json) ghi hash đầu vào, số mục, mẫu EXP và phạm vi. Chưa có phép so sánh bản ghi với C trực tuyến.

| Chủ đề | Dữ liệu A và giới hạn của 03.1 | Bằng chứng còn thiếu |
|---|---|---|
| heroSlots | C 0x4fbbf0 tra getLevelJson(level−1) rồi heroSlots. A STRATEGY_13_1_1 nói về đội hình thứ hai ở cấp 30. UI 03.1 cho 1–14 người mỗi đội, API kiểm thử tới 64. | Chưa có dãy số theo cấp. Ba khái niệm trên phải tách riêng. |
| Nhân vật | 211 mẫu NinjiaInfo_En khớp ninja. ID 1 có ATK 90, DEF 68, tăng trưởng 9 và 6,8. 03.1 có dùng chỉ số hiển thị thay thế khi thiếu base. | Cần ánh xạ ID, sao, cấp và hệ số của hero.enc. |
| Kỹ năng | NinjiaSkillInfo_En khớp skill cho 199 chủ. Đếm 346 cặp chủ và ID trong coverage cho 260 hỗ trợ, 1 thử nghiệm, 85 chưa hỗ trợ. | skill.enc và skill_desc.enc chưa có. Không suy ra xác suất, thứ tự kích hoạt hoặc cấp mở ô từ số tướng. |
| Kinh nghiệm | playerXP có 120 khóa. Mốc 1, 30, 60, 120 lần lượt ghi 4, 2124, 8340, 1289090. ninjaXP có 5 nhóm sao, nhóm 5 ghi 24 và 3674 ở cấp 1 và 60. | Cần phân biệt EXP mỗi cấp với tổng tích lũy khi so exp.enc. |
| Trang bị | 94 mục gear, equiptoplevel 60. 03.1 tính bonus trang bị cấp 1. | Thiếu căn cứ về giá nâng cấp và quan hệ với item.enc. |
| Vượt ải | A plotopenchapter 28, UltimateTrials 2 nhóm. Task_En.task có 1145 dòng và 1144 scid phân biệt. | Dòng 680 và 690 tính từ 1 cùng scid 680 nhưng scpid1 là 136 và 138. Giữ cả hai khi đối chiếu task.enc. |
| Vĩ thú | 10 mục beast và 10 khóa beastXP, giá trị cấp 9 là 3000 và cấp 10 là 0. Theo đặc tả 03.1 còn thiếu chủ động 6, 8 và bị động 6–10. | Chưa xác nhận pet.enc cùng hệ ID, cấp hoặc cách kích hoạt. |
| Công trình | 6 mục fight, 9 mục commerce khớp. PlayerLevelBuildLock có 47 khóa trong A. | Chưa ánh xạ building.enc và config.enc. |

Chín bảng so trực tiếp gồm ninja, gear, skill, beast, ninjaXP, playerXP, beastXP, fight và commerce. Các bảng nhiệm vụ, khóa xây dựng và GameConfig là đối chứng riêng từ A. Từ thư mục research chạy `python3 -B live-server-02-verified/tools/compare.py` để in lại kết quả.
