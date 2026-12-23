import ast
import json
from pathlib import Path
import re
from tempfile import TemporaryDirectory
from types import SimpleNamespace

plugin=Path('home/plugins/account-switch/__init__.py')
parsed=ast.parse(plugin.read_bytes())
fns={'_load_names','_save_names','_plans_file','_view','read','set_name','register'}
actual=compile(ast.Module(body=[p for p in parsed.body if isinstance(p,ast.FunctionDef) and p.name in fns],type_ignores=[]),str(plugin),'exec')

with TemporaryDirectory(prefix='names-fixture-',dir=Path(__file__).parent) as tmp:
    synthetic=[{'id':'synthetic-01','auth_type':'oauth'}, {'id':'synthetic-02','auth_type':'oauth'}]
    path=Path(tmp)/'names.json'
    store={'credential_pool':{'openai-codex':synthetic},'selections':{'openai-codex':'synthetic-02'}}
    def runtime(rows):
        n=dict(json=json,_names_file=lambda:path,_ordered=lambda *_:rows,_state=lambda _: 'ready',_account_id=lambda _,r:r['id'],_legacy_account_id=lambda _,__,r:'legacy-'+r['id'],_PROVIDER_ID=re.compile('[a-z0-9-]+'),SUPPORTED_POOL_STRATEGIES={'fill_first'},OAUTH_ACCOUNT_SELECTIONS='selections', _LABELS={}, get_config_path=lambda:None,_auth_file_path=lambda:None,_store=lambda _:store,ConfigStore=SimpleNamespace(for_path=lambda _: SimpleNamespace(read=lambda **_: {})))
        exec(actual,n)
        n.update({k:None for k in ('choose','limit_summary','check_limit')})
        rpc={};n['register'](SimpleNamespace(register_rpc=rpc.__setitem__));return rpc
    a=runtime(synthetic); before=a['read']({})['providers'][0]
    assert a['set_name']({'account':'synthetic-01','name':'Имя тестового аккаунта'})=={'ok':True}
    for chance in [runtime(synthetic),runtime(list(reversed(synthetic)))]:
        snapshot=chance['read']({})['providers'][0];assert snapshot['preferred']==before['preferred']=='synthetic-02'
        assert next(row for row in snapshot['accounts'] if row['id']=='synthetic-01')['label']=='Имя тестового аккаунта'
    assert json.loads(path.read_bytes())=={'synthetic-01':'Имя тестового аккаунта'}
print('PASS account names survive new runtime and rail reorder by ID; selected account unchanged; no real store touched')
