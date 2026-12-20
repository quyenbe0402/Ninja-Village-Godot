# GITHUB_READINESS — Đánh giá sẵn sàng đưa lên GitHub

Ngày kiểm tra: 2026-12-20.

## 1. Trạng thái Git hiện tại

| Hạng mục | Kết quả |
|---|---|
| Repository hiện tại | **KHÔNG có** — không tìm thấy `.git` trong dự án hoặc thư mục cha (`/home/hieu/Dự án`, `/home/hieu`) |
| `git status` | `fatal: not a git repository (or any of the parent directories): .git` |
| Remote repositories | **Không có** (không có `.git/config`) |
| Current branch | **Không có** (chưa init repo) |
| Latest commit | **Không có** (không có commit history) |
| Uncommitted changes | **Không áp dụng** — toàn bộ dự án hiện là file chưa được Git theo dõi nếu init repo mới |
| Untracked files | **Toàn bộ 15.690 file** (4,5 GB) trong dự án sẽ trở thành untracked sau khi `git init`, trừ khi áp dụng `.gitignore` |
| Existing `.gitignore` rules | **Không có** — không tìm thấy file `.gitignore` nào trong dự án |
| Git LFS | Chưa cấu hình; dự kiến **không cần** nếu lọc đúng (file lớn nhất được đưa vào Git ~2,8 MB) |
| Remote push / public repo | **Chưa thực hiện** (đúng yêu cầu: không push, không tạo repo công khai, không rewrite history) |

## 2. File/thư mục cần giữ riêng tư (không commit hoặc phải lọc)

| Nhóm | Đường dẫn | Lý do |
|---|---|---|
| Private network capture | `research/capture-dgktqf2b/` (gồm `inspection.private.json`), `research/live-server*/raw/`, `research/live-server*/evidence/` | Metadata/response của phiên bắt mạng; IP server/config |
| APK gốc bên thứ ba | `00-nguon/*.apk`, `Ninja-C81-Recovery-02-verified*` | Bản quyền APK; không phân phối lại |
| Asset/code bóc từ APK | `01-boc-tach/`, `02-du-lieu/`, `03-godot/egret/` | Tài sản trích từ APK gốc; tái tạo được bằng script |
| Bản build APK | `03-godot/build/`, `research/**/*.apk`, `*.idsig` | Build output; 68–138 MB, tái tạo được |
| Video/ảnh/evidence nặng | `00-nguon/*.mp4`, `research/**/work/`, `research/**/evidence/`, `research/collection/images/`, `06-tai-lieu/{moc,video-f1,video-f2}` | Nặng (hàng trăm MB–GB), không cần cho source review |
| Công cụ/dữ liệu dịch ngược | `research/work/ghidra*`, `research/decompiled/`, `research/**/work/` | Ghidra DB 400+ MB, pseudo-C bên thứ ba |
| Cache/hệ thống | `.godot/`, `__pycache__/`, `*.pyc`, `node_modules/`, `.DS_Store` | Sinh tự động |
| File riêng tư/secret (nếu có) | `*.keystore`, `*.jks`, `*.pem`, `*.key`, `*.p12`, `*.pfx`, `*.crt`, `.env*`, `auth.json`, `credential*` | Không được commit |
| Đường dẫn/tên máy cá nhân | `/home/hieu/...`, `hieu-HP-Envy-x360...` trong một số script/báo cáo | Không phải secret nhưng nên rà khi public; giữ nguyên bản gốc trong archive |

> Ghi chú: không tìm thấy keystore/chứng chỉ/private key/API key/token/mật khẩu thật sau khi quét (xem `SENSITIVE_SCAN_REPORT.md`). Email `gfinder_gm02@outlook.com` là email hỗ trợ có sẵn trong dữ liệu game gốc, không phải email cá nhân của chủ máy.

## 3. Tổng dung lượng repository đề xuất

