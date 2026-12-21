> **Tài liệu lịch sử.** Các chỉ dẫn và trạng thái bên dưới thuộc bản cũ. Xem [phạm vi phục hồi hiện hành](../RESTORATION_BASELINE.md).

# BUILD — Môi trường và cách chạy

## 1. Yêu cầu môi trường

| Công cụ | Phiên bản đã kiểm tra | Dùng cho |
|---|---|---|
| Godot | 4.8 stable (Linux x86_64) | Runtime `research/phase03-c81/godot/` (headless test + chạy game) |
| Node.js | v24.22.3 | JS reference engine + test ESM (`--test`) |
| Python | 3.14.4 | Tooling nghiên cứu/kiểm toán (phase archived); không cần cho runtime |

Không có `package.json` / `requirements.txt` (nợ kỹ thuật đã ghi nhận). Các script nghiên cứu cũ có thể cần thêm `Pillow`, `ffmpeg`, `adb`, Java — chỉ dùng cho phase archived, không cần để chạy runtime.

Đường dẫn Godot trên máy hiện tại: `/home/hieu/tools/Godot_v4.8-stable_linux.x86_64` (thay bằng lệnh `godot` nếu có trong PATH).

## 2. Chạy runtime Godot

```bash
cd research/phase03-c81/godot
godot --headless --path . --import          # lần đầu sau khi clone sạch (sinh cache .godot/)
godot --path .                               # chạy BattleLab (cần màn hình)
```

Runtime chỉ ghi/đọc `user://` (formations/history/settings); không gọi mạng.

## 3. Chạy test

Xem `docs/TESTING.md`.

## 4. Dữ liệu và file KHÔNG có trong repo

Các file sau cố ý không commit (xem `.gitignore`) và cần được cung cấp riêng nếu muốn chạy các phần tương ứng:

| Nhóm | Đường dẫn | Lý do |
|---|---|---|
| APK gốc/asset bên thứ ba | `00-nguon/`, `01-boc-tach/`, `02-du-lieu/`, `03-godot/egret/`, `Ninja-C81-Recovery-02-verified/` | Bản quyền bên thứ ba; tái tạo bằng script/APK riêng |
| APK build | `03-godot/build/`, `research/**/*.apk` | Build output |
| Video/ảnh/log bằng chứng nặng, Ghidra DB, scratch | `06-tai-lieu/{moc,video-f1,video-f2}/`, `research/work/`, `research/**/work/`, `research/**/evidence/`, `research/decompiled/`, `research/evidence/` | Nặng, tái tạo được hoặc bên thứ ba |
| Network capture/private | `research/capture-*`, `research/live-server*/raw/`, `research/live-server*/evidence/`, `inspection.private.json`, `hwMagicConfig.json` | Riêng tư |
| Cache/build | `.godot/`, `__pycache__/`, `node_modules/`, `*.pyc` | Sinh tự động |
| Gói review | `review/full-project-audit/NinjaVillage-FULL-SOURCE-REVIEW.zip*` | Archive tái tạo được, không commit |

Runtime `research/phase03-c81/godot/` **cần đầy đủ** `data/*.json`, `fixtures/*.json`, `scenes/`, `scripts/` — các file này đã được commit.

## 5. Giới hạn build

- Chưa có project Godot export preset cho BattleLab; APK trong `03-godot/build/` là nhánh legacy 1.0.6 (không commit).
- Chưa có quy trình build Android hoàn chỉnh cho BattleLab hiện tại.
