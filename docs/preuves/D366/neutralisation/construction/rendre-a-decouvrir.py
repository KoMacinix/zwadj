# D366 — le titrage avait retiré `A_DECOUVRIR`, que le cadre du harnais relit en mode verdict (NameError, campagne non démarrée). On la rend dans les cibles, avec compte asserté ; l'assembleur reprend ensuite.
import sys
p = sys.argv[1]
t = open(p, encoding="utf-8").read()
assert t.count("A_DECOUVRIR") == 0
a = "# ═══ LES CIBLES"
assert t.count(a) == 1
t = t.replace(a, 'A_DECOUVRIR = "?"\n\n' + a)
open(p, "w", encoding="utf-8", newline="").write(t)
print(f"A_DECOUVRIR : {t.count('A_DECOUVRIR')} (attendu 1) · cibles à « ? » : {t.count(': ' + chr(34) + '?' + chr(34))} (attendu 0)")
