"""Bench stub: same RPC names and reply shape as the real plugin. No network, no credentials."""
import json, os, time
from datetime import datetime, timedelta, timezone
from pathlib import Path

HOME = Path(os.environ['HERMES_HOME'])
ME = __ME__
seen = []


def _at(hours):
    return (datetime.now(timezone.utc) + timedelta(hours=hours)).isoformat()


def read(params, *, session_id):
    with (HOME / 'limits-calls.log').open('a', encoding='utf8') as f:
        f.write(json.dumps([round(time.time(), 2), ME, session_id, params]) + '\n')
    mode = HOME / 'limits-mode.txt'
    mode = mode.read_text('utf8').strip() if mode.exists() else ''
    if mode == 'fail':
        raise RuntimeError('stub failure')
    if session_id not in seen:
        seen.append(session_id)
    nth = seen.index(session_id) % 3
    if ME == 'claude' and nth == 0:
        return {'provider': 'claude-code-vps', 'model': 'claude-opus-5-6', 'context_max': 1000000, 'windows': [
            {'kind': 'session', 'remaining': 62, 'resetAt': _at(3.6)}, {'kind': 'weekly', 'remaining': 18, 'resetAt': _at(100)}]}
    if ME == 'cloud' and nth == 1:
        return {'provider': 'xai-oauth', 'windows': [{'kind': 'monthly', 'remaining': 71.4, 'resetAt': _at(400)}]}
    return None


def telemetry(params, *, session_id):
    now = time.time()
    return {'at': int(now * 1000), 'cpu': 30 + int(now) % 20, 'mem': 74.0}


def register(ctx):
    ctx.register_rpc('read', read)
    if ME == 'claude':
        ctx.register_rpc('telemetry', telemetry)
