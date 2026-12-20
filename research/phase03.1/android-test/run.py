#!/usr/bin/env python3
"""Install the two local test packages and run the Phase 03.1 Android checks."""
import argparse
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import time
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent
APP = ROOT.parent / 'BattleLab-Phase03.1-debug.apk'
TEST = ROOT / 'BattleCheck.apk'
ADB = shutil.which('adb') or str(Path.home() / 'android-sdk/platform-tools/adb')


def verify(path):
    expected = Path(str(path) + '.sha256').read_text().split()[0]
    if hashlib.sha256(path.read_bytes()).hexdigest() != expected:
        raise ValueError(f'Sai SHA-256 của {path.name}. Dừng trước khi cài.')
    return expected


def adb(*args, timeout=25):
    proc = subprocess.run([ADB, *args], text=True, stdout=subprocess.PIPE,
                          stderr=subprocess.STDOUT, timeout=timeout)
    if proc.returncode:
        raise RuntimeError(proc.stdout.strip() or 'ADB thất bại')
    return proc.stdout.strip()


class DevicePending(RuntimeError):
    def __init__(self, message, serial):
        super().__init__(message)
        self.serial = serial


def select_device(listing, serial):
    devices = {}
    for line in listing.splitlines():
        match = re.match(r'^(\S+)\s+(device|offline|unauthorized|authorizing|no permissions|recovery|bootloader|sideload)\b', line)
        if match:
            devices[match[1]] = match[2]
    if not devices:
        if serial and ':' in serial:
            raise DevicePending('Chưa thấy điện thoại qua Wi-Fi. Kiểm tra cửa sổ scrcpy và địa chỉ ADB.', serial)
        raise DevicePending('Chưa thấy điện thoại. Kiểm tra cáp dữ liệu và Gỡ lỗi USB.', serial)
    if not serial and len(devices) != 1:
        raise RuntimeError('Có nhiều thiết bị. Xem adb devices rồi thêm --serial MÃ_MÁY.')
    serial = serial or next(iter(devices))
    state = devices.get(serial, 'không tìm thấy')
    if state in ('unauthorized', 'authorizing'):
        raise DevicePending('Mở khóa điện thoại và chọn Cho phép gỡ lỗi USB.', serial)
    if state == 'offline':
        raise DevicePending('Điện thoại đang offline. Kiểm tra lại kết nối ADB.', serial)
    if state != 'device':
        raise RuntimeError(f'Trạng thái ADB của máy đã chọn là {state}.')
    return serial


def wait_for_device(serial, report, seconds=60):
    deadline = time.monotonic() + seconds
    previous = None
    while True:
        try:
            return select_device(adb('devices'), serial)
        except DevicePending as exc:
            serial = exc.serial
            if time.monotonic() >= deadline:
                raise
            if previous != str(exc):
                report(str(exc) + ' Tự kiểm tra lại trong tối đa 60 giây.')
                previous = str(exc)
            time.sleep(2)


def instrument(serial, output):
    # Ask ADB to launch only when the instrumentation monitor is ready.
    # Some Android builds block Activity launches by a background test process.
    cmd = ['timeout', '150', ADB, '-s', serial, 'shell', 'am', 'instrument',
           '-w', '-r', 'local.nv.phase03.test/.BattleCheck']
    with output.open('w', encoding='utf-8') as log, subprocess.Popen(
            cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True) as proc:
        for line in proc.stdout:
            log.write(line)
            log.flush()
            if line.strip() == 'INSTRUMENTATION_STATUS: battleReady=1':
                adb('-s', serial, 'shell', 'am', 'start', '-a', 'android.intent.action.MAIN',
                    '-n', 'local.nv.phase03/.BattleLab')
    if proc.returncode == 124:
        raise RuntimeError('Hết thời gian chờ Android. Xem instrumentation.txt.')
    return output.read_text(encoding='utf-8')


