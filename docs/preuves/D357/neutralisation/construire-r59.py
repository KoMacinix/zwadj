#!/usr/bin/env python3
"""Fabrique neutralisation/neutralize-r59.py : le MOTEUR est LU dans neutralisation/neutralize-r58.py (aucune ligne du moteur n'est retapée : même lecteur, même calibration, même boucle, même empreinte en tête de
chaque journal) ; l'en-tête, les mesures et les cibles sont ceux du rang 59. Lancé depuis la RACINE : python3 construire-r59.py <cibles.txt> [titres.json]. Archivé comme PIÈCE (D291), jamais promu en instrument.
⚠ Une correction du moteur de r58 (ou de r57, r56, r44, dont r58 est lui-même fabriqué) ne se propage pas à r59 sans le reconstruire (entrée de backlog de D354).
Les titres relevés par la découverte s'écrivent dans le bloc TITRES (entre `# <<TITRES>>` et `# <</TITRES>>`) par `remplir-titres.py`."""
import json
import re
import sys

R58 = "neutralisation/neutralize-r58.py"
SORTIE = "neutralisation/neutralize-r59.py"
cibles = open(sys.argv[1], encoding="utf-8", newline="").read().replace("\r\n", "\n")
titres = json.load(open(sys.argv[2], encoding="utf-8")) if len(sys.argv) > 2 else None

src = open(R58, encoding="utf-8", newline="").read().replace("\r\n", "\n")


def entre(debut: str, fin: str) -> str:
    i = src.index(debut)
    j = src.index(fin, i)
    return src[i:j]


def adapter(texte: str) -> str:
    t = texte.replace("R58_", "R59_").replace("neutralize-r58", "neutralize-r59").replace(".neutralisation-r58", ".neutralisation-r59").replace('"r58"', '"r59"')
    restes = [m.group(0) for m in re.finditer(r".{30}r58.{30}", t)]
    assert not restes, restes[:3]
    return t


imports = entre("import hashlib", "EMPREINTE_HARNAIS = ")
cible_def = entre("CIBLES: list[dict] = []", "# ── P — MP-10")
moteur = src[src.index("def _est_int(c: dict) -> bool:") :]
# l'empreinte en tête de chaque journal est DÉJÀ dans le moteur de r58 (`_entete_journal()`) : on le vérifie, on ne le retape pas
assert moteur.count("_entete_journal() + sortie") == 2, moteur.count("_entete_journal() + sortie")
assert "print(f\"empreinte du harnais (sha256) : {EMPREINTE_HARNAIS}" in moteur
moteur = adapter(moteur)
imports = adapter(imports)
cible_def = adapter(cible_def)

