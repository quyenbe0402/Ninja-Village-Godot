"""Run from research/gameplay-reference in workspace after final screenshot selection."""
import json,hashlib,re,collections
from pathlib import Path
D=Path
A=D('../../03-godot/data/skins')
S={}
def group(key,name,skins,layout,buttons,transition,pics='',vids=''):
    assets=[]
    for n in skins.split():
        p=A/(n+'Skin.json')
        data=json.loads(p.read_text())['elements']
        assets.append(dict(path='03-godot/data/skins/'+p.name,sha256=hashlib.sha256(p.read_bytes()).hexdigest(),elements=[{k:v[k] for k in ['id','source','rect'] if k in v} for v in data if v.get('source')][:5]))
    S[key]=dict(title=name,ui_layout=layout,buttons=buttons,navigation=transition,source_A=assets,source_C=[],screenshots=[],videos=[])
    for p in pics.split():attach(key,D('evidence/ui/runtime/'+p+'.png'))
    for v in vids.split():attach(key,D('evidence/ui/runtime/'+v+'.mp4'))
def attach(key,p):
    assert p.is_file(),p
    S[key]['videos' if p.suffix=='.mp4' else 'screenshots'].append(p.as_posix())
group('entry','Guest & Server','LoginWindow SelectServerWindow SelectFristNinjiaWindow','Hộp đăng nhập giữa màn hình, danh sách máy chủ dọc, hàng bốn thẻ khởi đầu.','Guest Mode mở cảnh báo. Continue giữ hồ sơ khách. Enter vào server đã chọn.','Login → S84 → chọn ninja → Begin Journey → làng','login guest continue enter intro','guest')
group('village','Village','HomeUI VillageArea VillageSquad BuildingListWindow CommercialBuildingInfoWindow FightBuildingWindow','Thanh cấp, EXP, vàng, năng lượng và đội ở trên. Bản đồ kéo ngang giữa màn hình, menu sáu mục ở đáy.','Chạm công trình mở Enter. Ô đất trống mở Build. Utility và Combat đổi nhóm. Complete Now trên Ramen trong hướng dẫn cho vàng.','Village → ô đất → Build → nhóm công trình. Village → Ichiraku Ramen → Enter → sản lượng','begin recruit space village buildings build2 buildcombat buildcombat2 ramen6 ramen7 ramen8','tutorial village')
group('house','Ninja House','NinjiaHomeWindow PumpingNinjiaWindow RandomForNinjiaWindow','Thẻ mới phía trên, bốn người tuyển xếp lưới 2 × 2.','Chạm giá để tuyển trong hướng dẫn. Thẻ nhận được chuyển vào danh sách.','Làng → Ninja House → Enter → Genin → Chunin → Jonin → Kage → Team','house hire genin draw chunin return jonin kage reward','hire team')
group('formation','Formation','SetSquadWindow SquadArea NinjiaChangeSquadControl','Hàng thẻ có ô trống hoặc khóa và tổng ATK/DEF. Nhân vật hiện ở giữa.','Chọn ô thứ hai, Add, chọn thẻ để xem trước tổng. Add xác nhận.','Team → ô trống → Switch Ninja → Add → Team','team list pick add go team4','team')
group('inventory','Inventory','SelectNinjiaWindow GalleryWindow GalleryNinjiaControl BackpackPageControl','Switch Ninja nhóm theo sao. Gallery có tab bên trái, lưới ba cột và phân trang riêng từng nhóm.','Prev và Next chuyển trang. Thẻ đã mở dẫn tới Ninja Info. Dấu hỏi hiện lời mời quay, Cancel đóng.','Team → Switch Ninja hoặc Gallery → Ninja → Info. Kho sưu tầm khác danh sách sở hữu.','list pick','team')
group('detail','Ninja Detail','NinjiaIntroductionWindow NinjiaInfoControl','Thẻ và mô tả trên cùng, cột thao tác bên phải, chiêu và duyên ở dưới.','Chạm chân dung mở chi tiết. Upgrade mở thẻ tiêu hao. Chiêu mở mô tả.','Team → chân dung → Ninja Info hoặc Gallery → thẻ đã mở','detail bonds sdetail','campaign equipment')
group('skill','Ninjutsu','NinjiaSkillControl SkillInfoWindow','Hai khối chiêu chính và phụ xếp dọc, mức và ổ khóa trên biểu tượng.','Chạm biểu tượng để xem điều kiện và tỷ lệ. Vuốt lên xem phần còn lại. Chưa bấm Refine.','Team hoặc Gallery → Ninja Info → biểu tượng → mô tả','skill1 sasuke sasuke2','village equipment')
group('gear','Equipment','NinjiaEquipmentControl EquipmentSelectWindow EquipmentIntroductionWindow','Ô vũ khí, giáp và bảo vật bên phải. Kho chia theo sao, Info và Equip ở đáy.','Chọn giáp để xem trước DEF. Info mở chi tiết. Không dùng xem trước làm kết quả đã mặc.','Team → Add Armor → Change Equip → Info → đóng','armor armorback robe','equipment')
group('bond','Bonds','NinjiaGroupSkillInfo NinjiaIntroductionWindow','Danh sách Bond Set Effect bên dưới chiêu, mỗi dòng có điều kiện và thuộc tính.','Vuốt lên để đọc các dòng bị khuất. Không xác nhận cộng dồn.','Ninja Info → cuộn tới Bonds','sbond bonds','equipment')
group('upgrade','Upgrade','NinjiaUpgradeWindow NinjiaUpgradePageControl PlayerUpgradeWindow','Lưới nguyên liệu theo sao, EXP dự kiến và phí ở đáy. Hộp thành công cho chỉ số mới.','Chọn thẻ tăng tổng EXP và phí. Upgrade tiêu thẻ. Confirm đóng. Bảng lên cấp người chơi là luồng riêng.','Ninja Info → Upgrade → Confirm. Story → lên cấp người chơi','upgrade1 upgrade2 upgrade3 cost success keep lvl3 lv5','campaign progress normal')
group('campaign','Campaign','PlotTaskWindow PlotTaskDetailWindow TaskDetailControl TaskRewardControl','Bản đồ chương, tab ải, danh sách nhiệm vụ có năng lượng, thưởng, tiến độ.','Execute chạy nhiệm vụ. Keep nhận vật phẩm. Quick Clear ở ải cuối đã mở cảnh chiến đấu.','Story → Story Mode → Normal → chương → nhiệm vụ → trận','chapter chapter1 task1 execute lv2 first normal m23 m24 m24after check boss2','campaign normal')
group('battle','Battle','','Hai dải đội trên và dưới, ATK và DEF hai bên, đấu thủ giữa màn hình.','Speed và Skip hiện trong trận. Quan sát phát tự động, chưa thử hai nút.','Ải cuối → đối đầu → đổi người → WIN','boss battle fight2','campaign normal')
for f in ('battleUI.png','battleUI.json','battle_bg.jpg'):
    p='03-godot/egret/battle/'+f
    S['battle']['source_A'].append(dict(path=p,sha256=hashlib.sha256((D('../..')/p).read_bytes()).hexdigest()))
