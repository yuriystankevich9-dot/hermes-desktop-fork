"""Profile-local Desktop OAuth account selection over the gateway plugin RPC."""

from hashlib import sha256
import json
from math import isfinite
import os
import re
from pathlib import Path
from time import time

import httpx

from agent.credential_pool import PooledCredential, SUPPORTED_POOL_STRATEGIES, _normalize_pool_priorities
from agent.credential_pool_timestamps import _parse_absolute_timestamp
from hermes_cli.auth import AUTH_STORE_VERSION, OAUTH_ACCOUNT_SELECTIONS, _auth_file_path, _auth_store_lock, _save_auth_store
from hermes_cli import auth_codex
from hermes_cli.auth_store_read import read_store_text
from hermes_cli.config import get_config_path
from hermes_constants import get_default_hermes_root
from hermes_cli.config_store import ConfigStore


_PROVIDER_ID = re.compile(r'[a-z0-9][a-z0-9._:-]{0,63}')
_LABELS = {'openai-codex': 'ChatGPT / Codex', 'xai-oauth': 'Grok', 'anthropic': 'Claude'}
_QUOTA_PROVIDERS = ('openai-codex', 'xai-oauth')


def _unique_object(pairs):
    value = dict(pairs)
    if len(value) != len(pairs):
        raise ValueError('Duplicate auth store key')
    return value


def _store(path):
    # The native loader can migrate data or back up invalid JSON; a status read must never write.
    try:
        store = json.loads(read_store_text(path), object_pairs_hook=_unique_object)
    except FileNotFoundError:
        return {}
    if not isinstance(store, dict) or not isinstance(store.get('credential_pool', {}), dict):
        raise ValueError('Invalid credential pool store')
    if not isinstance(store.get(OAUTH_ACCOUNT_SELECTIONS, {}), dict):
        raise ValueError('Invalid OAuth account selections')
    return store


def _ordered(provider, rows):
    if not isinstance(rows, list) or not all(
        isinstance(row, dict) and isinstance(row.get('id'), str) and row['id'].strip()
        and type(row.get('priority')) is int for row in rows
    ) or len({row['id'] for row in rows}) != len(rows):
        return None
    if provider != 'anthropic':
        return sorted(rows, key=lambda row: row['priority'])
    # Claude reloads with manual rows ahead of seeded sources, even after a priority edit.
    entries = [PooledCredential(provider, row['id'], str(row.get('label') or ''), 'oauth', row['priority'],
                                str(row.get('source', 'manual') or ''), '') for row in rows]
    _normalize_pool_priorities(provider, entries)
    priorities = {entry.id: entry.priority for entry in entries}
    return sorted(rows, key=lambda row: priorities[row['id']])


def _account_id(provider, row):
    # No auth.json path: names live in the shared root and must match in every profile/userData.
    return sha256(json.dumps([provider, row['id']]).encode('ascii')).hexdigest()[:32]


def _legacy_account_id(path, provider, row):
    # Pre-fork-21 ID (included the profile's auth.json path); only used to migrate saved names.
    identity = json.dumps([os.path.normcase(str(path.resolve())), provider, row['id']])
    return sha256(identity.encode('ascii')).hexdigest()[:32]


def _state(row):
    status = row.get('last_status')
    if status == 'dead':
        return 'dead'
    if status == 'exhausted':
        # A passed reset turns the rail account black again; the engine clears its own cooldown on next use.
        reset = _parse_absolute_timestamp(row.get('last_error_reset_at'))
        return 'ready' if reset is not None and reset <= time() else 'cooldown'
    if (status is None or status == 'ok') and isinstance(row.get('access_token'), str) and row['access_token'].strip():
        return 'ready'
    return 'unavailable'


