from pathlib import Path
import hashlib,zipfile,csv,json,html
from collections import Counter
R=Path('Ninja-Skills');R.mkdir(exist_ok=True)
def copy(f):
 p=R/f;p.parent.mkdir(exist_ok=True);p.write_bytes(Path(f).read_bytes())
def save(f,v):(R/f).write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n')
slots=json.load(open('work/slots.json'))
names=iter('sakura sasuke kiba mizuki genin'.split())
pages={}
with (R/'slots.csv').open('w',encoding='utf-8-sig') as f:
 w=csv.writer(f);w.writerow(['Group','Page','Position 1-9','State','Card'])
 for group,img,pos,score in slots:
  pages[img]=group
  w.writerow([group,img,pos,'locked' if score else 'visible','' if score else next(names)])
assert len(pages)==52 and len(slots)==436 and sum(x[3]==0 for x in slots)==5
for img in pages:copy(img)
for k in ['locked','iruka']:copy('images/'+k+'.png')
data=[
('Sakura',5,133,170,45,[('Enhanced Strength','A',1,'If there is any repeat Ninja in enemy’s team during battle, increases own BP by 36%','Đội địch có ninja trùng lặp → tăng BP bản thân 36%.','303/50012'),('Byakugo no Jutsu','A',30,'After winning the battle, has 35% to recover the Ninja by 25% of initial BP','Sau khi thắng, 35% cơ hội hồi 25% BP ban đầu.','303/50013')],['Đội hình 5 sao, DEF +57%. Câu “more than 5 more than 5★ Ninja” không rõ ngưỡng.','Konoha Obito → DEF +52%','Vũ khí và giáp 5★ → DEF +55%','Tsunade → DEF +55%']),
('Sasuke',4,170,133,35,[('Susanoo','B',1,'During battle, has 11% to increase own BP by 60%. Reduces BP by 40% of remainder next turn.','11% cơ hội tăng BP bản thân 60%. Lượt sau giảm 40% phần BP còn lại theo mô tả.','15/50024'),('Kagutsuchi','B',30,'During battle, has 18% to increase own BP by 16% of the current enemy','18% cơ hội tăng BP bản thân bằng 16% của đối thủ hiện tại.','15/50109')],['Naruto → ATK +35%','Madara → ATK +35%','K. Sword → ATK +30%','Itachi → ATK +35%']),
('Kiba',3,117,88,13,[('Garoga','C',1,'During battle, has 17% to increase own BP by 15%','17% cơ hội tăng BP bản thân 15%.','35/50126')],['Shino và Hinata → ATK +35%','Kurenai → ATK +35%','Akamaru → ATK +30%']),
('Mizuki',2,78,104,9,[('Power of Tiger','D',1,'During battle, has 6% to increase own BP by 35%. Reduces BP by 25% of remainder next turn.','6% cơ hội tăng BP bản thân 35%. Lượt sau giảm 25% phần BP còn lại theo mô tả.','11/50151')],['Naruto → DEF +30%','Iruka → DEF +20%']),
('Konoha Genin',1,90,68,5,[],['Iwa Genin, Sand Genin, Mist Genin và Cloud Genin → DEF +30%'])]
cards=[]
with (R/'skills.csv').open('w',encoding='utf-8-sig') as f:
 w=csv.writer(f);w.writerow(['Ninja','Stars','Slot','Skill','Rank','Lv UI','Effect EN','Hiệu ứng','A candidate','Evidence'])
 for name,stars,atk,df,third,skills,bonds in data:
  stem=name.lower().split()[-1];pic='images/'+stem+'.png';copy(pic)
  bondpic='images/'+stem+'_bond.png' if skills else pic;copy(bondpic)
  card=dict(name=name,stars=stars,collection_atk=atk,collection_def=df,third_icon=third,info=pic,bonds=bonds,bond_image=bondpic,skills=[])
  for idx,(title,rank,lv,en,vi,a) in enumerate(skills):
   src='images/'+stem+'_'+'ab'[idx]+'.png';copy(src)
   card['skills'].append(dict(slot=idx+1,title=title,rank=rank,level_shown=lv,effect=en,vi=vi,A_candidate=a,source=src))
   w.writerow([name,stars,idx+1,title,rank,lv,en,vi,a,src])
  cards.append(card)