group('result','Battle Result','TaskRewardControl PlayerUpgradeWindow','WIN ở trên, tổng hai đội, thưởng, ba thẻ úp ở giữa.','Chọn thẻ giữa để lật thưởng. Back trở về Story và có thể hiện bảng lên cấp.','WIN → thưởng → Back → Story','victory prize fight22 drop2','campaign normal')
group('beast','Biju','BeastHomeWindow BeastSelectWindow BeastUpgradeExplainWindow BeastFragment','Thanh Biju dưới làng. Khi mở, thẻ ở trên và vòng mảnh ở giữa.','Chạm Biju trước cấp 7 hiện yêu cầu. Sau mở khóa, hướng dẫn dẫn qua mảnh, chiến đấu và tổng hợp.','Village → Biju → mảnh → tổng hợp → danh sách','biju','village')
group('training','Training House','NinjiaTrainingWindow NinjiaPotentialAddWindow NinjiaTraingMagicWindow','Tòa nhà có biểu tượng ninja đen, nút Enter nổi. Train trong Ninja Info là chức năng khác.','Chạm nhà rồi Enter hiển thị điều kiện cấp 10 khi cấp thấp. Cấp 10 chọn Potential, chọn ninja, tăng DEF bằng Normal. Senjutsu yêu cầu cấp 30.','Village → Training House → Enter. Ninja Info → Train','traininghouse training train','training equipment')
group('altar','Altar','BeastArea BeastSelectWindow','Bàn thờ trên bản đồ, ô chỉ định Biju và hướng dẫn trong cửa sổ.','Biju → Summon → chọn thú → Summon. Altar Info hiện bonus theo cấp.','Làng → Biju → Summon → chọn Biju')
for p in sorted(D('evidence/ui/collection').glob('*.png')):
    s=p.stem
    attach('skill' if s.endswith(('_a','_b')) else 'bond' if s.endswith('_bond') else 'detail' if s in ('genin','kiba','mizuki','sakura','sasuke') else 'inventory',p)
