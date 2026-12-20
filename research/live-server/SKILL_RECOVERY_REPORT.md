# Kiểm tra 85 cặp chưa hỗ trợ

VERIFIED_DATA · Đọc trực tiếp NinjiaSkillInfo_En.json từ A theo ánh xạ ZIP Phase 00 và đối chiếu SKILL_IMPLEMENTATION_COVERAGE.json của Phase 03.1. 260 supported, 1 experimental, 85 unsupported. Tra theo owner và id, 85/85 khớp sname và có mô tả trùng nguyên văn. Tìm ID dưới dạng chuỗi chữ số có biên không phải số trong 13 JSON C không trả về ứng viên. Không loại trừ mã ID khác hoặc bảng ngoài APK.

Trong 85 cặp có 42 thiếu tỷ lệ hoặc lượng hiệu ứng, 13 chỉ biết giới hạn sau khi thua, 8 chưa rõ cấp mở ô, 5 thiếu quy luật theo số người chết và 17 trường hợp khác. evidence/skills85.json giữ từng lý do, nhóm và ô mở khóa. UNKNOWN về cơ chế còn thiếu của từng cặp.

VERIFIED_CODE · C tham chiếu skill.enc, skill_desc.enc, base_skill_desc.enc và randomskill_desc.enc. Chưa có nội dung để đối chiếu. Không dùng giới hạn số tướng heroSlots làm cấp mở kỹ năng. Không nâng trạng thái cặp nào.
