# Báo cáo bằng chứng gameplay cục bộ

Ngày: 2026-12-19. Báo cáo chỉ đối chiếu các nguồn cục bộ đã có, không chạy server, không sửa APK/save. Các phiên bản được giữ tách biệt.

## 1. Nguồn đã xem xét

| Nguồn | Đường dẫn / định danh | Phiên bản / nền tảng | Nội dung dùng được | Hạn chế |
|---|---|---|---|---|
| Replay APK A mẫu | `research/phase01/evidence/A/battleSample.json`; báo cáo `research/phase01/BATTLE_REPLAY_REPORT.md` | APK A (không phải C 8.1) | 7 ninja công, 8 ninja thủ, 14 vòng, 39 hành động; kết thúc bên công còn instance 135188, power 9 | Replay do server tạo; chỉ xác nhận cách đọc/áp dụng replay của A, không phải công thức C |
| Video cục bộ V1–V8 | `00-nguon/*.mp4`; băm/kích thước trong `research/phase01/evidence/video/sources.tsv` | Nhiều nền tảng (Windows Phone, Android, UWP, video tổng hợp) | 105 quan sát trong `research/phase01/VIDEO_EVIDENCE.tsv`: 84 cặp contact `MATCH` phép trừ đối xứng, 21 biến đổi khác `NOT_TESTED` | Chọn mẫu thủ công; khác nền tảng; không xác định cùng phiên bản C 8.1; có video trùng V5/V6 |
| APK C 8.1 runtime | `research/android-client-check/review/ANDROID_CLIENT_RUNTIME_REPORT.md` | APK C 8.1 (com.pn.web 8.1(81041)) | Cài/khởi động/cập nhật đạt, tới Login, 100%, v8.1(81041) | **Chưa chơi game**, không có trận/video C 8.1 |
| Prototype/replay Phase 01–02 | `research/phase02/BATTLE_PROTOTYPE_REPORT.md`, `research/phase02/evidence/battle.mp4` (nếu có), `research/phase01/COMBAT_FORMULA_VERIFICATION.md` | Bản remake/prototype | Kiểm tra hiển thị replay và phép va chạm A | Không phải gameplay gốc C; không dùng để suy công thức gốc |
| Bảng/so sánh A–C | `research/gameplay-runtime/GAMEPLAY_DIFFERENTIAL_REPORT.md`, `research/skill-effect-recovery-02/BATTLE_FORMULA_RECOVERY.md` | A so với C | Chênh lệch EXP/tăng trưởng/skill/bond; chỉ vài điểm khớp | Chỉ là đối chiếu catalog/UI; không chứng minh công thức battle |

## 2. Quan sát video có BP rõ (nguồn Phase 01, giữ nguyên nhãn)

- **V2_29–30** (`- Ninja Village.mp4` / nguồn V2, giây 29–30): ATK/DEF `61175/13456` → `47719/0`; thay đổi `-13456/-13456`; phân loại contact, `MATCH` phép trừ đối xứng; ảnh `evidence/video/frames/V2-29.jpg`, `V2-30.jpg`. Độ chắc chắn trung bình cho luật trừ hiển thị; không xác định skill/type.
- **V2_39–40** (giây 39–40): `1/4843` → `0/4842`; `-1/-1`; `MATCH`. Cho thấy BP bị chặn tại 0 và phần dư trừ sang bên kia.
- **V2_55–56** (giây 55–56): `9224/2008` → `33715/2008`; buff `+24491`; `NOT_TESTED`. Có thể là buff tăng BP, nhưng không xác định type 0/1/2 hay công thức.
- **V2_58–59** (giây 58–59): `33715/2008` → `0/44717`; chuyển/steal; `NOT_TESTED`; không đủ căn cứ gán cho type 13 hay 35.
- **V3_34–35** (`COME BACK IS NOT REAL...` / V3, giây 34–35): `8775/12474` → `0/3699`; `-8775/-8775`; `MATCH`.
- **V3_282–283** (giây 282–283): `5553/359593` → `405618/0`; phân loại steal, `NOT_TESTED`; có hiệu ứng đặc biệt, không dùng để suy công thức.
- **V5_128–129** (`NINJA VILLAGE WINDOWS PHONE - WTF SAKURA...` / V5, giây 128–129): `0/13312` → `0/14917`; `+1605` DEF khi bên kia đã 0; `post_zero`, `NOT_TESTED`. Gợi ý hiệu ứng vẫn có thể hiển thị sau khi một bên về 0; không đủ suy quy tắc.
- **V8_210–212** (nguồn UWP, giây 210–212): `46289/48213` → `0/1924`; `-46289/-46289`; `MATCH`; nền tảng khác nên không gộp làm bằng chứng C.

Tổng hợp `VIDEO_EVIDENCE.tsv`: 105 dòng `OBSERVED`; 84 `MATCH` (tất cả là contact, phép trừ đối xứng); 21 `NOT_TESTED` (buff, steal, restraint, post_zero, revival, transfer, debuff, mixed). Nguồn theo video: V2 32, V3 52, V5 19, V8 2. V1/V4/V6/V7 không có cặp đủ chắc trong lần rà Phase 01.

## 3. Đối chiếu với mô phỏng EXPERIMENTAL

- **Trùng về hình thức (không nâng mức):** mô phỏng dùng phép trừ BP và chặn tại 0, phù hợp các cặp contact V2/V3/V8. Tuy nhiên đây chỉ là quan sát trên nền tảng khác và không chứng minh cùng phiên bản/công thức.
- **Không xác nhận được:** type 13 MODEL A hay B; thời hạn seal/silence/ninjutsuDisabled; poison theo lượt; copy/negate; counter; trigger order; next-turn debt; miễn nhiễm type 42. Video không có nhãn skill/type đủ tin cậy và không phải C 8.1.
- **Không dùng làm bằng chứng gốc:** mọi test tự viết, mô tả kỹ năng, prototype, và replay A đều không đủ để tuyên bố `VERIFIED_GAMEPLAY` cho chiến đấu C 8.1.

## 4. Yếu tố gây nhiễu và độ tin cậy

- Khác phiên bản/nền tảng: video và replay A không phải APK C 8.1 đã phân tích mã.
- Chọn mẫu thủ công, có thiên lệch về các cặp số dễ đọc; tỷ lệ 84/84 contact không đại diện toàn bộ cơ chế.
- Video trùng lặp (V5/V6) và khác tần số mẫu; thời điểm đọc theo giây có thể lệch khung.
- Không có tài khoản/trận C 8.1 trực tiếp; Android C chỉ tới màn hình Login.
- Vì vậy bằng chứng gameplay trong phase này chỉ đạt mức tham khảo/đối chiếu định tính, không dùng để thăng cấp bất kỳ công thức nào lên `VERIFIED_GAMEPLAY`.
