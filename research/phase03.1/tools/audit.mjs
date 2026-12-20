import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {BattleSimulator} from '../src/core.ts'
import {skillSlots} from '../src/stats.ts'
import db from '../src/catalog.json' with {type:'json'}
import example from '../example.json' with {type:'json'}
const read=f=>JSON.parse(fs.readFileSync(f)),write=(f,x)=>fs.writeFileSync('evidence/'+f+'.json',JSON.stringify(x,null,2)+'\n')
const rows=read('SKILL_IMPLEMENTATION_COVERAGE.json').rows
write('naruto-after',read('evidence/naruto-before.json').map(({input})=>{
    const r=new BattleSimulator(db,input).run()
    return {input,draws:r.draws,used:r.events.filter(e=>e.kind==='skill').map(e=>e.id)}
}))
write('unlock-matrix',Object.entries(db.ninja).map(([id,t])=>({
    owner:+id,stars:+t.nstar,slots:Object.fromEntries([1,29,30,60].map(level=>[level,skillSlots(t,level)]))
})))
write('seed-checks',[0,1,29,30,42,60,106,107,4294967295].map(seed=>{
    const r=new BattleSimulator(db,{...example,seed}).run()
    return {seed,result:r.result,events:r.events.length,draws:r.draws.length,survivors:r.events.at(-1).after,
        compactSHA256:createHash('sha256').update(JSON.stringify(r)).digest('hex')}
}))
const groups=Object.groupBy(rows,r=>r.group)
let md=`# Phân tích kỹ năng theo cơ chế

Từ 346 cặp chủ sở hữu và kỹ năng, Phase 03 đã có 22 cặp Strict và 1 cặp thử nghiệm. Kiểm tra từng câu mô tả của 323 cặp còn lại cho kết quả 238 cặp mới và 85 cặp tiếp tục để ngỏ. Tổng Strict là 260. Không có bản ghi nào tự nhận tham số của nhân vật khác.

[Danh mục chi tiết](SKILL_IMPLEMENTATION_COVERAGE.json) · [45 mẫu câu đã rà soát](tools/descriptions.json) · [Bộ biên dịch ngoại tuyến](tools/compile-skills.mjs) · [Tham số đã sinh](src/definitions.ts)

Mỗi câu giữ nguyên dấu câu, thứ tự và đơn vị. Thay riêng các số kèm dấu phần trăm để nhận dạng câu trong danh sách cho phép. Câu lạ làm dừng build. Giá trị tham số lấy lại từ chính dòng đó. Với dual, kiểm tra hai tỷ lệ bằng nhau. Các câu residual có cách viết khác nhau được ghi riêng. Câu song ngữ của 154/60009 nói hồi một đồng minh đã chết, khác 154/60010 hồi cả nhóm. Không phân loại bằng tên chiêu hoặc chỉ bằng mã.

| Cơ chế | Tổng | Chưa hỗ trợ trước | Thêm vào Strict | Còn thiếu | Lý do giữ lại |
|---|---:|---:|---:|---:|---|
`
for(const g of Object.keys(groups).sort()){
    const a=groups[g], b=a.filter(x=>x.previous==='unsupported'),c=b.filter(x=>x.rule)
    md+='| '+[g,a.length,b.length,c.length,b.length-c.length,[...new Set(b.filter(x=>x.reason).map(x=>x.reason))].join(' ')||'—'].join(' | ')+' |\n'
}
md+=`
## Kiểm tra các biến thể ưu tiên

Bảng dưới dùng tên trong A để tra cứu sau khi phân loại. Cột số liệu theo đúng thứ tự xuất hiện trong câu. Với duplicate chỉ có tỷ lệ hiệu ứng. Với immune chỉ có xác suất.

| Tên | Chủ / chiêu | Cơ chế | Số liệu % | Trạng thái |
|---|---|---|---|---|
`
for(const r of rows.filter(r=>/Sakura|Obito|Mei Terumi|Hashirama|Madara|Naruto|Sasuke/i.test(r.ownerName))){
    md+='| '+[r.ownerName,r.owner+'/'+r.id,r.group,r.numbers.join(', '),r.status].join(' | ')+' |\n'
}
md+=`
## Bằng chứng

Mỗi định nghĩa trong danh mục có trường provenance. VERIFIED_DATA chỉ mô tả giá trị hoặc đối tượng có trong câu A. REMAKE_DECISION mô tả cách bộ mô phỏng đặt mốc, chọn cơ số, thứ tự hoặc chồng hiệu ứng. Tỷ lệ in trong câu được dùng làm ngưỡng RNG theo chính sách remake. Ví dụ, duplicate kiểm đội hình ban đầu và giữ chính sách 100% khi thỏa vì câu không ghi xác suất. Không coi 100% là dữ liệu nguồn. Giá trị 0 trong immune chỉ là trường số không sử dụng. Riêng 118/50019 giữ mức trần 80% trong Experimental. Không triển khai 13 bản ghi tương tự chỉ có trần.

Đối chiếu toàn bộ 23 luật cũ với [tham số trước sửa](evidence/baseline-rules.json). Danh mục ghi nhãn mở khóa tách biệt với hỗ trợ hiệu ứng. 8 bản ghi 2 sao có tham số nhưng chưa có căn cứ mở khóa. 42 câu mơ hồ từ các mẫu 800–820 thiếu tham số. Các lý do khác nêu trong bảng. Những dòng chưa hỗ trợ không gọi RNG.
`
fs.writeFileSync('SKILL_EFFECT_GROUPS.md',md)
