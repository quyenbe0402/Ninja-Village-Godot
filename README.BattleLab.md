> **Tài liệu lịch sử.** Các chỉ dẫn và trạng thái bên dưới thuộc bản cũ. Xem [phạm vi phục hồi hiện hành](RESTORATION_BASELINE.md).

# Ninja Village Godot — BattleLab offline + nghiên cứu C 8.1

Dự án dựng lại cơ chế chiến đấu thành game offline native bằng **Godot 4.8**.
Không nhúng web, không gọi server. Dữ liệu kỹ năng/trang bị là dữ liệu giải mã từ **APK C 8.1** (`com.pn.web-8.1.apk`, native). Trận mẫu 14 vòng và mã JS tham chiếu là của **APK A — Ninja Coming 1.0.6** (Egret/JS), **không phải C 8.1**; APK B chỉ đối chiếu. Video quan sát là liên phiên bản. Xem `COMBAT_EVIDENCE_PROVENANCE.md`. Mọi công thức chiến đấu hiện vẫn ở mức **mô phỏng EXPERIMENTAL**, chưa xác minh công thức gốc.

> Tài liệu kiểm toán đầy đủ của toàn bộ dự án nằm trong `review/full-project-audit/`.
> Trạng thái hiện tại: `docs/PROJECT_STATUS.md`.

## Runtime hiện tại (ACTIVE)

| Thành phần | Đường dẫn |
|---|---|
| Godot BattleLab (7 màn hình) + GDScript engine | `research/phase03-c81/godot/` |
| JS reference engine (ESM, dùng cho differential test) | `research/phase03-c81/engine/` |
| Dữ liệu C 8.1 | `research/phase03-c81/godot/data/` (`SKILL_DATABASE_C81.json`, `SKILL_PARAMETER_MAPPING.json`, `BOND_DATA.json`) |
| Fixtures differential (1.200 scenario) | `research/phase03-c81/godot/fixtures/` |
| Test | `research/phase03-c81/tests/` (88 JS test), `research/phase03-c81/godot/tests/` (200 engine + 194 AppState check + UI smoke + runtime probe + equipment validation) |

Chế độ chạy:

- `STRICT` (mặc định): từ chối mọi kỹ năng không có trong direct collection — hiện từ chối cả 6.477 bản ghi vì chưa có công thức gốc xác minh.
- `EXPERIMENTAL`: mô phỏng 498 kỹ năng trực tiếp theo chính sách mô phỏng (0/498 có công thức gốc xác minh).

## Phân loại thư mục

| Thư mục | Trạng thái | Ghi chú |
|---|---|---|
| `research/phase03-c81/` | **ACTIVE** | Runtime hiện tại + reference engine |
| `03-godot/`, `tools/` | LEGACY | Bản dựng lại giao diện Ninja Coming 1.0.6 (M1–M5); chạy được nhưng không phải runtime hiện tại |
| `research/phase01/` … `phase04/` | ARCHIVED | Nghiên cứu lịch sử, giữ làm bằng chứng |
| `research/skill-effect-recovery-01/`, `-02/` | ARCHIVED | Tiền thân engine JS (02.2 có 86 test hồi quy) |
| `research/live-server*/`, `gameplay-*/`, `collection/`, `android-client-check/`, `tools/` (trong `research/`) | ARCHIVED | Nghiên cứu server, gameplay, bộ sưu tập, kiểm tra client |
| `research/decompiled/`, `evidence/`, `work/` | Không commit | Pseudo-C giải dịch, bằng chứng/ảnh/video nặng, thư viện bên thứ ba |
| `00-nguon/`, `01-boc-tach/`, `02-du-lieu/`, `03-godot/build/`, `03-godot/egret/` | Không commit | APK gốc/asset bên thứ ba/build output (tái tạo được hoặc bản quyền bên thứ ba) |

## Chạy nhanh

```bash
# JS reference engine tests
cd research/phase03-c81 && node --test tests/*.test.mjs        # 88/88 PASS

# Godot engine tests (chạy --import một lần nếu chưa có cache .godot/)
GODOT=/home/hieu/tools/Godot_v4.8-stable_linux.x86_64
$GODOT --headless --path research/phase03-c81/godot --import
$GODOT --headless --path research/phase03-c81/godot --script tests/engine_tests.gd   # 200 checks, 0 failures

# Godot UI smoke
$GODOT --headless --path research/phase03-c81/godot res://tests/ui_smoke.tscn        # PASSED
```

Chi tiết: `docs/BUILD.md`, `docs/TESTING.md`.

## Ghi chú pháp lý

Fan game phi thương mại, IP Naruto thuộc Kishimoto/Shueisha. Không phát hành lại APK/OBB/asset gốc.
Repository này là **private** và không chứa APK/asset bên thứ ba.
