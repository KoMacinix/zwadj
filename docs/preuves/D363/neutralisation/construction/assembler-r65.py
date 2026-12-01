#!/usr/bin/env python3
"""D363 — ASSEMBLE `neutralisation/neutralize-r65.py` : l'en-tête du lot, le PRÉLUDE et le CADRE de `neutralisation/neutralize-r64.py` (lecteur, calibration, contrôle d'invariance, boucle — copiés, jamais réécrits),
et les cibles du lot (`r65-cibles.py`). Chaque substitution dans le texte copié COMPTE ses occurrences avant (attendu exact) ; un compte inattendu ARRÊTE tout avant l'écriture.
Usage, depuis la RACINE : python3 assembler-r65.py <r65-entete.py> <r65-cibles.py>   — PIÈCE (D291). Patron : `docs/preuves/D362/neutralisation/construction/assembler-r64.py`."""
import sys

for flux in (sys.stdout, sys.stderr):
    flux.reconfigure(encoding="utf-8", errors="replace")

SOURCE = "neutralisation/neutralize-r64.py"
CIBLE = "neutralisation/neutralize-r65.py"
entete = open(sys.argv[1], encoding="utf-8").read()
cibles = open(sys.argv[2], encoding="utf-8").read()
r64 = open(SOURCE, "rb").read().decode("utf-8").replace("\r\n", "\n")

debut_prelude = r64.index("\nimport hashlib\n") + 1
fin_prelude = r64.index('TABLE = "apps/pro/src/staff/staff-access.ts"')
debut_cadre = r64.index("def _est_int(c: dict) -> bool:")
prelude = r64[debut_prelude:fin_prelude]
cadre = r64[debut_cadre:]


def substituer(texte: str, avant: str, apres: str, attendu: int, libelle: str) -> str:
    n = texte.count(avant)
    print(f"  {libelle} : {n} occurrence(s) (attendu {attendu})")
    if n != attendu:
        raise SystemExit(f"✗ ARRÊT : « {libelle} »")
    return texte.replace(avant, apres)


print("prélude :")
prelude = substituer(prelude, 'SAUVEGARDE = ".neutralisation-r64"', 'SAUVEGARDE = ".neutralisation-r65"', 1, "dossier de sauvegarde")
prelude = substituer(prelude, 'JOURNAUX = os.path.join(".neutralisation-journaux", "r64")', 'JOURNAUX = os.path.join(".neutralisation-journaux", "r65")', 1, "dossier des journaux")
prelude = substituer(prelude, "R64_", "R65_", 5, "variables d'environnement")
ancien_mesures = prelude[prelude.index("MESURES = {"):prelude.index("MESURES_INT: set[str] = set()")]
nouvelles_mesures = (
    "MESURES = {\n"
    "    # ── unitaires : l'app Pro (`@zwadj/pro`, jsdom).\n"
    '    "pur": _pro("src/venues/block-day.spec.ts"),\n'
    '    "panneau": _pro("src/venues/calendar-day-blocks.test.tsx"),\n'
    '    "section": _pro("src/venues/blocks-section.test.tsx"),\n'
    '    "a3": _pro("src/venues/a3-unexpected-responses.test.tsx"),\n'
    "    # ── la spec e2e (`--e2e`) : le navigateur réel ; lue par le lecteur Playwright (D323, D347). Les cibles du navigateur mutent le code de l'APPLICATION, jamais la spec.\n"
    '    "e2e-r65": ["pnpm", "--filter", "@zwadj/e2e", "exec", "playwright", "test", "specs/r65-blocage-calendrier.e2e.ts", "--reporter=list"],\n'
    "}\n"
)
prelude = substituer(prelude, ancien_mesures, nouvelles_mesures, 1, "table des mesures")
prelude = substituer(prelude, 'MESURES_E2E = {"e2e-r64"}', 'MESURES_E2E = {"e2e-r65"}', 1, "mesure du navigateur")

print("cadre :")
cadre = substituer(cadre, 'SHA_DEPART = "1f55363141a641daa9ee4bda08974c008d2492e1"', 'SHA_DEPART = "28dc35dc0671e4de187dfdd981b52636907d3f03"', 1, "SHA de départ")
cadre = substituer(cadre, "1f55363", "28dc35d", 2, "SHA court dans les textes")
cadre = substituer(cadre, "R64_", "R65_", 4, "variables d'environnement")
cadre = substituer(
    cadre,
    'PERIMETRE_INTERDIT = ("apps/api/", "packages/api-client/", "packages/types/", "packages/ui/")',
    'PERIMETRE_INTERDIT = ("apps/api/", "packages/api-client/", "packages/types/", "packages/ui/", "apps/pro/src/staff/staff-access.ts")',
    1,
    "le périmètre interdit gagne la table des accès",
)
cadre = substituer(cadre, '"packages/ui/src/a.tsx", "apps/api/prisma/migrations/x/migration.sql"]', '"packages/ui/src/a.tsx", "apps/api/prisma/migrations/x/migration.sql", "apps/pro/src/staff/staff-access.ts"]', 1, "positifs de la calibration du contrôle")
cadre = substituer(cadre, 'negatifs = ["apps/pro/src/staff/a.ts",', 'negatifs = ["apps/pro/src/staff/a.ts", "apps/pro/src/staff/staff-access-view.tsx",', 1, "négatifs de la calibration du contrôle")
cadre = substituer(cadre, "contrôle R-2", "contrôle R-1", 4, "nom du contrôle d'invariance")
cadre = substituer(cadre, "R-2 n'est pas tenu", "R-1 n'est pas tenu", 1, "message d'abandon")
cadre = substituer(cadre, "aucune ligne d'`apps/api`, de `packages/api-client`, de `packages/types`, de `packages/ui`, aucune migration, depuis", "aucune ligne d'`apps/api`, de `packages/api-client`, de `packages/types`, de `packages/ui`, aucune migration, ni la table des accès, depuis", 1, "libellé du contrôle")

texte = entete.rstrip("\n") + "\n\n" + prelude + cibles.strip("\n") + "\n\n\n" + cadre
reste = [m for m in ("R64_", "neutralisation-r64", '"r64"', "1f55363", "e2e-r64", "r64-employe") if m in texte]
print(f"résidus du harnais copié : {reste} (attendu [])")
if reste:
    raise SystemExit("✗ ARRÊT : un résidu de r64")
open(CIBLE, "wb").write(texte.replace("\n", "\r\n").encode("utf-8"))
b = open(CIBLE, "rb").read()
print(f"écrit : {CIBLE} — {len(b)} octets · CRLF {b.count(b'\r\n')} · LF nus {b.count(b'\n') - b.count(b'\r\n')}")
