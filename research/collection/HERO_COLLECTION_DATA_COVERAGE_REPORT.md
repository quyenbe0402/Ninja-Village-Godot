# Báo cáo độ phủ dữ liệu mục lục Ninja — APK C 8.1 (`com.pn.web`)

## 0. Phạm vi, mục tiêu và giới hạn

- **Đối tượng:** `~/Bản tải về/com.pn.web-8.1.apk` — package `com.pn.web`, version 8.1/13, 256.727.654 byte.
- **SHA-256 APK:** `34ecc9fc70b5e9ef615f3df67ebe72457796ab1b22db457566bff4b30983d85b`.
- **Phương pháp:** phân tích tĩnh, chỉ đọc. Bản giải nén phục vụ phân tích nằm tại `/tmp/opencode/apkC`; không sửa APK, không mở khóa thẻ, không gửi truy vấn tới máy chủ, không vượt cơ chế kiểm soát truy cập.
- **Không dùng bằng chứng APK B** (`com.dygame.hzyz`) để kết luận cho APK C. Các tệp decompiled/literal cũ chỉ được dùng khi đã xác nhận thuộc APK C hoặc được sinh lại trực tiếp từ `lib/arm64-v8a/libgame.so` của APK C.
- **Địa chỉ:** VA ELF ARM64 trùng file offset trong `libgame.so`; địa chỉ Ghidra lớn hơn 0x100000 (ví dụ `UNK_00e7d4e8` của Ghidra tương ứng ELF `0xd7d4e8`).
- **Giới hạn dữ liệu thực tế:** bảng `staticEnc/hero.enc` và các bảng `.enc` khác **không nằm trong APK**. Ảnh chụp màn hình mục lục và các tệp CSV/JSON đã trích xuất chỉ cho biết dữ liệu của 5 thẻ đang sở hữu; 431 thẻ còn lại chỉ hiện `?`. Bộ nhớ đệm runtime trong AVD không đọc được ngoại tuyến vì overlay đã mã hóa/ext4. Vì vậy báo cáo **không điền giá trị cho các trường chưa quan sát được**.

---

## 1. Kết luận chính

1. **Có 436 bản ghi hero hợp lệ trong mục lục** (không phải 468, không phải 493):
   - Màn hình gồm **52 trang × 9 ô = 468 ô**.
   - **436 ô có thẻ**, **32 ô trống**.
   - Trong 436 thẻ: **5 thẻ hiện thẻ thật** (đã sở hữu) và **431 thẻ hiện `?`**.
   - Các nhóm tab cộng đúng 436: 1★ = 5, 2★ = 8, 3★ = 46, 4★ = 56, 5★ thường = 71, sự kiện/đặc biệt = 49, kỷ niệm = 201.
2. **`?` không có nghĩa là thiếu dữ liệu tĩnh.** Nó là thẻ hợp lệ đã có trong `hero.enc` nhưng ID hero không nằm trong danh sách hero tài khoản đang sở hữu. Ô không có bản ghi tương ứng mới được vẽ trống.
3. **Dữ liệu hero tĩnh nằm ở nguồn tải cập nhật `staticEnc/hero.enc`**, không đóng gói trong APK. APK chỉ có mã client, tài nguyên đồ họa/UI, một số JSON cấu hình/ngôn ngữ cục bộ và địa chỉ máy chủ; **không có bảng hero hay `.enc` nào**.
4. **Dữ liệu tiến trình thẻ là dữ liệu runtime/máy chủ** (`cardListJson`, danh sách ID sở hữu, phản hồi tiến hóa, Potential...). Các trường runtime không thay thế dữ liệu tĩnh: client dùng `card_index` để tra `hero.enc`.
5. **493 portrait số trong `assets/TP` không phải số bản ghi hero.** Đó là số ID ảnh đánh số (`10100`–`81108`) trong 634 tệp `.ccz`; không thể dùng con số 493 để kết luận số hero.
6. **Không thể điền dữ liệu của 431 hero chưa sở hữu** (tên, ATK, DEF, tough, growth, skill, điều kiện tiến hóa, Potential...) từ APK C hoặc ảnh chụp hiện có. Các trường này được đánh dấu **chưa biết giá trị**, dù schema/key đã thấy trong mã client.

---

## 2. Nguồn dữ liệu và cấu trúc bảng hero

### 2.1 Bảng hero được tải từ đâu?

- `NJStatic::init` tại ELF `0x52f51c` gọi `NJReadFile::parseStaticJson` để nạp `staticEnc/hero.enc` vào vùng JSON `NJStatic + 0x1c8`.
  - Chuỗi `staticEnc/hero.enc` tại ELF `0xd7d4e8`.
  - Pseudo-C: `research/live-server/evidence/decompiled/52f51c_NJStatic__init.c`.
