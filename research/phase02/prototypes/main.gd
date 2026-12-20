extends Node2D
# Each tick is self-contained. Seek through byte offsets, never hold the whole movie in RAM.
var movie: FileAccess
var offsets := PackedInt64Array()
var textures := {}
var mode := 0
var tick := 0.0
var speed := 1
var paused := false
var last_tick := -1
var last_sound := -1
var packet := {}
var audio := AudioStreamPlayer.new()
var buttons: Array[Button] = []
var bench := false
var start_us := Time.get_ticks_usec()

func _ready() -> void:
    bench = "--bench" in OS.get_cmdline_user_args()
    audio.stream = load("res://assets/hit.mp3")
    audio.volume_db = -6
    add_child(audio)
    for i in range(4):
        var button := Button.new()
        button.position = Vector2(22 + i * 171, 1162)
        button.size = Vector2(162, 88)
        button.add_theme_font_size_override("font_size", 24)
        button.pressed.connect(_press.bind(i))
        add_child(button)
        buttons.append(button)
    _select(0)
    if bench:
        _benchmark()

func _select(which: int) -> void:
    mode = which
    movie = FileAccess.open("res://movie%d.jsonl" % mode, FileAccess.READ)
    var count := int(movie.get_line()) + 1
    offsets.clear()
    for j in range(count):
        offsets.append(movie.get_position())
        movie.get_line()
    tick = 0
    last_tick = -1
    last_sound = -1
    paused = false
    _update_frame()

func _press(i: int) -> void:
    audio.stop()
    match i:
        0: _select(1 - mode)
        1:
            if tick >= offsets.size() - 1:
                _select(mode)
            else:
                paused = not paused
        2: speed = 1 if speed == 4 else speed * 2
        3: tick = offsets.size() - 1
    last_tick = -1
    _update_frame()

func _process(dt: float) -> void:
    if not bench and not paused:
        tick = minf(tick + dt * speed * 120, offsets.size() - 1)
        _update_frame()

func _update_frame() -> void:
    if int(tick) == last_tick:
        return
    last_tick = int(tick)
    movie.seek(offsets[last_tick])
    packet = JSON.parse_string(movie.get_line())
    if packet.cue and int(packet.id) != last_sound and not paused:
        audio.play()
        last_sound = int(packet.id)
    buttons[0].text = "Replay" if mode else "Sandbox"
    buttons[1].text = "Restart" if tick >= offsets.size() - 1 else ("Play" if paused else "Pause")
    buttons[2].text = "%dx" % speed
    buttons[3].text = "Skip"
    queue_redraw()

func _draw() -> void:
    for cmd in packet.out:
        match cmd[0]:
            "b":
                draw_rect(Rect2(cmd[1],cmd[2],cmd[3],cmd[4]),Color(Color.from_string(cmd[5], Color.WHITE), cmd[6]))
            "t":
                draw_string(ThemeDB.fallback_font,Vector2(cmd[2]-360,cmd[3]),cmd[1],HORIZONTAL_ALIGNMENT_CENTER,720,int(cmd[4]),Color(Color.from_string(cmd[5], Color.WHITE), cmd[6]))
            "i":
                if not textures.has(cmd[1]):
                    textures[cmd[1]] = load("res://assets/%s.png" % cmd[1])
                var tex: Texture2D = textures[cmd[1]]
                var src := Rect2(cmd[8],cmd[9],cmd[10],cmd[11])
                if src.size.x == 0:
                    src.size = tex.get_size()
                var rect := Rect2(cmd[2],cmd[3],cmd[4],cmd[5])
                if cmd[7]:
                    rect.size.x = -rect.size.x
                draw_texture_rect_region(tex,rect,src,Color(1,1,1,cmd[6]))

func _benchmark() -> void:
    await RenderingServer.frame_post_draw
    print("first_ms ",(Time.get_ticks_usec()-start_us)/1000.0)
    for trial in range(4):
        var begin := Time.get_ticks_usec()
        for m in range(2):
            _select(m)
            for j in range(120):
                tick = (offsets.size()-1)*j/120.0
                _update_frame()
                await RenderingServer.frame_post_draw
                if trial == 0 and j == 0:
                    get_viewport().get_texture().get_image().save_png("user://probe%d.png" % m)
        print("trial ",trial," fps ",240000000.0/(Time.get_ticks_usec()-begin))
    get_tree().quit()
