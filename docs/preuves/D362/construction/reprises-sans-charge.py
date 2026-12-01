"""D362 — relève les reprises SANS CHARGE de la suite Pro après l'échec d'un test de `staff-lock.test.tsx` : les lignes de résumé de chaque sortie brute (gardée hors dépôt), avec sa taille et son empreinte.
Usage : python reprises-sans-charge.py <dossier des sorties> <pièce>  — PIÈCE (D291)."""
import glob
import hashlib
import os
import re
import sys

sys.stdout.reconfigure(encoding="utf-8")
dossier, piece = sys.argv[1], sys.argv[2]
lignes = [
    "D362 — le troisième échec de la première passe de la suite Pro après le code (`staff-lock.test.tsx`, fichier existant, non modifié par le lot) : les reprises SANS CHARGE.",
    "",
    "Ce qui est observé : la première passe de la suite entière après l'entrée du code (30/11/2026, 23:10:43, sortie `suite-pro-premiere-apres-code.txt`) a démarré 23 secondes après l'audit de secrets « b » (23:10:20 à 23:52:23), qui occupait la machine.",
    "D'autres reprises lancées pendant ce même audit ont fait tomber un test DIFFÉRENT du même fichier d'une passe à l'autre, et une passe est sortie verte ; leurs sorties n'ont pas été conservées (écrit : ce point repose sur le relevé de la session, sans pièce).",
    "",
    "Après la fin de l'audit, aucune autre charge (0 processus node, python, chrome au départ ; poste sur secteur), même arbre :",
]
fichiers = sorted(glob.glob(os.path.join(dossier, "*.log")))
for f in fichiers:
    brut = open(f, "rb").read()
    texte = re.sub(r"\x1b\[[0-9;]*m", "", brut.decode("utf-8", "replace"))
    resume = [" ".join(l.split()) for l in texte.split("\n") if re.match(r"^\s+(Test Files|Tests|Start at|Duration)\s", l)]
    echecs = sum(1 for l in texte.split("\n") if l.startswith(" FAIL "))
    lignes.append(f"  {os.path.basename(f)} ({len(brut)} octets, sha256 {hashlib.sha256(brut).hexdigest()[:16]}…) : {' · '.join(resume)} · blocs FAIL {echecs}")
lignes += [
    "",
    f"Parcouru : {len(fichiers)} sorties (attendu 8 : cinq du fichier seul, trois de la suite entière).",
    "Ce qui est établi : sans charge, le fichier passe 5 fois sur 5 et la suite entière 3 fois sur 3.",
    "Ce qui ne l'est PAS (INFÉRENCE, D291) : que la charge de l'audit soit la cause. Aucune reprise sous charge contrôlée n'a été faite, et l'état d'avant le code n'a pas été rejoué sous la même charge.",
]
open(piece, "w", encoding="utf-8", newline="\n").write("\n".join(lignes) + "\n")
print("\n".join(lignes[-14:]))
