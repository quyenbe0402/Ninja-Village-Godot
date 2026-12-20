# Sandbox đối trừ độc lập

[combat.py](tools/combat.py) chỉ nhận đội a và d. Mỗi đội là danh sách có thứ tự với ba số nguyên dương instance, template, power nhỏ hơn 2^53 để trao đổi với JavaScript. Instance duy nhất toàn trận. Template trùng được. Không nạp log, damage, fr, kỹ năng hay thú. Đầu hàng giao tranh, trừ min của hai power cho cả hai. Đơn vị thắng giữ số dư. Mỗi lần có ít nhất một đơn vị rời hàng. Trận có hai đội không rỗng kết thúc trong tối đa a+d−1 lượt.

- **INFERRED_VALIDATED** · Phép trừ cơ bản được reviewer phê duyệt.
- **REMAKE_DECISION** · Thay ngay mọi người về 0, kể cả hai người cùng lượt. Nếu chỉ còn một bên, hiển thị bên đó thắng. Mỗi event lưu delta, số còn lại trước thay người, ID bị loại, kích thước đội và bốn vị trí đầu hàng trước/sau. Danh sách sống sót cuối là đầy đủ.
- **UNKNOWN** · Nếu cùng hết đội trả winner null. Đội rỗng từ đầu không phát event. Trình xem cần ít nhất một event.

[Đội mẫu](teams.json) → [sự kiện](evidence/sandbox.json). Bản sao 101 và 103 cùng template 114. Lượt 1 còn 500, lượt 2 cả 101 và 202 bị loại. Lượt 3 bên thủ còn 260. Lượt 4 bản sao 103 thắng với 120. Có thể xem trong video từ giây 60,7 hoặc bấm Sandbox.

## Thử đội khác trên bản sao đã giải nén

```sh
python3 tools/combat.py teams.json -o /tmp/tran.json
node tools/recast.js /tmp/tran.json
node tools/bake.js
```

Lệnh thứ hai ghi lại riêng track sandbox trong web/data.js, mở lại index.html để xem. Lệnh cuối chỉ cần cho Godot và bộ đo Java. Dùng bản sao vì các tệp sinh lại làm thay đổi manifest. Template chưa có ảnh sẽ hiện ID và biểu tượng mặc định, không dùng để tính thuộc tính.
