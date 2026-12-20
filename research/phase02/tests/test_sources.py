from test_phase02 import ROOT,read,unittest,hashlib
from zipfile import ZipFile
class Inputs(unittest.TestCase):
    def test_phase01_hashes(self):
        expected=read('evidence/inputs.json')
        for file,digest in expected.items():
            path='ORIGINAL_RESEARCH_REGISTRY.json' if file=='SKILL_REGISTRY.json' else file
            self.assertEqual(hashlib.sha256((ROOT/'evidence'/path).read_bytes()).hexdigest(),digest)
    def test_source_fields(self):
        rows=read('evidence/ORIGINAL_RESEARCH_REGISTRY.json')['records']
        self.assertEqual(len(rows),1825)
        for d in read('executable.json'):
            row=next(x for x in rows if x['key']==d['key'])
            self.assertEqual(row['activation_probability'],d['probability']['value'])
            self.assertIn(str(d['effect']['value']['percent'])+'%',row['raw']['seffect'])
    def test_display_source(self):
        trace=read('evidence/trace.json')['events']
        source=read('evidence/battleSample.json')
        tokens=[s for n in range(1,15) for s in source['bce']['r'+str(n)].split(';') if '_' in s]
        self.assertEqual(tokens,[e['token'] for e in trace])
    def test_decoded_sheet_comparison(self):
        p=read('evidence/pixel.json')
        self.assertEqual(sum(d['ticks'] for k,d in p.items() if k!='probe'),178)
        self.assertLessEqual(max(d['peak'] for k,d in p.items() if k!='probe'),1)
    def test_apk_bundle(self):
        with ZipFile(ROOT/'BattleLab-debug.apk') as z:
            self.assertIn('classes.dex',z.namelist())
            for folder in ['web','assets']:
                for p in (ROOT/'prototypes'/folder).iterdir():
                    if p.suffix not in {'.html','.js','.png','.mp3'}:continue
                    self.assertEqual(z.read('assets/'+folder+'/'+p.name),p.read_bytes())
