# Sổ bằng chứng

Mỗi dòng dùng tên nguồn trong RECOVERED_DATA_INVENTORY.json để tra phiên bản, SHA-256, tên gốc, cách thu và phạm vi áp dụng. VA thuộc libgame.so ARM64 C trừ khi ghi B. evidence/targets.tsv, refs.txt và pseudo-C cùng tiền tố VA giúp kiểm tra từng lần đọc. Quan sát từ owner không có tệp gốc để băm.

| Ưu tiên | Nguồn và trường | Trạng thái và giá trị cho A |
|---|---|---|
| P0 | C 52f51c, 4fbbf0, B 4fb8d0, user.enc → heroSlots | VERIFIED_CODE, hữu ích để kiểm giả thuyết cấp, chưa có số |
| P0 | C 52a190, 52b644, 52b8a4, hero/skill/exp | VERIFIED_CODE, đường đọc, chưa có bảng trực tuyến |
| P0 | A NinjiaInfo_En 211 mục, PlayerExperience, NinjiaExperience, GameConfig | VERIFIED_DATA, chuẩn so sánh, chưa có bảng EXP trang bị và chiến dịch mới |
| P0/P1 | ELF B/C, 7 tên khóa ở DATA_DIFFERENTIAL_REPORT | OBSERVED, chưa chứng minh công thức |
| P1 | A EquipmentInfo_En, Beast_En 10 mục và cấu hình công trình | VERIFIED_DATA, nguồn chuẩn. C item, pet, building chỉ có tham chiếu |
| P1 | C gamebase, expCardID và createHeroIndex | VERIFIED_DATA, chưa có xác suất triệu hồi hay hệ số huấn luyện |
| P2 | A UltimateTrials, Task_En, BeastComingReward và C bossPetIndex | VERIFIED_DATA, chưa có ánh xạ liên phiên bản |
| P2 | C 52f51c task, hightask, worldboss, worldbossreward, arenathing, tut, exam | INFERRED về nội dung dựa trên tên, UNKNOWN về Nightmare Trials và thưởng thực tế |
| Máy chủ | Owner, evidence/http.txt và 55bb4c, 98ccf0 | OBSERVED theo owner, UNKNOWN độc lập, không đủ chứng minh gameplay |

Không có VERIFIED_RUNTIME. Không đưa ra REMAKE_DECISION thay đổi luật.