- `NJReadFile::parseStaticJson` (`0x528820`) đọc tệp theo tiền tố tĩnh; nhánh `.enc` giải mã XOR bằng `NJReadFile::getNum` rồi đưa vào `Json::Reader`. Không có mẫu `.enc` thực tế trong APK C để kiểm chứng nội dung.
- Danh sách đường dẫn tĩnh ghi nhận `staticEnc/hero.enc` (cùng `config.enc`, `exp.enc`, `tip.enc`, `skill.enc`, `skill_desc.enc`...) trong `research/live-server/evidence/static-paths.json`.
- Kiểm kê APK C:
  - Tổng cộng **4.255 entry ZIP**; **3.297 tệp trong `assets/`**.
  - Chỉ có **13 tệp `.json`** dưới `assets/` (gamebase/word/exchangeInfor theo ngôn ngữ, `assets/ninjaNames.json`) và **không có tệp `.enc`**.
  - `assets/QHinfo` chỉ chứa `http://47.75.231.164`.
  - `assets/ninjaNames.json` là dữ liệu sinh tên ngẫu nhiên (surnames/male...), không phải bảng chỉ số hero.
- Kết luận: **giá trị thật của bảng hero không có trong APK C**; muốn có phải lấy từ đợt cập nhật tài nguyên của máy chủ hoặc bộ nhớ đệm runtime.

### 2.2 Cấu trúc mức key của `hero.enc`

Đây là **schema suy ra từ các key mà mã client đọc**, không phải giá trị thật:

```jsonc
{
  "<hero_id>": {
    "id": "<hero_id>",          // client gán từ tên khóa khi khớp star 1..5
    "pid": "...",               // bị lọc nếu giá trị số = 0
    "star": 1,                  // 1..5 mới vào mục lục
    "style": 0,                 // dùng phân nhóm thường / sự kiện
    "mark": 0,                  // >=1: nhóm kỷ niệm
    "isColl": 1,                // phải = 1
    "godCondition": 0,          // !=0: thêm vào vector +0x180
    "name": "...",
    "gender": "...",
    "group": "...",
    "atk": 0.0,
    "atkGrowth": 0.0,
    "def": 0.0,
    "defGrowth": 0.0,
    "tough": 0.0,
    "toughGrowth": 0.0,
    "skill0": [ /* mảng lồng nhau */ ],
    "skill1": 0,
    "skill2": 0,
    "updateId": 0,
    "updateItems": [ /* mảng chi phí/vật liệu */ ]
  }
}
```

- `NJStatic::getHeroJson(int id)` tại `0x52a190` tạo khóa bằng `CCString::createWithFormat("%i", id)` rồi tra `NJStatic + 0x1c8` → **top-level là object ánh xạ khóa số dạng chuỗi sang object hero**.
- Trong `NJStatic::init` (`0x52f51c`):
  - Lặp ngoài `star = 1..5`; chỉ entry có `entry["star"] == star` mới được xét.
  - Khi khớp star: gán `entry["id"]` bằng tên khóa của entry.
  - **Bộ lọc mục lục:** giữ entry khi `pid != 0` (chuỗi được chuyển số) **và** `isColl == 1`.
  - Entry đủ điều kiện được thêm vào:
    - vector ID số tại `+0x18/+0x20` (cơ sở cho tổng số mục lục);
    - JSON theo sao tại `+0x1e0[star]`;
    - vector `+0x180` nếu `godCondition != 0`.
  - Phân nhóm hiển thị:
    - `mark >= 1` → `+0x240` (**kỷ niệm**, tab 7);
    - ngược lại, nếu `style >= 10` hoặc `style == -1` → `+0x258` (**sự kiện/đặc biệt**, tab 6);
    - ngược lại (`style` 0..9) → `+0x270[star]` (**thường**, tab 1..5).
- Như vậy **436 là số entry thỏa `star ∈ 1..5`, `isColl == 1`, `pid != 0`**. Tổng số entry thô trong `hero.enc` (kể cả entry không collectible, star ngoài 1..5, quái/NPC...) **chưa biết** vì không có tệp.

### 2.3 Đối chiếu số lượng với ảnh chụp mục lục

Nguồn: `research/collection/Ninja-Skills/slots.csv` (436 dòng), `pages.py`, ảnh trong `research/collection/images/`.

| Tab mục lục | Nhóm | Số thẻ | Số trang | Ô trống trong các trang |
|---|---|---:|---:|---:|
| 1 | 1★ thường | 5 | 1 | 4 |
| 2 | 2★ thường | 8 | 1 | 1 |
| 3 | 3★ thường | 46 | 6 | 8 |
| 4 | 4★ thường | 56 | 7 | 7 |
| 5 | 5★ thường | 71 | 8 | 1 |
| 6 | Sự kiện/đặc biệt (UI hiển thị 5★) | 49 | 6 | 5 |
| 7 | Kỷ niệm (UI hiển thị 5★) | 201 | 23 | 6 |
| **Tổng** |  | **436** | **52** | **32** |

