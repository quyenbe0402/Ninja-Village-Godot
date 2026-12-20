# NGUỒN GỐC BẰNG CHỨNG CHIẾN ĐẤU (G12)

Ngày: 2026-12-20 · Sửa định danh nguồn sai trong các báo cáo Phase 03.2.

## 1. Kết luận kiểm chứng độc lập

| Nguồn | Định danh | Bằng chứng | Dùng cho |
|---|---|---|---|
| **APK A** | `Ninja Coming 1.0.6` (Egret/JS, `Ninja+Coming-Strategy+Card+Ninja+Games_1.0.6_APKPure.apk`, SHA-256 `14770eab8c6c65d3e884e552377377298098e82ca20cd6046071ea13f96c2dab`) | `research/phase01/evidence/apks-phase00.txt`; `research/phase01/evidence/sources.tsv` dòng `A evidence/A/battleSample.json`; `research/phase01/MASTER_GAME_SPEC.md` dòng 1–3 ("Đặc tả chiến đấu Ninja Coming 1.0.6", "Phạm vi chuẩn là APK A"); `research/phase01/BATTLE_REPLAY_REPORT.md` ("Phát lại trận mẫu của APK A") | **Trận mẫu 14 vòng / 39 hành động** (`battleSample.json`), `contacts.tsv`, `trace.json`, offset JS `main.min.js`, mô tả chiến đấu Phase 01 |
| **APK B** | `com.dygame.hzyz.apk` (SHA-256 `9b9a2565e06a9275b28437bd57e92a7eb67d718cde3251f4a16706cfbe186ede`) | `apks-phase00.txt`; `research/phase01/evidence/B/` (`774848_ReturnWarsProcessData...c`, `calls.tsv`, `literals.tsv`) | Chỉ **đối chiếu độc lập**; không dùng làm nguồn luật hay trận mẫu |
| **APK C 8.1** | `com.pn.web-8.1.apk` (SHA-256 `34ecc9fc70b5e9ef615f3df67ebe72457796ab1b22db457566bff4b30983d85b`, native Android, `lib/arm64-v8a/libgame.so` SHA-256 `cdd88080fa3680c243db9353b4906e82a8a9a3f2ac56564cb09821b6e9191de0`) | `research/skill-effect-recovery-01/UPDATED_SKILLS_REPORT.md`, `scripts/package.py`; dữ liệu `research/phase03-c81/SKILL_DATABASE_C81.json` | **Dữ liệu kỹ năng C 8.1** (498 direct skill, 26 type, mô tả, bond, trang bị) và các đường mã `libgame.so` đã giải dịch. Client C 8.1 **không chứa công thức mô phỏng trận**; server gửi replay (`NinjaWarsProcessLayer`, `returnWarsProcessDataSuccess` `0x780114`). **Không có battle sample/log C 8.1 trong repo.** |
| **Video** | 8 video từ `00-nguon/` (Windows Phone, Android, UWP) | `research/phase01/evidence/video/sources.tsv`, `research/phase01/VIDEO_EVIDENCE.tsv`, `VIDEO_BATTLE_OBSERVATIONS.json` | Quan sát **liên phiên bản** (`OBSERVED_LOW`): không rõ bản dựng, không có opcode, không rõ danh tính nhân vật. **Không phải bằng chứng trực tiếp C 8.1.** |

## 2. Hệ quả phân loại

- Trận mẫu 14 vòng là **bằng chứng APK A (Ninja Coming 1.0.6)**, không phải C 8.1. Mọi báo cáo trước đây ghi "log trận gốc C 8.1" cho `battleSample.json` là **sai nguồn** và đã được sửa (G12).
- Quy tắc va chạm `min(BP, BP)` giữ nhãn `INFERRED_VALIDATED` **trong phạm vi mẫu APK A** (14/14 va chạm), được **củng cố bởi video liên phiên bản** (84/84 cặp, `OBSERVED`). Không được gọi là xác minh trực tiếp C 8.1.
- Bằng chứng C 8.1 trong repo chỉ là dữ liệu kỹ năng/trang bị và mã client hiển thị replay; **không có bằng chứng trận đấu C 8.1 nào** để xác minh thứ tự lượt, công thức va chạm, giới hạn vòng hay xử lý hòa.
- Dữ liệu kỹ năng C 8.1 và trận mẫu A 1.0.6 là **hai phiên bản khác nhau**; khi mô phỏng thử nghiệm kết hợp chúng (SEQUENTIAL_BP_V1), kết quả vẫn chỉ là `EXPERIMENTAL_ONLY` / `INFERRED`, không phải luật gốc đã xác minh.
- APK A, APK B, APK C và video được giữ tách biệt trong mọi báo cáo và trong `COMBAT_HYPOTHESES.json` (`sources[].apk`).

## 3. Việc đã sửa

- `ORIGINAL_COMBAT_INVESTIGATION.md`: sửa nguồn trận mẫu thành APK A `Ninja Coming 1.0.6`; tách video là bằng chứng liên phiên bản.
- `COMBAT_HYPOTHESES.json`: thêm khối `provenance`, sửa nhãn nguồn, thêm `apk` cho từng nguồn, ghi rõ độ tin cậy theo APK A và video liên phiên bản.
- `VIDEO_BATTLE_OBSERVATIONS.json`: thêm `provenance` ghi rõ video là liên phiên bản, không phải bằng chứng C 8.1.
- `README.md`: tách Ninja Coming 1.0.6 (APK A, JS/trận mẫu) khỏi APK C 8.1 (dữ liệu kỹ năng C 8.1).
- `docs/REVIEW_HISTORY.md`, `docs/KNOWN_BUGS.md`: ghi nhận G12/G13.

## 4. Phase 03.3 Stage B–J — SEQUENTIAL_BP_V1

- `SEQUENTIAL_BP_V1` dùng quy tắc va chạm `min(BP, BP)` với nhãn `INFERRED_VALIDATED` **chỉ trong phạm vi mẫu APK A 14 vòng** (14/14) và video liên phiên bản (84/84 cặp, `OBSERVED_LOW`); **không có bằng chứng trận đấu C 8.1 trực tiếp** (0 contact).
- `COLLISION_REGRESSION_RESULTS.json`: đầu vào va chạm được **tiêm từ giá trị BP trước va chạm đã ghi**; không tuyên bố phát lại toàn bộ trận mẫu hoặc tái tạo kích hoạt kỹ năng (`fullBattleReplayReproduction: false`, `skillActivationReproduction: false`).
- Mọi quy tắc vòng đời tuần tự (thứ tự cặp active, pre-contact, revival, hòa, thay thế, safety limit) là `EXPERIMENTAL_ONLY`, không nâng lên `VERIFIED`; xem `UNKNOWN_COMBAT_MECHANICS.md`, `SEQUENTIAL_BP_COMBAT_SPEC.md`.