def _view(path, store):
    config = ConfigStore.for_path(get_config_path()).read(on_error='raise', readonly=True, backup=False)
    strategies = config.get('credential_pool_strategies', {})
    selected_map = store.get(OAUTH_ACCOUNT_SELECTIONS, {})
    providers = []
    names, moved = _load_names(), False
    try:
        plans = json.loads(_plans_file().read_text(encoding='utf-8'))
    except (OSError, ValueError):
        plans = {}
    for provider, raw in sorted(store.get('credential_pool', {}).items()):
        if not _PROVIDER_ID.fullmatch(provider):
            continue
        rows = _ordered(provider, raw)
        if not rows:
            continue
        strategy = strategies.get(provider, 'fill_first') if isinstance(strategies, dict) else None
        strategy = strategy.strip().lower() if isinstance(strategy, str) else ''
        strategy = strategy if strategy in SUPPORTED_POOL_STRATEGIES else 'unknown'
        accounts = []
        for row in rows:
            if row.get('auth_type') == 'oauth':
                account = _account_id(provider, row)
                if account not in names:
                    legacy = _legacy_account_id(path, provider, row)
                    if legacy in names:
                        names[account], moved = names.pop(legacy), True
                state = _state(row)
                item = {'id': account, 'label': f'Account {account[:8]}', 'state': state}
                if account in names:
                    item['label'] = names[account]
                if isinstance(plans, dict) and plans.get(account) == 'free':
                    item['plan'] = 'free'
                if state == 'cooldown':
                    reset = _parse_absolute_timestamp(row.get('last_error_reset_at'))
                    if reset is not None and isfinite(reset) and 0 < reset < 253402300800:
                        item['resetAt'] = reset
                accounts.append(item)
        if accounts:
            selected = selected_map.get(provider)
            preferred = next((a['id'] for a, row in zip(accounts, (r for r in rows if r.get('auth_type') == 'oauth'))
                              if row['id'] == selected), None)
            providers.append({'id': provider, 'label': _LABELS.get(provider, provider), 'strategy': strategy,
                              'preferred': preferred, 'accounts': accounts})
    if moved:
        try:
            _save_names(names)
        except OSError:
            pass  # names still shown from memory; migration retries on next read
    return {'providers': providers}


def read(params, *, session_id=None):
    try:
        path = _auth_file_path()
        return _view(path, _store(path))
    except Exception:
        # Gateway otherwise sends the exception detail and logs the traceback.
        raise RuntimeError('Could not read the profile account pool.') from None


def _choice(path, store, params):
    result = _view(path, store)
    if (not isinstance(params, dict) or params.keys() - {'provider', 'account', 'session_id'}
            or not isinstance(params.get('provider'), str) or not isinstance(params.get('account'), str)):
        return {**result, 'error': 'Expected a provider and an account ID.'}, None
    provider, account_id = params['provider'], params['account']
    view = next((item for item in result['providers'] if item['id'] == provider), None)
    matches = [item for item in view['accounts'] if item['id'] == account_id] if view else []
    if len(matches) != 1:
        return {**result, 'error': 'Account unavailable or ambiguous; reopen the selector.'}, None

    if matches[0]['state'] != 'ready':
        return {**result, 'error': 'Account is not ready in the saved pool.'}, None
    if view['preferred'] == account_id:
        return result, None
    if store.get('version', AUTH_STORE_VERSION) != AUTH_STORE_VERSION:
        return {**result, 'error': 'Unsupported credential store version.'}, None
    rows = _ordered(provider, store['credential_pool'][provider])
    return result, next(row['id'] for row in rows
                        if row.get('auth_type') == 'oauth' and _account_id(provider, row) == account_id)


def choose(params, *, session_id=None):
    try:
        path = _auth_file_path()
        result, selected = _choice(path, _store(path), params)
        if selected is None:
            return result
        with _auth_store_lock(target_path=path):
            # Re-plan under the writer lock so a concurrent native login/refresh is never overwritten.
            store = _store(path)
            result, selected = _choice(path, store, params)
            if selected is None:
                return result
            provider = params['provider']
            store.setdefault(OAUTH_ACCOUNT_SELECTIONS, {})[provider] = selected
            _save_auth_store(store, target_path=path)
            saved = _store(path)
            result = _view(path, saved)
            if saved.get(OAUTH_ACCOUNT_SELECTIONS, {}).get(provider) == selected and any(
                item['id'] == provider and item['preferred'] == params['account'] for item in result['providers']
            ):
                return result
            return {**result, 'error': 'Could not verify the saved account preference.'}
    except Exception:
        try:
            result = read({})
        except RuntimeError:
            result = {'providers': []}
        return {**result, 'error': 'Could not save the account preference.'}