- Tổng ô = 52 × 9 = **468**; 436 thẻ + 32 ô trống.
- Trạng thái: 431 `locked` (`?`) + 5 `visible`.
- Tab 6 và 7 được UI ép hiển thị 5 sao (`initWithStar` cho tab 6/7), nhưng bộ lọc tĩnh `+0x258`/`+0x240` gom từ mọi star 1..5; vì vậy nhãn "5★" của hai tab này là **sao hiển thị**, không chứng minh mọi entry nguồn đều có `star = 5`.
- **Cơ chế UI khớp với số liệu:**
  - `HandbookLayer::buttonDown` tạo 7 tab `HandbookCell` cho danh mục ninja (type `2`): tab 1..5 là sao, tab 6 là sự kiện (`+0x258`), tab 7 là kỷ niệm (`+0x240`).
  - `HandbookCell::drawPage(page)` chọn JSON theo tab, duyệt lưới 3×3, chỉ số `page*9 + row*3 + col`; **entry null bị bỏ qua → ô trống**.
  - Với mỗi entry hợp lệ, UI đọc `id` và khóa `"name"`, gọi `ReturnBaseData::userGot(id, 2)`.
  - Nếu đã sở hữu → `PageOfCard::create(...)`; nếu chưa → `PageOfCard::createEmptyCard(2)` dùng `squadHeadBg_1.png`, icon rỗng theo danh mục và `squadQueMark.png` (dấu `?`).
- **Nhãn đếm:** `HandbookLayer::buttonDown` lấy `userGotHandbookCount(category)` và `allHandbookCount(category)` rồi ghép bằng `getTipByID(0xc8d0)` với hai tham số `(đã sở hữu, tổng)`. Chuỗi hiển thị chính xác của tip `0xc8d0` nằm ở dữ liệu cấu hình từ xa (`tip.enc`), **chưa có trong tay**.
- **`ReturnBaseData` đếm sở hữu:** type `2` là hero; `userGotHandbookCount(2)` = số phần tử mảng int tại `+0x1a0..+0x1a8`; `userGot(id,2)` quét mảng đó. `allHandbookCount(2)` đọc kích thước vector tĩnh `+0x18..+0x20` (cùng dữ liệu với `+0x1e0`). Type `0` = vũ khí, `1` = giáp, `0x21` = bảo vật.

### 2.4 `?` và thao tác trên ô

- `?` = **hero tĩnh hợp lệ nhưng chưa sở hữu** (`userGot == false`) — không phải dữ liệu bị thiếu.
- `HandbookCell::cellTouched`:
  - Nếu tag ô là `-1`: hiện cảnh báo với tip `0xc3c2` và các nút `"addFriend"` / `"sure"` / `"cancel"`; bấm `"sure"` gọi `NJServerProtocol::sendProtocol_getShopData()`.
  - Ngược lại: tạo layer `ScreenThings` và mở chi tiết theo danh mục (`initScreenThingsForHandbook`).
- **Chưa biết:** nội dung chữ chính xác của tip `0xc3c2` và `0xc8d0` (dữ liệu từ xa).

---

## 3. Ma trận độ phủ trường dữ liệu

Ký hiệu nguồn:
- **UPD** = bảng tĩnh tải từ cập nhật (`staticEnc/*.enc`), không có trong APK.
- **RUN** = dữ liệu runtime/máy chủ (`cardListJson`, mảng sở hữu, phản hồi protocol), không có trong APK.
- **APK** = có trong APK C (mã lệnh, asset, JSON cục bộ).
- **UNK** = chưa xác định được nguồn hoặc giá trị.

### 3.1 Trường tĩnh trong `hero.enc` (UPD)

