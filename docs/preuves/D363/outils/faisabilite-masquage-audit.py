#!/usr/bin/env python3
"""D363 — FAISABILITÉ (R-6 de la consigne du rang 65) : peut-on MASQUER le nom d'utilisateur du poste dans la SORTIE d'un audit de secrets, SANS toucher à l'outil d'audit (`neutralisation/audit-secrets.py`) ?
Question posée par la consigne, mot pour mot : « le masqueur doit aussi passer sur la sortie des audits — dis-le si c'est faisable sans toucher l'outil d'audit lui-même ».

CE QUE CETTE PIÈCE MESURE (sur une sortie VERSÉE dont la réponse est connue : `docs/preuves/D362/audit-secrets-d362c.txt`, scellée) — quatre étapes, aucune écriture dans le dépôt, aucun nom imprimé :
  1. l'état de départ : sceau valide, nombre d'occurrences du nom (comptées sans l'imprimer) ;
  2. le masqueur EXISTANT (`docs/preuves/D360/masquage/masquer-utilisateur.py`), lancé TEL QUEL sur une COPIE : il masque (0 occurrence restante) mais il CASSE le sceau — et `classer()` de l'outil d'audit lit alors la pièce comme une pièce
     NEUVE à auditer (« porte un sceau qui ne couvre PAS ses octets ») : le prochain audit recompterait toutes ses alertes d'écho ;
  3. le RE-SCELLEMENT : retirer l'ancien sceau et appeler `sceller()` DE L'OUTIL (importé, jamais modifié) sur le corps masqué : le sceau redevient valide, `classer()` EXCLUT la pièce, le nom n'y est plus ;
  4. le bras NÉGATIF : un octet changé APRÈS le re-scellement casse l'exclusion (la pièce est de nouveau auditée) — l'identité des octets tient toujours.
Imprime ce qu'elle a parcouru (octets, lignes) à côté de chaque compte (D290). Le NOM n'est lu que dans `USERNAME` et n'est jamais imprimé. PIÈCE (D291), jamais promue en instrument : l'écrire en outil serait un lot de code (il compte, D283) — c'est une décision à ordonner par Ko.
Usage, depuis la RACINE : python3 -I -X utf8 docs/preuves/D363/outils/faisabilite-masquage-audit.py
"""
import importlib.util
import os
import re
import subprocess
import sys
import tempfile

for flux in (sys.stdout, sys.stderr):
    flux.reconfigure(encoding="utf-8", errors="replace")

if not os.path.isfile("pnpm-workspace.yaml"):
    raise SystemExit("✗ à lancer depuis la racine du monorepo")

spec = importlib.util.spec_from_file_location("audit", os.path.join(os.getcwd(), "neutralisation", "audit-secrets.py"))
audit = importlib.util.module_from_spec(spec)
spec.loader.exec_module(audit)  # ne lance rien : `main()` est gardée par `__name__`

BRUT = "docs/preuves/D362/audit-secrets-d362c.txt"
CHEMIN_FICTIF = "docs/preuves/Dxxx/audit-secrets-essai.txt"
nom = os.environ.get("USERNAME")
if not nom or len(nom) < 3:
    raise SystemExit("✗ ABANDON : le nom d'utilisateur lu est vide ou trop court")
motif = re.compile(r"(?<![A-Za-z0-9])" + re.escape(nom) + r"(?![A-Za-z0-9])", re.I)

brut = open(BRUT, "rb").read()
texte = brut.decode("utf-8")
print(f"1. départ : {BRUT} — {len(brut)} octets, {texte.count(chr(10)) + 1} ligne(s) parcourue(s)")
print(f"   sceau valide sur la sortie versée : {audit.sceau_valide(brut)} (attendu True)")
print(f"   occurrences du nom (comptées, jamais imprimées) : {len(motif.findall(texte))}")

with tempfile.TemporaryDirectory() as dossier:
    masque_chemin = os.path.join(dossier, "masque.txt")
    r = subprocess.run([sys.executable, "-I", "-X", "utf8", "docs/preuves/D360/masquage/masquer-utilisateur.py", BRUT, masque_chemin, "essai"], capture_output=True, text=True, encoding="utf-8")
    print(f"2. masqueur existant, tel quel : code {r.returncode} · {r.stdout.strip().splitlines()[-1]}")
    masque = open(masque_chemin, "rb").read()
    print(f"   octets {len(masque)} · sceau valide après masquage : {audit.sceau_valide(masque)} (attendu False) · porte encore un sceau : {bool(audit.SCEAU.search(masque.decode('utf-8')))}")
    audites, exclus, signales = audit.classer([(CHEMIN_FICTIF, masque)])
    print(f"   classer(masqué, sceau cassé) : audités {len(audites)} (attendu 1) · exclus {len(exclus)} (attendu 0) · signalements {len(signales)} (attendu 1)")
    print(f"   alertes que le prochain audit recompterait sur cette pièce : {sum(audit.compter(masque).values())}")

    corps, _, derniere = masque[:-1].rpartition(b"\n")
    assert audit.SCEAU.fullmatch(derniere.decode("utf-8")), "la dernière ligne n'est pas un sceau"
    rescelle = audit.sceller(corps.decode("utf-8"))
    print(f"3. re-scellement par `sceller()` de l'outil (importé, non modifié) : sceau valide {audit.sceau_valide(rescelle)} (attendu True) · reste du nom {len(motif.findall(rescelle.decode('utf-8')))} (attendu 0)")
    audites, exclus, signales = audit.classer([(CHEMIN_FICTIF, rescelle)])
    print(f"   classer(re-scellé) : audités {len(audites)} (attendu 0) · exclus {len(exclus)} (attendu 1) · signalements {len(signales)} (attendu 0)")

    altere = rescelle.replace(b"\n== SCEAU", b" \n== SCEAU", 1)
    audites, exclus, signales = audit.classer([(CHEMIN_FICTIF, altere)])
    print(f"4. bras négatif — un octet changé après le re-scellement : audités {len(audites)} (attendu 1) · exclus {len(exclus)} (attendu 0)")
