#!/usr/bin/env python3
"""D365 — ASSEMBLE `neutralisation/neutralize-r67.py` : l'en-tête du lot, le PRÉLUDE et le CADRE de `neutralisation/neutralize-r65.py` (lecteur, calibration, contrôle d'invariance, boucle — copiés, jamais réécrits),
et les cibles du lot (`r67-cibles.py`). Chaque substitution dans le texte copié COMPTE ses occurrences avant (attendu exact) ; un compte inattendu ARRÊTE tout avant l'écriture.
Usage, depuis la RACINE : python3 assembler-r67.py <r67-entete.py> <r67-cibles.py>   — PIÈCE (D291). Patron : `docs/preuves/D364/neutralisation/construction/assembler-r66.py`.
⚠ La source copiée est la version de `neutralize-r65.py` au moment de l'assemblage ; ce lot modifie ENSUITE la mesure V-5 de ce fichier (un titre de test réécrit), qui ne fait pas partie du texte copié (les cibles de r65 ne sont pas copiées)."""
import sys

for flux in (sys.stdout, sys.stderr):
    flux.reconfigure(encoding="utf-8", errors="replace")

SOURCE = "neutralisation/neutralize-r65.py"
CIBLE = "neutralisation/neutralize-r67.py"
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
prelude = substituer(prelude, 'SAUVEGARDE = ".neutralisation-r65"', 'SAUVEGARDE = ".neutralisation-r67"', 1, "dossier de sauvegarde")
prelude = substituer(prelude, 'JOURNAUX = os.path.join(".neutralisation-journaux", "r65")', 'JOURNAUX = os.path.join(".neutralisation-journaux", "r67")', 1, "dossier des journaux")
prelude = substituer(prelude, "R65_", "R67_", prelude.count("R65_"), "variables d'environnement")
ancien_mesures = prelude[prelude.index("MESURES = {"):prelude.index("MESURES_INT: set[str] = set()")]
nouvelles_mesures = (
    "MESURES = {\n"
    "    # ── unitaires : l'API (le moteur pur et la garde de source) et l'app Pro (jsdom).\n"
    '    "regle": _vitest("@zwadj/api", "src/venues/availability-day-rule.spec.ts"),\n'
    '    "pur": _pro("src/venues/block-day.spec.ts"),\n'
    '    "panneau": _pro("src/venues/calendar-day-blocks.test.tsx"),\n'
    "    # ── intégration (`--int`) : la pose et l'acceptation, sur PostgreSQL `zwadj_test`, par le script du paquet.\n"
    '    "int-regle": _vitest_int("test/int/availability-day-rule.int-spec.ts"),\n'
    "    # ── la spec e2e (`--e2e`) : le navigateur réel ; lue par le lecteur Playwright (D323, D347). Les cibles du navigateur mutent le code de l'APPLICATION, jamais la spec.\n"
    '    "e2e-r67": ["pnpm", "--filter", "@zwadj/e2e", "exec", "playwright", "test", "specs/r67-regle-du-jour.e2e.ts", "--reporter=list"],\n'
    "}\n"
)
prelude = substituer(prelude, ancien_mesures, nouvelles_mesures, 1, "table des mesures")
prelude = substituer(prelude, "MESURES_INT: set[str] = set()", 'MESURES_INT: set[str] = {"int-regle"}', 1, "mesure d'intégration")
prelude = substituer(prelude, 'MESURES_E2E = {"e2e-r65"}', 'MESURES_E2E = {"e2e-r67"}', 1, "mesure du navigateur")

