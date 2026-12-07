"""D372 — cherche, dans des fichiers BRUTS avant leur versement, ce que la consigne interdit de verser (§ 3, R-1) : un code de SECOURS (`XXXXX-XXXXX`), un code d'INSCRIPTION (`XXXX-XXXX-XXXX`) sur
l'alphabet de `apps/api/src/mfa/mfa-codes.ts`, une CLÉ de 32 octets en base64 (44 caractères, `=` final), un code TOTP à six chiffres ÉCRIT PRÈS d'un mot qui le nomme (code, totp, otp, saisie) ou CITÉ entre apostrophes ou guillemets (`expected '…' to be '…'` : ajouté après qu'une
première passe l'a laissé dans `decouverte.txt`, D290 — la confrontation à la sortie brute a vu ce que le motif ne voyait pas).
POURQUOI : `outils/verser.py` (copie de D370) ne masque que les jetons de 43 caractères et le nom d'utilisateur ; ce lot fabrique des codes et une clé dans ses tests.
Ce qu'il rend : par fichier, le nombre de LIGNES lues et le nombre de chaque motif (D290 : l'attendu à côté) — et RIEN du contexte (il ne recopie aucune valeur : sa sortie serait un écho).
CALIBRATION, rejouée à chaque lancement, sur ses DEUX bras (valeurs synthétiques assemblées à l'exécution, jamais écrites telles quelles) ; il abandonne si un bras manque son verdict.
Usage, depuis la RACINE : python3 docs/preuves/D372/outils/chercher-codes.py <fichier>…   — code de sortie 1 si un motif est trouvé quelque part."""
import io
import re
import sys

sys.stdout.reconfigure(encoding="utf-8")
A = "23456789ABCDEFGHJKMNPQRSTUVWXYZ"
C = "[" + re.escape(A) + "]"
MOTIFS = {
    "secours": re.compile(r"(?<![A-Za-z0-9-])" + C + "{5}-" + C + r"{5}(?![A-Za-z0-9-])"),
    "inscription": re.compile(r"(?<![A-Za-z0-9-])" + C + "{4}-" + C + "{4}-" + C + r"{4}(?![A-Za-z0-9-])"),
    "cle-base64": re.compile(r"(?<![A-Za-z0-9+/])[A-Za-z0-9+/]{43}=(?![A-Za-z0-9+/=])"),
    # sans point entre le mot et les chiffres : « …-apres-code.txt   102347 o » (un NOM DE FICHIER et sa TAILLE, dans une sortie d'audit) était lu comme un code — vu au contrôle de fin de lot, D298
    "totp-nomme": re.compile(r"(?i)(code|totp|otp|saisie)[^0-9\n.]{0,12}(?<![0-9])[0-9]{6}(?![0-9])"),
    # borné aux citations d'une ASSERTION : sans cette borne, 2 404 « codes » dans le journal e2e — des compteurs `x-ratelimit-remaining`, des prix, une `content-length` (vu, D295 : un compte
    # invraisemblablement haut se confronte à la sortie brute avant d'être cru).
    "totp-cite": re.compile(r"(?i)(?:expected|to be|tobe\(|equal\(?|received:|expected:)\s*\[?\s*['\"](?:[0-9]{8}|[0-9]{6})(?=['\"])"),  # huit chiffres : les vecteurs de la RFC 6238
}


def gabarit(m):
    """Le GABARIT écrit dans un titre de test (« XXXXX-XXXXX ») n'est pas un code."""
    return set(m.group(0)) <= {"X", "-"}


def compter(texte):
    return {k: sum(1 for m in r.finditer(texte) if not gabarit(m)) for k, r in MOTIFS.items()}


# calibration : bras positifs (chaque motif présent une fois) et bras négatif (formes voisines qui ne sont PAS un code, gabarits compris)
pos = "x " + "AB3CD" + "-" + "EF4GH" + " y " + "JK5M" + "-" + "NP6Q" + "-" + "RS7T" + " z " + ("Q" * 43) + "=" + " code: " + "48" + "3921" + " expected '" + "71" + "5523" + "'"
neg = "ab3cd-ef4gh 0O1I-L0O1-I0O1 " + ("Q" * 42) + "= " + "durée 123456 ms 2026-12-06T22:47:48 " + '"x-ratelimit-remaining":"' + "999" + '999" ' + "suite-apres-code.txt   " + "102" + "347 o " + "X" * 5 + "-" + "X" * 5 + " " + "XXXX-XXXX-XXXX"
cp, cn = compter(pos), compter(neg)
manques = [k for k in MOTIFS if cp[k] != 1] + [k for k in MOTIFS if cn[k] != 0]
# un bras de plus : le code à HUIT chiffres cité par une assertion, et sa forme voisine (neuf chiffres) qui n'en est pas un
huit = compter("to be '" + "1234" + "5678" + "'")["totp-cite"]
neuf = compter("to be '" + "1234" + "56789" + "'")["totp-cite"]
print(f"calibration (huit chiffres) : {huit} (attendu 1) · neuf chiffres : {neuf} (attendu 0)")
if huit != 1 or neuf != 0:
    manques.append("totp-cite-huit")
print(f"calibration : bras positif {cp} (attendu 1 chacun) · bras négatif {cn} (attendu 0 chacun) · {len(manques)} manqué(s) (attendu 0)")
if manques:
    sys.exit(f"✗ CALIBRATION MANQUÉE : {manques}")

trouve = 0
for f in sys.argv[1:]:
    t = io.open(f, encoding="utf-8", errors="replace").read()
    c = compter(t)
    n = sum(c.values())
    trouve += n
    print(f"{'⛔' if n else '✓'} {t.count(chr(10))} lignes · {c} · {f}")
print(f"TOTAL : {trouve} occurrence(s) sur {len(sys.argv) - 1} fichier(s) (attendu 0)")
sys.exit(1 if trouve else 0)
