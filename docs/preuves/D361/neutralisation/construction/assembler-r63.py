#!/usr/bin/env python3
"""D361 — ASSEMBLE `neutralisation/neutralize-r63.py` : l'en-tête du lot, le PRÉLUDE et le CADRE de `neutralisation/neutralize-r62.py` (lecteur, calibration, contrôle R-2, boucle — copiés, jamais réécrits), et les cibles du
lot (`r63-cibles.py`). Chaque substitution dans le texte copié COMPTE ses occurrences avant (attendu exact) et relit son marqueur après ; un compte inattendu ARRÊTE tout avant l'écriture.
Usage, depuis la RACINE : python3 assembler-r63.py <r63-entete.py> <r63-cibles.py>   — PIÈCE (D291), jamais promue en instrument. Patron : `docs/preuves/D360/neutralisation/construction/assembler-r62.py`."""
import sys

for flux in (sys.stdout, sys.stderr):
    flux.reconfigure(encoding="utf-8", errors="replace")

SOURCE = "neutralisation/neutralize-r62.py"
CIBLE = "neutralisation/neutralize-r63.py"
entete = open(sys.argv[1], encoding="utf-8").read()
cibles = open(sys.argv[2], encoding="utf-8").read()
r62 = open(SOURCE, "rb").read().decode("utf-8").replace("\r\n", "\n")

debut_prelude = r62.index("\nimport hashlib\n") + 1
fin_prelude = r62.index('ETAT = "apps/pro/src/staff/staff-layer-state.ts"')
debut_cadre = r62.index("def _est_int(c: dict) -> bool:")
prelude = r62[debut_prelude:fin_prelude]
cadre = r62[debut_cadre:]


def substituer(texte: str, avant: str, apres: str, attendu: int, libelle: str) -> str:
    n = texte.count(avant)
    print(f"  {libelle} : {n} occurrence(s) (attendu {attendu})")
    if n != attendu:
        raise SystemExit(f"✗ ARRÊT : « {libelle} »")
    return texte.replace(avant, apres)


print("prélude :")
prelude = substituer(prelude, 'SAUVEGARDE = ".neutralisation-r62"', 'SAUVEGARDE = ".neutralisation-r63"', 1, "dossier de sauvegarde")
prelude = substituer(prelude, 'JOURNAUX = os.path.join(".neutralisation-journaux", "r62")', 'JOURNAUX = os.path.join(".neutralisation-journaux", "r63")', 1, "dossier des journaux")
prelude = substituer(prelude, "R62_", "R63_", 5, "variables d'environnement")
ancien_mesures = prelude[prelude.index("MESURES = {"):prelude.index("MESURES_INT: set[str] = set()")]
nouvelles_mesures = (
    "MESURES = {\n"
    "    # ── unitaires : l'app Pro (`@zwadj/pro`, jsdom).\n"
    '    "equipe": _pro("src/staff/staff-team-section.test.tsx"),\n'
    '    "contexte": _pro("src/staff/staff-layer-context.test.tsx"),\n'
    '    "catalogue": _pro("src/staff/staff-catalog.test.ts"),\n'
    '    "sources": _pro("src/staff/staff-source-guard.test.ts"),\n'
    "    # ── la spec e2e (`--e2e`) : le navigateur réel ; lue par le lecteur Playwright (D323, D347). Les cibles du navigateur mutent le code de l'APPLICATION, jamais la spec.\n"
    '    "e2e-r63": ["pnpm", "--filter", "@zwadj/e2e", "exec", "playwright", "test", "specs/r63-activation-equipe.e2e.ts", "--reporter=list"],\n'
    "}\n"
)
prelude = substituer(prelude, ancien_mesures, nouvelles_mesures, 1, "table des mesures")
prelude = substituer(prelude, 'MESURES_E2E = {"e2e-r62"}', 'MESURES_E2E = {"e2e-r63"}', 1, "mesure du navigateur")

print("cadre :")
cadre = substituer(cadre, 'SHA_DEPART = "56f9f2ef8438e06c24e808aeb10e36a147626f70"', 'SHA_DEPART = "588dfeb5f873af720f79a6c4d506b3bc9c0a3ff5"', 1, "SHA de départ")
cadre = substituer(cadre, "56f9f2e", "588dfeb", 2, "SHA court dans les textes")
cadre = substituer(cadre, "R62_", "R63_", 4, "variables d'environnement")

texte = entete.rstrip("\n") + "\n\n" + prelude + cibles.strip("\n") + "\n\n\n" + cadre
reste = [m for m in ("R62_", "neutralisation-r62", '"r62"', "56f9f2e", "e2e-r62") if m in texte]
print(f"résidus du harnais copié : {reste} (attendu [])")
if reste:
    raise SystemExit("✗ ARRÊT : un résidu de r62")
open(CIBLE, "wb").write(texte.replace("\n", "\r\n").encode("utf-8"))
b = open(CIBLE, "rb").read()
print(f"écrit : {CIBLE} — {len(b)} octets · CRLF {b.count(b'\r\n')} · LF nus {b.count(b'\n') - b.count(b'\r\n')}")
