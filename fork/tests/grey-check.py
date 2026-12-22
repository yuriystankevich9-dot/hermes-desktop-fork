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
