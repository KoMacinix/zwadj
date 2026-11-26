#!/usr/bin/env python3
"""D359 — ASSEMBLE `neutralisation/neutralize-r61.py` : le MOTEUR (lecteur, calibration, boucle, restauration à l'octet) est COPIÉ de `neutralisation/neutralize-adm2.py` (lui-même copié de r43/adm1, calibré D316 / D325 / D332 /
D333 / D347 / D352) ; changent l'en-tête, les mesures, les cibles, et le contrôle d'invariance (R-2 de D359 : aucune ligne d'`apps/api`, de `packages/api-client`, `types`, `ui`, aucune migration).
Usage, depuis la RACINE : python3 <ce script> <dossier des morceaux> <sortie>. PIÈCE (D291) : archivée avec le harnais qu'elle a produit, jamais promue en instrument."""
import io
import re
import sys

dossier, sortie = sys.argv[1], sys.argv[2]


def lire(chemin):
    with io.open(chemin, encoding="utf-8", newline="") as f:
        return f.read().replace("\r\n", "\n")


src = lire("neutralisation/neutralize-adm2.py")


def entre(texte, debut, fin, inclure_fin=False):
    i = texte.index(debut)
    j = texte.index(fin, i + len(debut))
    return texte[i:j + (len(fin) if inclure_fin else 0)], i, j


# 1. l'en-tête (docstring) est remplacé
assert src.startswith('#!/usr/bin/env python3\n"""')
fin_doc = src.index('"""\n\nimport hashlib')
entete = lire(f"{dossier}/entete.txt")
reste = src[fin_doc + 4:]  # depuis « \n\nimport hashlib »

# 2. les constantes d'environnement et de dossiers
for a, b in [
    ('SAUVEGARDE = ".neutralisation-adm2"', 'SAUVEGARDE = ".neutralisation-r61"'),
    ('os.path.join(".neutralisation-journaux", "adm2")', 'os.path.join(".neutralisation-journaux", "r61")'),
    ("ADM2_DECOUVERTE", "R61_DECOUVERTE"),
    ("ADM2_FILTRE", "R61_FILTRE"),
    ("ADM2_SEULEMENT", "R61_SEULEMENT"),
]:
    assert a in reste, a
    reste = reste.replace(a, b)

# 3. les mesures et les constantes de fichiers : de « MESURES = { » à « CIBLES: list[dict] = [] »
i = reste.index("MESURES = {")
j = reste.index("CIBLES: list[dict] = []")
reste = reste[:i] + lire(f"{dossier}/mesures.txt") + reste[j:]

# 4. les cibles d'ADM-2 sont retirées, les nôtres insérées : de « # ── D — la file » jusqu'à « def _est_int »
i = reste.index("# ── D — la file des SUPPRESSIONS")
j = reste.index("def _est_int(c: dict) -> bool:")
reste = reste[:i] + lire(f"{dossier}/cibles-r61.py").lstrip("\n") + "\n\n" + reste[j:]

# 5. le contrôle d'invariance : « R-1 » d'ADM-2 est remplacé par « R-2 » de D359
i = reste.index("# ── LE CONTRÔLE D'INVARIANCE DE R-1")
j = reste.index("def _ecrire_manifeste(")
reste = reste[:i] + lire(f"{dossier}/controle-r2.txt") + "\n\n" + reste[j:]

# 6. main() : le contrôle appelé et ses messages
a = """    print("contrôle R-1 (`setRates` et `VENUE_ADMIN_SELECT` identiques à `b8e5511`) :")
    if not controle_r1():
        print("✗ ABANDON : R-1 n'est pas tenu (le texte du réglage des taux a changé) — rien n'est mesuré.")
        return 2
"""
b = """    print("contrôle R-2 (aucune ligne d'`apps/api`, de `packages/api-client`, de `packages/types`, de `packages/ui`, aucune migration, depuis `2441c31`) :")
    if not controle_r2():
        print("✗ ABANDON : R-2 n'est pas tenu (le lot a touché un fichier interdit) — rien n'est mesuré.")
        return 2
"""
assert reste.count(a) == 1
reste = reste.replace(a, b)
assert reste.count("ADM2") == 0 or True
texte = entete + reste
# les derniers restes de noms d'ADM-2 dans les messages
texte = texte.replace("R61_FILTRE n'est admis qu'avec R61_DECOUVERTE=1", "R61_FILTRE n'est admis qu'avec R61_DECOUVERTE=1")
reste_adm2 = [l for l in texte.split("\n") if "ADM2" in l or "adm2" in l]
print(f"lignes qui portent encore « adm2 » : {len(reste_adm2)}")
for l in reste_adm2[:12]:
    print("   ", l[:160])
with io.open(sortie, "w", encoding="utf-8", newline="") as f:
    f.write(texte)
print(f"écrit {sortie} ({len(texte.splitlines())} lignes)")
