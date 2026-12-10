# -*- coding: utf-8 -*-
"""Compte, dans la sortie TEXTE d'une passe vitest, les avertissements « not wrapped in act »
PAR FICHIER, PAR TEST et PAR COMPOSANT. Rend aussi ce qu'il a PARCOURU (D290) : lignes, blocs stderr.

POURQUOI : « rouge / vert » ne dit pas combien d'avertissements un fichier a émis ni d'où ils viennent
(D209-1, mesure confondue). Un compte lu par sous-chaîne se confronte au contexte (D275) : ici, le
fichier et le test viennent de l'en-tête « stderr | <fichier> > <test> » qui PRÉCÈDE les lignes.
ÉCARTÉ : `grep -c "not wrapped in act"` — il compte la sortie passante ET le message de verdict, et
ne sait pas dire de quel fichier vient chaque ligne.
CALIBRATION : `--calibrer` rejoue le cas connu (docs/preuves/D377/portes/test.txt : le fichier
account-settings-view.test.tsx y a émis des avertissements sous le test « un premier chiffre refusé »)
ET un cas sans avertissement (un texte synthétique) ; abandonne si un seul manque son verdict.
Usage : python3 compter-act.py <journal> [--fichier <suffixe>]   |   python3 compter-act.py --calibrer
"""
import re, sys
sys.stdout.reconfigure(encoding="utf-8")
ANSI = re.compile(r"\x1b\[[0-9;]*m")
ENTETE = re.compile(r"^(stderr|stdout) \| (\S+?)(?: > (.*))?$")
ACT = re.compile(r"^An update to (\w+) inside a test was not wrapped in act")

def compter(texte: str):
    lignes = ANSI.sub("", texte).splitlines()
    ctx = None
    res = {}  # (fichier, test, composant) -> n
    blocs = 0
    for l in lignes:
        m = ENTETE.match(l)
        if m:
            ctx = (m.group(2), (m.group(3) or "")[:90]); blocs += 1 if m.group(1) == "stderr" else 0
            continue
        a = ACT.match(l)
        if a and ctx:
            k = (ctx[0], ctx[1], a.group(1)); res[k] = res.get(k, 0) + 1
    return res, len(lignes), blocs

def main(argv):
    if "--calibrer" in argv:
        brut = open("docs/preuves/D377/portes/test.txt", encoding="utf-8", errors="replace").read()
        res, n, b = compter(brut)
        sur = {k: v for k, v in res.items() if k[0].endswith("account-settings-view.test.tsx")}
        total = sum(sur.values())
        print(f"cas connu D377 : {n} lignes parcourues, {b} blocs stderr ; account-settings-view : {total} (attendu 5 = 2+2+1, lus dans D377 ; composants {sorted({k[2] for k in sur})})")
        assert total == 5 and {k[2] for k in sur} <= {"BookingsSection", "VisitBookingsSection", "DeletionSection"}, "CALIBRATION : cas positif manqué"
        res0, n0, b0 = compter("stderr | src/x.test.tsx > un test\nrien ici\n✓ ok\n")
        print(f"cas sans avertissement : {n0} lignes parcourues, total {sum(res0.values())} (attendu 0)")
        assert sum(res0.values()) == 0 and n0 == 3, "CALIBRATION : cas négatif manqué"
        print("calibration : les DEUX bras tiennent"); return 0
    chemin = argv[1]; suf = argv[argv.index("--fichier") + 1] if "--fichier" in argv else None
    res, n, b = compter(open(chemin, encoding="utf-8", errors="replace").read())
    tot = {}
    for (f, t, c), v in res.items():
        if suf is None or f.endswith(suf): tot[(f, t, c)] = v
    print(f"PARCOURU : {n} lignes, {b} blocs stderr ; filtre {suf!r}")
    for (f, t, c), v in sorted(tot.items()): print(f"  {v} × {c} — {f.split('/')[-1]} > {t}")
    print(f"TOTAL act ({suf or 'tous fichiers'}) = {sum(tot.values())}  (attendu : 0)")
    return 0

if __name__ == "__main__": sys.exit(main(sys.argv))
