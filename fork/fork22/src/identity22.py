"""Turn a fresh 1.08.21 copy into fork 1.08.22: own Electron userData and version label.
Usage: python -I identity22.py <B:/Hermes/1.08.22>
Backs up originals to ./orig-identity, writes via .new + os.replace, re-run prints 'already'."""
import hashlib, json, os, shutil, sys
from pathlib import Path

root = Path(sys.argv[1]).resolve() / 'resources'
keep = Path(__file__).resolve().parent / 'orig-identity'
dist = 'app.asar.unpacked/dist'
edits = {
    f'{dist}/electron-chunk-main-CPQSVAVI.mjs': [(b'F.join(M.getPath("appData"),"Hermes-1.08.21")',
                                                 b'F.join(M.getPath("appData"),"Hermes-1.08.22")')],
    f'{dist}/electron-chunk-chunk-5SICBMPS.mjs': [(b'displayVersion:"1.08.21"', b'displayVersion:"1.08.22"')],
    'install-stamp.json': [(b'"displayVersion": "1.08.21"', b'"displayVersion": "1.08.22"')],
    'agent-payload/hermes-agent/install-stamp.json': [(b'"displayVersion": "1.08.21"', b'"displayVersion": "1.08.22"')],
}
sha = lambda b: hashlib.sha256(b).hexdigest()
man = {}
for rel, pairs in edits.items():
    p = root / rel
    b = p.read_bytes()
    out = b
    for old, new in pairs:
        n_old, n_new = out.count(old), out.count(new)
        if n_old == 0 and n_new == 1:
            continue
        if n_old != 1 or n_new != 0:
            sys.exit(f'STOP {rel}: old={n_old} new={n_new}')
        out = out.replace(old, new)
    if out == b:
        print('already', rel)
        continue
    bk = keep / rel.replace('/', '_')
    bk.parent.mkdir(parents=True, exist_ok=True)
    if not bk.exists():
        shutil.copy2(p, bk)
    tmp = p.with_name(p.name + '.new')
    with open(tmp, 'xb') as f:
        f.write(out)
    os.replace(tmp, p)
    assert p.read_bytes() == out
    man[rel] = {'before': sha(b), 'after': sha(out)}
    print('patched', rel)
if man:
    mf = keep.parent / 'identity-manifest.json'
    old = json.loads(mf.read_text('utf8')) if mf.exists() else {}
    old.update(man)
    mf.write_text(json.dumps(old, indent=1), 'utf8')
