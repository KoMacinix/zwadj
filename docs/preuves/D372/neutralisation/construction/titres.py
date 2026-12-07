import re, sys, io, ast
sys.stdout.reconfigure(encoding="utf-8")

def check(harn, mesures):
    src = io.open(harn, encoding="utf-8").read()
    n = 0
    for m, f in mesures.items():
        txt = io.open(f, encoding="utf-8").read()
        for lit in re.findall(r'"%s"\s*:\s*("(?:[^"\\]|\\.)*")' % re.escape(m), src):
            t = ast.literal_eval(lit)
            n += 1
            segs = [s.strip() for s in t.split(" > ")]
            if not all(s[:60] in txt for s in segs):
                print("ABSENT", m, "|", t)
    print(harn, "titres examinés", n)

check("neutralisation/neutralize-adm1.py", {"premier-admin": "apps/api/src/admin/first-admin.spec.ts", "int-premier-admin": "apps/api/test/int/first-admin.int-spec.ts"})
check("neutralisation/neutralize-r58.py", {"env": "apps/api/src/config/env.spec.ts"})
