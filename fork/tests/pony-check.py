import ast
import importlib.util
import sys
import types
from pathlib import Path
import ipaddress
from urllib.parse import urlsplit
from types import SimpleNamespace

import tempfile
fixture=tempfile.TemporaryDirectory(dir=Path(__file__).parent)
root=Path(fixture.name)
sys.modules['hermes_constants']=SimpleNamespace(get_process_hermes_home=lambda:root)
w=Path(__file__).parent
p=Path(sys.argv[1]) if len(sys.argv)>1 else w/'stage17/resources/agent-payload/hermes-agent'
metadata=Path("reference")/'agent/model_metadata.py'
# Execute the actual candidate locality function in isolation, without starting a gateway.
code=ast.parse(metadata.read_bytes()); chosen=next(n for n in code.body if isinstance(n,ast.FunctionDef) and n.name=='is_local_endpoint')
local=types.ModuleType('agent.model_metadata');local.__dict__.update(ipaddress=ipaddress,_parse_base_url=urlsplit,_LOCAL_HOSTS={'localhost'},_CONTAINER_LOCAL_SUFFIXES=('.docker.internal',),_TAILSCALE_CGNAT=ipaddress.ip_network('100.64.0.0/10'))
exec(compile(ast.Module(body=[chosen],type_ignores=[]),str(metadata),'exec'),local.__dict__);sys.modules[local.__name__]=local
candidate=p/'agent/fork_ponytail.py';
if not candidate.is_file():candidate=w/'fork_ponytail.py'
spec=importlib.util.spec_from_file_location('fork_ponytail',candidate);policy=importlib.util.module_from_spec(spec);spec.loader.exec_module(policy)
cloud=SimpleNamespace(provider='openrouter',base_url='https://openrouter.ai/api/v1',model='qwen with spaces')
local_agent=SimpleNamespace(provider='custom',base_url='http://127.0.0.1:8080/v1',model='Luna')
assert policy.hosted_route(cloud) and not policy.hosted_route(local_agent)
for url in ('https://192.168.10.12/v1','https://100.64.1.1/v1','https://node.local/v1','https://chat.internal/v1','http://cloud.example',''):
    assert not policy.hosted_route(SimpleNamespace(provider='custom',base_url=url))
plugin=Path('home/plugins/ponytail/__init__.py')
source=ast.parse(plugin.read_bytes()); selected=[n for n in source.body if isinstance(n,ast.FunctionDef) and n.name in {'build_injected_context','_fallback_instructions','_pre_llm_call'}]
ns={'_MODES':{'lite','full','ultra','off'},'_current_mode':'full','_load_skill_content':lambda mode:f'original instructions {mode}','_default_mode':lambda:'full','_normalize_runtime_mode':lambda mode:mode,'PONYTAIL_SKILL':SimpleNamespace(read_text=lambda **_: 'original instructions'), '_filter_skill_body_for_mode':lambda body,mode:body+' '+mode}
exec(compile(ast.Module(body=selected,type_ignores=[]),str(plugin),'exec'),ns)
callback=policy.wrap_ponytail(ns['_pre_llm_call']);legacy=ns['build_injected_context']('full')
assert callback(_fork_ponytail_hosted=policy.hosted_route(local_agent)) is None
injection=callback(_fork_ponytail_hosted=policy.hosted_route(cloud))['context'];assert legacy in injection
user=lambda **items:dict(role='user',**items)
history=[user(content='Preserved',api_content='Preserved\n\n'+injection)]; assert callback(conversation_history=history,_fork_ponytail_hosted=True) is None
ns['_current_mode']='off'; assert 'MODE OFF' in callback(conversation_history=history,_fork_ponytail_hosted=True)['context']
image=dict(type='image_url',image_url={'url':'data:image/png;base64,fixture'}); raw=[user(content='Prompt\n\n'+legacy+'\n\nKeep this too'),user(content=[{'type':'text','text':'Next\n\n'+injection},image]),{'role':'assistant','content':'PONYTAIL MODE OFF'}];clean=policy.filter_messages(local_agent,raw)
assert clean[0]['content']=='Prompt\n\nKeep this too' and clean[1]['content']==[{'type':'text','text':'Next'},image] and clean[2] is raw[2]
assert legacy in raw[0]['content'] and policy.filter_messages(cloud,raw) is raw
assert policy.filter_messages(local_agent,[user(content='Discuss PONYTAIL MODE OFF')])[0]['content']=='Discuss PONYTAIL MODE OFF'
print('PASS cloud/local switch with same history; legacy and new Ponytail removed from local requests only; user text and images retained')

assert policy.hosted_route(SimpleNamespace(provider='claude-code-vps',base_url='process://claude-code-vps'))
print('PASS Claude VPS')

vps=SimpleNamespace(provider='claude-code-vps',base_url='process://claude-code-vps')
flag=root/'fork-1.08.20-ponytail.json'
flag.write_text('{"enabled":false}')
for route in [vps,cloud,local_agent]:
    assert not policy.hosted_route(route)
    assert policy.filter_messages(route,raw)==clean
flag.write_text('{"enabled":true}')
assert policy.hosted_route(vps) and policy.hosted_route(cloud) and not policy.hosted_route(local_agent)
flag.write_text('{')
assert not policy.hosted_route(vps)
print('PASS disable, strip prior instructions from outgoing request, reenable, malformed preference')
fixture.cleanup()
