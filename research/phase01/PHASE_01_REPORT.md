# Phase 01 · Hồ sơ gửi ChatGPT Chief Reviewer

**Trạng thái đề nghị kiểm định.** Đã tái tạo trận mẫu và kiểm tra riêng phép va chạm. Chưa chứng minh thuật toán sinh trận. Chưa chuyển Phase 02 hoặc chọn engine. Toàn bộ nghiên cứu chạy cục bộ trên các tệp đã trích ở Phase 00 và video được cung cấp. Giữ nguyên Godot, hai APK và hồ sơ Phase 00.

## Kết quả chính

| Hạng mục | Kết quả có thể kiểm tra | Giới hạn |
|---|---|---|
|[Replay](BATTLE_REPLAY_REPORT.md)|14 vòng, 39 hành động. Còn một bản sao 135188 với ATK 9. Phe công thắng, trùng fr=1.|5 và 9 có bằng chứng JS và thử tổng hợp, vắng trong mẫu.|
|[Công thức](COMBAT_FORMULA_VERIFICATION.md)|14/14 va chạm khớp cả hai vế. Xóa toàn bộ sát thương opcode 4 cùng fr vẫn tái lập 39 bước. Đối chứng âm phát hiện sai 1.|Bốn trường hợp kỹ năng sai khi chỉ nhân tỷ lệ cơ bản.|
|[Registry](SKILL_REGISTRY.json) và [schema](SKILL_SCHEMA.json)|1.825 bản ghi theo chủ sở hữu hoặc cấp. Từng raw truy ngược chính xác qua JSON Pointer.|Mô tả không bảo đảm xác suất hiệu dụng.|
|[Video](VIDEO_EVIDENCE.tsv)|105 ca có hình, gồm 84 cặp giao tranh và 21 biến đổi khác. [11 đoạn](evidence/video/clips.tsv) để xem chuyển tiếp.|Nhiều nền tảng và bản ghi trùng, mẫu chọn thủ công.|
|[Truy vết](UNKNOWN_MECHANICS_UPDATED.md)|Ba đường nhận kết quả của A và một đường native của B. Có căn cứ phân biệt nạp dữ liệu, phát lại và tính chỉ số đội hình.|Chưa xác định RNG, phân xử hòa và thuật toán kích hoạt.|
|[Hoạt ảnh](ANIMATION_FEASIBILITY.md)|A dựng chuyển động Tsunade và hai hiệu ứng Sakura, Naruto. B dựng skeleton XML 100A. Tổng 5 APNG.|Chưa xác minh clip đánh riêng và thời gian nội suy B.|
|[Đặc tả](MASTER_GAME_SPEC.md)|Tách chứng cứ mã, dữ liệu, quan sát, suy luận, điểm chưa biết và quyết định mới.|Chưa thêm luật remake.|

## Phạm vi dữ liệu kỹ năng

[Thống kê](evidence/registry_stats.json) và [bảng nguồn](evidence/sources.tsv) dùng riêng A 1.0.6. Các số lượng dưới đây tính theo bản ghi để giữ khác biệt giữa những nhân vật dùng chung ID.

| Bảng nguồn | Đơn vị ghi | Số bản ghi | Diễn giải |
|---|---|---:|---|
|[NinjiaSkillInfo](evidence/A/NinjiaSkillInfo_En.json)|chủ / skill|346|199 khóa chủ, 237 mã kỹ năng, 289 mô tả được trích tỷ lệ kích hoạt.|
|[NinjiaMagicSkillInfo](evidence/A/NinjiaMagicSkillInfo_En.json)|skill|12|Giữ điều kiện theo loại đối thủ và mô tả tăng hiệu lực.|
|[Beast](evidence/A/Beast_En.json)|thú / cấp|100|10 thú × 10 cấp. Tách passive và hiệu ứng. animation_key lấy theo JS 1371270, skill_id để trống khi không có khóa riêng.|
|[GroupSkill](evidence/A/GroupSkill_En.json)|chủ / duyên|1367|482 mã. Giữ gstype, các điều kiện ID khác 0 và giá trị gsattadd, gsdefadd. Nhánh đặc biệt cần đọc JS 12159.|
|[StringResources](evidence/A/StringResources_En.json)|khóa giao diện|1243|Giữ toàn bộ trong strings. 154 khóa được đánh dấu theo từ khóa để tra cứu, không tính thành kỹ năng.|

Trong registry, key định danh một hàng. evidence chứa tên nguồn và đường dẫn tới raw. VERIFIED_DATA xác nhận dữ liệu được trích. Các trường diễn đạt lại như target và trigger là nhãn hỗ trợ tìm kiếm do [bộ trích](tools/registry.py) nhận dạng từ văn bản. activation_probability tính theo phần trăm in trên mô tả. printed_percentages giữ thứ tự số trong phần hiệu ứng, không tự suy dấu hay thứ tự áp dụng. null dành cho thông tin chưa xác định hoặc nguồn không cung cấp. stacking_rule của duyên dẫn đến phép cộng đội hình riêng. Các mô tả mơ hồ, đa ngôn ngữ và thiếu ký hiệu vẫn còn trong raw.

## Phương pháp và độ phủ video

