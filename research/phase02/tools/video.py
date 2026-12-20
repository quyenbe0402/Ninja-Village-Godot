"""Encode actual 24 fps GJS output. Sound follows the contact cue of the rendered frame."""
from pathlib import Path
import subprocess as sp,tempfile,json
with tempfile.TemporaryDirectory() as d:
    cues=list(map(int,sp.check_output(['gjs','tools/render.js','video',d]).split()))
    assert len(cues)==18
    filters=['[1:a]asplit=18'+''.join(f'[s{i}]' for i in range(18))]
    for i,f in enumerate(cues):filters.append(f'[s{i}]adelay={round(f*1000/24)}:all=1[h{i}]')
    filters.append(''.join(f'[h{i}]' for i in range(18))+'amix=inputs=18:normalize=0,volume=0.55[a]')
    Path('evidence/audio_frames.json').write_text(json.dumps(cues))
    sp.run(['ffmpeg','-loglevel','error','-y','-framerate','24','-i',d+'/%05d.png','-i','prototypes/assets/hit.mp3',
            '-filter_complex',';'.join(filters),'-map','0:v','-map','[a]','-c:v','libx264','-preset','fast','-crf','20',
            '-pix_fmt','yuv420p','-c:a','aac','-movflags','+faststart','evidence/battle.mp4'],check=True)
