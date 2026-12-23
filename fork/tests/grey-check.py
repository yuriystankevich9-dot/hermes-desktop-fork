import ast
from pathlib import Path
from time import time

plugin = Path('home/plugins/account-switch/__init__.py')
tree = ast.parse(plugin.read_bytes())
ns = {'time': time, '_parse_absolute_timestamp': lambda v: float(v) if isinstance(v, (int, float)) else None}
exec(compile(ast.Module(body=[f for f in tree.body if isinstance(f, ast.FunctionDef) and f.name == '_state'], type_ignores=[]), str(plugin), 'exec'), ns)
s = ns['_state']
assert s({'last_status': 'exhausted', 'last_error_reset_at': time() + 3600}) == 'cooldown'
assert s({'last_status': 'exhausted', 'last_error_reset_at': time() - 1}) == 'ready'
assert s({'last_status': 'exhausted'}) == 'cooldown'
src = plugin.read_text('utf8')
assert "last_error_message='Usage limit reached (manual check)'" in src and "if available is False:" in src
js = Path('home/desktop-plugins/account-switch/plugin.js').read_text('utf8')
assert 'rail_spent' not in js and "t('until', a.resetAt * 1000)" in js
print('PASS grey rail: manual 0% benches account, reset date on plate, passed reset turns it black, no 2-min poll')

import json, tempfile
from math import isfinite
class _R:
    def __init__(s, c): s.c = c
    def raise_for_status(s): pass
    def json(s): return {'config': s.c}
class _H:
    def __init__(s): s.c = None
    def get(s, *a, **k): return _R(s.c)
fake = _H(); tmp = Path(tempfile.mkdtemp())
ns.update(httpx=fake, isfinite=isfinite, json=json, _names_file=lambda: tmp / 'names.json')
exec(compile(ast.Module(body=[f for f in tree.body if isinstance(f, ast.FunctionDef) and f.name in ('_grok_window', '_plans_file', '_set_free')], type_ignores=[]), str(plugin), 'exec'), ns)
fake.c = {'currentPeriod': {'type': 'USAGE_PERIOD_TYPE_WEEKLY', 'end': time() + 99}, 'additionalUsageLimit': {}}
assert ns['_grok_window']('t') == {'kind': 'free'}
fake.c = {**fake.c, 'creditUsagePercent': 80.0, 'productUsage': []}
assert ns['_grok_window']('t')['remaining'] == 20
ns['_set_free']('a1', True); assert json.loads((tmp / 'plans.json').read_text()) == {'a1': 'free'}
ns['_set_free']('a1', False); assert json.loads((tmp / 'plans.json').read_text()) == {}
assert "t('free')" in js
print('PASS grok free plan: no credit meter -> "free" label, paid meter clears it')