| Trường/key | Vai trò theo mã client | Nguồn dữ liệu | Bằng chứng chính |
|---|---|---|---|
| khóa top-level / `id` | Định danh hero; `getHeroJson(id)` tra `"%i"`; `init` gán `id` từ khóa | UPD | `0x52a190`, `0x52f51c` |
| `pid` | Trường lọc (`pid != 0`); UI Potential đọc dạng chuỗi | UPD | `0x52f51c`, dump `pot1.txt`/`pot3.txt` |
| `star` | Lọc star 1..5; xếp tab sao; hiển thị số sao | UPD | `0x52f51c`; `getCardJsonByInt(2, card_index, "star")` |
| `style` | Phân nhóm thường / sự kiện (`>=10` hoặc `-1`); UI hiển thị style/group | UPD | `0x52f51c`, `pot1.txt` |
| `mark` | `>=1` xếp nhóm kỷ niệm (`+0x240`) | UPD | `0x52f51c` |
| `isColl` | Phải bằng `1` để vào mục lục | UPD | `0x52f51c` |
| `godCondition` | `!=0` thêm ID vào vector `+0x180`; ngữ nghĩa sử dụng chưa truy hết | UPD (ý nghĩa UNK) | `0x52f51c` |
| `name` | Tên hiển thị trên thẻ mục lục/chi tiết | UPD | `PageOfCard::initPageOfCard`, `getCardJsonByString(2, id, "name")` |
| `gender`, `group` | Đọc trong `NJHero::NJHero(int, Json)` từ hero tĩnh | UPD | `NJHero` disassembly |
| `atk`, `atkGrowth` | Công thức level: `floor(atk + (level-1)*atkGrowth)` | UPD | `NJStatic::getHeroStaticAttackAndDefenseByLevel` `0x52a7b0` |
| `def`, `defGrowth` | Công thức level: `floor(def + (level-1)*defGrowth)` | UPD | `0x52a7b0` |
| `tough`, `toughGrowth` | `getBodySkillByLevel`: `floor(tough + (level-1)*toughGrowth)` | UPD | `0x52accc` |
| `skill0` | Mảng tuple lồng nhau: tên/ID kỹ năng và tham số hiệu ứng; UI đọc `skill0[i][0]` làm tên, các nhánh `[slot][1][0..3]`, `[slot][2][1..3]` cho hiệu ứng/điều kiện/xác suất | UPD (schema đầy đủ UNK) | `getHeroSkillsNameJson` `0x860e58`, `ThingSkillDescribe::initThingSkillDescribe` `0x86bbd8` |
| `skill1`, `skill2` | ID kỹ năng tĩnh; `ScreenThings` tra loại qua `getCardJsonByInt(7, skillId, "type")` để chọn icon `buff_%i.png`; phản hồi tiến hóa dùng `skill1`/`skill2` của hero đích | UPD | `ScreenThings::initWith` `0x865330`, `returnEvolutionData` `0x8aadbc` |
| `updateId` | ID hero đích khi tiến hóa; phản hồi tiến hóa đổi runtime `card_index` sang giá trị này | UPD | `EvolutionLayer::evoBtnDown`, `returnEvolutionData` |
| `updateItems` | `[0]` = chi phí bạc; `[2][0]` = ID vật liệu; `[2][1]` = số lượng vật liệu cho tiến hóa | UPD | `EvolutionLayer::evoBtnDown/advBtnDown/evoCard/advCard` |

**Công thức hiển thị trong mục lục:**
- `PageOfCard` ở nhánh mục lục (runtime JSON là `Json::null`) gọi `getHeroStaticAttackAndDefenseByLevel(id, level=1, &atk, &def, rebirth=0)` và `getBodySkillByLevel(id, level=1)`.
- Do đó ATK/DEF/tough hiển thị trên thẻ mục lục là **chỉ số tĩnh cấp 1 đã làm tròn xuống**: `floor(atk)`, `floor(def)`, `floor(tough)`.
- Không cộng `card_atk_plus`, `card_def_plus`, `trans_atk`, `trans_def`, `toughExp`; icon cấp độ bị ẩn trong nhánh mục lục. Điều này giải thích vì sao Sakura trong mục lục hiện 133/170/45, còn khi đã chiêu mộ/trong đội hình hiện chỉ số runtime cao hơn (ví dụ 173/210).
- Tham số `rebirth` (nếu > 0) nhân thêm hệ số lấy từ `getConfigJson("rebirth")["rebirthBasisCoefficient"][rebirth-1]`; **`rebirth` và `rebirthBasisCoefficient` là key của `config.enc`, không phải key hero**. Trong mục lục, `rebirth = 0`.

**Độ phủ giá trị thực tế:** chỉ 5 hero đang sở hữu có một phần giá trị quan sát được qua ảnh chụp; **431 hero còn lại: mọi trường giá trị đều UNK** (chỉ biết thứ tự tab/số sao/vị trí ô).

### 3.2 Dữ liệu runtime/máy chủ của thẻ (RUN)

`ReturnBaseData.cardListJson` là object runtime ánh xạ `card_id` (khóa duy nhất của từng thẻ) → object thẻ. Ban đầu được tạo bởi `appendCardData` (`0x4f8560`) từ `appendNinjaData` (`0x506af4`) khi nhận dữ liệu game; cập nhật bởi `updateCard` (`0x4f6330` vùng) từ gói tin máy chủ.

