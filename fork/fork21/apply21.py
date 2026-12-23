"""Turn a 1.08.20 copy into 1.08.21 and verify by SHA-256.
Usage: python3 -IB fork21/apply21.py <Windows 1.08.20 dir | macOS Hermes-1.08.21.app> [node]
Each file must be the 1.08.20 original or already 1.08.21; anything else stops before writing."""
import hashlib, json, shutil, subprocess, sys
from pathlib import Path

here = Path(__file__).resolve().parent
root = Path(sys.argv[1]).resolve()
res = root / 'Contents/Resources' if (root / 'Contents/Resources').is_dir() else root / 'resources'
node = sys.argv[2] if len(sys.argv) > 2 else shutil.which('node') or next(
    (str(p) for p in sorted(res.glob('agent-payload/tools/node-*/bin/node')) + sorted(res.glob('agent-payload/tools/node-*/node.exe'))), None) or sys.exit('Node required')
acl = 'resources/agent-payload/hermes-agent/hermes_dir_acl.py'
exp = {k: v for k, v in json.loads((here / 'expected.json').read_text('utf8')).items() if sys.platform == 'win32' or k != acl}
at = lambda k: res / k.removeprefix('resources/')
sha = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
dist = 'resources/app.asar.unpacked/dist'
sdk, ren, main = f'{dist}/assets/sdk-f3KSy5fb.js', f'{dist}/assets/rename-profile-dialog-nsTIDm2D.js', f'{dist}/electron-chunk-main-CPQSVAVI.mjs'
state = {k: sha(at(k)) if at(k).is_file() else None for k in exp}
bad = [k for k, v in exp.items() if state[k] not in (v['original'], v['fork21'])]
if bad:
    sys.exit('STOP: not a clean 1.08.20 file: ' + ', '.join(bad))
run = lambda *a: subprocess.run([str(x) for x in a], check=True)
if state[sdk] == exp[sdk]['original']:
    run(node, here / 'patch-picker21.mjs', at(dist) / 'assets')
if state[sdk] == exp[sdk]['original'] or state[ren] == exp[ren]['original']:
    run(node, here / 'patch-ui21.mjs', at(dist) / 'assets')
if state[main] == exp[main]['original']:
    run(node, here / 'patch-main21.mjs', at(main))
    run(node, here / 'patch-userdata21.mjs', at(main))
if state[f'{dist}/assets/main-D_iDMdca.js'] == exp[f'{dist}/assets/main-D_iDMdca.js']['original']:
    run(node, here / 'patch-cursor21.mjs', at(dist) / 'assets')
if acl in exp and state[acl] == exp[acl]['original']:  # Windows-only: icacls walk on fork switch
    run(sys.executable, '-I', here / 'patch-acl-fastboot.py', at(acl))
for stamp in ('resources/install-stamp.json', 'resources/agent-payload/hermes-agent/install-stamp.json'):
    # Version label in the window corner comes from displayVersion.
    if at(stamp).is_file():
        b = at(stamp).read_bytes()
        at(stamp).write_bytes(b.replace(b'"displayVersion": "1.08.20"', b'"displayVersion": "1.08.21"'))
# The window corner shows the stamp compiled into this chunk, not install-stamp.json.
chunk = at(f'{dist}/electron-chunk-chunk-5SICBMPS.mjs')
chunk.write_bytes(chunk.read_bytes().replace(b'displayVersion:"1.08.20"', b'displayVersion:"1.08.21"'))
bad = [k for k, v in exp.items() if sha(at(k)) != v['fork21']]
if bad:
    sys.exit('FAIL ' + ', '.join(bad))
print('PASS 1.08.21', len(exp), 'files', res)
