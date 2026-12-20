import sys,unittest,csv,json,hashlib,tempfile
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'tools'))
from replay import ROOT,E,SAMPLE,run,rounds,save
from verify import erase,control,skills
import registry,jsonschema
from PIL import Image
from collections import Counter

def sample():return json.loads(SAMPLE.read_text('utf-8-sig'))
def table(path):
    with path.open(newline='') as f:return list(csv.DictReader(f,delimiter='\t'))
def synthetic(*lines):
    return dict(a='10_1_1_2_8_0_0',d='11_1_1_2_5_0_0',bce={'r'+str(i):s for i,s in enumerate(lines,1)})

class Replay(unittest.TestCase):
    def test_exact_trace(self):
        data=sample();r=run(data)
        self.assertEqual(len(data['bce']),14)
        self.assertEqual([t['token'] for t in r['events']],[t for _,_,ls in rounds(data) for t in ls])
        self.assertEqual(len(r['events']),39)
        self.assertEqual([c['difference'] for c in r['contacts']],[0]*14)
        self.assertEqual((r['match'],r['outcome'],r['fr']),(True,1,1))
        a=r['survivors']['a'][0]
        self.assertEqual((a['instance'],a['template'],a['power']),(135188,94,9))
        with tempfile.TemporaryDirectory() as tmp:
            save(r,Path(tmp))
            for name in ['trace.json','events.tsv','contacts.tsv']:
                self.assertEqual((Path(tmp)/name).read_bytes(),(E/name).read_bytes())
    def test_no_damage_no_fr(self):
        censored=erase(sample());r=run(censored,blind=True)
        self.assertIsNone(r['fr']);self.assertEqual(r['contacts'],[])
        self.assertTrue(all(len(e['token'].split('_'))==2 for e in r['events'] if e['opcode']==4))
        self.assertEqual(control(sample()),json.loads((E/'control.json').read_text()))
    def test_negative_controls(self):
        d=sample();d['fr']=2;self.assertFalse(run(d)['match'])
        d['bce']['r14']=d['bce']['r14'].replace('-916','-915',1)
        self.assertEqual(run(d)['contacts'][-1]['verdict'],'FAIL')
    def test_revive_and_deferred(self):
        r=run(sample())['events']
        one=r[0]['before']['d'][:2]
        self.assertEqual([(x['instance'],x['template']) for x in one],[(105203,152),(144944,152)])
        t=[x for x in r if x['round']==4]
        self.assertEqual(t[1]['after']['a'][1]['instance'],109358)
        self.assertEqual(t[4]['applied'],(0,813));self.assertEqual(t[4]['after']['a'][0]['instance'],166504)
        self.assertEqual(t[5]['applied'],(0,0));self.assertEqual([t[5]['after'][s][0]['instance'] for s in 'ad'],[109358,110311])
    def test_5_and_9(self):
        x=run(synthetic('5_1_3_7;5_0_8_2;9_0_123_-3_1_456_0'))['events']
        self.assertEqual([e['applied'] for e in x],[(11,5),(11,7),(8,8)])
        self.assertIn('suffix:456',x[2]['flags'])
    def test_immune(self):
        t=run(synthetic('1_1_1_0_0;2_0_10_-3_0_0;9_0_10_-2_0_20_0;2_1_10_0_-2_0',
                        '2_0_10_-3_0_0;9_0_10_-2_0_20_1;2_0_10_-1_0_1'))['events']
        self.assertEqual([e['applied'] for e in t],[(8,5)]*3+[(8,3)]+[(5,3)]*3)
    def test_beast3_clears(self):
        t=run(synthetic('1_0_3_-1_0;1_0_3_-2_0;1_0_3_-3_0'))['events']
        self.assertEqual([e['applied'] for e in t],[(8,5),(6,5),(6,5)])
    def test_simultaneous_unknown(self):
        r=run(synthetic('2;4_1_-8_-5_0;6_0_100_0_-2_0;6_1_101_-1_0_0'))
        self.assertIsNone(r['outcome']);self.assertEqual(r['survivors'],dict(a=[],d=[]))
    def test_bad_records(self):
        for line in ['8_0_0','1;4_1_-5_-5_0','7_0_11|1']:
            with self.assertRaises(ValueError):run(synthetic(line))
    def test_effects(self):
        x=skills(sample(),run(sample())['events'])
        self.assertEqual([(t['round'],t['seq']) for t in x if t['verdict']=='FAIL'],[(4,3),(5,1),(10,2),(12,1)])
        self.assertEqual([t['verdict'] for t in x if t['opcode']==3],['PASS']*6)
        self.assertEqual([t['verdict'] for t in x], [t['verdict'] for t in table(E/'effects.tsv')])

class Assets(unittest.TestCase):
    def test_registry(self):
        x=json.loads((ROOT/'SKILL_REGISTRY.json').read_text())
        schema=json.loads((ROOT/'SKILL_SCHEMA.json').read_text())
        self.assertEqual(schema,registry.schema());jsonschema.validate(x,schema)
        self.assertEqual(registry.build(),x)
        self.assertEqual(len(set(i['key'] for i in x['records'])),1825)
        files={}
        for i in x['records']:
            f,ptr=i['evidence'].split('#/')
            if f not in files:files[f]=json.loads((ROOT/f).read_text('utf-8-sig'))
            obj=files[f]
            for k in ptr.split('/'):obj=obj[k]
            self.assertEqual(obj,i['raw'])
        self.assertEqual(x['strings'],registry.read('StringResources_En'))
    def test_assets(self):
        for f,key in [('sources.tsv','path'),('video/clips.tsv','file')]:
            for row in table(E/f):
                self.assertEqual(hashlib.sha256((ROOT/row[key]).read_bytes()).hexdigest(),row['sha256'])
    def test_observations(self):
        x=table(ROOT/'VIDEO_EVIDENCE.tsv')
        self.assertEqual(len({r['case'] for r in x}),105)
        self.assertEqual(Counter(r['verdict'] for r in x),{'MATCH':84,'NOT_TESTED':21})
        for r in x:
            for p in r['evidence'].split('|'):
                with Image.open(ROOT/p) as im:im.verify()
            if r['category']=='contact':
                a,b,c,d=[int(r[k]) for k in ('ATK_before','DEF_before','ATK_after','DEF_after')]
                self.assertEqual((a-min(a,b),b-min(a,b)),(c,d))
    def test_rendered(self):
        for asset,ms in [('A/stand',2000),('A/play',1667),('A/50055_play',1067),('A/50116_play',1200),('B/play',717)]:
            with Image.open(E/'animation'/(asset+'.png')) as im:
                seen=set();duration=0
                for i in range(im.n_frames):
                    im.seek(i);duration+=im.info['duration'];seen.add(hashlib.sha256(im.convert('RGBA').tobytes()).digest())
                self.assertGreater(len(seen),1);self.assertAlmostEqual(duration,ms,delta=1)
