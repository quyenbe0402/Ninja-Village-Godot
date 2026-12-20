"""Review checks that work offline from the unpacked archive."""
import json,hashlib,zipfile,unittest
from pathlib import Path
from PIL import Image
from jsonschema import Draft202012Validator
root=Path(__file__).resolve().parents[1]
def read(n):return json.loads((root/n).read_text())
class Verify(unittest.TestCase):
    def test_schema(self):
        schema=read('src/catalog.schema.json')
        Draft202012Validator.check_schema(schema)
        Draft202012Validator(schema).validate(read('src/catalog.json'))
        Draft202012Validator(read('src/battle.schema.json')).validate(read('example.json'))
    def test_pages(self):
        atlas=read('app/atlas.json')
        for m in atlas['sheets'].values():
            count=0
            for key in m['pages']:
                with Image.open(root/'app/assets'/(key+'.png')) as im:
                    self.assertEqual(im.mode,'RGBA')
                    self.assertLessEqual(max(im.size),2048)
                    self.assertEqual(im.width%m['w'],0)
                    self.assertEqual(im.height%m['h'],0)
                    count+=im.width//m['w']*(im.height//m['h'])
                    im.verify()
            self.assertGreaterEqual(count,m['count'])
    def test_apk(self):
        path=root/'BattleLab-Phase03.1-debug.apk'
        self.assertEqual(hashlib.sha256(path.read_bytes()).hexdigest(),(root/(path.name+'.sha256')).read_text().split()[0])
        with zipfile.ZipFile(path) as apk:
            self.assertIn('classes.dex',apk.namelist())
            for key in apk.namelist():
                self.assertFalse(key.endswith(('.p12','.jks','.keystore')))
                self.assertNotIn('battlesample',key.lower())
                self.assertNotIn('generated.json',key)
            for f in (root/'app').rglob('*'):
                if f.is_file():self.assertEqual(apk.read('assets/'+str(f.relative_to(root/'app'))),f.read_bytes())
        self.assertNotIn('android.permission.INTERNET',(root/'android/AndroidManifest.xml').read_text())
    def test_provenance(self):
        catalog=read('src/catalog.json')
        tables=read('evidence/provenance.json')['tables']
        self.assertEqual(set(catalog),set(tables))
        for key,entry in tables.items():
            self.assertEqual(len(entry['sha256']),64)
            if 'rows' in entry:self.assertEqual(len(catalog[key]),entry['rows'])
        for r in read('SKILL_IMPLEMENTATION_COVERAGE.json')['rows']:
            data=catalog['skill'][str(r['owner'])][str(r['id'])]
            self.assertEqual(data['seffect'],r['description'])
            if r['rule']:
                definition=r['rule']
                for k in ['chance','percent','remaining']:
                    if k in definition and definition[k] not in (0,100):
                        self.assertIn(str(definition[k])+'%',r['description'])
if __name__=='__main__':unittest.main(verbosity=2)
