"""D360 — titres des cibles du navigateur, RELEVÉS dans les journaux de la découverte `--e2e` (`.neutralisation-journaux/r62/X-*-e2e-r62.log`) : le test qui rougit, et la première ligne de son échec (D323).
X-1 : E-1, « expect(received).toBe(expected) — Expected "password", Received "text" » ; X-2 : E-2, « Timed out 30000ms waiting for expect(locator).toBeVisible() » ; X-3 : E-1, idem ; X-4 : E-1, « … toBeVisible() — Received: hidden » ;
X-5 : E-4, « toHaveText — Expected "Comment joindre le client ?", Received "Qui est le client ?" » ; X-6 : E-5, « appels observés — Expected 1, Received 3 »."""
import json
import re
import sys

sys.stdout.reconfigure(encoding="utf-8")
CARTE = {
    "X-1": "E-1 — le choix du membre, le PIN, trois PIN faux",
    "X-2": "E-2 — dix minutes d'inactivité JOUÉES",
    "X-3": "E-1 — le choix du membre, le PIN, trois PIN faux",
    "X-4": "E-1 — le choix du membre, le PIN, trois PIN faux",
    "X-5": "E-4 — ME-4, deux onglets sur un même navigateur",
    "X-6": "E-5 — R-1 : couche ÉTEINTE",
}
chemin = sys.argv[1]
lignes = open(chemin, encoding="utf-8", newline="").read().split("\n")
cible, faits = None, 0
for i, l in enumerate(lignes):
    m = re.match(r'cible\("([A-Z]-\d+)\.', l)
    if m:
        cible = m.group(1)
    if cible in CARTE and '"e2e-r62": A_DECOUVRIR' in l:
        lignes[i] = l.replace('"e2e-r62": A_DECOUVRIR', f'"e2e-r62": {json.dumps(CARTE[cible], ensure_ascii=False)}')
        faits += 1
open(chemin, "w", encoding="utf-8", newline="").write("\n".join(lignes))
print(f"titres du navigateur écrits : {faits} (attendu 6) ; « A_DECOUVRIR » restants : {sum(l.count('A_DECOUVRIR') for l in lignes if 'cible(' not in l and '\": A_DECOUVRIR' in l)}")
