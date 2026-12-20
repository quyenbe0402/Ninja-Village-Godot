"""Local C verification. Requires pyelftools and capstone 6. No requests."""
import zipfile,pathlib,io,json,hashlib
from elftools.elf.elffile import ELFFile
from capstone import *
z=zipfile.ZipFile(pathlib.Path('~/Bản tải về/com.pn.web-8.1.apk').expanduser())
b=z.read('lib/arm64-v8a/libgame.so')
e=ELFFile(io.BytesIO(b))
sy=e.get_section_by_name('.dynsym')
md=Cs(CS_ARCH_AARCH64,CS_MODE_ARM)
def off(a):return next(e.address_offsets(a))
def cstr(a):return b[off(a):off(a)+100].split(b'\0')[0].decode('ascii')

print('C libgame.so arm64-v8a SHA256',hashlib.sha256(b).hexdigest())
a=sy.get_symbol_by_name('VERSION_CONFIG')[0]['st_value']
rel={r['r_offset']:r['r_addend'] for r in e.get_section_by_name('.rela.dyn').iter_relocations() if r['r_offset'] in (a,0x109d178)}
assert rel[0x109d178]==a
print('VERSION_CONFIG GOT',hex(0x109d178),hex(a),hex(rel[a]),cstr(rel[a]))
for va in (0x4a41e0,0x4a4fe0,0x4a4570):
 idx=(va-e.get_section_by_name('.plt')['sh_addr']-32)//16
 print(hex(va),sy.get_symbol(e.get_section_by_name('.rela.plt').get_relocation(idx)['r_info_sym']).name)
for va in (0xd7ed80,0xd7d028,0xd7d038,0xd7d048,0xd7c5b0,0xd7f910,0xd7f918,0xda81b0,0xd9eb88,0xd9eba8,0xd9eb90):
 print(hex(va),repr(cstr(va)))
for a,end in [(0x557bb8,0x557c20),(0x989970,0x989998),(0x98a1a8,0x98a1d0),(0x989fd4,0x98a024)]:
 for i in md.disasm(b[off(a):off(end)],a):print(hex(i.address),i.mnemonic,i.op_str)
j=json.loads(z.read('assets/resource_internal.lst'))
print('internal keys',len(j),'version',j.get('version'),'staticEnc entries',sum('staticEnc/' in k for k in j))
# Bound analysis to the update callback. No network or runtime data.
symbols={s['st_value']:s.name for s in sy.iter_symbols()}
assert cstr(0xd7f9d8)=='token'
print('Additional check: server field classified as access-sensitive, value unavailable')
for a,end in [(0x557ec8,0x557efc),(0x557f10,0x557f18)]:
 for i in md.disasm(b[off(a):off(end)],a):
  print(hex(i.address),i.mnemonic,symbols.get(int(i.op_str,16),i.op_str) if i.mnemonic=='bl' else i.op_str)
