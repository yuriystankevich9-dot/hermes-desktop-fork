"""Disposable gateway only. Never register with the working gateway."""
from pathlib import Path
import os

HOME = Path(os.environ['HERMES_HOME']).resolve()
assert HOME.name == 'home' and HOME.parent.name.startswith('rail22-qa')
providers = [dict(id=provider, label=label, preferred='qa-1' if pos != 2 else None,
                  strategy='fill_first', accounts=[dict(id=f'qa-{i}', label=f'{label} {i}',
                  state='ready' if i != 3 else 'unavailable') for i in range(1, count+1)])
             for pos, (provider, label, count) in enumerate([
                 ('openai-codex', 'Codex', 3), ('xai-oauth', 'Grok', 6), ('other', 'Test', 2)])]


def read(params, *, session_id):
    return {'providers': providers}


def choose(params, *, session_id):
    group = next(p for p in providers if p['id'] == params['provider'])
    account = next(a for a in group['accounts'] if a['id'] == params['account'])
    assert account['state'] == 'ready'
    group['preferred'] = account['id']
    return read(params, session_id=session_id)


def register(ctx):
    ctx.register_rpc('read', read)
    ctx.register_rpc('choose', choose)
    ctx.register_rpc('limit_summary', lambda params, *, session_id: {'windows': []})
    ctx.register_rpc('set_name', lambda params, *, session_id: {})
