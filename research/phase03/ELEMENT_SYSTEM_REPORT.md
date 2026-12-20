# Hệ và cấp khắc chế

**VERIFIED_DATA** · Nguồn StringResources_En, STRATEGY_3_4_1 và tên hệ trong Beast_En. Vòng Lôi (4) → Thổ (5) → Thủy (3) → Hỏa (1) → Phong (2) → Lôi (4). Mỗi mũi tên biểu thị hệ bên trái khắc hệ bên phải. Cùng hệ hoặc không có cạnh thì trung tính.

|Hạng|Khắc đối phương|Bị khắc|
|---|---:|---:|
|Normal|+15%|−15%|
|Super|+25%|−5%|
|Kage (6)|+30%|Miễn|

**REMAKE_DECISION** · Tính riêng mỗi bên trên current power tại bước elements. Với tỷ lệ r, delta = sign(r) × floor(power × abs(r) / 100). Ví dụ 19 khắc 17 cho +2 và −2. Không nhân trực tiếp 17 với 0,85 rồi floor. Kage đối đầu Kage trả 0 và 0, ghi UNKNOWN vào issues. Mã 0 trung tính. Kage tạm do thú 7 hết hiệu lực khi chọn người vòng kế. Hệ UI thay đổi cho khắc chế, passive thú ghép hệ gốc của template theo giả thuyết Phase 02.

[Kiểm thử vòng hệ](tests/core.mjs) kiểm từng cạnh, đảo hướng, hai Super, Kage, cặp trung tính và làm tròn. Thời điểm áp dụng có thể đổi trong pre. Vị trí chính xác phía máy chủ chưa biết.