| Trường runtime | Ý nghĩa / nơi dùng | Nguồn | Trạng thái trong APK C |
|---|---|---|---|
| `card_id` | Khóa duy nhất của thẻ trong `cardListJson` | RUN | Không có; sinh từ phản hồi server |
| `card_index` | ID hero tĩnh để gọi `getHeroJson(card_index)` | RUN | Không có |
| `card_style`, `card_level`, `card_exp` | Hiển thị cấp/style; điều kiện cấp tiến hóa | RUN | Không có |
| `card_atk_plus`, `card_def_plus` | Cộng thêm ATK/DEF runtime (không dùng trong thẻ mục lục) | RUN | Không có |
| `toughExp` | Cộng thêm vào hiển thị `tough` ở nhánh runtime | RUN | Không có |
| `skill0`, `skill1`, `tmpSkill` | Kỹ năng runtime của thẻ; tiến hóa cập nhật `skill0`/`skill1` từ hero đích | RUN | Không có |
| `activeSkills` | Cờ/giá trị kỹ năng chủ động; dùng khi tiến hóa và hiển thị | RUN | Không có |
| `starStep` | Mức đột phá/sao tiến hóa runtime; so với `config("randomSkill")["starStepMax"]` | RUN | Không có |
| `card_pos0`..`card_pos7` | Vị trí thẻ trong đội hình | RUN | Không có |
| `card_magic` | Mảng ngọc/kỹ năng gắn kèm | RUN | Không có |
| `snake_atk`, `snake_def`, `snake_body`, `snake_skilly` | Trường runtime bổ trợ (đọc trong `updateCard`/`appendCardData`) | RUN | Không có |
| `trans_atk`, `trans_def` | Chỉ số chuyển hóa/Potential; được `ReturnPotentialData::returnPotential` ghi | RUN | Không có |
| `activate_atk`, `activate_def`, `activate_times`, `renewal_times`, `break_times` | Trạng thái kích hoạt/tái tạo/phá Potential; đọc bởi UI Potential và cập nhật bởi handler Potential | RUN | Không có |
| `materialInherited` | Trường runtime liên quan kế thừa vật liệu | RUN | Không có |

- **Danh sách hero sở hữu:** mảng int tại `ReturnBaseData + 0x1a0/+0x1a8` (hero), `+0x1b8` (vũ khí), `+0x1d0` (giáp), `+0x1e8` (bảo vật). Mảng được khởi tạo 0 và chỉ đọc bởi `userGot`/`userGotHandbookCount`; **writer đã nhận diện là phản hồi/ lệnh liên quan `sendProtocol_uc` nhưng chưa truy hết hàm ghi**, nên chi tiết gói tin/cơ chế ghi được đánh dấu **UNK**.
- `returnGameBaseData` (`0x5147b0` vùng) đọc danh sách thẻ từ stream, gọi `updateCard`, rồi tính lại ATK/DEF; không ghi trực tiếp mảng sở hữu `+0x1a0` nên không thể suy ra ID sở hữu chỉ từ hàm này.

### 3.3 Tiến hóa (Evolution): điều kiện và nguồn dữ liệu

Mã UI: `EvolutionLayer::evoBtnDown` (`0x8a348c`), `advBtnDown` (`0x8a38a4`), `evoCard` (`0x8a572c`), `advCard` (`0x8a5d2c`); phản hồi: `ReturnTrainingData::returnEvolutionData` (`0x8aadbc`).

Điều kiện client kiểm tra:
1. Có thẻ runtime được chọn (`card_id`), lấy `getCardJson(2, card_id)`, đọc `card_index`, tra static hero và `card_level`.
2. **Giới hạn cấp:** so `card_level` với kích thước bảng `staticEnc/exp.enc` (`NJStatic + 0x3f8`). Nếu chưa đủ → tip `0xc542` (formatted với kích thước), cảnh báo tag `"50498"`, nút đồng ý chuyển sang `ScreenHone`.
3. **Đột phá/star step:** so runtime `starStep` với `getConfigJson("randomSkill")["starStepMax"]`. Nếu đã đạt tối đa → tip `0xc544`.
4. **Vật liệu:** lấy static `updateItems[2][0]` (ID vật liệu) và `[2][1]` (số lượng), so với `ReturnBaseData::getItemCount`. Thiếu → tip `0xc543`, cảnh báo `"50499"` mở `DecomposeLayer`.
5. **Chi phí bạc:** `NotEnoughLayer::openNotEnoughNotice(2, cost)`; cost lấy từ static `updateItems[0]` (tiến hóa thường) hoặc config `randomSkill` / `starStepSilverCost` theo `starStep` (đột phá).
6. **Gửi yêu cầu:** cảnh báo tag `"50512"` gọi `sendProtocol_hq(card_id, 0)`; tag `"50514"` gọi `sendProtocol_hn(card_id)`.
7. **Phản hồi tiến hóa:** `returnEvolutionData` cập nhật bạc/vật liệu, đọc static hero đích qua `updateId`, đặt runtime `card_index = targetHeroId`, `card_level = 1`, `skill0 = targetHero.skill1`, `skill1 = targetHero.skill2`, rồi phát message `0x23`, `0x41`, `0x6`. Bên cạnh đó có các handler riêng cho ghép/kế thừa Potential và body-art.

