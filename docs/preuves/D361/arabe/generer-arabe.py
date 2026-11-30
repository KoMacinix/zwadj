#!/usr/bin/env python3
"""D361 — écrit `docs/preuves/D361/arabe-a-relire.md` À PARTIR DES CATALOGUES (les clés et les textes sont LUS dans `packages/i18n/messages/fr.json` et `ar.json`, jamais recopiés) : les clés neuves du lot sont celles de
`staff.ui.team` (le seul bloc que le lot ajoute — vérifié contre `git diff` du lot par le compte imprimé). Usage, depuis la RACINE : python3 generer-arabe.py <sortie>   — PIÈCE (D291)."""
import json
import subprocess
import sys

for flux in (sys.stdout, sys.stderr):
    flux.reconfigure(encoding="utf-8", errors="replace")

fr = json.load(open("packages/i18n/messages/fr.json", encoding="utf-8"))["staff"]["ui"]["team"]
ar = json.load(open("packages/i18n/messages/ar.json", encoding="utf-8"))["staff"]["ui"]["team"]
if list(fr) != list(ar):
    raise SystemExit("✗ les clés FR et AR diffèrent")
# contrôle : le diff du lot sur ar.json n'ajoute QUE ces lignes (une ligne par clé, plus l'ouverture et la fermeture du bloc)
diff = subprocess.run(["git", "diff", "588dfeb5f873af720f79a6c4d506b3bc9c0a3ff5", "--", "packages/i18n/messages/ar.json"], capture_output=True, text=True, encoding="utf-8").stdout
ajouts = [l for l in diff.splitlines() if l.startswith("+") and not l.startswith("+++")]
retraits = [l for l in diff.splitlines() if l.startswith("-") and not l.startswith("---")]
print(f"git diff ar.json depuis 588dfeb : {len(ajouts)} ligne(s) ajoutée(s), {len(retraits)} retirée(s) — attendu : {len(ar) + 2} ajoutées (les {len(ar)} clés, l'ouverture du bloc et la ligne « }}, » que le diff aligne), 0 ligne existante retirée")
if len(ajouts) != len(ar) + 2 or retraits:
    raise SystemExit("✗ ARRÊT : le lot change autre chose que le bloc staff.ui.team dans ar.json")
lignes = [
    "# D361 — rang 63 — les textes ARABES neufs, à faire relire par un humain (R-5)",
    "",
    "⛔ **Aucun de ces textes n'a été relu par un arabophone.** Ils ont été écrits par la session, sur le vocabulaire des clés des lots a et b (`docs/preuves/D359/arabe-a-relire.md`, `docs/preuves/D360/arabe-a-relire.md`) : "
    "« PIN » reste « رمز PIN », « responsable » reste « المسؤول », « profil » reste « ملف ». La porte de parité (`staff-catalog.test.ts`) mesure leur PRÉSENCE, leur script arabe, leurs paramètres `{name}`, `{role}`, `{section}` "
    "et qu'ils ne copient pas le français ; elle ne mesure **ni leur justesse, ni leur naturel, ni leur genre grammatical**. ⚠ « Équipe » / « الفريق » et l'avertissement « cela ne se défait pas » sont les textes qui "
    "engagent le plus : ils disent au propriétaire ce qui ne se défait pas.",
    "",
    f"**{len(ar)} clés neuves**, dans `packages/i18n/messages/ar.json`, sous `staff.ui.team` (lues dans les catalogues par `docs/preuves/D361/arabe/generer-arabe.py`) :",
    "",
    "| clé | français (source) | arabe (à relire) |",
    "|---|---|---|",
]
for k in fr:
    lignes.append(f"| `staff.ui.team.{k}` | {fr[k]} | {ar[k]} |")
lignes += [
    "",
    "⚠ Le libellé du lien de la carte « e-mail à vérifier » se compose avec le titre EXISTANT de la section e-mail (`account.ui.email.title`, « البريد الإلكتروني ») : ce titre n'est pas neuf, mais la phrase composée l'est.",
]
open(sys.argv[1], "w", encoding="utf-8", newline="\n").write("\n".join(lignes) + "\n")
print(f"écrit : {sys.argv[1]} — {len(ar)} clés")
