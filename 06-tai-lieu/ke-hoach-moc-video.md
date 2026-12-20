# Mốc đạt = 2 video gốc

Frame được cắt lại từ video trong `00-nguon/` (dự án cũ đã xoá):
`06-tai-lieu/video-f1/001..049.jpg` (mỗi 6 s) và `06-tai-lieu/video-f2/001..047.jpg` (mỗi 10 s).

| Video | Nội dung | Frame mốc đại diện |
|---|---|---|
| #1 `*Ninja-Village-UWP*.mp4` (2017, WP) | UI: làng, túi đồ, chi tiết ninja, đội hình, arena, chest, bản đồ, trận | `021` làng (ban ngày, 6 tab) · `001–006` túi · `018` chi tiết ninja · `019–020` đội hình · `027–033` bản đồ/trận · `043–049` chest |
| #2 `*COME BACK IS NOT REAL*.mp4` | Trận auto-battle | `006–047` HP bar, damage popup, tên chiêu, wave |

Cách chấm: chụp màn Godot đúng 720×1280 → ghép cạnh frame mốc → so từng phần tử.
Ảnh lưu trong `06-tai-lieu/moc/`.

## Trạng thái

| Mốc | Tiêu chí | Trạng thái | Ảnh |
|---|---|---|---|
| M1 | Làng: `gpInfo` (VIP/Lv/tên/EXP/vàng/ngọc/Energy/BP), `gpAbility` (Attack/Defense/Exploit), dải cuộn chân dung, nút trái (5,365/466.5/568/669.5), nút phải, 5 tab `icon2_*` tại y=1166, nền `night.jpg` + dải sân `night-1.png` | ✅ | `moc/M1-doi-chieu.png`, `moc/M1-dien-thoai.png` |
| M2 | Túi: 4 tab dọc Items/Ninjas/Equips/Stones, lưới 3 cột (badge số lượng + sao + tên), panel dưới "×N" + mô tả + Use | ✅ (tab Items; 3 tab còn lại chưa nối dữ liệu) | `moc/M2-doi-chieu.png`, `moc/phone-3-bag.png` |
| M3 | Chi tiết ninja: 4 ô trang bị, skill, tên, ATK/DEF | 🔶 gộp trong màn BArray (`moc/M4-godot.png`) — thiếu Potential/Bond/Upgrade | `moc/M4-doi-chieu.png` |
| M4 | Đội hình: dải cuộn chân dung, chân dung giữa, bảng tên, ô trang bị/kỹ năng (theo `SquadAreaSkin`) | ✅ khung + dữ liệu thật | `moc/M4-doi-chieu.png`, `moc/phone-2-squad.png` |
| M5 | Trận: HP đỏ + tên quái, ATK/DEF, AUTO + x2, wave x/3, damage popup chữ nổi (tên chiêu, DEF -…) | 🔶 có sườn + popup động; thiếu cụm nút chiêu/cột mốc ải | `moc/M5-doi-chieu.png`, `moc/phone-4-battle.png` |
| M6 | Arena (danh sách + Challenge), Chest 1/2/3, bản đồ ải có cờ | ⬜ | — |
| M7 | APK cài trên Xiaomi 13, mở là vào làng, không cần mạng | ✅ 4 màn điều hướng được bằng tay trên máy thật | `moc/phone-1-village.png` … `phone-4-battle.png` |

## Khác biệt giữa video mốc và APK 1.0.6

Mốc M1 chấm theo **APK** (nguồn ta dựng lại), không theo video, ở các điểm sau:

| Điểm | Video (WP 2017) | APK 1.0.6 (nguồn) |
|---|---|---|
| Tab dưới | 6 tab (có `Ally`) | 5 tab trong `HomeUISkin` |
| Nền làng lúc 18:21 | ban ngày | code: `6..18` → day, còn lại night |
| Nút `Smelting` | có | `btnSmelting.visible = false` |
| Điện 招 giữa làng | to, có 4 cờ + tượng | là DragonBones `building_*`, M1 dùng `lb_4` stand-in |
