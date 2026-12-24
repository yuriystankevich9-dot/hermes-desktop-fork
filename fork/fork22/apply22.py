"""Turn a 1.08.21 copy into 1.08.22 and verify by SHA-256.
Usage: python3 -IB fork22/apply22.py <Windows 1.08.21 dir | macOS Hermes-1.08.22.app>
Each file must be the published 1.08.21 one or already 1.08.22; anything else stops before writing.
edits.json holds [character offset, old text, new text] for every change; readable sources are in src/."""
import hashlib, json, os, sys
from pathlib import Path

here = Path(__file__).resolve().parent
if len(sys.argv) != 2:
    sys.exit(__doc__)
root = Path(sys.argv[1]).resolve()
res = root / 'Contents/Resources' if (root / 'Contents/Resources').is_dir() else root / 'resources'
at = lambda k: res / k.removeprefix('resources/')
sha = lambda b: hashlib.sha256(b).hexdigest()
out, bad = {}, []
for k, v in json.loads((here / 'edits.json').read_text('utf8')).items():
    now = at(k).read_bytes() if at(k).is_file() else b''
    if sha(now) == v['fork22']:
        continue
    if sha(now) != v['fork21']:
        bad.append(k)
        continue
    text, parts, pos = now.decode('utf8'), [], 0
    for offset, old, new in v['edits']:
        if offset < pos or text[offset:offset + len(old)] != old:
            sys.exit(f'STOP: edit at {offset} does not match in {k}')
        parts += [text[pos:offset], new]
        pos = offset + len(old)
    data = (''.join(parts) + text[pos:]).encode('utf8')
    if sha(data) != v['fork22']:
        sys.exit('STOP: unexpected result for ' + k)
    out[at(k)] = data
if bad:
    sys.exit('STOP: not a clean 1.08.21 file: ' + ', '.join(bad))
# Version label only: the rest of the stamp stays native to the platform.
for k in ('resources/install-stamp.json', 'resources/agent-payload/hermes-agent/install-stamp.json'):
    if at(k).is_file():
        b = at(k).read_bytes()
        new = b.replace(b'"displayVersion": "1.08.21"', b'"displayVersion": "1.08.22"')
        if new != b:
            out[at(k)] = new
for p, data in out.items():
    tmp = p.with_name(p.name + '.new')
    tmp.write_bytes(data)
    os.replace(tmp, p)
    if p.read_bytes() != data:
        sys.exit('FAIL ' + str(p))
print('PASS 1.08.22', len(out), 'files written', res)