def route(s):
    for pattern,key in [('^q52br|^q44','upgrade'),('^q|^pre','campaign'),('^card','upgrade'),('pill|senjutsu|house10','training'),('^end10|^arena','village'),('^complete','beast'),('upgradebeast|beast|biju','beast'),('bonus','altar'),('server','entry'),('entry|home|build|ramen','village'),('level|^lv|complete|upgrade','upgrade'),('team|squad|formation','formation'),('altar|pick7|assigned|set[789]|description7','altar'),('frag|biju|beast|shuk|synth|summon|tutorialfight','beast'),('prize|win|result','result'),('boss|fight|battle','battle'),('state|stage|map|mission|story|task|reward|next|drop|ch[0-9]|^a[0-9]|^r[0-9]|campaign','campaign'),('train|potential','training'),('card|ninja|detail|evolve','detail'),('gear|equip','gear')]:
        if re.search(pattern,s.lower()):return key
    print('Review category:',s)
    return 'other'
for p in sorted(D('evidence/new').glob('*')):
    if p.suffix not in ('.png','.mp4'):continue
    k=route(p.stem)
    if k=='other' and k not in S:group('other','Bổ sung','','Xem trực tiếp ảnh bổ sung.','Chưa phân loại thao tác.','Chưa xác minh')
    attach(k,p)
allfiles={p.as_posix() for root in ['evidence/ui','evidence/new'] for p in D(root).rglob('*') if p.suffix in ('.png','.mp4')}
used={v for t in S.values() for q in ['screenshots','videos'] for v in t[q]}
if allfiles-used: print('MISSING',allfiles-used)
assert used==allfiles
for key,t in S.items():
    t['source_C']={'type':'runtime, UI only','reference':t['screenshots'][0],'binary_asset':None}
info={'scope':'APK A 1.0.6 làm chuẩn. Các asset A là gợi ý chức năng đối chiếu trong workspace, chưa xác nhận trùng pixel. APK C 8.1 chỉ cung cấp ảnh và video quan sát. Không trích tệp từ cache.','counts':dict(collections.Counter(D(p).suffix for p in used)),'screens':S}
print(info['counts'])
D('UI_REFERENCE_MAP.json').write_text(json.dumps(info,ensure_ascii=False,indent=2)+'\n')
from html import escape
page="""<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Thư viện màn hình · S84</title><style>
body{font:16px/1.55 system-ui;color:#e9ecef;background:#11212b;margin:auto;padding:24px;max-width:1180px}a{color:#a6eddc;text-decoration:none}h1,h2{color:#ffcf80}section{border-top:1px solid #68828b;margin-top:32px}nav a,article a{padding:6px 12px;background:#203d4a;display:inline-block;border-radius:8px;margin:3px}a:hover{background:#355969}div{display:grid;grid-template-columns:repeat(auto-fill,minmax(135px,1fr));gap:10px;margin-top:20px}img{display:block;width:100%;border-radius:7px}small{color:#9abacb;overflow-wrap:anywhere}details{margin-top:1em}summary{cursor:pointer}div a{padding:5px;border-radius:8px}</style><header id="top">PHASE 05　 /　 S84<h1>Thư viện màn hình</h1>"""+info['scope']+f"""<p>{info['counts']['.png']} ảnh · {info['counts']['.mp4']} video. Bấm ảnh để mở bản đầy đủ. Nhãn đầu chỉ thư mục nguồn.</p></header><nav>"""
for key,t in S.items():page+=f'<a href="#{key}">{t["title"]}</a>'
page+='</nav>'
for key,t in S.items():
    page+=f"""<section id="{key}"><h2>{t['title']}</h2><a href="#top">↑ Mục lục</a><p>{t['navigation']}</p>{t['ui_layout']} {t['buttons']}<details><summary>Đối chiếu asset A</summary>"""+''.join('<small>'+r['path']+'</small><br>' for r in t['source_A'])+'</details><article>'
    for p in t['videos']:page+=f'<a href="{p}">▶ {D(p).stem}</a>'
    page+='</article><div>'
    for p in t['screenshots']:page+=f'<a href="{p}"><img loading="lazy" width="144" style="aspect-ratio:720/1520" src="{p}" alt="{D(p).stem}"><small>{D(p).parent.name} / {D(p).stem}</small></a>'
    page+='</div></section>'
D('UI.html').write_text(page+'</html>')
