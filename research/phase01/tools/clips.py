"""Offline annotated windows. Keep original rate, remove audio."""
from video import V,E,sp,require_sources
from replay import tsv
import csv,hashlib
require_sources()
folder=E/'clips';folder.mkdir(exist_ok=True)
windows=[(2,52,64),(3,53,80),(3,172,178),(3,280,286),(3,324,332),(3,374,379),
         (4,85,90),(5,44,53),(5,91,105),(5,169,179),(8,205,223)]
rows=[]
for v,start,end in windows:
    src=V[v-1];out=folder/f'V{v}-{start}-{end}.mp4'
    sp.run(['ffmpeg','-loglevel','error','-y','-ss',str(start),'-i',str(src),'-t',str(end-start),
        '-an','-map_metadata','-1','-vcodec','libx264','-threads','3','-crf','17','-pix_fmt','yuv420p','-movflags','faststart',str(out)],check=True)
    sp.run(['ffmpeg','-loglevel','error','-xerror','-i',str(out),'-f','null','-'],check=True)
    rows.append(dict(video='V'+str(v),start_s=start,end_exclusive=end,file=out,sha256=hashlib.sha256(out.read_bytes()).hexdigest()))
tsv(E/'clips.tsv',rows)