def _grok_window(token):
    # Grok CLI credits, not the separate Grok web or API-key rate limits.
    response = httpx.get('https://cli-chat-proxy.grok.com/v1/billing?format=credits',
                         headers={'Authorization': f'Bearer {token}', 'Accept': 'application/json',
                                  'x-xai-token-auth': 'xai-grok-cli', 'x-grok-client-mode': 'cli'},
                         timeout=5, follow_redirects=False)
    response.raise_for_status()
    config = response.json()['config']
    if 'creditUsagePercent' not in config and 'productUsage' not in config:
        # Free Grok plan: billing has no credit meter at all (paid plans always report both).
        return {'kind': 'free'}
    used = config['creditUsagePercent']
    period = config['currentPeriod']
    end = _parse_absolute_timestamp(period['end'])
    if (type(used) in (int, float) and 0 <= used and isfinite(used) and end is not None
            and time() < end < 253402300800):
        kind = str(period.get('type') or '').lower().removeprefix('usage_period_type_')
        return {'kind': kind if kind in ('daily', 'weekly', 'monthly') else 'period',
                'remaining': max(0, 100 - used), 'resetAt': end}
    return None


def _plans_file():
    return _names_file().with_name('plans.json')


def _set_free(account, free):
    try:
        plans = json.loads(_plans_file().read_text(encoding='utf-8'))
    except (OSError, ValueError):
        plans = {}
    if not isinstance(plans, dict) or bool(plans.get(account) == 'free') == free:
        return
    if free:
        plans[account] = 'free'
    else:
        plans.pop(account, None)
    try:
        _plans_file().write_text(json.dumps(plans, indent=2), encoding='utf-8')
    except OSError:
        pass  # label only; next check retries


def _codex_windows(token, account_id):
    from agent.account_usage import _codex_headers

    response = httpx.get(auth_codex._codex_usage_probe_url(None), headers=_codex_headers(token, account_id),
                         timeout=5, follow_redirects=False)
    response.raise_for_status()
    limits = response.json().get('rate_limit') or {}
    windows = {}
    for key in ('primary_window', 'secondary_window'):
        row = limits.get(key) or {}
        seconds, used = row.get('limit_window_seconds'), row.get('used_percent')
        # The weekly window can be primary on plans with no 5-hour quota.
        kind = {18000: 'session', 604800: 'weekly'}.get(seconds) if type(seconds) is int else None
        if kind is None or not isinstance(used, (int, float)) or isinstance(used, bool) or not 0 <= used <= 100:
            continue
        reset = _parse_absolute_timestamp(row.get('reset_at'))
        if reset is not None and not time() < reset < 253402300800:
            continue
        windows[kind] = {'kind': kind, 'remaining': 100 - used, 'resetAt': reset}
    return [windows[key] for key in ('session', 'weekly') if key in windows]


def _quota_row(path, store, provider, account):
    if store.get('version', AUTH_STORE_VERSION) != AUTH_STORE_VERSION:
        return None
    rows = _ordered(provider, store.get('credential_pool', {}).get(provider)) or []
    return next((row for row in rows if row.get('auth_type') == 'oauth'
                 and _account_id(provider, row) == account), None)


def limit_summary(params, *, session_id=None):
    empty = {'windows': []}
    if not isinstance(params, dict) or params.keys() - {'provider', 'account', 'session_id'}:
        return empty
    provider, account = params.get('provider'), params.get('account')
    if provider not in _QUOTA_PROVIDERS or not isinstance(account, str):
        return empty
    try:
        path = _auth_file_path()
        row = _quota_row(path, _store(path), provider, account)
        if row is None or _state(row) != 'ready':
            return empty
        token = row['access_token'].strip()
        if provider == 'openai-codex':
            account_id = row.get('account_id')
            return {'windows': _codex_windows(token, account_id if isinstance(account_id, str) else None)}
        window = _grok_window(token)
        if window and window['kind'] == 'free':
            _set_free(account, True)
            return empty
        if window:
            _set_free(account, False)
        return {'windows': [window]} if window else empty
    except Exception:
        # Read-only and fail-closed: no provider payload, credentials or network exception reaches the UI.
        return empty


