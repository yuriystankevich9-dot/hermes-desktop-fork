import importlib.util,sys,time
spec=importlib.util.spec_from_file_location('fp',sys.argv[1]);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
m._legacy.update({'PONYTAIL MODE OFF','PONYTAIL MODE ACTIVE — level: full\nrules'})
B,E=m._BEGIN,m._END;blk=f'\n\n{B}\nPONYTAIL MODE ACTIVE — level: full\nrules\n{E}'
ck=lambda n,a,b:print('ok  ' if a==b else 'FAIL',n,'' if a==b else repr(a)[:120])
u=f'Document this marker:\n{B}\nUSER-LINE-MUST-SURVIVE'
ck('plain block removed',m._strip_str('hi'+blk),'hi')
ck('two blocks removed',m._strip_str('hi'+blk+'\n\nmid'+blk),'hi\n\nmid')
ck('quoted marker keeps user text',m._strip_str(u+blk),u)
ck('own OFF text kept',m._strip_str('Print this banner:\n\nPONYTAIL MODE OFF'),'Print this banner:\n\nPONYTAIL MODE OFF')
ck('legacy rules removed',m._strip_str('hi\n\nPONYTAIL MODE ACTIVE — level: full\nrules'),'hi')
ck('mode read back',m._previous_mode([{'role':'user','content':'hi'+blk}]),'full')
t=time.perf_counter();m._strip_str('PONYTAIL MODE '+(B+'\nxxxx\n')*4000);print('4000 unclosed markers: %.3f s'%(time.perf_counter()-t))
import os,tempfile
from pathlib import Path
sys.path.insert(0,str(Path(sys.argv[1]).resolve().parents[1]))
with tempfile.TemporaryDirectory() as d:
    root=Path(d);(root/'profiles/need').mkdir(parents=True);(root/'fork-1.08.20-ponytail.json').write_text('{"enabled":false}')
    for name,home in (('main home',root),('named profile',root/'profiles/need')):
        os.environ['HERMES_HOME']=str(home);ck(f'switched off in the window, seen from the {name}',m.enabled_for_fork(),False)