def parse_result(raw):
    found = re.search(r'^INSTRUMENTATION_RESULT: battle=(.+)$', raw, re.M)
    if not found:
        raise RuntimeError('Android chưa trả kết quả. Xem instrumentation.txt.\n' + raw[-1200:])
    result = json.loads(found[1])
    if not re.search(r'^INSTRUMENTATION_CODE: -1\s*$', raw, re.M) or result.get('status') != 'ok':
        raise RuntimeError(f"Lỗi tại {result.get('step')}. {result.get('error', 'Android dừng kiểm thử')}")
    if [(r['seed'], r['power'], r['restarts']) for r in result['runs']] != [(106,532,3),(42,44,3)]:
        raise RuntimeError('Kết quả thiếu trận hoặc sai giá trị mẫu.')
    if [(r['level'], r['locked'], r['used'], r['draws']) for r in result['unlock']] != [
            (1, True, False, 1), (29, True, False, 1), (30, False, True, 2), (60, False, True, 2)]:
        raise RuntimeError('Kết quả mở kỹ năng không khớp.')
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--serial', default=os.getenv('ANDROID_SERIAL'))
    parser.add_argument('--model', help='Chỉ chạy trên máy có đúng mã model này')
    mode=parser.add_mutually_exclusive_group()
    mode.add_argument('--check', action='store_true', help='Chỉ kiểm tra APK và kết nối ADB (mặc định)')
    mode.add_argument('--install', action='store_true', help='Cài hai APK rồi chạy bài kiểm thử')
    args = parser.parse_args()
    args.check = not args.install
    out = ROOT / 'results' / datetime.now().astimezone().strftime('%Y%m%d-%H%M%S-%f')
    out.mkdir(parents=True)
    print('Thư mục kết quả', out, flush=True)

    def report(message):
        with (out / 'progress.txt').open('a', encoding='utf-8') as log:
            print(datetime.now().isoformat(timespec='seconds'), message, file=log)
        print(message, flush=True)

    try:
        execute(args, out, report)
    except Exception as exc:
        (out / 'error.txt').write_text(str(exc) + '\n', encoding='utf-8')
        raise


def execute(args, out, report):
    report('Kiểm tra SHA-256 của hai APK.')
    hashes = {path.name: verify(path) for path in (APP, TEST)}
    report('Kiểm tra kết nối ADB.')
    serial = wait_for_device(args.serial, report, 0 if args.check else 60)

    def device(*cmd, **kwargs):
        return adb('-s', serial, *cmd, **kwargs)

    info = {key: device('shell', 'getprop', 'ro.' + key) for key in
            ('product.model', 'build.version.release', 'build.version.sdk')}
    if int(info['build.version.sdk']) < 26:
        raise RuntimeError('Cần Android 8.0 trở lên.')
    report(info['product.model'] + ' • Android ' + info['build.version.release'])
    if args.model and info['product.model'] != args.model:
        raise RuntimeError(f'Không đúng model {args.model}. Đã dừng trước khi cài.')
    if args.check:
        return
    for attempt in range(31):
        policy = device('shell', 'dumpsys', 'window', 'policy')
        if not re.search(r'^\s*showing=true\s*$', policy, re.M):
            break
        if attempt == 0:
            report('Mở khóa điện thoại để bắt đầu kiểm thử. Đang chờ tối đa 60 giây.')
        if attempt == 30:
            raise RuntimeError('Màn hình còn khóa. Mở khóa rồi chạy lại.')
        time.sleep(2)
    for key in ('airplane_mode_on', 'low_power'):
        info[key] = device('shell', 'settings', 'get', 'global', key)
    info['sha256'] = hashes
    (out / 'device.json').write_text(json.dumps(info, ensure_ascii=False, indent=2))
    for path in (APP, TEST):
        report('Đang cài ' + path.name + ' • Xác nhận trên điện thoại nếu được hỏi.')
        status = device('install', '-r', '-t', '--no-incremental', str(path), timeout=150)
        if 'Success' not in status:
            raise RuntimeError(status)
    report('Giữ màn hình mở và để Battle Lab chạy khoảng một phút.')
    raw = instrument(serial, out / 'instrumentation.txt')
    result = parse_result(raw)
    (out / 'battle.json').write_text(json.dumps(result, ensure_ascii=False, indent=2))
    for run in result['runs']:
        fps = run['fps']
        print(f"Seed {run['seed']} • Thủ còn {run['power']} • FPS WebView {min(fps)}–{max(fps)}")
    print('PSS ứng dụng (MiB)', [round(s['value']/1024, 1) for s in result['pssKiB']])
    report('Đạt kiểm thử tự động. Âm thanh, cảm ứng và Home vẫn cần kiểm tra trực tiếp.')


if __name__ == '__main__':
    try:
        main()
    except (RuntimeError, OSError, ValueError, KeyError, subprocess.TimeoutExpired) as exc:
        print('Chưa hoàn tất.', exc, file=sys.stderr)
        sys.exit(1)
