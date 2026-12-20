from PIL import Image
import glob,sys
fs=sorted(glob.glob('work/'+sys.argv[1]+'[0-9][0-9].png'))
im=Image.new('RGB',(5*155,205*((len(fs)+4)//5)))
for i,f in enumerate(fs):im.paste(Image.open(f).crop((44,135,339,547)).resize((155,205)),(i%5*155,i//5*205))
im.save('work/grid.png')
