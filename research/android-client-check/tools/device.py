"""Local owner utility. Default mode only checks ADB, compatibility and installed APK."""
import sys, os, hashlib, pathlib, subprocess, datetime, tempfile, json, re
P=pathlib.Path
HOME=P.home()
ADB=HOME/'android-sdk/platform-tools/adb'
APK=HOME/'Bản tải về/com.pn.web-8.1.apk'
PACKAGE='com.pn.web'
EXPECTED='34ecc9fc70b5e9ef615f3df67ebe72457796ab1b22db457566bff4b30983d85b'
def stop(msg): raise SystemExit(msg)
def adb(*args,limit=18,ok=True):
    try:
        p=subprocess.run([ADB,*args],capture_output=True,timeout=limit)
    except (OSError,subprocess.TimeoutExpired):
        stop('ADB không chạy được hoặc quá thời gian.')
    if ok and p.returncode: stop('ADB thất bại. Kiểm tra kết nối và quyền thiết bị.')
    return p.stdout
def digest(path):
    h=hashlib.sha256()
    with path.open('rb') as f:
        for block in iter(lambda:f.read(1024*1024),b''):h.update(block)
    return h.hexdigest()
def main(mode):
    if mode not in ('check','observe','install-observe'):stop('Chế độ không hợp lệ.')
    os.umask(0o077)
    if digest(APK)!=EXPECTED:stop('APK không khớp bản C.')
    devices=[x.split() for x in adb('devices').decode().splitlines()[1:] if x.strip()]
    if len(devices)!=1 or devices[0][1]!='device':stop('Cần đúng một thiết bị thử nghiệm ADB ở trạng thái device. Không cài đặt.')
    serial=devices[0][0]
    def call(*args,**kw):return adb('-s',serial,*args,**kw)
    def shell(*args,**kw):return call('shell',*args,**kw).decode(errors='replace').strip()
    def prop(key):return shell('getprop',key)
    sdk=int(prop('ro.build.version.sdk'))
    abi=(prop('ro.product.cpu.abilist') or prop('ro.product.cpu.abi')).split(',')
    emu=serial.startswith('emulator-') or prop('ro.kernel.qemu')=='1'
    def installed():
        paths=shell('pm','path',PACKAGE,ok=False).splitlines()
        if not paths:return False
        if len(paths)!=1 or not re.fullmatch(r'package:/data/app/[a-zA-Z0-9=_./+~-]+\.apk',paths[0]):stop('Không xác minh được APK đơn. Không thay thế ứng dụng.')
        path=paths[0].split(':',1)[1]
        if shell('sha256sum',path,limit=100).split()[:1]!=[EXPECTED]:stop('APK trên thiết bị khác bản C. Dừng, không ghi đè.')
        return True
    print('Model:',prop('ro.product.model'),'API:',sdk,'ABI:',abi,'Emulator:',emu)
    present=installed()
    print('APK C:', 'đã cài, SHA-256 khớp' if present else 'chưa thấy trên thiết bị')
    if sdk<19 or not set(abi)&{'arm64-v8a','armeabi-v7a'}:stop('Chưa xác nhận tương thích SDK/ARM.')
    if mode=='check':return
    if not present:
        if mode!='install-observe':stop('Chưa cài. Chế độ observe không cài ứng dụng.')
        if input('Chỉ trên máy thử nghiệm riêng. Gõ CAI C để cho phép cài PocketNinja 8.1 và mở app: ')!='CAI C':stop('Đã hủy.')
        result=call('install','-R',str(APK),limit=240)
        if b'Success' not in result or not installed():stop('Không xác minh được cài đặt. Dừng.')
    elif input('Gõ MO C để mở APK C trên máy thử nghiệm riêng: ')!='MO C':stop('Đã hủy.')
    out=P(tempfile.mkdtemp(dir=P(__file__).resolve().parents[1],prefix='private-run-'))
    print('Thư mục riêng:',out,flush=True)
    def record(stage,**data):
        with (out/'runtime.jsonl').open('a') as f:
            f.write(json.dumps(dict(utc=datetime.datetime.now(datetime.timezone.utc).isoformat(),stage=stage,**data))+'\n')
    record('verified',package=PACKAGE,sha256=EXPECTED,api=sdk,abi=abi,emulator=emu)
    launch=shell('am','start','-W','-n',PACKAGE+'/com.crazyhornets.MyHokage.MyHokageActivity',limit=60,ok=False)
    record('launch',status_ok='Status: ok' in launch)
    print('Chỉ chụp khi không có dữ liệu cá nhân hoặc thông báo. Không nhập tài khoản. Gõ q để kết thúc.')
    def front():
        return any(PACKAGE+'/' in x for x in shell('dumpsys','window').splitlines() if 'mCurrentFocus=' in x)
    for n in range(1,51):
        stage=input('Gõ startup/version/update/servers/login/game/error để lưu một ảnh, hoặc q: ').strip()
        if stage=='q':break
        if stage not in ('startup','version','update','servers','login','game','error'):continue
        if not front():
            print('Không xác nhận được app ở trước màn hình. Bỏ qua ảnh.')
            record('focus_unconfirmed')
            continue
        img=call('exec-out','screencap','-p')
        if not img.startswith(b'\x89PNG\r\n\x1a\n') or not front():continue
        name=f'{n:02d}-{stage}.png'
        (out/name).write_bytes(img)
        record('owner_label',label=stage,file=name,sha256=hashlib.sha256(img).hexdigest())
        print(name)
if __name__=='__main__':main(sys.argv[1] if len(sys.argv)==2 else 'check')
