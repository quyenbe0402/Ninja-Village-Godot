# Nguồn APK 1.0.6 — số liệu dùng để dựng lại (không đoán)

> Mọi toạ độ/asset dưới đây đọc từ chính file đã ship trong APK, không phải ước lượng từ video.

## 1. Danh tính artifact (REA)

```
file    : 00-nguon/Ninja+Coming-Strategy+Card+Ninja+Games_1.0.6_APKPure.apk
sha256  : 14770eab8c6c65d3e884e552377377298098e82ca20cd6046071ea13f96c2dab
format  : apk / archive — 4229 mục central directory (1408 node, 1411 occurrence)
Evidence: open_binary      → ev_51013826e0c9c0e6edcdbc44ba93e9e67e86e864eb93e7a9d31dea214cec9a01
          inspect_artifact → ev_7314828ea9f889c1374aa45415c1a74b292394e226b6dfcfb817554401cd5728
```

Giới hạn REA ghi nhận: inventory chỉ liệt kê mục trong central directory, không suy ra hành vi runtime.

## 2. Ba nguồn trong APK

| Nguồn | Sau khi bóc | Cho biết |
|---|---|---|
| `game_code_*.zip → all.manifes` | `02-du-lieu/code/all.manifes` | map **1009** đường dẫn thật → `{v: hash, s: size}`; file nguồn nằm ở `resource/<hash[0:2]>/<hash>_<size>.<ext cắt 1 ký tự>`. `tools/extract_assets.py` dùng map này để dựng lại cây tên thật. |
| `resource/default.thm.json` | `02-du-lieu/resource/default.thm.json` | **220 EXML da biên dịch**. `tools/gen_layout.py` đọc 2 skin cần thiết và sinh `03-godot/data/layout_*.json`. |
| `code/main.min.j` (2,4 MB) | `02-du-lieu/code/main.min.j` | Logic dựng màn và toạ độ các nút đặt bằng code (`VillageArea`). |

## 3. Màn làng — số liệu gốc

### 3.1 `HomeUISkin.exml` (720×1280) — thanh dưới + thanh trên cùng

```
Image downUIBg   left=0 right=0 bottom=0 height=97.5   source homeUI_json.downUIBg
btnVillage  x=12  y=1166  80x76  scale 1.5   icon2_cunzhuang / icon2_cunzhuang2
btnSquad    x=156 y=1166                     icon2_zhenrong
btnTask     x=300 y=1166                     icon2_fuben
btnFight    x=444 y=1166                     icon2_renzhan
btnBeast    x=588 y=1166                     icon2_weishou
Image gonggaolan left=0 right=0 (top)
Group gpSystime (0,0,719,48): Label lbTitle (47,12) size 20 0x696969
                              Label lbSystemTime (99,12)
```
➡️ **5 tab** trong skin. Video UWP 2017 có thêm tab `Ally` → bản WP khác bản Android 1.0.6
(gap đã biết, xem §6).

### 3.2 `VillageAreaSkin.exml` (720×1166, đặt tại `Main.baseViewArea.y = 48`)

```
imgBuildingBg   1930x840 bottom=2 x=0        source day_jpg | night_jpg
imgPlayerInfo   left=0 right=0 height=180    source zhujiemian_bg1_png
scrListBuilding 480x560 x=0 bottom=0 scale 1.5   (viewport → list lstBuilding 480x560)
juanzhou1_2     684.58x165 y=177.05          commonUI_json.juanzhou1_2
juanzhou1_1     49.5x181.5 y=163.44  x=-6.08 | right=-12
scrVillageNinjia 419.09x90 y=187.06 scale 1.5    (gap 5, list 417.07x90)
kuangUI.fenge   left=0 right=0 y=90
gpAbility       430x50 (38, 102.97) scale 1.5
   wenzi_bg1    420x25 @ (5,13)   |  icon_gongji (0,0) icon_fangyu (130,0) icon_zhangong (260,0) 50x50
gpInfo          480x60 (0,0) scale 1.5
   iconUI.vip 42x42 (5,0) | txtPlayerName (62,7) size 17 stroke 2 0xf9e85b
   kuangUI.dengjibg 204x42 (0,32) | pbExperience 124x19 (73,37) skin ProgressBarExperienceSkin
   jinbibg 120x22 (212.2,5) + imgGold 30x30 (212,2) | jinbibg (212.2,35) + imgDiamond (212,33)
   imgIconEnergy 35x18 (318.36,9) + pbEnergy 120x23 (357.36,10)
   imgIconPhysical 34x18 (318.36,40) + pbPhysical 120x23 (357.36,38)
```

Skin thanh tiến trình (`ProgressBarEnergySkin`): nền `kuangUI.tiaobg2`, ruột `kuangUI.tiao_jingli`,
chữ size 13 `0xf9e4c2`. `ProgressBarExperienceSkin`: `kuangUI.tiaobg1` + `tiao_jingyan`.

