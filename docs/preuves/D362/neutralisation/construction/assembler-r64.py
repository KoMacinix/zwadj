#!/usr/bin/env python3
"""D362 — ASSEMBLE `neutralisation/neutralize-r64.py` : l'en-tête du lot, le PRÉLUDE et le CADRE de `neutralisation/neutralize-r63.py` (lecteur, calibration, contrôle d'invariance, boucle — copiés, jamais réécrits),
et les cibles du lot (`r64-cibles.py`). Chaque substitution dans le texte copié COMPTE ses occurrences avant (attendu exact) ; un compte inattendu ARRÊTE tout avant l'écriture.
Usage, depuis la RACINE : python3 assembler-r64.py <r64-entete.py> <r64-cibles.py>   — PIÈCE (D291). Patron : `docs/preuves/D361/neutralisation/construction/assembler-r63.py`."""
import sys

for flux in (sys.stdout, sys.stderr):
    flux.reconfigure(encoding="utf-8", errors="replace")

SOURCE = "neutralisation/neutralize-r63.py"
CIBLE = "neutralisation/neutralize-r64.py"
entete = open(sys.argv[1], encoding="utf-8").read()
cibles = open(sys.argv[2], encoding="utf-8").read()
r63 = open(SOURCE, "rb").read().decode("utf-8").replace("\r\n", "\n")

debut_prelude = r63.index("\nimport hashlib\n") + 1
fin_prelude = r63.index('SECTION = "apps/pro/src/staff/staff-team-section.tsx"')
debut_cadre = r63.index("def _est_int(c: dict) -> bool:")
prelude = r63[debut_prelude:fin_prelude]
cadre = r63[debut_cadre:]


def substituer(texte: str, avant: str, apres: str, attendu: int, libelle: str) -> str:
    n = texte.count(avant)
    print(f"  {libelle} : {n} occurrence(s) (attendu {attendu})")
    if n != attendu:
        raise SystemExit(f"✗ ARRÊT : « {libelle} »")
    return texte.replace(avant, apres)


print("prélude :")
prelude = substituer(prelude, 'SAUVEGARDE = ".neutralisation-r63"', 'SAUVEGARDE = ".neutralisation-r64"', 1, "dossier de sauvegarde")
prelude = substituer(prelude, 'JOURNAUX = os.path.join(".neutralisation-journaux", "r63")', 'JOURNAUX = os.path.join(".neutralisation-journaux", "r64")', 1, "dossier des journaux")
prelude = substituer(prelude, "R63_", "R64_", 5, "variables d'environnement")
ancien_mesures = prelude[prelude.index("MESURES = {"):prelude.index("MESURES_INT: set[str] = set()")]
nouvelles_mesures = (
    "MESURES = {\n"
    "    # ── unitaires : l'app Pro (`@zwadj/pro`, jsdom).\n"
    '    "table": _pro("src/staff/staff-access.test.ts"),\n'
    '    "garde": _pro("src/staff/staff-access-source-guard.test.ts"),\n'
    '    "ecrans": _pro("src/staff/staff-capabilities-screens.test.tsx"),\n'
    '    "gestes": _pro("src/staff/staff-capabilities-actions.test.tsx"),\n'
    '    "refus": _pro("src/staff/staff-capability-refusal.test.tsx"),\n'
    '    "etat": _pro("src/staff/staff-layer-state.test.ts"),\n'
    '    "catalogue": _pro("src/staff/staff-catalog.test.ts"),\n'
    "    # ── la spec e2e (`--e2e`) : le navigateur réel ; lue par le lecteur Playwright (D323, D347). Les cibles du navigateur mutent le code de l'APPLICATION, jamais la spec.\n"
    '    "e2e-r64": ["pnpm", "--filter", "@zwadj/e2e", "exec", "playwright", "test", "specs/r64-employe-capacites.e2e.ts", "--reporter=list"],\n'
    "}\n"
)
prelude = substituer(prelude, ancien_mesures, nouvelles_mesures, 1, "table des mesures")
prelude = substituer(prelude, 'MESURES_E2E = {"e2e-r63"}', 'MESURES_E2E = {"e2e-r64"}', 1, "mesure du navigateur")

print("cadre :")
cadre = substituer(cadre, 'SHA_DEPART = "588dfeb5f873af720f79a6c4d506b3bc9c0a3ff5"', 'SHA_DEPART = "1f55363141a641daa9ee4bda08974c008d2492e1"', 1, "SHA de départ")
cadre = substituer(cadre, "588dfeb", "1f55363", 2, "SHA court dans les textes")
cadre = substituer(cadre, "R63_", "R64_", 4, "variables d'environnement")

texte = entete.rstrip("\n") + "\n\n" + prelude + cibles.strip("\n") + "\n\n\n" + cadre
reste = [m for m in ("R63_", "neutralisation-r63", '"r63"', "588dfeb", "e2e-r63") if m in texte]
print(f"résidus du harnais copié : {reste} (attendu [])")
if reste:
    raise SystemExit("✗ ARRÊT : un résidu de r63")
open(CIBLE, "wb").write(texte.replace("\n", "\r\n").encode("utf-8"))
b = open(CIBLE, "rb").read()
print(f"écrit : {CIBLE} — {len(b)} octets · CRLF {b.count(b'\r\n')} · LF nus {b.count(b'\n') - b.count(b'\r\n')}")
