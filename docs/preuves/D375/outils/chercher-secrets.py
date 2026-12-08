#!/usr/bin/env python3
"""D375 — cherche, dans des fichiers qu'on s'apprête à VERSER, les FORMES du secret TOTP que `masquer-codes.py` (D372) ne connaît pas : le secret en Base32 compact (32 caractères de l'alphabet RFC 4648),
le secret en Base32 groupé (huit groupes de quatre séparés par une espace), et le lien `otpauth://`. Il N'IMPRIME JAMAIS ce qu'il a trouvé : seulement le NUMÉRO de la ligne et la forme (un écho serait
lui-même une fuite). Il imprime ce qu'il a PARCOURU à côté de son total et l'attendu (D290). Il se CALIBRE à chaque lancement sur deux bras fabriqués en mémoire — un bras POSITIF (les trois formes, assemblées
à l'exécution : aucune valeur réelle sur le disque) et un bras NÉGATIF (du texte ordinaire, dont des identifiants en majuscules et un titre de test) — et ABANDONNE si l'un manque son verdict (D286).
Usage, depuis la RACINE : python3 docs/preuves/D375/outils/chercher-secrets.py <fichier>...   — code de sortie 1 si une forme est trouvée. PIÈCE (D291), jamais promue en instrument."""
import os
import re
import sys

sys.stdout.reconfigure(encoding="utf-8")
assert os.path.isfile("pnpm-workspace.yaml"), "à lancer depuis la racine du monorepo"

COMPACT = re.compile(r"(?<![A-Z2-7])[A-Z2-7]{32}(?![A-Z2-7])")
GROUPE = re.compile(r"(?<![A-Z2-7])(?:[A-Z2-7]{4} ){7}[A-Z2-7]{4}(?![A-Z2-7])")
OTPAUTH = re.compile(r"otpauth://", re.I)
FORMES = [("secret compact", COMPACT), ("secret groupé", GROUPE), ("lien otpauth", OTPAUTH)]


def lire(texte: str) -> list[tuple[int, str]]:
    trouvees: list[tuple[int, str]] = []
    for numero, ligne in enumerate(texte.split("\n"), start=1):
        for nom, motif in FORMES:
            if motif.search(ligne):
                trouvees.append((numero, nom))
    return trouvees


def calibrer() -> None:
    alphabet = "".join(chr(c) for c in range(ord("A"), ord("Z") + 1)) + "234567"
    compact = alphabet[:32]
    groupe = " ".join(compact[i : i + 4] for i in range(0, 32, 4))
    lien = "otpa" + "uth://totp/Zwadj:x?secret=" + compact
    positif = f"avant\nsecret = {compact}\nautre {groupe} fin\n{lien}\n"
    negatif = "ADMIN_MFA_ENFORCEMENT_AVAILABLE = false\nMD-14c — le journal RÉEL\nTEST FILES  2 FAILED\nABCD EFGH IJKL\nhttps://example.dz/otp\n" + "A" * 31 + "\n"
    attendu_positif = [(2, "secret compact"), (3, "secret groupé"), (4, "secret compact"), (4, "lien otpauth")]
    p, n = lire(positif), lire(negatif)
    ok_p = sorted(p) == sorted(attendu_positif)
    ok_n = n == []
    print(f"  {'✓' if ok_p else '✗'} bras POSITIF : {len(p)} forme(s) lue(s) (attendu {len(attendu_positif)})")
    print(f"  {'✓' if ok_n else '✗'} bras NÉGATIF : {len(n)} forme(s) lue(s) (attendu 0)")
    if not (ok_p and ok_n):
        raise SystemExit("✗ ABANDON : la calibration manque son verdict")


print("calibration (deux bras, en mémoire) :")
calibrer()
fichiers = sys.argv[1:]
if not fichiers:
    raise SystemExit("✗ usage : chercher-secrets.py <fichier>...")
total = 0
lignes = 0
for chemin in fichiers:
    texte = open(chemin, encoding="utf-8", errors="replace").read()
    n = lire(texte)
    lignes += len(texte.split("\n"))
    total += len(n)
    for numero, nom in n:
        print(f"  ✗ {chemin} : ligne {numero} — {nom}")
print(f"{len(fichiers)} fichier(s), {lignes} ligne(s) parcourue(s) ; {total} forme(s) de secret trouvée(s) (attendu 0)")
sys.exit(1 if total else 0)
