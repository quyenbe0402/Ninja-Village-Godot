# Screen 1 - main menu.
extends Control

var app: Control
var params: Dictionary = {}

func _ready() -> void:
	var root := VBoxContainer.new()
	root.set_anchors_preset(Control.PRESET_FULL_RECT)
	root.add_theme_constant_override("separation", 14)
	add_child(root)

	root.add_child(UiKit.label("NINJA VILLAGE", 30, UiKit.ACCENT))
	root.add_child(UiKit.label("Battle Lab ngoại tuyến · Phase 03", 17, UiKit.MUTED))
	var counts := AppState.engine_root.counts()
	root.add_child(UiKit.label(
		"%d thẻ gốc · %d dạng thẻ · %d bước tiến hóa · %d kỹ năng trực tiếp · %d loại kỹ năng" %
		[int(counts.get("root_cards_pid_0", 0)), int(counts.get("card_forms_isColl_1", 0)),
		 int(counts.get("evolution_steps_updateId_gt_0", 0)), int(counts.get("direct_skill_ids", 0)),
		 int(counts.get("direct_types", 0))], 15, UiKit.MUTED))
	UiKit.separator(root)

	var mode_color := UiKit.WARN if AppState.mode == "STRICT" else UiKit.OK
	root.add_child(UiKit.label("Chế độ hiện tại: %s" % AppState.mode, 18, mode_color))
	root.add_child(UiKit.label(
		"STRICT là mặc định và từ chối mô phỏng chiến đấu vì chưa có công thức gốc được kiểm chứng. " +
		"Chọn EXPERIMENTAL trong Cài đặt để chạy mô phỏng thử nghiệm.", 14, UiKit.MUTED))
	UiKit.separator(root)

	var menu := VBoxContainer.new()
	menu.add_theme_constant_override("separation", 10)
	root.add_child(menu)
	menu.add_child(UiKit.button("Bắt đầu trận", func(): app.show_screen("formation"), UiKit.ALLY))
	menu.add_child(UiKit.button("Bộ sưu tập thẻ", func(): app.show_screen("collection")))
	menu.add_child(UiKit.button("Đội hình thử nghiệm", func(): app.show_screen("formation")))
	menu.add_child(UiKit.button("Lịch sử trận", func(): app.show_screen("history")))
	menu.add_child(UiKit.button("Cài đặt", func(): app.show_screen("settings")))

	var spacer := Control.new()
	spacer.size_flags_vertical = Control.SIZE_EXPAND_FILL
	root.add_child(spacer)
	root.add_child(UiKit.label(
		"Mọi công thức chiến đấu là EXPERIMENTAL_ONLY. Không có kết nối máy chủ. " +
		"Dữ liệu lấy từ APK C 8.1 đã nghiên cứu, không chỉnh sửa.", 12, UiKit.MUTED))