**Phân loại nguồn:**
- Điều kiện tĩnh (cấp tối đa, vật liệu, bạc, hero đích, skill đích): `hero.enc` + `exp.enc` + `config.enc` (**UPD**).
- Trạng thái thẻ (cấp, starStep, activeSkills...): **RUN**.
- Kết quả tiến hóa và tính hợp lệ cuối cùng: phản hồi máy chủ (**RUN**), client chỉ hiển thị/kiểm tra sơ bộ.
- **UNK:** giá trị cụ thể của `exp.enc`, `updateId`, `updateItems`, `starStepMax`, `starStepSilverCost`; ý nghĩa đầy đủ của `activeSkills`/`tmpSkill`; text chính xác các tip `0xc542`–`0xc552`.

### 3.4 Kỹ năng hero

- **Nguồn tĩnh:** `hero.enc` chứa `skill0`, `skill1`, `skill2` (**UPD**).
- `getHeroSkillsNameJson` (`0x860e58`) duyệt `heroJson["skill0"].size()` và lấy `skill0[i][0]` làm chuỗi tên/ID để hiển thị.
- `ThingSkillDescribe::initThingSkillDescribe` (`0x86bbd8`) đọc tuple `skill0[slot]`:
  - `skill0[slot][1][0]` = loại hiệu ứng (switch 0..9 chọn định dạng mô tả);
  - `skill0[slot][1][1]` = tham số số, đồng thời dùng làm chỉ mục trong `gameBaseJson("heroCardForces")` để lấy chuỗi lực/ hiệu ứng;
  - `skill0[slot][1][2]` = cờ điều kiện (0/1/2) chọn `getTipByID` (ví dụ `0xc80c`, `0xc7fd`, `0xc810`, `0xc812`);
  - `skill0[slot][1][3]` = tham số bổ sung;
  - `skill0[slot][2][1..3]` = các tham số số cho xác suất/hiệu ứng (`getTwoOfa`...).
- Kỹ năng bị động/icon: `ScreenThings::initWith` (`0x865330`) nhánh hero tĩnh đọc `skill1` → `+0x230`, `skill2` → `+0x234`, tra `getCardJsonByInt(7, skillId, "type")` để chọn `buff_%i.png`.
- Nhánh runtime/squad đọc `skill1`, `skill2`, `activeSkills` từ card Json; fallback về `skill1`/`skill2` tĩnh; trạng thái kích hoạt kỹ năng theo đội hình dùng `ReturnBaseData::isArmedHeroSkillActivated`.
- **UNK:** schema đầy đủ của từng phần tử `skill0` cho tất cả effect type 0..9; định dạng chữ chính xác; giá trị thật của 431 hero. Với 5 hero hiện có, `skills.json`/`skills.csv` ghi 6 kỹ năng (Sakura 2, Sasuke 2, Kiba 1, Mizuki 1; Konoha Genin không có).

### 3.5 Potential

**Những gì xác nhận được:**
- Không tìm thấy bằng chứng khẳng định `hero.enc` có key `"potential"`. Các key này **không xuất hiện** trong danh sách key client đọc từ hero tĩnh.
- UI Potential đọc:
  - **tĩnh:** `pid`, `star`, `name`, `atk`, `def` từ `getHeroJson(card_index)`;
  - **runtime:** `cardListJson`/`getCardJson` với `card_index`, `card_level`, `card_style`, `starStep`, `card_atk_plus`, `card_def_plus`, `activate_atk`, `activate_def`, `trans_atk`, `trans_def`, `renewal_times` (và `break_times` trong handler);
  - **config/asset:** `randomSkill`/`starStepMax`, đường dẫn `TP/%s.plist`, ảnh `%i_big.png`, `kp.png`, `kp_%i.png`.
- `assets/TP/potential.plist` là **texture atlas** (các frame như `Activate.png`, `Convert.png`, `nenglizhuanghua_huanyuan.png`) đi cùng `potential.pvr.ccz`; **không phải bảng chỉ số Potential**.
- Phản hồi/handler server:
  - `ReturnPotentialData::returnPotential` (`0x7cd2f8`) nhận `gold`, gọi `updatePlayer`, nhận 3 int, ghi runtime `trans_atk`, `trans_def` vào `cardListJson`.
  - Hàm `0x7cd4e0` xử lý danh sách thẻ, cập nhật `activate_atk`, `activate_def`, `activate_times`, `break_times`, trừ vật liệu và hiển thị tip.
  - Các ký hiệu/handler tồn tại trong binary: `potentialActivationSuss`, `competenceTransferSuss`, `potentialResetSuss`, `potentialBreakSuc`, `potentialGraftSuccess`, `potentialInheritSuccess`; chuỗi cấu hình: `potentialActivation`, `potentialBreakCfg`, `potentialInheritCfg`, `potentialrestcost`.
- **Phân loại:** Potential chủ yếu là **trạng thái runtime/máy chủ + cấu hình từ xa + đồ họa UI trong APK**.
- **UNK:** nếu máy chủ có bảng tĩnh Potential riêng thì bảng đó không có trong APK C và chưa quan sát được; không được kết luận Potential nằm trong `hero.enc` hay gán trường `potential` cho hero. Công thức/giá trị Potential cụ thể của từng hero: **UNK**.