ENTETE = '''#!/usr/bin/env python3
"""Campagne de neutralisation — RANG 59 (D357), LOT « DEUX FINITIONS DU PIN AVANT LES ÉCRANS » (CHEMIN D'IDENTITÉ, méthode RENFORCÉE) : le haché du PIN LIÉ AU MEMBRE (R-1) et la rotation du secret par EFFACEMENT (R-2).

Ce que le lot ajoute, et que chaque cible neutralise (une garde neuve dont on n'a pas montré qu'elle mord est une assurance sans mesure) :
  · le HACHEUR (L-*) : l'entrée du HMAC lie le membre (le PIN seul, la concaténation ambiguë, l'étiquette de version, la vérification, le factice, le hachage) ;
  · le SERVICE (S-*) : l'identifiant du membre passé au hacheur sur CHAQUE chemin (activation, connexion, changement de mot de passe, K-23 — avec l'identifiant LU EN BASE —, refus factice) ;
  · le MAGASIN (M-*) : l'identifiant tiré d'avance par la base (UUIDv7) et ÉCRIT par l'INSERT du Manager ;
  · la ROTATION (T-*) : les cinq colonnes effacées, le filtre, la ligne de journal d'acteur SCRIPT (une, dans la transaction, seulement si quelqu'un a été touché), `--dry-run`, la confirmation par le nom de la base ;
  · l'ENVELOPPE du script (E-*), jouée pour de vrai contre la base de TEST ; les gardes de SOURCE (G-*).
Usage, depuis la RACINE du monorepo :
    python3 neutralisation/neutralize-r59.py            # les cibles qui n'exigent PAS de base (unitaires) — les cibles d'intégration sont COMPTÉES « non jouées »
    python3 neutralisation/neutralize-r59.py --int      # + les cibles d'intégration : PostgreSQL réel, base recréée par `setup-global` à chaque mesure
    R59_DECOUVERTE=1 python3 neutralisation/neutralize-r59.py [--int]   # n'écrit AUCUN verdict : liste les tests qui rougissent, par cible
    R59_DECOUVERTE=1 R59_CLASSE=unit|int python3 …                      # ne joue QUE les mesures de cette classe
Codes de sortie : 0 = tout joué, tout a mordu ; 1 = au moins une garde MUETTE ; 2 = pré-vol rouge, ERREUR DE SCRIPT, vitest non attendu, calibration manquée, ou arbre non conforme.

⛔ L'EMPREINTE DU HARNAIS EN TÊTE DE CHAQUE JOURNAL (R-9 de D349) : première ligne de la sortie et de CHAQUE journal de mesure ; un harnais modifié en cours de campagne ⇒ la campagne est rejouée EN ENTIER.
⛔ UNE MORSURE SE LIT, ELLE NE SE DÉDUIT PAS D'UN CODE DE SORTIE (D304, D305, D312, D316, D323) : la ligne « Tests » compte au moins un test en échec ; le titre attendu y est marqué en échec ET la PREMIÈRE
ligne de son bloc « FAIL … > titre » — en-têtes regroupés sautés — est une `AssertionError`. ⚠ Ce lot est de méthode RENFORCÉE (chemin d'identité) : ses verdicts s'écrivent en assertions NATIVES (`toBe`,
`toEqual`), jamais par `.expect(<statut>)` de supertest ni par une requête de Testing Library, qui lèvent une `Error` (S-192 refusée, D352).
⛔ VITEST 3.2.7 : la lecture est calibrée sur SA sortie ; toute autre version ⇒ refus de juger.
⛔ LA MUTATION SE PROUVE POSÉE (D286) : ancre 1 → 0 ET marqueur n → n + 1 pour une SUBSTITUTION ; ancre 1 → 1 ET marqueur n → n + 1 pour une INSERTION. ⚠ Le remplacement d'une substitution ne doit jamais
être une SOUS-CHAÎNE de son ancre (D325).
⛔ UNE MUTATION ÉQUIVALENTE SE RETIRE PAR ÉCRIT, avec sa mesure, à la place de la cible retirée.
⛔ SURVIVRE À UN SIGNAL : sauvegarde sur DISQUE avant toute mutation, restaurée au démarrage suivant.
⛔ LES TITRES ATTENDUS SE RELÈVENT, ILS NE S'ÉCRIVENT PAS DE MÉMOIRE : `R59_DECOUVERTE=1` liste, par cible, ce qui rougit ; le dictionnaire TITRES est écrit à partir de ce relevé par `remplir-titres.py`.
⛔ CE QUE CETTE CAMPAGNE NE MESURE PAS (écrit, pas tu) : (1) un VRAI navigateur — aucun écran ne consomme le PIN (L36-4) ; (2) le COÛT d'un HMAC de plus par connexion et d'un `argon2` ; (3) l'exécution du script sur une base
qui n'est pas celle des tests (celle de Ko : jamais) ; (4) la rotation en PRODUCTION (aucun déploiement n'existe) ; (5) une session déjà ouverte, que le script ne touche pas (aucune notion de « session ouverte par PIN »).

POURQUOI IL EXISTE : CLAUDE.md, « une garde qui ne mord pas n'est pas une garde ». Moteur, lecteur et calibration : LUS dans `neutralize-r58.py` (D356, lui-même fabriqué depuis `neutralize-r57.py`, `neutralize-r56.py`
puis `neutralize-r44.py`) par `docs/preuves/D357/neutralisation/construire-r59.py` — aucune ligne du moteur n'est retapée ; seuls l'en-tête, les mesures, les cibles et les constantes changent.
"""

'''