### 3.3 Code `VillageArea` (main.min.j) — nút đặt bằng code

| Nút | Toạ độ gốc | Hiển thị | Điều kiện |
|---|---|---|---|
| Chests `icon1_baoxiang` | (5, 365) | 66×61 ×1.5, badge `TotalChestKeyCount` | luôn |
| Shop `icon1_shangcheng` | (5, 466.5) | 99×91.5 | luôn |
| Messages `icon1_xiaoxi` | (5, 568) | 66×61 ×1.5, badge `UnreadMessageCount` | luôn |
| Ninja Pumping `icon_ninjia_pumping` | (5, 669.5) | 99×91.5 | activity 17 đang chạy |
| Smelting `icon_baoshi` | (5, 771) | 99×91.5 | **`btnSmelting.visible = false`** |
| Download client `icon_xiazaiweidu` | (5, 872.5) | 99×91.5 | `visible = false` |
| Feedback `icon1_fankui` | (width−1.5·w−5, 466.5) | 66×61 ×1.5, badge `GmFeedbackCount` | luôn |
| Fortune cat `button_zhaocaimao` | (width−w−5, 575.5) | 99×91.5 | activity 2 đang chạy |
| Activity panel | (width−1.5·w−5, 365) ×1.5 | — | luôn |
| Function panel | (width−1.5·w−5, height−1.5·h−30) ×1.5 | — | luôn |

Logic khác đọc từ code:
- Nền: `6 <= giờ < 18` → `day_jpg`, còn lại `night_jpg` (video quay 18:21 nhưng dùng ban ngày →
  bản WP khác; Android sẽ dùng night).
- `displayBuildingByLocation(loc)`: `scrollH = 480 * (loc − 1)` → mỗi trang làng rộng 480px.
- Mỗi trang công trình dùng nền `day-1.png`/`night-1.png` (480×188) — dải sân đá.

## 4. Asset quan trọng (đã bóc bằng `tools/extract_assets.py`)

| Asset | Kích thước | Dùng cho |
|---|---|---|
| `assets/Image/ui/night.jpg` / `day.jpg` | 1833×793 | nền làng (có dải đen ~171px cuối ảnh — bị dải sân che) |
| `assets/Image/ui/night-1.png` / `day-1.png` | 480×188 | dải sân đá của từng trang công trình |
| `assets/Image/ui/homeUI.png+json` | atlas | `downUIBg`, `gonggaolan`, 10 frame `icon2_*` |
| `assets/Image/ui/villageUI.png+json` | atlas | toàn bộ icon nút làng, `icon_zhao` |
| `assets/Image/ui/listBuilding.png+json` | 13 frame `lb_2..lb_15` | `lb_4` = điện 招 |
| `assets/Image/ui/kuangUI.png+json` | atlas | khung level, thanh tiến trình |
| `assets/Image/ui/iconUI.png+json` | atlas | `vip`, `jinbi`, `zuanshi`, `jingli`, `tili` |
| `assets/Image/ninjia/ninjiaHeadUI.png+json` | atlas `n_<id>` 128×128 | chân dung ninja |

## 5. Godot dùng lại số liệu này thế nào

- `tools/gen_layout.py` → `03-godot/data/layout_home.json`, `layout_village.json`
  (đã nhân scale của cha, neo trái/phải/giữa/đáy, lấy `source` cả trạng thái `down`).
- `scripts/village.gd` đọc 2 file layout trên + `data/village_buttons.json` (toạ độ từ code
  `VillageArea`) để dựng màn làng — không hard-code vị trí.
- `scripts/ui_kit.gd`: `source_texture("homeUI_json.downUIBg")` → `AtlasTexture` từ atlas gốc;
  `day_jpg/night_jpg/zhujiemian_bg1_png` → file rời trong `egret/scene/`.

## 6. Khác biệt đã biết (chưa đạt 100%)

1. **Công trình là DragonBones**: code tạo `building_<BuildId>_<level>_ske_dbmv` + `_tex_png`.
   M1 đang dùng sprite tĩnh `lb_*` làm stand-in; muốn khớp phải đọc `.dbmv`/`ske.json` và dựng
   bằng `Skeleton2D` hoặc bake ra PNG.
2. **Video mốc là bản Windows Phone 2017**: có 6 tab (thêm `Ally`), nền ban ngày lúc 18:21,
   có nút `Smelting`. Bản Android 1.0.6 trong APK: 5 tab, `Smelting` bị code tắt.
   → Mốc M1 chấm theo **APK**; các mốc sau có thể chấm theo video nếu muốn bám bản WP.
3. Font: game gốc Arial/Microsoft YaHei + stroke; Godot dùng font mặc định.
4. `FunctionButtonPanelControl`/`ActivityButtonPanelControl` (cụm nút phải) chưa port logic.