| Phương án | File | Dung lượng | Ghi chú |
|---|---:|---:|---|
| Toàn bộ thư mục làm việc hiện tại | 15.690 | **4,5 GB** | Không nên đưa toàn bộ vào Git |
| Payload transfer đề xuất (không tính ZIP/manifest/final report) | 936 | **~53,3 MB** | Source + dữ liệu cần thiết + test + docs + báo cáo mọi phase |
| Archive ZIP sau nén | — | xem `FINAL_REPORT.md` | Gói review tái lập; file nén sẽ nhỏ hơn payload |
| File lớn nhất trong payload | 1 | ~2,79 MB | `SKILL_DATABASE_C81.json` (bản gốc + copy runtime) — dưới giới hạn 100 MB của GitHub |

Đề xuất giới hạn repo Git ở mức **~50–55 MB** (payload) hoặc ít hơn nếu bỏ bớt bản sao dữ liệu trùng và các ZIP/evidence cũ; thấp hơn nhiều so với giới hạn khuyến nghị 1–5 GB của GitHub.

## 4. `.gitignore` đề xuất

File: `review/full-project-audit/gitignore.proposed` (nội dung đầy đủ). Bản tóm tắt quy tắc:

```gitignore
node_modules/
__pycache__/
*.py[cod]
.godot/
*.apk
*.idsig
*.zip
*.zip.sha256
00-nguon/
01-boc-tach/
02-du-lieu/
Ninja-C81-Recovery-02-verified/
03-godot/build/
03-godot/egret/
*.mp4
*.mp3
*.so
*.dex
*.gbf
*.h264
*.png
*.jpg
*.jpeg
*.webp
*.gif
*.ttf
*.otf
06-tai-lieu/moc/
06-tai-lieu/video-f1/
06-tai-lieu/video-f2/
research/work/
research/decompiled/
research/evidence/
research/capture-*/
research/**/work/
research/**/evidence/
research/**/raw/
research/collection/images/
research/collection/recovery02/
research/phase02/prototypes/movie*.jsonl
research/phase03-c81/logs/js_differential_results.jsonl
research/android-client-check/work/
.env
.env.*
*.keystore
*.jks
*.pem
*.key
*.p12
*.pfx
*.crt
*credential*
*auth.json
*secret*
inspection.private.json
hwMagicConfig.json
.DS_Store
Thumbs.db
.idea/
.vscode/
```

## 5. Cách đưa lên GitHub đề xuất

1. **Sao lưu** thư mục dự án hiện tại (hoặc giữ nguyên vì không xoá gì trong đợt audit này).
2. Copy file `gitignore.proposed` → `.gitignore` ở thư mục gốc dự án (chỉ khi chủ dự án đồng ý).
3. `git init -b main` tại `~/Dự án/Ninja-Village-Godot` (repo mới, không cần rewrite history vì chưa có history).
4. `git add -A` rồi `git status --short` để kiểm tra lại danh sách file sẽ commit; xác nhận không có `.apk`, `.mp4`, `.gbf`, `.godot/`, `work/`, `evidence/`, `capture-*`, keystore/secret.
5. Commit đầu tiên, ví dụ: `chore: import Ninja-Village-Godot source audit baseline` (giữ đúng quy ước commit nếu dự án có).
6. Tạo **private repository** trước (không public ngay) và push `main` để review nội bộ/GPT.
7. Rà soát license/IP (fan game phi thương mại; không phân phối APK/asset gốc) và các đường dẫn `/home/hieu`, IP LAN trước khi chuyển sang public.
8. Đưa `NinjaVillage-FULL-SOURCE-REVIEW.zip` lên **GitHub Release/artifact** thay vì commit trực tiếp vào Git; giữ `SOURCE_MANIFEST.sha256` + SHA-256 của ZIP trong release notes.
9. Không dùng Git LFS cho repo này nếu đã lọc theo `.gitignore`; chỉ cân nhắc LFS nếu sau này muốn commit ảnh/video/APK có chủ đích.
10. Không push bất kỳ remote nào trong đợt audit này (đúng yêu cầu; hiện chưa có remote).

## 6. Rủi ro nếu bỏ qua `.gitignore`

- Push thất bại do file >100 MB (`research/skill-effect-recovery-01/work/ghidra/...db.1.gbf` 399 MB, ZIP review 324 MB, APK 266 MB, video 43 MB, …).
- Phơi bày APK/asset bên thứ ba và IP server/config/private capture trái phép.
- Repo phình >4 GB, clone/chạy CI rất chậm.
- Khó review vì lẫn source với cache/evidence.
