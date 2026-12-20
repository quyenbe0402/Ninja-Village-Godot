import re
for l in open('evidence/arm64-v8a-symbols.txt'):
 t=l.split(None,7)
 if len(t)<8 or t[3]!='FUNC' or t[6]!='7':continue
 name=t[-1].strip()
 m=re.match(r'(NJStatic|ReturnBaseData|ReturnWarsProcessData|ReturnQuickGrabData|BSInputStream)::(\w+)\(',name)
 if not m:continue
 c,n=m.groups()
 if c=='ReturnWarsProcessData' or (c=='ReturnQuickGrabData' and n=='getWarsProcessData') or (c=='BSInputStream' and n.startswith('read')) or (c in ['NJStatic','ReturnBaseData'] and re.search('Attack|Defense|Suit|Skill|Buff|HeroSlots|SlotUnlock|getHeroMeta|getEquipMeta|getHeroJson|getEquipmentJson',n)):
  print('%x'%int(t[1],16),c+'_'+n,name,sep='\t')
for l in open('evidence/arm64-v8a-symbols.txt'):
 t=l.split(None,7)
 if len(t)<8 or t[3]!='FUNC' or t[6]!='7':continue
 name=t[-1].strip()
 m=re.match(r'(NinjaWarsProcessLayer|NJStatic|ReturnBaseData|NJHero)::(\w+)\(',name)
 if not m:continue
 c,n=m.groups()
 if (c=='NinjaWarsProcessLayer' and re.search('Fight|State|After|BasedOn|GroupBuff|resultOfWars|^showSkill|^showEquipSkills|^play|^start|^check|^getPetSkill',n)) or (c=='NJStatic' and re.search('^get(Item|Config|Level|GameBase|Hero|Pet|Monster)Json|^init$|MetaFile',n)) or (c=='ReturnBaseData' and re.search('getCardJson|updateHero|calculate|HeroEffect',n)) or c=='NJHero':
  print('%x'%int(t[1],16),c+'_'+n,name,sep='\t')
