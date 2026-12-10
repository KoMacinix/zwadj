# -*- coding: utf-8 -*-
"""D380 - TEMOIN DETERMINISTE (patron de D378) : `getDeletionRequest` du double de la page Pro repond apres N tours de microtaches.
Usage : python temoin-lent.py <N | mMS> <b|-> <sortie> : (N tours de microtaches, ou `mMS` = un minuteur de MS millisecondes) pose le double lent (et, avec `b`, retire l'attente de fin de chargement), lance le fichier
UNE fois, imprime le verdict, RESTAURE par empreinte. Sortie : le resume compte par composant (compter-act.py).
Pourquoi : la mutation b seule ne fait rien rougir en 100 passes (le taux d'origine est de 4 %) ; un serveur lent rend l'attente
de fin de chargement necessaire A COUP SUR, ce qui la distingue d'un decor."""
import hashlib, re, shutil, subprocess, sys
sys.stdout.reconfigure(encoding="utf-8")
F = "apps/pro/src/account/account-settings-page.test.tsx"
arg = sys.argv[1]; n = int(arg.lstrip("m")); minuteur = arg.startswith("m"); mut = len(sys.argv) > 2 and sys.argv[2] == "b"
orig = open(F, "rb").read(); h0 = hashlib.sha256(orig).hexdigest(); t = orig.decode("utf-8")
a = "getDeletionRequest: vi.fn().mockResolvedValue(null),"
assert t.count(a) == 1
corps = f"await new Promise((r) => setTimeout(r, {n}));" if minuteur else f"for (let i = 0; i < {n}; i++) await null;"
t = t.replace(a, f"getDeletionRequest: vi.fn().mockImplementation(async () => {{ {corps} return null; }}),")
if mut:
    b = "  await waitFor(() => expect(screen.queryByText(messages.fr.common.loading)).toBeNull());\r\n"
    assert t.count(b) == 1; t = t.replace(b, "")
open(F, "wb").write(t.encode("utf-8"))
try:
    p = subprocess.run([shutil.which("pnpm"), "--filter", "@zwadj/pro", "exec", "vitest", "run", "src/account/account-settings-page.test.tsx"], capture_output=True, text=True, encoding="utf-8")
    s = re.sub(r"\x1b\[[0-9;]*m", "", p.stdout + p.stderr)
    open(sys.argv[3] if len(sys.argv) > 3 else "temoin.txt", "w", encoding="utf-8").write(s)
    print("code", p.returncode, "| N =", n, "| mutation b :", mut)
finally:
    open(F, "wb").write(orig)
assert hashlib.sha256(open(F, "rb").read()).hexdigest() == h0, "RESTAURATION NON PROUVEE"
print("restauration prouvee", h0[:16])
