# TEST_RESULTS

Ngày chạy: 2026-12-19 — Node.js v24.22.3.

## 1. Bộ test mới (skill-effect-recovery-01)

Lệnh: `cd research/skill-effect-recovery-01 && node --test tests/*.test.mjs`

Kết quả: **28 tests, 28 pass, 0 fail, 0 skip**.

Các file test: `tests/database.test.mjs`, `tests/description.test.mjs`, `tests/stats_evolution.test.mjs`, `tests/bonds_updated.test.mjs`, `tests/rng_engine.test.mjs`.

Các test đạt:

```
✔ BOND-01 skill0 condition type counts and structure (3.948595ms)
✔ BOND-02 strict mode never applies inferred bonds; supported inferred checks work with allowInferred (0.924379ms)
✔ BOND-03 unsupported condition types never silently activate in experimental mode (0.237384ms)
✔ UPD-01 updatedSkills: 17,456 tuples, 2,378 unique IDs, all in skill.enc, prefixes 21-25 (8.106572ms)
✔ UPD-02 per-form updatedSkills sums 0..1.45 and 15143 candidates keep raw decimal weights (1.023374ms)
✔ DB-01 registry counts: 436 roots, 873 forms, 437 evolution steps, 498 direct skills, 26 types, 2378 updated IDs (6.273253ms)
✔ DB-02 direct skill types are the required 26 types (0.180086ms)
✔ DB-03 decimal params preserved in raw DB: 77 direct IDs / 125 fields; 1122 total IDs / 1487 fields (4.768058ms)
✔ DB-04 no per-ninja skill hardcode in database: every form skill exists in skill.enc (8.317046ms)
✔ DESC-01 normal Sasuke 21031 Susanoo: x=11,y=60,z=40 and exact display text (1.47564ms)
✔ DESC-02 commemorative Sasuke 22348 Susanoo: x=16,y=80,z=50 (0.223088ms)
✔ DESC-03 all 498 direct skills resolve in VI without leftover placeholders or truncation loss (37.797465ms)
✔ DESC-04 display mapping branches: type4 uses y, type32 uses y, type38 uses x+z, type13 uses x+y+y (client display bug) (2.338594ms)
✔ DESC-05 decimal params: display truncates toward zero, raw values stay decimal (0.198601ms)
✔ RNG-01 same seed gives same sequence; different seed differs; script is exact (1.590284ms)
✔ ENGINE-01 STRICT returns UNSUPPORTED for battle skill and logs all params (35.14843ms)
✔ ENGINE-02 EXPERIMENTAL Susanoo 21031 uses raw x/y/z and applies documented experimental plan (30.441837ms)
✔ ENGINE-03 EXPERIMENTAL 22348 (16,80,50) and decimal skill 22000: no decimal truncation (53.455451ms)
✔ ENGINE-04 type13 display shows y twice but experimental raw rule uses z for enemy reduction (26.492932ms)
✔ INT-01 type4 duplicate enemy condition; type38 seal + BP difference only when self higher (74.556648ms)
✔ INT-02 poison blocks revival; type30 death trigger disables enemy ninjutsu only on death phase (54.488163ms)
✔ INT-03 type42 berserk grants immunity to ninjutsu and sets enemy BP to 1; type16 negates after enemy ninjutsu (53.69535ms)
✔ ENGINE-05 server replay record and buff tick/log behavior (22.700137ms)
✔ STAT-01 level-1 displayed stats match source data for anchors (1.074359ms)
✔ STAT-02 floor growth per level and rebirth coefficient from config.rebirth (0.366736ms)
✔ EVO-01 Sakura commem chain 15143 -> 16143 -> 17143 with costs (0.240029ms)
✔ EVO-02 4★->5★ and 5★->6★ costs across the 437 steps (3.980054ms)
✔ ANCHOR-01 Sasuke 10117 / commem 15117 use Susanoo 21031 / 22348 (0.265777ms)
```

Phạm vi đã kiểm:
- DB-01..04: 436 roots / 873 forms / 437 evolution steps / 498 direct skills / 26 types / 2,378 updated IDs; 77 direct decimal IDs (125 fields), 1,122 total decimal IDs (1,487 fields); mọi skill của form có trong `skill.enc`.
- DESC-01..05: anchor 21031 (11,60,40), 22348 (16,80,50); toàn bộ 498 skill trực tiếp resolve tiếng Việt không sót placeholder; nhánh hiển thị 4/32/38/13; cắt thập phân khi hiển thị và giữ raw.
- STAT-01..02 / EVO-01..02 / ANCHOR-01: công thức ATK/DEF/tough theo cấp; rebirth chỉ nhân ATK/DEF; floor; 15143→16143→17143; 60 bước 200,000+30×47145; 377 bước 500,000+15×47146; 10117/15117 dùng 21031/22348; không dùng tên nhân vật làm khóa.
- BOND-01..03 / UPD-01..02: 3,415 bond entries và phân bố condType; STRICT không áp dụng bond; EXPERIMENTAL chỉ áp dụng condType 0,1,2,9; updatedSkills 17,456 cặp / 2,378 ID / prefix 21–25 / 18 trọng số / tổng 0..1.45.
- RNG-01 / ENGINE-01..05 / INT-01..03: RNG tất định theo seed/script; STRICT trả UNSUPPORTED + log đầy đủ; EXPERIMENTAL 21031, 22348, 22000 giữ thập phân; type13 dùng z thật dù hiển thị y; type4 duplicate; type38 seal + chênh lệch; poison chặn hồi sinh; type30 chỉ on_death; type42 berserk + immune; type16 negate; replay server data-only; buff tick.

## 2. Hồi quy Battle Engine hiện có (phase03.1)

Chạy từ `research/phase03.1`:

```
node tests/core.mjs
node tests/app.mjs
node tests/hardening.mjs
```

Kết quả quan sát:

```
ℹ tests 42
ℹ pass 42
ℹ fail 0
CORE_EXIT:0
ℹ tests 4
ℹ pass 4
ℹ fail 0
APP_EXIT:0
ℹ tests 273
ℹ pass 273
ℹ fail 0
HARDENING_EXIT:0
```

Tổng hồi quy: **319/319 pass** (42 core + 4 app + 273 hardening), exit code 0 cho cả ba lệnh. Không sửa mã phase03.1; không trộn dữ liệu APK A/B.

## 3. Điều chưa kiểm / chưa xác minh

- Chưa chạy game hoặc battle thật; mọi kết luận chiến đấu của 26 loại chỉ là INFERRED/EXPERIMENTAL.
- Chưa gửi request server (theo yêu cầu read-only) nên định dạng replay/byte và công thức server là UNKNOWN.
- Chưa kiểm tra hiển thị UI thực tế trên thiết bị/AVD; mới kiểm tra chuỗi mô tả từ dữ liệu và pseudo-C/disassembly.