CONFIG = '''EMPREINTE_HARNAIS = hashlib.sha256(open(__file__, "rb").read()).hexdigest()
print(f"empreinte du harnais (sha256) : {EMPREINTE_HARNAIS}  ({os.path.basename(__file__)})")


def _entete_journal() -> str:
    return f"empreinte du harnais (sha256) : {EMPREINTE_HARNAIS}  ({os.path.basename(__file__)})\\n"


SAUVEGARDE = ".neutralisation-r59"
MANIFESTE = os.path.join(SAUVEGARDE, "manifeste.json")
JOURNAUX = os.path.join(".neutralisation-journaux", "r59")  # ignoré par git ; ce qu'une décision cite se COPIE (D291), MASQUÉ
ANSI = re.compile(r"\\x1b\\[[0-9;]*m")
VITEST_ATTENDU = "v3.2.7"
DECOUVERTE = os.environ.get("R59_DECOUVERTE") == "1"
# `R59_FILTRE="L-,S-"` ne joue que les cibles dont l'identifiant commence par l'un de ces préfixes — POUR LA DÉCOUVERTE SEULEMENT : une campagne filtrée n'est pas une campagne verte.
FILTRE = [p for p in os.environ.get("R59_FILTRE", "").split(",") if p]
CLASSE = os.environ.get("R59_CLASSE", "")  # « unit » | « int » — POUR LA DÉCOUVERTE SEULEMENT


def _vitest(paquet: str, fichier: str) -> list[str]:
    return ["pnpm", "--filter", paquet, "exec", "vitest", "run", fichier]


def _vitest_int(fichier: str) -> list[str]:
    return ["pnpm", "--filter", "@zwadj/api", "exec", "vitest", "run", "-c", "vitest.config.int.ts", fichier]


MESURES = {
    # ── unitaires : API (`@zwadj/api`).
    "hacheur": _vitest("@zwadj/api", "src/staff/staff-pin-hasher.spec.ts"),
    "rotation": _vitest("@zwadj/api", "src/staff/staff-pin-rotation.spec.ts"),
    "service": _vitest("@zwadj/api", "src/staff/staff-session.service.spec.ts"),
    "magasin": _vitest("@zwadj/api", "src/staff/staff-store.prisma.spec.ts"),
    "sources": _vitest("@zwadj/api", "src/staff/staff-source-guards.spec.ts"),
    # ── mesures d'INTÉGRATION (PostgreSQL réel, `--int`) : la base est recréée par `setup-global` à chaque lancement ; les migrations sont REJOUÉES depuis les fichiers.
    "int-binding": _vitest_int("test/int/staff-pin-binding.int-spec.ts"),
    "int-rotation": _vitest_int("test/int/staff-pin-rotation.int-spec.ts"),
    "int-emission": _vitest_int("test/int/staff-pin-issue.int-spec.ts"),
}
MESURES_INT = {m for m in MESURES if m.startswith("int-")}
AVEC_INT = "--int" in sys.argv

HACHEUR = "apps/api/src/staff/staff-pin-hasher.ts"
SERVICE = "apps/api/src/staff/staff-session.service.ts"
MAGASIN = "apps/api/src/staff/staff-store.prisma.ts"
ROTATION = "apps/api/src/staff/staff-pin-rotation.ts"
SCRIPT = "apps/api/prisma/rotate-staff-pins.ts"

'''

if titres is None:
    bloc_titres = "TITRES: dict[str, str] = {\n}\nTITRES_RELEVES = False\n"
else:
    lignes = "".join(f"    {json.dumps(k, ensure_ascii=False)}: {json.dumps(v, ensure_ascii=False)},\n" for k, v in titres.items())
    bloc_titres = f"TITRES: dict[str, str] = {{\n{lignes}}}\nTITRES_RELEVES = True\n"

TITRES_BLOC = (
    "# ── TITRES : le titre (ou un fragment) du test qui doit rougir, par « identifiant|mesure ». ÉCRIT À PARTIR DU RELEVÉ de la découverte (jamais de mémoire) ; une mesure absente d'ici n'a pas mordu au relevé.\n"
    "# <<TITRES>>\n" + bloc_titres + "# <</TITRES>>\n\n\n"
)

sortie = ENTETE + imports + CONFIG + cible_def + cibles + "\n\n" + TITRES_BLOC + moteur
open(SORTIE, "w", encoding="utf-8", newline="").write(sortie.replace("\n", "\r\n"))
print(f"écrit : {SORTIE} ({sortie.count(chr(10))} lignes) ; cibles déclarées : {cibles.count(chr(10) + 'cible(') + (1 if cibles.startswith('cible(') else 0)}")
