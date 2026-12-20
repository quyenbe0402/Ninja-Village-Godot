# Đối chiếu A, B, C và Phase 03.1

VERIFIED_DATA · So sánh object B assets/metafile/gamebase.json với C localization_EN theo giá trị JSON cho thấy 16/23 khóa giống nhau, gồm heroStyleBaseOn, monsterStyle, expCardID, cardMaxHoneLevel và bossPetIndex. Xem evidence/gamebase-diff.json, mốc so sánh là C EN. Không có bằng chứng về chung mã định danh với A.

OBSERVED · Các chuỗi heroSlots, skill0, atkGrowth, defGrowth, rebirthBasisCoefficient, starStepEffect và suitEffectInfo xuất hiện trong cả hai ELF B/C, không khớp nguyên văn trong 7 JSON B và 13 JSON C. Không xác định được giá trị chỉ từ tên khóa.

| Vấn đề | Bằng chứng đối chiếu | Phần còn thiếu cho A |
|---|---|---|
| Kích hoạt | A NinjiaSkillInfo_En, Phase 03.1 rows, C skill.enc | Thứ tự cùng lượt |
| Buff/debuff | Có mô tả A, tên growth B/C | Cơ số và thời hạn cho ca còn thiếu |
| Hồi sinh | A có mô tả cho từng chủ | Điều kiện chưa rõ không thể thay bằng rebirthBasisCoefficient |
| Sau khi chết | 5 cặp thiếu hàm giảm xác suất theo số người chết | Chưa có thứ tự xử lý hoặc hàm |
| Đội hình | B 4fb8d0 và C 4fbbf0 cùng tra level−1 | Thiếu dãy heroSlots và liên hệ A |
| Trang bị | A EquipmentInfo_En 94 mục, GameConfig equiptoplevel 60 | Chưa có chi phí từng cấp. cardMaxHoneLevel 60 của C chưa biết có cùng nghĩa |
| Potential và Training House | A FightBuildingInfo_En, CommercialBuildingInfo_En, PlayerLevelBuildLock, C building.enc | Thiếu quy tắc quy đổi |
| Kinh nghiệm | A PlayerExperience 120 khóa, NinjiaExperience 5 nhóm, C exp.enc | Chưa xác nhận nội dung từng ô C |
| Triệu hồi | C createHeroIndex là danh sách | Không có trọng số xác suất được chứng minh |
| Vượt ải | A GameConfig plotopenchapter 28, Task_En.task, UltimateTrials 2 nhóm | Chưa xác định đội địch, phần thưởng và liên hệ với Nightmare |

Các nhận xét về dữ liệu A dựa vào các mục cùng tên trong inventory. Phần còn thiếu là UNKNOWN trong phạm vi đối chiếu, không phủ định phần Battle Core đã duyệt.
