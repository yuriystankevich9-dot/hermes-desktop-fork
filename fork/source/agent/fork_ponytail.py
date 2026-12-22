"""Fork-local policy: opt in Ponytail on the active hosted transport, not by model name."""
from __future__ import annotations

from collections.abc import Mapping
from ipaddress import ip_address
import re
from urllib.parse import urlsplit

_BEGIN = '[hermes-ponytail:begin]'
_END = '[hermes-ponytail:end]'
_BLOCK = re.compile(r'(?:\n\n)?\[hermes-ponytail:begin\]\n.*?\n\[hermes-ponytail:end\]', re.S)
_MODE = re.compile(r'PONYTAIL MODE (?:ACTIVE — level: (lite|full|ultra)|OFF)')
_legacy: set[str] = set()


def enabled_for_fork():
    import json
    from hermes_constants import get_process_hermes_home
    try:
        path = get_process_hermes_home() / 'fork-1.08.20-ponytail.json'
        return json.loads(path.read_text(encoding='utf-8')).get('enabled') is True
    except FileNotFoundError:
        return True
    except (OSError, ValueError, AttributeError):
        return False


def hosted_route(agent) -> bool:
    if not enabled_for_fork():
        return False
    from agent.model_metadata import is_local_endpoint
    base = str(getattr(agent, 'base_url', '') or '').strip()
    provider = str(getattr(agent, 'provider', '') or '').strip().lower()
    if base.rstrip('/') == 'process://claude-code-vps' and provider == 'claude-code-vps':
        return True
    try:
        parsed = urlsplit(base)
        host = (parsed.hostname or '').rstrip('.')
        if parsed.scheme != 'https' or not host or parsed.username or parsed.password:
            return False
        if provider in {'local', 'ollama', 'lmstudio', 'lm-studio', 'basalt', 'moa'}:
            return False
        if is_local_endpoint(base) or host.endswith(('.internal', '.lan', '.home.arpa', '.local')) or '.' not in host:
            return False
        try:
            if not ip_address(host).is_global:
                return False
        except ValueError:
            pass
        return True
    except (ValueError, TypeError):
        return False


def _previous_mode(history):
    for msg in reversed(history or []):
        if not isinstance(msg, Mapping) or msg.get('role') != 'user':
            continue
        content = msg.get('api_content') or msg.get('content')
        if isinstance(content, list):
            content = '\n\n'.join(p.get('text','') for p in content if isinstance(p,dict) and p.get('type')=='text' and isinstance(p.get('text'),str))
        if not isinstance(content, str):
            continue
        chunks = [m.group() for m in _BLOCK.finditer(content)]
        if not chunks and isinstance(msg.get('api_content'), str):
            chunks = [old for old in _legacy if old in content]
            chunks.sort(key=content.rfind)
        if chunks and (match := _MODE.search(chunks[-1])):
            return match.group(1) or 'off'
    return 'off'


def wrap_ponytail(callback):
    ns = getattr(callback, '__globals__', {})
    builder = ns.get('build_injected_context')
    default = ns.get('_default_mode')
    if callable(builder):
        for mode in ('lite','full','ultra'):
            try:
                context=builder(mode)
                if context and _MODE.match(context): _legacy.add(context)
            except Exception:
                pass
        _legacy.add('PONYTAIL MODE OFF')

    def wrapped(conversation_history=None, _fork_ponytail_hosted=False, **kwargs):
        if not _fork_ponytail_hosted or not callable(builder) or not callable(default):
            return None
        mode = ns.get('_current_mode') or default()
        if mode not in {'lite','full','ultra','off'} or _previous_mode(conversation_history) == mode:
            return None
        context = builder(mode) or 'PONYTAIL MODE OFF'
        return {'context': f'{_BEGIN}\n{context}\n{_END}'}
    return wrapped


def _strip_str(text):
    if not isinstance(text,str) or 'PONYTAIL MODE' not in text:
        return text
    text = _BLOCK.sub('',text)
    for context in sorted(_legacy,key=len,reverse=True):
        if text == context:
            return ''
        if text.endswith('\n\n'+context):
            text = text[:-len(context)-2]
        if '\n\n'+context+'\n\n' in text:
            text = text.replace('\n\n'+context+'\n\n','\n\n')
    return text


def filter_messages(agent, messages):
    if not messages or hosted_route(agent):
        return messages
    out=[]
    for msg in messages:
        if not isinstance(msg,dict) or msg.get('role') != 'user':
            out.append(msg);continue
        old=msg.get('content')
        if isinstance(old,list):
            value=[]
            for part in old:
                if not isinstance(part,dict) or part.get('type')!='text':
                    value.append(part);continue
                orig=part.get('text'); cleaned=_strip_str(orig)
                if orig==cleaned:value.append(part)
                elif cleaned:value.append({**part,'text':cleaned})
        else:
            value=_strip_str(old)
        out.append(msg if value==old else {**msg,'content':value})
    return out
