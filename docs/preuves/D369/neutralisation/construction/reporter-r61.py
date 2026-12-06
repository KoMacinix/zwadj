# D369 — REPORT, dans `neutralisation/neutralize-r61.py`, de deux ancres que le rang 71 a rendues DOUBLES (déclaré : extension 8 de la table d'ouverture) — module d'édition pour `appliquer.py remplacer`.
# Le code du lot ajoute à `apps/pro/src/shell/pro-header.tsx` la ligne `const sessionActive = staff.phase === "active";` (C, S-387) : l'ancre `staff.phase === "active"` de H-1 et H-2 s'y lit DEUX fois, et le
# harnais refuse de jouer (« ancre ×2 », contrôle d'arbre AU DÉPART — mesuré : `docs/preuves/D369/neutralisation/r61-e2e.txt`). ⚠ `neutralisation/verifier-mutations.py` ne l'avait PAS signalé (il lisait
# « ancre : 2 → 0 » et déclarait la mutation POSÉE) : c'est le contrôle du harnais lui-même qui a mordu. Le report étend l'ancre à la DÉCLARATION qui la précède (le seul site du menu), sur deux lignes : le
# harnais adapte les ancres multi-lignes aux fins de ligne du fichier (`_adapter`, D325). MÊME DÉFAUT, MÊME TITRE de test, même remplacement.
FICHIER = "neutralisation/neutralize-r61.py"
REMPLACEMENTS = [
(
"""      'staff.phase === "active"', 'staff.phase === "jamais"',""",
"""      'const sessionItems: AccountMenuItem[] =\\n    staff.phase === "active"', 'const sessionItems: AccountMenuItem[] =\\n    staff.phase === "jamais"',  # ⛔ rang 71 (D369) : ancre étendue, le site du menu seul"""
),
(
"""      'staff.phase === "active"', "true",""",
"""      'const sessionItems: AccountMenuItem[] =\\n    staff.phase === "active"', 'const sessionItems: AccountMenuItem[] =\\n    true',  # ⛔ rang 71 (D369) : ancre étendue, le site du menu seul"""
),
]
