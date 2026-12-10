# -*- coding: utf-8 -*-
"""D378 - taux d'echec du fichier avec un double a N tours de microtaches, variantes O (origine) et C (corrigee), ALTERNEES.
Usage : python repeter.py <original.tsx> <N> <repetitions>.  Compte les avertissements act et le code ; restaure par empreinte (D286)."""
import hashlib, re, shutil, subprocess, sys
sys.stdout.reconfigure(encoding="utf-8")
F = "apps/client/src/components/account/account-settings-view.test.tsx"
ANSI = re.compile(r"\x1b\[[0-9;]*m")
corrige = open(F, "rb").read(); H0 = hashlib.sha256(corrige).hexdigest()
original = open(sys.argv[1], "rb").read(); n = int(sys.argv[2]); reps = int(sys.argv[3])
def un(t, a, b):
    assert t.count(a) == 1, a; r = t.replace(a, b); assert r.count(a) == 0; return r
def lent(t):
    b = lambda v: f"async () => {{ for (let i = 0; i < {n}; i++) await null; return {v}; }}"
    t = un(t, "authedRequest: vi.fn().mockResolvedValue(user),", f"authedRequest: vi.fn().mockImplementation({b('user')}),")
    return un(t, "getDeletionRequest: vi.fn().mockResolvedValue(null),", f"getDeletionRequest: vi.fn().mockImplementation({b('null')}),")
V = {"O": lent(original.decode()), "C": lent(corrige.decode())}
stat = {"O": [0, 0], "C": [0, 0]}
try:
    for i in range(reps):
        for k in ("O", "C"):
            open(F, "wb").write(V[k].encode())
            p = subprocess.run([shutil.which("pnpm"), "--filter", "@zwadj/client", "exec", "vitest", "run", "src/components/account/account-settings-view.test.tsx"], capture_output=True, text=True, encoding="utf-8")
            s = ANSI.sub("", p.stdout + p.stderr); act = len(re.findall(r"^An update to", s, re.M))
            stat[k][0] += 1; stat[k][1] += (p.returncode != 0)
            print(k, i + 1, "code", p.returncode, "act", act, "assertion" if "AssertionError" in s else "", flush=True)
finally:
    open(F, "wb").write(corrige)
assert hashlib.sha256(open(F, "rb").read()).hexdigest() == H0, "RESTAURATION NON PROUVEE"
print("restauration prouvee", H0[:12]); print(f"N={n} : origine {stat['O'][1]}/{stat['O'][0]} en echec · corrige {stat['C'][1]}/{stat['C'][0]} en echec")
