"""D360 — MASQUE LE NOM D'UTILISATEUR DU POSTE dans une sortie brute (consigne du rang 62, 1 c : « à partir de CE lot, il est masqué dans toute pièce NEUVE ; la pièce dit qu'elle est masquée et où ; l'empreinte du brut reste hors dépôt »).
Pourquoi : un journal de porte ou de campagne porte des chemins absolus (« C:, Users, <nom>, … » avec des antislashs, ou la forme Git Bash « /c/Users/<nom>/… ») ; le dépôt est PUBLIC. Les pièces DÉJÀ versées ne sont pas retouchées (D295) et l'historique n'est pas réécrit
(irréversible) : seul ce qui entre à partir de ce lot est masqué.
Le NOM n'est écrit NULLE PART dans cet outil : il est LU à l'exécution (`USERNAME`, sinon `getpass.getuser()`), si bien que l'outil versé ne le porte pas non plus.
Règle : toute occurrence du nom, insensible à la casse, qui n'est PAS collée à une lettre ou à un chiffre, devient `<utilisateur masqué>`. Un chemin Windows et sa forme Git Bash sont donc masqués par la MÊME règle.
Calibration, DEUX bras, rejouée à chaque lancement (elle ABANDONNE si un cas manque son verdict) : (positif) un texte fabriqué avec le nom lu, dans quatre formes (chemin Windows, chemin Git Bash, adresse, majuscules), est masqué ; (négatif) le même nom collé à une lettre
ou à un chiffre (nom+x, x+nom, nom+1) et un texte sans le nom ne le sont PAS. Sans ce second bras, un masque qui remplacerait tout passerait le premier.
Imprime : le nombre d'occurrences remplacées, le nombre de lignes parcourues (D290), et la PREUVE qu'il n'en reste aucune (relecture du résultat). Écrit en tête du fichier masqué une ligne qui dit ce qui a été fait, avec l'empreinte et la taille du BRUT (gardé hors dépôt).
Usage : python3 masquer-utilisateur.py <brut> <masqué> <libellé de la pièce>   — PIÈCE (D291), jamais promue en instrument."""
import getpass
import hashlib
import os
import re
import sys

for flux in (sys.stdout, sys.stderr):
    flux.reconfigure(encoding="utf-8", errors="replace")

MARQUE = "<utilisateur masqué>"
ANTISLASH = chr(92)


def nom_du_poste() -> str:
    nom = os.environ.get("USERNAME") or getpass.getuser()
    if not nom or len(nom) < 3:
        raise SystemExit("✗ ABANDON : le nom d'utilisateur lu est vide ou trop court pour être masqué sans mutiler le texte")
    return nom


def motif(nom: str) -> re.Pattern:
    return re.compile(r"(?<![A-Za-z0-9])" + re.escape(nom) + r"(?![A-Za-z0-9])", re.IGNORECASE)


def masquer(texte: str, nom: str):
    return motif(nom).subn(MARQUE, texte)


def calibrer(nom: str) -> None:
    windows = "C:" + ANTISLASH + "Users" + ANTISLASH + nom + ANTISLASH + "Desktop" + ANTISLASH + "x"
    majuscules = "C:" + ANTISLASH + "Users" + ANTISLASH + nom.upper() + ANTISLASH + "y"
    positifs = [windows, "/c/Users/" + nom + "/Desktop/x", nom + "@exemple.invalid", majuscules]
    for t in positifs:
        sortie, n = masquer(t, nom)
        if n != 1 or nom.lower() in sortie.lower():
            raise SystemExit(f"✗ ABANDON : le bras POSITIF a manqué un cas ({n} remplacement(s) attendu 1)")
    negatifs = [nom + "x", "x" + nom, nom + "1", "aucun nom ici", ""]
    for t in negatifs:
        sortie, n = masquer(t, nom)
        if n != 0 or sortie != t:
            raise SystemExit(f"✗ ABANDON : le bras NÉGATIF a masqué ce qu'il ne devait pas masquer ({n} remplacement(s) attendu 0)")
    print(f"calibration : {len(positifs)} cas positifs masqués (1 sur 1 chacun), {len(negatifs)} cas négatifs intacts (0 sur 0 chacun) — le nom lu n'est pas imprimé")


def main() -> int:
    if len(sys.argv) != 4:
        print(__doc__)
        return 2
    brut_chemin, masque_chemin, libelle = sys.argv[1:]
    nom = nom_du_poste()
    calibrer(nom)
    octets = open(brut_chemin, "rb").read()
    texte = octets.decode("utf-8", errors="replace")
    lignes = texte.count("\n") + 1
    sortie, n = masquer(texte, nom)
    reste = len(motif(nom).findall(sortie))
    entete = (
        f"# D360 — pièce « {libelle} » : le NOM D'UTILISATEUR du poste est masqué par `<utilisateur masqué>` (consigne du rang 62, 1 c) ; {n} occurrence(s) remplacée(s) sur {lignes} ligne(s) parcourue(s) ; "
        f"brut gardé HORS dépôt, {len(octets)} octets, sha256 {hashlib.sha256(octets).hexdigest()}.\n"
    )
    open(masque_chemin, "w", encoding="utf-8", newline="").write(entete + sortie)
    print(f"{libelle} : {n} occurrence(s) remplacée(s) · {lignes} ligne(s) parcourue(s) · il en reste {reste} (attendu 0)")
    return 0 if reste == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