def check_limit(params, *, session_id=None):
    if not isinstance(params, dict) or params.keys() - {'provider', 'account', 'session_id'}:
        return {'error': 'Invalid quota check.'}
    provider, account = params.get('provider'), params.get('account')
    if provider not in _QUOTA_PROVIDERS or not isinstance(account, str):
        return {'error': 'Invalid quota check.'}
    try:
        path = _auth_file_path()
        store = _store(path)
        row = _quota_row(path, store, provider, account)
        token = row.get('access_token') if row else None
        if row is None or _state(row) not in ('ready', 'cooldown') or not isinstance(token, str) or not token.strip():
            return {**_view(path, store), 'quota': 'blocked'}
        reset = None
        try:
            if provider == 'openai-codex':
                quota_cooldown = auth_codex._entry_is_rate_limit_exhausted(row)
                available = auth_codex._probe_codex_pool_entry_quota_restored(row)
                if available is False:
                    account_id = row.get('account_id')
                    spent = [w['resetAt'] for w in _codex_windows(token.strip(), account_id if isinstance(account_id, str) else None)
                             if w['remaining'] == 0]
                    reset = max(spent) if spent and all(spent) else None
            else:
                quota_cooldown = row.get('last_status') == 'exhausted' and (
                    row.get('cooldown_kind') in ('window', 'quota') or row.get('failure_reason') == 'usage_window')
                window = _grok_window(token)
                if window:
                    _set_free(account, window['kind'] == 'free')
                if window and window['kind'] == 'free':
                    window = None
                    available = True  # free plan still answers through the CLI proxy; no meter to bench on
                else:
                    available = window['remaining'] > 0 if window else None
                reset = window['resetAt'] if window else None
        except (httpx.HTTPError, AttributeError, KeyError, TypeError, ValueError, OverflowError):
            available = None
        quota = 'unknown' if available is None else 'limited' if available is False else 'available'
        if available is True and quota_cooldown:
            with _auth_store_lock(target_path=path):
                store = _store(path)
                live = _quota_row(path, store, provider, account)
                # Do not erase a newer rejection or log-in while a network check is in flight.
                if live and all(live.get(key) == row.get(key) for key in (
                        'last_status', 'last_status_at', 'last_error_code', 'last_error_reset_at',
                        'cooldown_kind', 'failure_reason', 'access_token')):
                    auth_codex._clear_pool_entry_status(live)
                    live.update(last_status='ok', status_cleared_at=time())
                    live.pop('cooldown_kind', None)
                    live.pop('failure_reason', None)
                    _save_auth_store(store, target_path=path)
                elif live is None or _state(live) != 'ready':
                    quota = 'unknown'
        elif available is False and _state(row) == 'ready':
            # A quota spent outside Hermes never 429s here: bench the account like the engine would, until reset.
            with _auth_store_lock(target_path=path):
                store = _store(path)
                live = _quota_row(path, store, provider, account)
                if live and live.get('access_token') == row.get('access_token') and _state(live) == 'ready':
                    live.update(last_status='exhausted', last_status_at=time(), last_error_code=429,
                                last_error_reason='usage_limit_reached', last_error_message='Usage limit reached (manual check)',
                                last_error_reset_at=reset, cooldown_kind='window', failure_reason='usage_window')
                    _save_auth_store(store, target_path=path)
        return {**_view(path, _store(path)), 'quota': quota}
    except Exception:
        raise RuntimeError('Could not check account quota.') from None


def _names_file():
    base = get_default_hermes_root() / 'plugin-data' / 'account-switch'  # root, not profile: names are shared
    try:
        base.mkdir(parents=True, exist_ok=True)
        return base / 'names.json'
    except OSError:
        return Path(os.environ.get('APPDATA', Path.home())) / 'Hermes' / 'account-switch-names.json'


def _load_names():
    try:
        data = json.loads(_names_file().read_text(encoding='utf-8'))
        return data if isinstance(data, dict) else {}
    except Exception:
        return {}


def _save_names(names):
    _names_file().write_text(json.dumps(names, ensure_ascii=False, indent=1), encoding='utf-8')


def set_name(params, **_):
    if not isinstance(params, dict):
        return {'ok': False}
    acc, name = params.get('account'), params.get('name')
    if not isinstance(acc, str) or not acc or not (name is None or isinstance(name, str)):
        return {'ok': False}
    try:
        path = _auth_file_path()
        known = {a['id'] for p in _view(path, _store(path))['providers'] for a in p['accounts']}
    except Exception:
        return {'ok': False}
    if acc not in known:
        # The UI replays old localStorage keys on start; storing them would resurrect cleared names via migration.
        return {'ok': False}
    name = (name or '').strip()
    names = _load_names()
    if name:
        names[acc] = name
    else:
        names.pop(acc, None)
    _save_names(names)
    return {'ok': True}


def register(ctx):
    ctx.register_rpc('read', read)
    ctx.register_rpc('choose', choose)
    ctx.register_rpc('limit_summary', limit_summary)
    ctx.register_rpc('check_limit', check_limit)
    ctx.register_rpc('set_name', set_name)
