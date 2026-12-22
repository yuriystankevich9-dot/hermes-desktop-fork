"""Apply to a fresh checkout. Refuse local changes. Never patch the running application."""
import argparse, hashlib, subprocess, json, shutil, re
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('checkout',type=Path);p.add_argument('--portable',action='store_true');args=p.parse_args()
root=Path(__file__).resolve().parent;d=args.checkout.resolve();commit='a6a705983d77be85fa50121eb5f7768f4f6c321d'
def git(*a):return subprocess.check_output(['git','-C',str(d),*a]).strip()
def need(ok,msg):
    if not ok:raise SystemExit('STOP: '+str(msg))
need(git('rev-parse','HEAD').decode()==commit,'wrong commit');need(not git('status','--porcelain'),'not clean')
manifest=json.loads((root/'inventory/source.json').read_bytes())
for k,v in manifest.items():
    f=d/k;need(f.resolve().is_relative_to(d) and not f.is_symlink(),k)
    need(hashlib.sha256((root/'source'/k).read_bytes()).hexdigest()==v['sha256'],k)
    if v['baseBlob']:need(f.is_file() and git('rev-parse','HEAD:'+k).decode()==v['baseBlob'],k)
    else:need(not f.exists(),k)
for k,v in manifest.items():
    f=d/k;f.parent.mkdir(exist_ok=True,parents=True);shutil.copyfile(root/'source'/k,f)
    need(hashlib.sha256(f.read_bytes()).hexdigest()==v['sha256'],k)
print('PASS source:',len(manifest))
if args.portable:
    f=d/'apps/desktop/vite.config.ts';s,n=re.subn(rb"'react-colorful': 'B:/[^']+'",b"'react-colorful': path.resolve(__dirname, 'node_modules/react-colorful')",f.read_bytes());need(n==1,f);f.write_bytes(s)
    print('Local Vite alias applied after verification. Require react-colorful 5.8.1 in apps/desktop/node_modules.')