save('skills.json',cards)
body="""<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width, initial-scale=1"><title>Kho Ninja · S84</title><style>body{background:#101923;color:#f5f3ec;font:17px/1.55 system-ui;max-width:960px;margin:auto;padding:24px}a{color:#8ddcdc}h1,h3{color:#ffd481}article{background:#1c2937;padding:18px 24px;margin:18px 0;border-radius:15px}summary{cursor:pointer}small{color:#c1cfe4}a{display:inline-block;margin-right:10px}img{max-width:340px;width:100%}</style><small>POCKETNINJA · S84 · 18/12/2026</small><h1>Kho kỹ năng Ninja</h1>436 ô trên 52 trang · 5 thẻ mở · 6 chiêu · 14 duyên<p>Ảnh chụp từ kho C. Lv là cấp ghi trên cửa sổ chiêu. Chưa kiểm nghiệm xác suất hoặc thứ tự kích hoạt. BP giữ nguyên theo game. Bấm vào tên chiêu để xem ảnh.</p>"""
for c in cards:
 body+=f"""<article><h2>{c['name']} · {c['stars']}★</h2><a href="{c['info']}">Thẻ trong kho</a> ATK {c['collection_atk']} · DEF {c['collection_def']}"""
 if not c['skills']:body+='<p>Mục Ninjutsu trống.</p>'
 for s in c['skills']:
  body+=f"""<h3><a href="{s['source']}">{s['title']}</a> {s['rank']} · Lv {s['level_shown']}</h3>{s['vi']}<p><small>{s['effect']}</small></p>"""
 body+=f"""<details><summary>Duyên ({len(c['bonds'])})</summary><ul>"""+''.join('<li>'+x+'</li>' for x in c['bonds'])+f"""</ul><a href="{c['bond_image']}">Ảnh điều kiện</a></details></article>"""
body+='''<h2>Giới hạn và đối chiếu A</h2><p>431 ô dấu hỏi. Thử <a href="images/locked.png">Sasuke 5★</a>và <a href="images/iruka.png">Iruka 2★</a>đều hiện lời mời quay capsule. Đã hủy. Không gán kỹ năng theo tên trùng. Cùng một ninja có nhiều phiên bản.</p><p>Mizuki là ứng viên A 11/50151 trong 85 cặp chưa hỗ trợ. C ghi Lv 1 và giảm 25% phần dư, A mô tả còn 25%. Kiba A 35/50126 tăng 5%, C tăng 15%. Không chuyển luật sang A. Sakura trong kho hiển thị 133/170, khác 173/210 trên thẻ đã tuyển cấp 1. Duyên Sasuke dùng thêm ảnh Ninja Info từ phiên gameplay trước trên cùng hồ sơ. Bản chép tiếng Anh đã nối các dòng bị ngắt.</p><h2>Trang Ninja theo nhóm</h2>'''
for g in dict.fromkeys(pages.values()):
 body+='<p>'+g+'★ · '+str(sum(row[0]==g for row in slots))+' ô<br>'+''.join(f'<a href="{p}">{p[-6:-4]}</a>' for p,v in pages.items() if v==g)+'</p>'
(R/'index.html').write_text(body)
def sha(b):return hashlib.sha256(b).hexdigest()
fs=sorted(x for x in R.rglob('*') if x.is_file() and x.name!='MANIFEST.sha256')
m=R/'MANIFEST.sha256';m.write_text(''.join(f'{sha(p.read_bytes())}  {p.relative_to(R)}\n' for p in fs))
z=Path('Ninja-Skills-S84.zip')
with zipfile.ZipFile(z,'w',zipfile.ZIP_DEFLATED,compresslevel=1) as a:
 for p in fs+[m]:a.write(p,p.relative_to(R))
with zipfile.ZipFile(z) as a:
 assert a.testzip()==None
 for l in m.read_text().splitlines():
  h,p=l.split('  ');assert sha(a.read(p))==h
Path(str(z)+'.sha256').write_text(sha(z.read_bytes())+'  '+z.name+'\n')
print(len(fs),z.stat().st_size,Counter(r[0] for r in slots))
