"""D360 — vérifie, SANS rien muter, chaque cible de `neutralisation/neutralize-r62.py` : ancre présente UNE fois, et l'arithmétique de D286 (substitution : ancre 1→0, marqueur n→n+1 ; insertion : ancre 1→1, marqueur n→n+1)."""
import re
import sys

sys.stdout.reconfigure(encoding="utf-8")
src = open("neutralisation/neutralize-r62.py", encoding="utf-8").read()
CIBLES = []


def cible(libelle, fichier, avant, apres, mesures, genre="substitution"):
    CIBLES.append((libelle, fichier, avant, apres, genre))


consts = {}
for nom in ["ETAT", "CONTEXTE", "GARDE", "ENTREE", "PIN_ECRAN", "PIN_REGLE", "CATALOGUE_FR", "CATALOGUE_AR"]:
    consts[nom] = re.search(rf'^{nom} = "([^"]+)"', src, re.M).group(1)
bloc = src[src.index("# ═══ LES CIBLES (rang 62"):src.index("def _est_int(")]
exec(bloc, {"cible": cible, "A_DECOUVRIR": "?", **consts})
NL, CRLF = chr(10), chr(13) + chr(10)
mauvaises = 0
for libelle, fichier, avant, apres, genre in CIBLES:
    s = open(fichier, encoding="utf-8", newline="").read()
    a = avant.replace(NL, CRLF) if CRLF in s else avant
    b = apres.replace(NL, CRLF) if CRLF in s else apres
    n = s.count(a)
    m = s.replace(a, b)
    attendu = 1 if genre == "insertion" else 0
    ok = n == 1 and m.count(a) == attendu and m.count(b) == s.count(b) + 1
    if not ok:
        mauvaises += 1
        print("✗", libelle[:70], "| ancre", n, "→", m.count(a), "| marqueur", s.count(b), "→", m.count(b))
print(f"{len(CIBLES)} cibles vérifiées, {mauvaises} en défaut (attendu 0)")
sys.exit(1 if mauvaises else 0)
