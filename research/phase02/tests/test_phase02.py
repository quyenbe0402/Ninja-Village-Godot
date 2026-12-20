import csv, json, unittest, sys, random, copy, hashlib
from pathlib import Path
from PIL import Image
from jsonschema import Draft202012Validator, ValidationError
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'tools'))
from combat import simulate
from skills import execute,contract
from dbmv import decode

def read(name):return json.loads((ROOT/name).read_text('utf-8-sig'))
def card(i,p,t=114):return dict(instance=i,template=t,power=p)
def duel(a,d):return simulate({'a':[card(1,a)],'d':[card(2,d)]})
class Contact(unittest.TestCase):
    def test_carry(self):
        self.assertEqual(duel(17,5)['survivors']['a'][0]['power'],12)
        self.assertEqual(duel(5,17)['survivors']['d'][0]['power'],12)
    def test_duplicates(self):
        self.assertRaises(ValueError,simulate,{'a':[card(1,3)],'d':[card(1,4,99)]})
        self.assertEqual(duel(2,1)['winner'],'a')
    def test_tie(self):
        r=duel(2,2)
        self.assertIsNone(r['winner']);self.assertEqual(r['status'],'UNKNOWN')
        self.assertEqual(r['events'][0]['eliminated'],[1,2])
    def test_empty(self):
        self.assertEqual(simulate(dict(a=[],d=[]))['events'],[])
        self.assertEqual(simulate(dict(a=[card(1,2)],d=[]))['winner'],'a')
    def test_invalid(self):
        for x in [0,-1,False,'3',1.5,2**53]:
            self.assertRaises(ValueError,duel,x,3)
    def test_long(self):
        r=simulate(dict(a=[card(1,1001)],d=[card(i,1) for i in range(2,1002)]))
        self.assertEqual(len(r['events']),1000);self.assertEqual(r['survivors']['a'][0]['power'],1)
    def test_reproduce_without_replay(self):
        teams=read('teams.json')
        r=simulate({**teams,'fr':2,'damage':10**9,'bce':None})
        self.assertEqual(r,read('evidence/sandbox.json'))
        self.assertEqual(r['events'][1]['eliminated'],[101,202])
        self.assertEqual(r['survivors']['a'],[card(103,120)])
    def test_random_invariant(self):
        rng=random.Random(112)
        for _ in range(250):
            teams={s:[card(i+k,rng.randrange(1,1000)) for i in range(rng.randrange(1,18))] for k,s in [(1,'a'),(100,'d')]}
            before=copy.deepcopy(teams);r=simulate(teams)
            def gap(q):return sum(c['power'] for c in q['a'])-sum(c['power'] for c in q['d'])
            self.assertEqual(gap(teams),gap(r['survivors']))
            self.assertLess(len(r['events']),sum(map(len,teams.values())))
            self.assertEqual(teams,before)
            for a,b in zip(r['events'],r['events'][1:]):self.assertEqual(a['after'],b['before'])
class Skills(unittest.TestCase):
    def setUp(self):
        self.defs=read('executable.json')
        self.key=self.defs[0]['key'];self.owner=card(1,1426,77);self.enemy=card(2,529,111)
    def test_schema(self):
        self.assertEqual(contract(),read('EXECUTABLE_SKILL_SCHEMA.json'))
        Draft202012Validator.check_schema(contract())
        Draft202012Validator(contract()).validate(self.defs)
    def test_unknown_effect(self):
        self.defs[0]['effect']['value']['op']='unverified'
        self.assertRaises(ValidationError,execute,self.defs,self.owner,self.enemy,{})
    def test_require_provenance(self):
        del self.defs[0]['probability']['label']
        self.assertRaises(ValidationError,execute,self.defs,self.owner,self.enemy,{})
    def test_probability_and_stack(self):
        self.assertEqual(execute(self.defs,self.owner,self.enemy,{self.key:17}),[])
        self.assertEqual([e['delta'] for e in execute(self.defs*2,self.owner,self.enemy,{self.key:16})],[-100])
        self.assertRaises(ValueError,execute,self.defs,self.owner,self.enemy,{self.key:100})
    def test_second(self):
        self.assertEqual(execute(self.defs,card(3,876,152),card(1,1381,21),{'ninja/152/60005':0})[0]['delta'],-414)
    def test_gate(self):
        self.assertFalse(execute(self.defs,self.owner,self.enemy,{},'post'))
        self.assertFalse(execute(self.defs,card(1,0,77),self.enemy,{}))
        self.assertFalse(execute(self.defs,card(1,10,78),self.enemy,{}))
    def test_investigation(self):
        with (ROOT/'evidence/trials.tsv').open() as f: rows=list(csv.DictReader(f,delimiter='\t'))
        self.assertEqual(len(rows),336)
        for model,n in [('altar',7),('early_floor',7),('base',3),('passive',3),('magic_alone',0)]:
            sel=[r for r in rows if r['model']==model and r['basis']=='current' and r['rounding']=='floor']
            self.assertEqual(sum(int(x['match']) for x in sel),n)
class Animation(unittest.TestCase):
    def test_catalog(self):
        c=read('ASSET_COVERAGE.json');self.assertEqual(len(c['assets']),114)
        self.assertEqual(len(set(r['sha256'] for r in c['assets'])),113)
        self.assertEqual(len({s['file'] for r in c['assets'] for s in r['clips']}),115)
        for r in c['assets']:
            for clip in r['clips']:
                data=read(clip['file'])
                self.assertAlmostEqual(len(data['frames'])/data['fps'],clip['seconds'])
                for frame in data['frames']:
                    self.assertEqual(sorted(x[0] for x in frame),[x[0] for x in frame])
                    self.assertTrue(all(0<x[2]<=100 for x in frame))
    def test_reject_nested(self):
        self.assertRaises(ValueError,decode,b'',{'position':[]},0,{'isNested':True},{})
    def test_sheets(self):
        for key,d in read('evidence/sheets.json').items():
            with Image.open(ROOT/'prototypes/assets'/d['file']) as im:
                self.assertEqual(im.mode,'RGBA')
                self.assertEqual(im.width,d['w']*d['cols'])
                self.assertGreaterEqual(im.height*d['cols']//d['h'],d['count'])
                self.assertEqual(im.getchannel('A').getextrema()[0],0)
                self.assertEqual(len(d['pivot']),2)
                self.assertAlmostEqual(d['count']/d['fps'],d['duration'])
    def test_bake(self):
        for n,expected in enumerate([39,4]):
            with (ROOT/f'prototypes/movie{n}.jsonl').open() as f:
                ticks=int(f.readline())
                ids=[json.loads(line)['id'] for line in f]
            self.assertEqual(len(ids),ticks+1)
            self.assertEqual(sorted(set(ids)),list(range(expected)))
            self.assertEqual(ids,sorted(ids))
    def test_media(self):
        cues=read('evidence/audio_frames.json')
        self.assertEqual(len(cues),18);self.assertEqual(cues,sorted(set(cues)))
        self.assertLess(cues[-1],int(read('evidence/video.json')['streams'][0]['nb_frames']))
if __name__=='__main__':unittest.main()