---

## 4. Dữ liệu quan sát được của 5 hero đang sở hữu

Nguồn: ảnh chụp mục lục/chi tiết trong `research/collection/`, đối chiếu `research/collection/Ninja-Skills/slots.csv`, `skills.csv`, `skills.json`.

| Hero | Sao | ATK mục lục | DEF mục lục | Chỉ số thứ 3 (`common_bodyArt.png`) | Kỹ năng hiển thị (slot, rank, cấp UI) |
|---|---:|---:|---:|---:|---|
| Sakura | 5 | 133 | 170 | 45 (= `floor(tough)`) | 1: Enhanced Strength (A, 1); 2: Byakugo no Jutsu (A, 30) |
| Sasuke | 4 | 170 | 133 | 35 | 1: Susanoo (B, 1); 2: Kagutsuchi (B, 30) |
| Kiba | 3 | 117 | 88 | 13 | 1: Garoga (C, 1) |
| Mizuki | 2 | 78 | 104 | 9 | 1: Power of Tiger (D, 1) |
| Konoha Genin | 1 | 90 | 68 | 5 | Không có kỹ năng hiển thị trong ảnh chụp |

- ATK/DEF/chỉ số thứ 3 trên thẻ mục lục khớp cơ chế **chỉ số tĩnh cấp 1** đã giải mã ở mục 3.1, không phải chỉ số runtime sau cộng trưởng thành/tiềm năng.
- Tên skill, rank, cấp UI, hiệu ứng và bond của 5 hero này được ghi trong `skills.csv`/`skills.json`; đây là dữ liệu **quan sát từ ảnh UI**, không phải đọc trực tiếp `hero.enc`.
- Với 431 hero còn lại: **không có tên, chỉ số, growth, skill, điều kiện tiến hóa, Potential hay bond nào được xác nhận**. Chỉ biết chúng thuộc tab/sao tương ứng và vị trí ô trên màn hình.

---

## 5. Bảng phân loại tổng hợp APK C vs cập nhật vs máy chủ

| Nhóm dữ liệu | Nguồn thực tế | Có trong APK C? | Đã xác nhận? |
|---|---|---|---|
| Mã logic mục lục, bộ lọc, UI, công thức level | `libgame.so` APK C | **Có** (mã máy ARM64) | Có |
| Đồ họa UI, icon danh mục, `squadQueMark.png`, atlas `TP/potential.plist` | `assets/` APK C | **Có** | Có |
| Tên ngẫu nhiên (`ninjaNames.json`), JSON ngôn ngữ/metafile | `assets/` APK C | **Có** | Có; không phải bảng hero |
| Bảng hero `staticEnc/hero.enc` (436 entry collectible + entry khác) | Tải cập nhật từ máy chủ | **Không** | Chỉ xác nhận schema/luồng lọc; **giá trị UNK** |
| Bảng cấu hình `config.enc` (`randomSkill`, `starStepMax`, `starStepSilverCost`, `rebirth`, các key Potential...) | Tải cập nhật | **Không** | Tên key từ mã; giá trị UNK |
| Bảng cấp `exp.enc` | Tải cập nhật | **Không** | Có dùng kích thước; giá trị UNK |
| Tip text (`tip.enc`, mã `0xc8d0`, `0xc3c2`, `0xc542`...) | Tải cập nhật | **Không** | Mã tip đã biết; nội dung chữ UNK |
| Dữ liệu skill/metadata phụ (`skill.enc`, `skill_desc.enc`, ...) | Tải cập nhật | **Không** | Có tham chiếu qua API; ánh xạ đầy đủ chưa truy hết |
| Danh sách hero sở hữu (`+0x1a0..+0x1a8`, 5 ID) | Phản hồi/runtime máy chủ | **Không** | Đã xác nhận cấu trúc đọc; writer/protocol chi tiết UNK |
| `cardListJson` (cấp, exp, cộng chỉ số, kỹ năng, starStep, trans/activate...) | Phản hồi/runtime máy chủ | **Không** | Đã xác nhận danh sách key; giá trị của tài khoản không có trong APK |
| Kết quả tiến hóa/Potential (`ReturnTrainingData`, `ReturnPotentialData`) | Phản hồi máy chủ | **Không** | Luồng xử lý đã giải mã; bảng tĩnh Potential UNK |
| 493 ID ảnh portrait số trong `assets/TP` | APK C | **Có** | Chỉ là tài nguyên ảnh, không phải số hero |

---

## 6. Những điểm chưa xác định (không suy đoán)