print("cadre :")
cadre = substituer(cadre, 'SHA_DEPART = "28dc35dc0671e4de187dfdd981b52636907d3f03"', 'SHA_DEPART = "1c8b190aba7368063ce5c3cbac133ed4adbb5b7e"', 1, "SHA de départ")
cadre = substituer(
    cadre,
    "print(\"contrôle R-1 (aucune ligne d'`apps/api`, de `packages/api-client`, de `packages/types`, de `packages/ui`, aucune migration, ni la table des accès, depuis `28dc35d`) :\")",
    "print(\"contrôle R-1 (aucune ligne de `packages/api-client`, de `packages/types`, de `packages/ui`, d'`apps/client`, d'`apps/api/prisma` — aucune migration — depuis `1c8b190`) :\")",
    1,
    "l'annonce du contrôle",
)
cadre = substituer(cadre, "R65_", "R67_", cadre.count("R65_"), "variables d'environnement")
cadre = substituer(
    cadre,
    'PERIMETRE_INTERDIT = ("apps/api/", "packages/api-client/", "packages/types/", "packages/ui/", "apps/pro/src/staff/staff-access.ts")',
    'PERIMETRE_INTERDIT = ("packages/api-client/", "packages/types/", "packages/ui/", "apps/client/", "apps/api/prisma/")',
    1,
    "le périmètre interdit du rang 67",
)
cadre = substituer(
    cadre,
    'positifs = ["apps/api/src/a.ts", "packages/api-client/src/a.ts", "packages/types/src/a.ts", "packages/ui/src/a.tsx", "apps/api/prisma/migrations/x/migration.sql", "apps/pro/src/staff/staff-access.ts"]',
    'positifs = ["packages/api-client/src/a.ts", "packages/types/src/a.ts", "packages/ui/src/a.tsx", "apps/client/src/a.ts", "apps/api/prisma/migrations/x/migration.sql", "apps/api/prisma/schema.prisma"]',
    1,
    "positifs de la calibration du contrôle",
)
cadre = substituer(
    cadre,
    'negatifs = ["apps/pro/src/staff/a.ts", "apps/pro/src/staff/staff-access-view.tsx", "apps/client/src/a.ts", "e2e/specs/a.ts", "packages/i18n/messages/fr.json"]',
    'negatifs = ["apps/api/src/a.ts", "apps/api/test/int/a.int-spec.ts", "apps/pro/src/a.ts", "e2e/specs/a.ts", "packages/i18n/messages/fr.json"]',
    1,
    "négatifs de la calibration du contrôle",
)
debut = cadre.index("# ── LE CONTRÔLE D'INVARIANCE DE R-2")
fin = cadre.index('SHA_DEPART = "1c8b190', debut)
cadre = cadre[:debut] + "# ── LE CONTRÔLE D'INVARIANCE DE R-1 (« aucune migration, aucun contrat neuf ») — pas une mutation : une COMPARAISON à l'état de départ du lot.\n" + cadre[fin:]
debut = cadre.index('    """Compare l\'arbre d\'AUJOURD\'HUI à `28dc35d`')
fin = cadre.index('    positifs = ["packages/api-client', debut)
cadre = cadre[:debut] + '    """Compare l\'arbre d\'AUJOURD\'HUI à `1c8b190` (`git diff --name-only`, plus les fichiers non suivis) : aucun chemin du périmètre interdit. Calibration à deux bras, en mémoire. Le contrôle imprime ce qu\'il a COMPARÉ (D290)."""\n' + cadre[fin:]
cadre = substituer(cadre, "R-2 n'est pas tenu", "R-1 n'est pas tenu", cadre.count("R-2 n'est pas tenu"), "libellé d'abandon")

texte = entete.rstrip("\n") + "\n\n" + prelude + cibles.strip("\n") + "\n\n\n" + cadre
reste = [m for m in ("R65_", "neutralisation-r65", '"r65"', "28dc35d", "e2e-r65", "r65-blocage", "la table des accès") if m in texte]
print(f"résidus du harnais copié : {reste} (attendu [])")
if reste:
    raise SystemExit("✗ ARRÊT : un résidu de r65")
open(CIBLE, "wb").write(texte.replace("\n", "\r\n").encode("utf-8"))
b = open(CIBLE, "rb").read()
crlf = b.count(b"\r\n")
print(f"écrit : {CIBLE} — {len(b)} octets · CRLF {crlf} · LF nus {b.count(bytes([10])) - crlf}")
