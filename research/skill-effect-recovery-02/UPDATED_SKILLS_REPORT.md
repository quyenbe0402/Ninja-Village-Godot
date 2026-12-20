# Tin cậy bằng chứng

- `VERIFIED_DATA`: đọc trực tiếp từ bảng `.enc` đã giải mã và đối chiếu số đếm; không suy diễn.
- `VERIFIED_CODE`: đọc từ mã ARM64 `libgame.so` của APK C 8.1 (địa chỉ VA; pseudo-C chỉ là tham chiếu, không phải mã gốc).
- `VERIFIED_GAMEPLAY`: quan sát gameplay; phase này không chạy game nên không dùng nhãn này cho kết luận mới.
- `INFERRED`: suy ra từ mô tả kỹ năng/bảng dữ liệu; chưa xác nhận bằng công thức server.
- `UNKNOWN`: chưa có bằng chứng trong phạm vi đã phân tích.

## Nguồn chính

- APK C 8.1: `/home/hieu/Bản tải về/com.pn.web-8.1.apk` (chỉ đọc).
- `libgame.so` ARM64: `research/skill-effect-recovery-01/work/libgame.so`, SHA-256 `cdd88080fa3680c243db9353b4906e82a8a9a3f2ac56564cb09821b6e9191de0`. VA == file offset theo `readelf -SW`; pseudo-C của Ghidra dùng image base `0x100000` nên `UNK_00xxxxxx` phải trừ `0x100000`.
- Bảng dữ liệu giải mã từ cache AVD `staticEnc` bằng `research/collection/recovery02/scripts/decode_static.py` (XOR seed `0x213f0c9`), lưu ở `data/decoded_EN`, `data/decoded_VN`, `data/decoded_ID`.
- Không sửa APK, không mở khóa thẻ, không gửi request server, không trộn dữ liệu APK A/B.

# UPDATED SKILLS REPORT

## 1. Số đếm

- Tổng cặp `[skillId, weight]` trong `updatedSkills` của 873 form: **17,456**.
- ID skill duy nhất: **2,378**; tất cả đều có trong `skill.enc`.
- Prefix ID duy nhất: **21, 22, 23, 24, 25** (5 nhóm).
- Mọi trọng số đều là số thập phân: **17,456/17,456**; 18 giá trị phân biệt: `0.005, 0.01, 0.02, 0.025, 0.03, 0.04, 0.05, 0.06, 0.07, 0.08, 0.09, 0.1, 0.12, 0.14, 0.15, 0.17, 0.21, 0.5`.
- Tổng trọng số theo từng form: min `0`, max `1.45`, trung bình `0.9213` (59 form không có `updatedSkills`; nhiều nhất 52 cặp/form).
- Ví dụ `15143`: 24 cặp, bắt đầu `[21189, 0.04]`, `[22189, 0.025]`, `[23189, 0.05]`, `[24189, 0.05]`.

## 2. Cách đọc (phân biệt dữ liệu và suy diễn)

- **VERIFIED_DATA**: weight là số thực dương; tổng theo form không nhất thiết bằng 1; prefix 21–25 là các biến thể tier/upgrade của cùng một skill gốc (ví dụ 21189/22189/23189/24189).
- **INFERRED**: weight có thể là trọng số chọn skill khi nâng bậc/tẩy kỹ năng, nhưng **không có bằng chứng code** trong các hàm đã phân tích để khẳng định công thức chọn hay chuẩn hóa.
- **Không được** coi mọi số thập phân là xác suất kích hoạt trong chiến đấu. `x/y/z` của `skill.enc` mới là tham số mô tả hiệu ứng; `updatedSkills` là bảng riêng.

## 3. `skillStep`, `randomSkill` và các khóa liên quan (VERIFIED_DATA từ config EN)

- `config.skillStep`: `openlevel=30`, `openStar=6`, `refreshcost=500`, `stepcost=[500000,1000000,1500000,2000000]`.
- `config.skillStep.refreshchance`: 14 khóa `"0".."12","14"`; mỗi khóa là cùng một phân bố trọng số nguyên cho các chỉ số `[0..12,14]`:
  các cặp `[0,5],[1,10],[2,10],[3,10],[4,10],[5,5],[6,5],[7,10],[8,5],[9,5],[10,10],[11,5],[12,5],[14,5]`, tổng = **100** cho mọi khóa.
- `config.randomSkill`: `goldCost=160`, `starStepSilverCost=[500000,500000,500000]`, `starStepAddSkillProbability=[1,1,0.3]`, `starStepMax=2`.
- `config.skill`: `levelLimit=[1,30]`, `rate=1`.
- `config.skillYCut` / `skillYraise`: các hệ số `k1..k4` (200,10,1,1 / 200,10,10,10), ngữ nghĩa `UNKNOWN`.
- Không có tham chiếu tới `skillStep`/`randomSkill` trong 37 file pseudo-C đã chọn; quan hệ với `updatedSkills` và `refreshchance` là `UNKNOWN`.

## 4. Kiểm thử

`UPD-01`, `UPD-02` xác nhận 17,456 cặp, 2,378 ID, prefix 21–25, 18 giá trị trọng số, khoảng tổng 0..1.45, và giữ nguyên `0.04` cho 15143/21189.
