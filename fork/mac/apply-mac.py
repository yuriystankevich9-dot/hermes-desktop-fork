"""macOS: put the 1.08.20 fork into a COPY of the official 1.0.8 Hermes.app, then fork21 and fork22 on top.
Usage: python3 -IB mac/apply-mac.py <copy of Hermes.app> <overlay.zip>
Fast path only: every file it replaces or removes must be byte-identical to the Windows 1.0.8 build
(renderer, Electron main, app.asar, Python sources are platform-neutral). Any mismatch -> STOP, nothing written;
then take the source path (AGENTS.md)."""
import hashlib, json, subprocess, sys, zipfile
from pathlib import Path

kit = Path(__file__).resolve().parents[1]
app, ov = Path(sys.argv[1]).resolve(), Path(sys.argv[2]).resolve()
res = app / 'Contents/Resources'
if not (res / 'app.asar').is_file():
    sys.exit('STOP: not a Hermes.app (no Contents/Resources/app.asar)')
if app.name == 'Hermes.app' and app.parent == Path('/Applications'):
    sys.exit('STOP: work on a copy, not /Applications/Hermes.app')
read = lambda n: json.loads((kit / 'inventory' / n).read_bytes())
stock, target, delta = read('base.json'), read('expected.json'), read('delta.json')
fork21 = {k: v['fork21'] for k, v in json.loads((kit / 'fork21/expected.json').read_bytes()).items()}
fork22 = {k: v['fork22'] for k, v in json.loads((kit / 'fork22/edits.json').read_bytes()).items()}
sha = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
# Windows-only or rebuilt-at-runtime files stay native: launcher .exe, .pyc caches, platform stamps.
portable = lambda k: k.startswith('resources/') and not k.endswith(('.exe', '.pyc')) and not k.endswith('install-stamp.json')
at = lambda k: res / k.removeprefix('resources/')
change = sorted(k for k in delta['modified'] + delta['added'] if portable(k))
drop = sorted(k for k in delta['removed'] if portable(k))
bad, done_ = [], set()
for k in change + drop:
    p, done = at(k), (k not in drop and at(k).is_file() and sha(at(k)) in (target[k], fork21.get(k), fork22.get(k)))
    if done or (k in drop and not p.exists()):
        done_.add(k)
        continue
    if k in delta['added'] and not p.exists():
        continue
    if not p.is_file() or sha(p) != stock.get(k):
        bad.append(k)
if bad:
    sys.exit(f'STOP: {len(bad)} files differ from Windows 1.0.8, e.g. {bad[:5]} -> use the source path')
with zipfile.ZipFile(ov) as z:
    for k in change:
        if k in done_:
            continue
        p = at(k)
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_bytes(z.read(k))
        if sha(p) != target[k]:
            sys.exit('FAIL overlay ' + k)
for k in drop:
    at(k).unlink(missing_ok=True)
print('PASS 1.08.20 overlay:', len(set(change) - done_), 'written,', len(set(drop) - done_), 'removed', flush=True)
# Any 1.08.22 file means fork21 is already complete; apply21 would refuse it.
if not any(at(k).is_file() and sha(at(k)) == h for k, h in fork22.items()):
    subprocess.run([sys.executable, '-IB', str(kit / 'fork21/apply21.py'), str(app), *sys.argv[3:]], check=True)
subprocess.run([sys.executable, '-IB', str(kit / 'fork22/apply22.py'), str(app)], check=True)
