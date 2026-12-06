# D369 — PIÈCE (procédure archivée, jamais promue en instrument, D291) : masque, dans UNE pièce versée, les PIN TIRÉS PAR L'API DE TEST sur la base
# jetable (`zwadj_test`) qu'une mesure d'intégration imprime sous mutation — la forme « [int-…] … expected '<4 chiffres>' to be null » (mesure
# `[int-emission]` de `neutralisation/neutralize-r58.py`, test `apps/api/test/int/staff-pin-issue.int-spec.ts`). Pourquoi : la règle des portes du lot
# (`docs/preuves/D369/regle-portes.md`, ligne « Audit « a » … ») exige qu'AUCUN PIN ni mot de passe temporaire ne soit dans une pièce, et le tri de
# l'audit « b » a MESURÉ trois PIN de cette forme dans `docs/preuves/D369/neutralisation/r58-int.txt`, versée par `verser-pieces.py` (D361), qui masque
# les jetons et le nom d'utilisateur, pas les PIN. Précédent du remplacement d'une pièce versée par sa version masquée : D348 (S-171).
# Ce que l'outil fait, et RIEN d'autre :
#   1. lit la pièce en OCTETS (ses fins de ligne sont mêlées : l'en-tête en LF, la sortie en CRLF — elles sont gardées telles quelles) ;
#   2. trouve les lignes de la forme ci-dessus ; EXIGE leur nombre attendu (sinon il s'arrête sans rien écrire — une seconde application trouve 0) ;
#   3. remplace chaque valeur par `<PIN masqué #N (4 chiffres)>` (la même valeur reçoit le même numéro) sur ces lignes SEULEMENT ;
#   4. insère UNE ligne d'en-tête, en LF comme les autres, avant « ═══ DÉBUT DE LA SORTIE ═══ », qui dit ce qui a été masqué et l'empreinte d'avant ;
#   5. VÉRIFIE le résultat calculé AVANT d'écrire (0 valeur restante de la forme, N marqueurs NUMÉROTÉS, une ligne de plus, toutes les autres lignes
#      identiques à l'octet), n'écrit que s'il est conforme, puis relit le fichier écrit et le compare au calcul.
# Il n'imprime JAMAIS une valeur. Calibré, en mémoire, avant toute lecture : la forme (un positif, deux négatifs) et le compteur de marqueurs (un marqueur
# numéroté compté, la DESCRIPTION du format « #N » dans l'en-tête non comptée).
# ⚠ DÉFAUT DU PREMIER JEU (D298), écrit ici : la première version comptait les marqueurs par la sous-chaîne « <PIN masqué # », que la ligne d'en-tête
# contient aussi (elle décrit le format) : elle a rendu « marqueurs : 4 (attendu 3) » sur un masquage juste, et elle avait ÉCRIT avant de vérifier. La pièce
# a été remise octet pour octet depuis le commit (sha256 relu), le compteur ne compte plus que le marqueur NUMÉROTÉ, l'écriture vient après la
# vérification, et l'étape a été rejouée en entier. Sortie du premier jeu : `docs/preuves/D369/outils/masquer-pin-serveur-premier-jeu.txt`.
# Usage (depuis la racine) : python -I -X utf8 docs/preuves/D369/outils/masquer-pin-serveur.py <pièce> <nombre attendu>
import hashlib
import re
import sys

sys.stdout.reconfigure(encoding="utf-8")
sys.stderr.reconfigure(encoding="utf-8")

FORME = re.compile(rb"^(\s*\[int-[a-z-]+\][^\n]*?expected ')([0-9]{4})(' to be null)")
MARQUEUR = re.compile("<PIN masqué #[0-9]+ \\(4 chiffres\\)>".encode("utf-8"))
DEBUT = "═══ DÉBUT DE LA SORTIE ═══".encode("utf-8")

# Calibration : un positif (une ligne de la forme) est trouvé, deux négatifs (une mesure unitaire, une durée) ne le sont pas.
assert FORME.search(b"   [int-emission] code 1 \xc2\xb7 AssertionError: expected '4821' to be null\r")
assert not FORME.search(b"   [pin] code 1 \xc2\xb7 AssertionError: expected '4821' to be '0002'\r")
assert not FORME.search(b"   [int-emission] code 0 \xc2\xb7 un PIN neuf est rendu  1989ms\r")
# Calibration du compteur : un marqueur numéroté compte, la description du format (« #N ») ne compte pas.
assert len(MARQUEUR.findall("x '<PIN masqué #2 (4 chiffres)>' y".encode("utf-8"))) == 1
assert len(MARQUEUR.findall("masqué(s) par `<PIN masqué #N (4 chiffres)>` (outil)".encode("utf-8"))) == 0
print("calibration : forme — positif 1 (attendu 1), négatifs 0 sur 2 (attendu 0) · compteur — marqueur numéroté 1 (attendu 1), description 0 (attendu 0) · ✓")

