"""Host-side checks. Never install packages or contact a real device."""
import json
import tempfile
import unittest
import zipfile
from pathlib import Path
from unittest.mock import patch

import run


class TestRunner(unittest.TestCase):
    def test_select(self):
        self.assertEqual(run.select_device('List of devices attached\nusb\tdevice\n', None), 'usb')
        self.assertEqual(run.select_device('usb\tdevice\nwifi\tdevice', 'wifi'), 'wifi')
        target = '10.53.27.8:5555'
        self.assertEqual(run.select_device(f'usb\tdevice\n{target}\tdevice', target), target)

    def test_wifi_model_mismatch_stops_before_install(self):
        target = '10.53.27.8:5555'
        with tempfile.TemporaryDirectory() as tmp, patch('run.ROOT', Path(tmp)), \
                patch('sys.argv', ['run.py', '--serial', target, '--model', '2211133G']), \
                patch('run.adb', side_effect=[target + '\tdevice', 'other', '15', '35']) as adb:
            with self.assertRaisesRegex(RuntimeError, 'Không đúng model'):
                run.main()
            self.assertEqual(adb.call_count, 4)
            for call in adb.call_args_list[1:]:
                self.assertEqual(call.args[:4], ('-s', target, 'shell', 'getprop'))

    def test_stop_before_install(self):
        for listing in ('', 'usb\tunauthorized', 'usb\toffline', 'usb\tdevice\nwifi\tdevice'):
            with self.subTest(listing=listing), tempfile.TemporaryDirectory() as tmp, \
                    patch('run.ROOT', Path(tmp)), patch('run.adb', return_value=listing) as adb, \
                    patch('sys.argv', ['run.py', '--check', '--serial', '']):
                with self.assertRaises(RuntimeError):
                    run.main()
                adb.assert_called_once_with('devices')
                out = next((Path(tmp) / 'results').iterdir())
                self.assertIn('ADB', (out / 'progress.txt').read_text())
                self.assertTrue((out / 'error.txt').read_text().strip())
                self.assertFalse((out / 'battle.json').exists())

    def test_wait_for_permission(self):
        with patch('run.adb', side_effect=['', 'usb   unauthorized', 'usb\tdevice']), \
                patch('run.time.sleep') as sleep:
            self.assertEqual(run.wait_for_device(None, lambda msg: None), 'usb')
            self.assertEqual(sleep.call_count, 2)

    def test_do_not_switch_device(self):
        with patch('run.adb', side_effect=['usb\tunauthorized', 'another\tdevice']), \
                patch('run.time.sleep'):
            with self.assertRaises(RuntimeError):
                run.wait_for_device(None, lambda msg: None)

    def test_mismatch(self):
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp) / 'wrong.apk'
            p.write_bytes(b'wrong')
            Path(str(p) + '.sha256').write_text('0' * 64)
            with self.assertRaises(ValueError):
                run.verify(p)

    def test_package(self):
        run.verify(run.APP)
        with zipfile.ZipFile(run.APP) as app, zipfile.ZipFile(
                run.ROOT.parent / 'phase03/BattleLab-Phase03-debug.apk') as base:
            self.assertEqual(app.read('assets/ui.js'), (run.ROOT / 'runtime/ui.js').read_bytes())
            for name in base.namelist():
                if name.startswith('assets/') and name != 'assets/ui.js':
                    self.assertEqual(app.read(name), base.read(name), name)
        run.verify(run.TEST)
        with zipfile.ZipFile(run.TEST) as z:
            self.assertEqual(z.read('assets/check.js'), (run.ROOT / 'assets/check.js').read_bytes())
            self.assertIn('classes.dex', z.namelist())

    def test_parse(self):
        result = {'status': 'ok', 'runs': [
            {'seed': 106, 'power': 532, 'restarts': 3},
            {'seed': 42, 'power': 44, 'restarts': 3}]}
        raw = 'INSTRUMENTATION_RESULT: battle=' + json.dumps(result) + '\nINSTRUMENTATION_CODE: -1'
        self.assertEqual(run.parse_result(raw), result)
        for broken in ('INSTRUMENTATION_FAILED', raw.replace('532', '0'),
                       raw.replace('-1', '0'), raw.replace('ok', 'failed')):
            with self.assertRaises(RuntimeError):
                run.parse_result(broken)


if __name__ == '__main__':
    unittest.main()