[Xuất xứ và SHA-256](evidence/video/sources.tsv) ghi kích thước, FPS và thời lượng của cả 8 file. Sàng lọc theo khung mẫu bằng FFmpeg, xem bảng ảnh và đọc thủ công các cặp có số rõ. [cases.tsv](tools/cases.tsv) lưu số trước và sau, [observations.py](tools/observations.py) tính chênh lệch và thử phép min cho nhóm contact. Trong VIDEO_EVIDENCE.tsv, thời điểm tính theo giây từ đầu video, hai cột ATK và DEF theo vị trí trái và phải. evidence liệt kê các ảnh ở khoảng đó. Các đoạn MP4 đã bỏ âm thanh, mốc kết thúc không bao gồm giây cuối.

| Nguồn | Tần suất rà | Contact / khác | Nhận xét |
|---|---|---:|---|
|[V5 WTF SAKURA](evidence/video/V5.jpg)|1 Hz|13 / 6|Hồi sinh, đổi người liên tiếp, Healing Jutsu khi bên kia đã về 0.|
|[V3 COME BACK IS NOT REAL](evidence/video/V3.jpg)|1 Hz|42 / 10|Vĩ thú, chuyển chỉ số, hồi sinh hàng loạt, khắc hệ.|
|[V2 Beautiful Mei Terumi](evidence/video/V2.jpg)|1 Hz|28 / 4|Tăng chỉ số, cướp, sai khác chữ nổi và số cuối ở giây 61–62.|
|[V8 UWP](evidence/video/V8.jpg)|0,2 Hz và 1 Hz từ 205 đến dưới 234 s|1 / 1|[Va chạm và tăng DEF](evidence/video/clips/V8-205-223.mp4), nền tảng riêng.|
|[V4 Windows Phone](evidence/video/V4.jpg)|1 Hz|0 / 0|[Big Ball Rasengan](evidence/video/clips/V4-85-90.mp4) rõ tên. Khung điện thoại nhỏ, chỉ dùng định tính.|
|[V6 WTF SAKURA](evidence/video/V6.jpg)|1 Hz|0 / 0|Cùng thời lượng, hình và mốc với V5 ở phần rà, khác mã băm. Tránh tính lặp.|
|[V1 Ninja Village](evidence/video/V1.jpg)|0,2 Hz|0 / 0|Không chọn được cặp đủ chắc trong các khung đã rà.|
|[V7 Pocket Ninja](evidence/video/V7.jpg)|0,2 Hz|0 / 0|Chưa có căn cứ đồng nhất trò chơi và phiên bản.|

**OBSERVED** · 84 cặp contact đã chọn khớp phép trừ. 21 ca còn lại gồm 6 khắc hệ, 4 sau khi về 0, 3 tăng, 3 hồi sinh, 2 cướp, 1 giảm, 1 chuyển và 1 hỗn hợp. Không dùng chúng để xác nhận opcode 4. Danh sách không bao phủ mọi khung hay mọi trận. Việc chọn khi nhìn thấy cả hai mốc có thể thiên lệch. [Các ngoại lệ](UNKNOWN_MECHANICS_UPDATED.md) giữ nguyên cả trường hợp đã đổi phân loại.

## Tái lập từ thư mục research/phase01 của gói

Môi trường đã thử dùng Python 3.14.4, Pillow 12.1.1 và jsonschema 4.19.2. Replay chỉ cần thư viện chuẩn. Không cần APK, công cụ dịch ngược hoặc máy chủ cho các lệnh sau. Chạy kiểm tra manifest trước khi tạo lại file nếu môi trường xuất ảnh khác phiên bản.

~~~sh
sha256sum -c MANIFEST.sha256
python3 tools/replay.py
python3 tools/verify.py
python3 tools/registry.py
python3 tools/animation.py
python3 -m unittest discover -s tests -v
~~~

[Nhật ký 14 kiểm thử](evidence/tests.log) bao gồm so sánh file theo byte, kiểm tra trùng ID mẫu, hồi sinh, trì hoãn, miễn nhiễm, 5 và 9, đổi fr, sai sát thương, schema, nguồn, ảnh và clip. [control.json](evidence/control.json) lưu phép thử ẩn dữ liệu.

Chỉ khi cần xuất lại dẫn chứng từ workspace gốc, chạy tools/targeted.py với thư mục work, evidence và decompiled của Phase 00 ở cấp cha. Để cắt lại video dùng FFmpeg và FFprobe 8.0.1, đủ tám MP4 đúng SHA-256 trong ../../00-nguon, rồi chạy tools/video.py, tools/observations.py và tools/clips.py lần lượt bằng Python. Không cần bước này để đọc tài liệu hoặc chạy kiểm thử. ZIP loại các APK, MP4 đầy đủ, cache và thư mục làm việc.

## Nội dung đề nghị reviewer quyết định

Xem xét riêng độ tin cậy của replay, giả thuyết va chạm và giới hạn suy luận từ dữ liệu ngoài A. Bốn ca sai tỷ lệ kỹ năng, điều kiện hòa cuối trận và nguồn sinh thứ tự còn mở. Chưa có căn cứ để coi mô phỏng chiến đấu hoàn chỉnh đã được khôi phục.
