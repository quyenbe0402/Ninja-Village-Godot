# Visual battle - rendered proof

These PNGs and the MP4 come from the real battle screen, not from a mock.
They were captured with `research/phase03-c81/godot/tools/capture_battle_frames.tscn`
at the project base resolution 720x1280, against real card data and the
`SEQUENTIAL_BP_V2` combat model (seed 12345, formation "Ghi hình 3v3").

| File | What it shows |
|---|---|
| `01-battle-start.png` | Battle start: two combatants facing each other, cards with portrait, name, level, star, style, BP bar, active badge, reserve order with the next ninja marked. |
| `02-skill-activation.png` | Skill activation: skill name banner, gold glow ring on the acting ninja, BP bar changed after the skill. |
| `03-impact-damage.png` | BP collision: attacker moved toward the target, impact rings, screen flash, damage numbers rising above each combatant (lethal one is larger and gold). |
| `04-death.png` | Death: dimmed, tilted card with the "GỤC" stamp and crossed portrait. |
| `05-replacement.png` | Replacement: the reserve ninja enters with a scale/fade and a ring; the reserve list drops the ninja who entered. |
| `06-battle-end.png` | Victory: "THẮNG LỢI" overlay with winner line, seed/model detail and the buttons "Xem kết quả" and "Đấu lại"; the full event log stays visible. |
| `07-defeat.png` | Defeat: "THẤT BẠI" overlay from a second real battle (seed 777, weak allies), with the enemy winner line and a defeated ally card. |
| `battle-playthrough.mp4` | One full battle at 2x speed (14.7 s, 480x854), captured frame by frame from the running screen; the clip keeps running until the victory overlay has fully faded in. |

All PNGs are 720x1280 (the project base resolution). The MP4 is 480x854.
The capture renders into an offscreen 720x1280 viewport, so the images keep that size
even when the desktop window is smaller. These previews are committed on purpose;
`.gitignore` has an explicit exception for `docs/visual-battle/*.png` and `*.mp4`.

## How to regenerate

```bash
GODOT=/home/hieu/tools/Godot_v4.8-stable_linux.x86_64
cd /path/to/Ninja-Village-Godot
NINJA_VILLAGE_TEST_STORAGE=1 NINJA_CAPTURE_DIR="$PWD/docs/visual-battle" \
  $GODOT --path research/phase03-c81/godot res://tools/capture_battle_frames.tscn -- --mode=frames

NINJA_VILLAGE_TEST_STORAGE=1 NINJA_CAPTURE_DIR=/tmp/battle-video \
  $GODOT --path research/phase03-c81/godot res://tools/capture_battle_frames.tscn -- --mode=video
ffmpeg -y -framerate 10 -i /tmp/battle-video/video/frame_%04d.png \
  -vf "scale=480:-2" -c:v libx264 -pix_fmt yuv420p \
  docs/visual-battle/battle-playthrough.mp4
```

`NINJA_VILLAGE_TEST_STORAGE=1` keeps the capture away from the player's real save files.
The capture needs a display (it renders a window); `--headless` cannot save viewport images.

## Art that is still missing

No original game art exists in this repository. Everything visible is drawn from
Godot nodes: colors, panels, circles, lines and text. Needed art:

1. Ninja portrait or bust for each form (2D, transparent background, at least 160x160).
2. Idle / attack / hit / defeated sprite frames per ninja, or a spritesheet per form.
3. Skill activation effect (aura, flash or particle sheet) matching the original look.
4. Impact/hit spark animation.
5. Battle background (the current one is a few drawn bands plus hills and a moon).
6. Team and enemy card frame art (the current frames are plain rounded panels).
7. Icon set for statuses (poison, counter, immunity, ...) - statuses are plain text now.
8. UI font with full Vietnamese support (the default Godot font is used).

Until real art arrives, these placeholders keep the screen readable and honest:
they never pretend to be the original visuals.
