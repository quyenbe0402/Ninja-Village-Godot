from pathlib import Path
from collections import Counter
e=Path('evidence')
def load(abi):
 rows=[l.split('\t') for l in (e/(abi+'-index.tsv')).read_text().splitlines()[1:]]
 return {x[7]:(x[1],x[2]) for x in rows if x[3]=='FUNC' and x[5]!='UND'}
a=load('arm64-v8a');b=load('armeabi-v7a')
focus={s.split()[0] for s in (e/'focus.tsv').read_text().splitlines()}
incoming=Counter(l.split()[0] for l in (e/'incoming.tsv').read_text().splitlines())
rows=[l.split('\t') for l in (e/'targets.tsv').read_text().splitlines()]
with open('FUNCTION_INDEX.md','w') as f:
 f.write('''# Chỉ mục hàm · Phase 00

## Cách tra cứu

**VERIFIED · A** — [main.min.js](work/A-code/main.min.js) nằm trong ZIP lồng. [Chỉ mục](evidence/A-methods.tsv) có start, end và tên ngữ cảnh suy ra từ phép gán hàm. Khoảng [start, end) tính bằng đơn vị UTF-16 của Node, không phải byte. [Trích đoạn chiến đấu](evidence/A-battle.tsv) thêm thân hàm, thay ký tự tab và xuống dòng bằng dấu cách. [Ngữ cảnh constructor](evidence/A-context.tsv) dùng offset khớp, start, end, đoạn trích. Công cụ [Acorn](tools/js.cjs) chỉ phân tích cú pháp. Chỉ mục này không bao quát mọi hàm ẩn danh.

**VERIFIED · B** — [Kết quả đếm](evidence/symbol-counts.txt) và bảng .dynsym. Đã duyệt mọi mục, kể cả mục 0, bí danh, import và object. Đã phân loại, giữ nguyên tên, kích thước, binding, visibility ở bản raw, lập thêm chỉ mục tên C++ đã giải và thống kê theo phạm vi. Việc phân tích ngữ nghĩa tập trung vào nhóm chiến đấu.

| ABI | Mục | FUNC định nghĩa / import | VA hàm duy nhất | Tệp |
|---|---:|---:|---:|---|
| arm64-v8a | 30 000 | 25 928 / 357 | 24 556 | [ELF](evidence/arm64-v8a-elf.txt) · [raw](evidence/arm64-v8a-raw.txt) · [index](evidence/arm64-v8a-index.tsv) · [scope](evidence/arm64-v8a-scope.tsv) |
| armeabi-v7a | 30 984 | 26 908 / 370 | 25 290 | [ELF](evidence/armeabi-v7a-elf.txt) · [raw](evidence/armeabi-v7a-raw.txt) · [index](evidence/armeabi-v7a-index.tsv) · [scope](evidence/armeabi-v7a-scope.tsv) |

ARM64 là bản được dịch ngược. VA trong bảng là st_value, không phải địa chỉ runtime. Với B ARM64, cộng 0x100000 để tra địa chỉ Ghidra theo [log](evidence/refine.log). ARMv7 giữ nguyên bit Thumb của st_value. Khớp tên hai ABI không chứng minh hai thân hàm tương đương.

- [calls.tsv](evidence/calls.tsv) liệt kê cạnh B/BL trực tiếp từ các hàm đã chọn. [incoming.tsv](evidence/incoming.tsv) quét word 32 bit trong phạm vi symbol .text để tìm nhánh trực tiếp hướng vào chúng. Các cột theo thứ tự là VA gốc, tên gốc, VA lệnh, loại nhánh, VA đích, tên đích đối với calls. Với incoming, hai đầu đổi chỗ. Đây là ứng viên tĩnh có thể lẫn dữ liệu, không bao gồm mọi lời gọi ảo.
- [literals.tsv](evidence/literals.tsv) đối chiếu con trỏ trong mã giả với byte .rodata. [jumps.tsv](evidence/jumps.tsv) ghi VA lệnh nhảy, giá trị nhánh, đích, bảng, độ lệch. [Phương pháp](tools/jumps.py) dùng số có dấu và nhân 4 theo lệnh ARM64.
- **VERIFIED** — Ba hàm calculateAttackAndDefense, checkHeroSuitEffect và isArmedHeroSkillActivated thuộc **ReturnBaseData**. Không thấy bản NJStatic cùng tên trong hai chỉ mục trên. Có hai overload calculateAttackAndDefense và hai lớp có getWarsProcessData. [Chữ ký đầy đủ](evidence/targets.tsv).

## Hàm ưu tiên và hàm trùng tên

Tên liên kết dẫn tới mã giả, VA ARM64 dẫn tới lệnh máy. Cột cuối là số điểm gọi ứng viên theo incoming.tsv. Mã giả không phải mã nguồn gốc. Tham số ẩn, nhánh đuôi, bảng nhảy và kiểu số cần đối chiếu lệnh máy.

''')
 for main in [True,False]:
  if not main:f.write('\n## Hàm phụ thuộc và hàm đối chiếu\n\n')
  f.write('| Lớp và hàm | ARM64 | Byte | ARMv7 | Điểm gọi |\n|---|---|---:|---|---:|\n')
  for v,n,sig in rows:
   if ((v in focus) or v=='769064')!=main:continue
   p=Path('decompiled')/(v+'_'+n+'.c')
   assert p.exists() and (e/'asm'/(v+'.txt')).exists()
   f.write(f'| [{sig.split("(")[0]}]({p}) | [0x{v}](evidence/asm/{v}.txt) | {a[sig][1]} | {b.get(sig,["—"])[0]} | {incoming["0x"+v]} |\n')