1. Tổng số bản ghi thô trong `hero.enc` (gồm cả entry không thỏa bộ lọc mục lục) và nội dung của bất kỳ entry nào trong 431 hero chưa sở hữu.
2. Giá trị thật và kiểu dữ liệu đầy đủ của mọi trường trong bảng trên; đặc biệt schema đầy đủ của `skill0` cho từng effect type, ý nghĩa `godCondition`, các phần tử `updateItems` ngoài `[0]`, `[2][0]`, `[2][1]`.
3. Hàm/ghi gói tin chính xác đổ danh sách ID hero sở hữu vào `ReturnBaseData + 0x1a0` (chỉ xác nhận liên quan `sendProtocol_uc`, chưa truy hết writer).
4. Nội dung chữ của các tip từ xa và giá trị cấu hình `randomSkill`, `exp.enc`, `rebirth`.
5. Potential có bảng tĩnh riêng hay không; bản thân `hero.enc` có thêm key Potential hay không (chưa thấy bằng chứng).
6. Các bảng phụ trợ skill và ánh xạ type 7 → tệp `.enc` cụ thể.
7. Bất kỳ dữ liệu runtime/cache nào trong AVD: overlay đã mã hóa/ext4, không đọc được ngoại tuyến và không có mẫu `.enc` nào được thu thập.

---

## 7. Danh mục bằng chứng nguồn

### APK C và mã đã phân tích
- APK gốc: `/home/hieu/Bản tải về/com.pn.web-8.1.apk` (SHA-256 ghi ở mục 0).
- Bản giải nén chỉ đọc: `/tmp/opencode/apkC/` (đặc biệt `lib/arm64-v8a/libgame.so`, `assets/QHinfo`, `assets/TP/`, `assets/ninjaNames.json`).
- Pseudo-C `NJStatic::init` APK C: `/home/hieu/Dự án/Ninja-Village-Godot/research/live-server/evidence/decompiled/52f51c_NJStatic__init.c`.
- Danh sách đường dẫn tĩnh: `/home/hieu/Dự án/Ninja-Village-Godot/research/live-server/evidence/static-paths.json`.
- Các bản dump disassembly đã sinh lại từ `libgame.so` APK C bằng `/tmp/opencode/ann.py`:
  - Bộ lọc/khởi tạo: `52f51c_NJStatic__init.c`, dump `getHeroJson.txt`, `getStarKeyed.txt`.
  - Thống kê chỉ số: `getHeroStats.txt` (`0x52a7b0`, tên symbol `getHeroStaticAttackAndDefenseByLevel`), `getBodySkillByLevel.txt` (`0x52accc`).
  - Mục lục/UI: `hb_buttonDown.txt`, `hb_drawPage2.txt`, `hb_drawpage_start.txt`, `hb_cellTouched2.txt`, `hb_alertbtn.txt`.
  - Đếm/sở hữu: `handbookCounts.txt`, `userGot.txt`, `rbd_instance_start.txt`, `rbd_init2.txt`, `returnGameBaseData_full.txt`.
  - Thẻ/chi tiết: `pageofcard2.txt`, `poc_tough.txt`, `poc_stats_call.txt`, `poc_create_call.txt`, `screenthings_init_full.txt`, `thing_skill_rest.txt`, `thingskilldescribe.txt`.
  - Runtime card: `updateCard2.txt`, `appendCardData_full.txt`, `appendNinjaData2.txt`, `getCardJson.txt`.
  - Tiến hóa: `evo_btns.txt`, `evoAlert.txt`, `evoCard.txt`, `advCard.txt`, `updateScrollView.txt`, `updateLayer.txt`, `returnEvolutionData.txt`.
  - Potential: `pot1.txt`–`pot4.txt`, các dump `ReturnPotentialData`.

### Ảnh chụp và dữ liệu trích xuất
- `/home/hieu/Dự án/Ninja-Village-Godot/research/collection/Ninja-Skills/slots.csv` — 436 dòng, 52 trang, 431 locked + 5 visible.
- `/home/hieu/Dự án/Ninja-Village-Godot/research/collection/Ninja-Skills/skills.csv` — bảng kỹ năng 5 hero quan sát từ ảnh.
- `/home/hieu/Dự án/Ninja-Village-Godot/research/collection/Ninja-Skills/skills.json` — ATK/DEF/chỉ số thứ 3, skill, bond của 5 hero.
- `/home/hieu/Dự án/Ninja-Village-Godot/research/collection/images/` — ảnh chụp mục lục và chi tiết (Sakura, Sasuke, Kiba, Mizuki, Konoha Genin...).

### Lưu ý sử dụng báo cáo
- Không dùng số 493 ảnh portrait để thay cho 436 hero.
- Không coi ô `?` là hero thiếu dữ liệu tĩnh; không coi ô trống là hero bị lỗi.
- Không trộn dữ liệu/ảnh/decompiled của APK B (`com.dygame.hzyz`) hoặc APK A vào các kết luận của APK C.
- Mọi trường không nêu giá trị trong báo cáo này phải tiếp tục được đánh dấu **UNK** cho đến khi có `hero.enc`/bộ nhớ đệm runtime hoặc bằng chứng máy chủ tương ứng.
