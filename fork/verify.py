"""Offline regression checks of the fork kit. Optional argument: restored Windows 1.08.20 directory."""
import hashlib,json,subprocess,sys,shutil,os
from pathlib import Path
r=Path(__file__).resolve().parent;os.chdir(r)
def verify(items,d):
    for k,h in items.items():
        p=d/k
        if not p.resolve().is_relative_to(d.resolve()):raise SystemExit('Unsafe path '+k)
        with p.open('rb') as f:actual=hashlib.file_digest(f,'sha256').hexdigest()
        if actual!=h:raise SystemExit('FAIL '+k)
    print('PASS',len(items),'SHA-256',d,flush=True)
if len(sys.argv)>1:verify(json.loads(Path('inventory/windows.json').read_bytes()),Path(sys.argv[1]))
for d in ['fork21','fork22','source','home','mac','server','optional','tests']:
    for p in Path(d).rglob('*.py'):compile(p.read_bytes(),str(p),'exec')
print('PASS Python syntax',flush=True)
node=shutil.which('node') or sys.exit('Node required')
for q in [[sys.executable,'-IB','tests/account-check.py'],[sys.executable,'-IB','tests/grey-check.py'],[sys.executable,'-IB','tests/pony-check.py','source'],[node,'tests/layout-check.mjs','source/apps/desktop'],[node,'tests/window-check.mjs','source/apps/desktop'],[node,'tests/pulse-check.mjs','source/apps/desktop/src/app/chat/sidebar/pulse20.jsx']]:subprocess.run(q,check=True)
