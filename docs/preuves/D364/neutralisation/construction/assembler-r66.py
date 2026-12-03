#!/usr/bin/env python3
"""D364 — ASSEMBLE `neutralisation/neutralize-r66.py` : l'en-tête du lot, le PRÉLUDE et le CADRE de `neutralisation/neutralize-r65.py` (lecteur, calibration, contrôle d'invariance, boucle — copiés, jamais réécrits),
et les cibles du lot (`r66-cibles.py`). Chaque substitution dans le texte copié COMPTE ses occurrences avant (attendu exact) ; un compte inattendu ARRÊTE tout avant l'écriture.
Usage, depuis la RACINE : python3 assembler-r66.py <r66-entete.py> <r66-cibles.py>   — PIÈCE (D291). Patron : `docs/preuves/D363/neutralisation/construction/assembler-r65.py`."""
import sys

for flux in (sys.stdout, sys.stderr):
    flux.reconfigure(encoding="utf-8", errors="replace")

SOURCE = "neutralisation/neutralize-r65.py"
CIBLE = "neutralisation/neutralize-r66.py"
entete = open(sys.argv[1], encoding="utf-8").read()
cibles = open(sys.argv[2], encoding="utf-8").read()
r65 = open(SOURCE, "rb").read().decode("utf-8").replace("\r\n", "\n")

debut_prelude = r65.index("\nimport hashlib\n") + 1
fin_prelude = r65.index('PURS = "apps/pro/src/venues/block-time.ts"')
debut_cadre = r65.index("def _est_int(c: dict) -> bool:")
prelude = r65[debut_prelude:fin_prelude]
cadre = r65[debut_cadre:]


def substituer(texte: str, avant: str, apres: str, attendu: int, libelle: str) -> str:
    n = texte.count(avant)
    print(f"  {libelle} : {n} occurrence(s) (attendu {attendu})")
    if n != attendu:
        raise SystemExit(f"✗ ARRÊT : « {libelle} »")
    return texte.replace(avant, apres)


print("prélude :")
prelude = substituer(prelude, 'SAUVEGARDE = ".neutralisation-r65"', 'SAUVEGARDE = ".neutralisation-r66"', 1, "dossier de sauvegarde")
prelude = substituer(prelude, 'JOURNAUX = os.path.join(".neutralisation-journaux", "r65")', 'JOURNAUX = os.path.join(".neutralisation-journaux", "r66")', 1, "dossier des journaux")
prelude = substituer(prelude, "R65_", "R66_", prelude.count("R65_"), "variables d'environnement")
ancien_mesures = prelude[prelude.index("MESURES = {"):prelude.index("MESURES_INT: set[str] = set()")]
nouvelles_mesures = (
    "MESURES = {\n"
    "    # ── unitaires : l'app Pro (`@zwadj/pro`, jsdom).\n"
    '    "marques": _pro("src/venues/calendar-marks.test.tsx"),\n'
    '    "style": _pro("src/venues/calendar-style.test.ts"),\n'
    "    # ── la spec e2e (`--e2e`) : le navigateur réel ; lue par le lecteur Playwright (D323, D347). Les cibles du navigateur mutent le code de l'APPLICATION, jamais la spec.\n"
    '    "e2e-r66": ["pnpm", "--filter", "@zwadj/e2e", "exec", "playwright", "test", "specs/r66-marques-calendrier.e2e.ts", "--reporter=list"],\n'
    "}\n"
)
prelude = substituer(prelude, ancien_mesures, nouvelles_mesures, 1, "table des mesures")
prelude = substituer(prelude, 'MESURES_E2E = {"e2e-r65"}', 'MESURES_E2E = {"e2e-r66"}', 1, "mesure du navigateur")

print("cadre :")
cadre = substituer(cadre, 'SHA_DEPART = "28dc35dc0671e4de187dfdd981b52636907d3f03"', 'SHA_DEPART = "7cb68e6b1ee1a6801b7ef345de7cf6cbd9c62d70"', 1, "SHA de départ")
cadre = substituer(cadre, "28dc35d", "7cb68e6", cadre.count("28dc35d"), "SHA court dans les textes")
cadre = substituer(cadre, "R65_", "R66_", cadre.count("R65_"), "variables d'environnement")
cadre = substituer(
    cadre,
    'PERIMETRE_INTERDIT = ("apps/api/", "packages/api-client/", "packages/types/", "packages/ui/", "apps/pro/src/staff/staff-access.ts")',
    'PERIMETRE_INTERDIT = ("apps/api/", "packages/api-client/", "packages/types/", "packages/ui/")',
    1,
    "le périmètre interdit du rang 66 (sans la table des accès)",
)
cadre = substituer(cadre, '"packages/ui/src/a.tsx", "apps/api/prisma/migrations/x/migration.sql", "apps/pro/src/staff/staff-access.ts"]', '"packages/ui/src/a.tsx", "apps/api/prisma/migrations/x/migration.sql"]', 1, "positifs de la calibration du contrôle")
cadre = substituer(cadre, "aucune migration, ni la table des accès, depuis", "aucune migration, depuis", cadre.count("aucune migration, ni la table des accès, depuis"), "libellé du contrôle")

texte = entete.rstrip("\n") + "\n\n" + prelude + cibles.strip("\n") + "\n\n\n" + cadre
reste = [m for m in ("R65_", "neutralisation-r65", '"r65"', "28dc35d", "e2e-r65", "r65-blocage", "la table des accès") if m in texte]
print(f"résidus du harnais copié : {reste} (attendu [])")
if reste:
    raise SystemExit("✗ ARRÊT : un résidu de r65")
open(CIBLE, "wb").write(texte.replace("\n", "\r\n").encode("utf-8"))
b = open(CIBLE, "rb").read()
crlf = b.count(b"\r\n")
print(f"écrit : {CIBLE} — {len(b)} octets · CRLF {crlf} · LF nus {b.count(bytes([10])) - crlf}")
