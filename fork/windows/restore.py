"""Python 3.11+. Input: official bundled x64 MSIXBUNDLE and a NEW, trusted, short output path."""
import sys, zipfile, shutil, tempfile, hashlib, json, os
from pathlib import Path
from urllib.parse import unquote
root=Path(__file__).resolve().parents[1]
def sha(p):
    with p.open('rb') as f: return hashlib.file_digest(f,'sha256').hexdigest()
def read(key):return json.loads((root/'inventory'/key).read_bytes())
def check(ok,k):
    if not ok: raise SystemExit('Mismatch: '+str(k))
def copy(z,n,k,d,expected):
    check(k in expected and not any(x in ('','..','.') for x in k.split('/')) and not any(c in k for c in ':\\'), k)
    p=d/k
    p.parent.mkdir(parents=True,exist_ok=True)
    with z.open(n) as i,p.open('xb') as o:shutil.copyfileobj(i,o,1024*1024)
    check(sha(p)==expected[k],k)
if len(sys.argv)!=3:raise SystemExit('python restore.py BUNDLE NEW_DIR')
bundle,d=map(lambda a:Path(a).absolute(),sys.argv[1:]); ov=root/'windows/overlay.zip'
check(not d.exists() and d.parent.is_dir(),'destination must be new, parent must exist')
check(sha(bundle)=='7b4657cdd9f1f25d765135d4b6855abe0c5e91b2e4f4023d5d700f516fa1d5a6',bundle);check(sha(ov)=='30123553c6bdf236f3b1737514401bfd48a798af63f645f20cf0ff65f387c667',ov)
stock=read('base.json'); target=read('expected.json'); manifest=read('windows.json'); drop=set(read('delta.json')['removed'])
with tempfile.TemporaryDirectory(dir=d.parent,prefix='f20-') as td:
    stage=Path(td)/'app'; msix=Path(td)/'base.msix'
    with zipfile.ZipFile(bundle) as z, z.open('HermesBundled-1.0.8-win-x64.msix') as f, msix.open('xb') as o:shutil.copyfileobj(f,o,1024*1024)
    with zipfile.ZipFile(ov) as z:
        changed=set(z.namelist());check(changed==(set(manifest)-{'Hermes.exe'})|{'fork20-manifest.json'},'overlay')
        for k in sorted(changed):copy(z,k,k,stage,target)
    seen=set()
    with zipfile.ZipFile(msix) as z:
        for n in z.namelist():
            if not n.startswith('app/') or n.endswith('/'):continue
            k=unquote(n[4:]);check(k in stock and k not in seen,k);seen.add(k)
            if k in changed or k in drop:continue
            key='Hermes.exe' if k=='Hermes Agent.exe' else k
            check(stock[k]==target[key],key);copy(z,n,key,stage,target)
    check(seen==set(stock),'MSIX content')
    check({f.relative_to(stage).as_posix() for f in stage.rglob('*') if f.is_file()}==set(target),'tree')
    for key,h in manifest.items():check(sha(stage/key)==h,key)
    check(not d.exists(),d);stage.rename(d)
print('PASS',len(target),'files;',len(manifest),'manifest checks;',d)
