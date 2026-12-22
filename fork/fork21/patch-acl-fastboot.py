"""Fork 1.08.20/1.08.21 boot fix: skip the elevated *repair* of EXISTING dirs when pywin32 is not importable.

Why: Desktop runs `default_plugins ensure` elevated with -P (pywin32 .pth not processed -> ImportError),
so every boot `_grant_with_icacls` walked all of <home>/cache (~420k entries, pnpm junctions) twice just to
refuse the grant -> 70-90 s before the gateway starts ("загрузка не доходит до конца").
Fresh dirs created by this process are still granted. Usage: python -I patch-acl-fastboot.py <hermes_dir_acl.py>
"""
import sys
from pathlib import Path

f = Path(sys.argv[1])
s = f.read_text(encoding="utf-8")
old = """    for directory in to_grant:
        key = _identity(directory)
        if key is None or (directory not in fresh and key in _granted):
            continue
"""
new = """    for directory in to_grant:
        key = _identity(directory)
        if key is None or (directory not in fresh and key in _granted):
            continue
        if directory not in fresh and not _pywin32_ok():
            continue  # fork fastboot: icacls repair walks the whole existing tree (minutes on a big home)
"""
helper = '''

def _pywin32_ok() -> bool:
    try:
        import win32security  # noqa: F401
    except ImportError:
        return False
    return True
'''
if "_pywin32_ok" in s:
    print("already patched", f)
    sys.exit(0)
if s.count(old) != 1:
    sys.exit("expected 1 match")
s = s.replace(old, new) + helper
f.write_text(s, encoding="utf-8")
print("patched", f)