chemin, attendu = sys.argv[1], int(sys.argv[2])
avant = open(chemin, "rb").read()
lignes = avant.split(b"\n")
print(f"pièce : {chemin} · {len(avant)} octets · sha256 {hashlib.sha256(avant).hexdigest()} · {len(lignes) - 1} lignes parcourues")
sites = [(i, FORME.search(l)) for i, l in enumerate(lignes)]
sites = [(i, m) for i, m in sites if m]
print(f"lignes de la forme « [int-…] … expected '<4 chiffres>' to be null » : {len(sites)} (attendu {attendu}) · aux lignes {[i + 1 for i, _ in sites]}")
if len(sites) != attendu:
    print("ARRÊT : le nombre de lignes n'est pas celui attendu — RIEN n'est écrit.")
    sys.exit(3)
k_debut = [i for i, l in enumerate(lignes) if l.rstrip(b"\r") == DEBUT]
if len(k_debut) != 1:
    print(f"ARRÊT : « ═══ DÉBUT DE LA SORTIE ═══ » trouvé {len(k_debut)} fois (attendu 1) — RIEN n'est écrit.")
    sys.exit(3)

numeros: dict[bytes, int] = {}
neuves = list(lignes)
for i, m in sites:
    v = m.group(2)
    n = numeros.setdefault(v, len(numeros) + 1)
    neuves[i] = lignes[i][: m.start(2)] + f"<PIN masqué #{n} (4 chiffres)>".encode("utf-8") + lignes[i][m.end(2):]
entete = (
    f"⛔ D369, À LA CLÔTURE (tri de l'audit « b ») : {len(sites)} PIN tiré(s) par l'API de test sur la base jetable `zwadj_test` — {len(numeros)} valeur(s) "
    f"distincte(s), imprimée(s) par la mesure `[int-emission]` de `neutralize-r58.py` sous mutation (« … expected '<PIN>' to be null ») — masqué(s) APRÈS le "
    f"versement par `<PIN masqué #N (4 chiffres)>` (outil : `docs/preuves/D369/outils/masquer-pin-serveur.py`, aux lignes de sortie {[i + 1 for i, _ in sites]} "
    f"comptées AVANT cette ligne). La pièce d'avant (commit 7fbbf68) : {len(avant)} octets, sha256 {hashlib.sha256(avant).hexdigest()} ; le brut, hors dépôt, les garde."
).encode("utf-8")
neuves.insert(k_debut[0], entete)
apres = b"\n".join(neuves)


def verifier(contenu: bytes, quoi: str) -> bool:
    rl = contenu.split(b"\n")
    restantes = sum(1 for l in rl if FORME.search(l))
    marqueurs = len(MARQUEUR.findall(contenu))
    sans_entete = [x for j, x in enumerate(rl) if j != k_debut[0]]
    modifiees = sum(1 for a, b in zip(lignes, sans_entete) if a != b)
    crlf = contenu.count(b"\r\n")
    print(f"{quoi} : {len(contenu)} octets · sha256 {hashlib.sha256(contenu).hexdigest()} · lignes {len(rl) - 1} (attendu {len(lignes) - 1} + 1)")
    print(f"   valeurs restantes de la forme : {restantes} (attendu 0) · marqueurs numérotés : {marqueurs} (attendu {len(sites)}) · "
          f"lignes modifiées hors l'en-tête : {modifiees} (attendu {len(sites)}) · fins de ligne CRLF {crlf} (avant {avant.count(b'\r\n')})")
    return (restantes == 0 and marqueurs == len(sites) and modifiees == len(sites) and len(rl) == len(lignes) + 1
            and crlf == avant.count(b"\r\n"))


if not verifier(apres, "calculé (AVANT écriture)"):
    print("ARRÊT : le résultat calculé n'est pas conforme — RIEN n'est écrit.")
    sys.exit(4)
open(chemin, "wb").write(apres)
relu = open(chemin, "rb").read()
ok = relu == apres and verifier(relu, "relu (APRÈS écriture)")
print("✓ masquage écrit et relu, identique au calcul" if ok else "✗ RELECTURE NON CONFORME")
sys.exit(0 if ok else 5)
