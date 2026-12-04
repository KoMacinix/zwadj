#!/usr/bin/env python3
"""D366 (rang 68, R-6) — BORNE le contrôle de périmètre de six harnais (`neutralize-r61.py`, `r62`, `r63`, `r64`, `r66`, `r67`) à la PLAGE CLOSE de leur lot, du départ à sa clôture, sur la forme écrite pour `r65`
(S-368, `docs/preuves/D365/neutralisation/construction/borner-controle-r65.py`) : au lieu de « le départ contre l'arbre d'AUJOURD'HUI », qui accuse le lot de tout ce qu'un lot ultérieur modifie légitimement et
arrête sa campagne avant toute mesure ; et un refus si la plage est vide. Les mutations, elles, se jouent contre le code courant. Aucune cible, aucun titre, aucun bras de calibration n'est touché.

Chaque remplacement COMPTE ses occurrences avant (attendu exact) ; un compte inattendu arrête tout AVANT la moindre écriture (les six fichiers sont d'abord tous préparés en mémoire). Les fichiers sont en CRLF.
Usage, depuis la RACINE : python3 docs/preuves/D366/outillage/borner-controles.py   — PIÈCE (D291)."""
import hashlib
import subprocess
import sys

for flux in (sys.stdout, sys.stderr):
    flux.reconfigure(encoding="utf-8", errors="replace")

# (harnais, rang, décision, départ, clôture, étiquette du contrôle, fin de la phrase d'en-tête à remplacer, fin de la phrase d'annonce)
LOTS = [
    ("r61", 61, "D359", "2441c316d446256f27331c85e445e8e22a8385ca", "56f9f2ef8438e06c24e808aeb10e36a147626f70", "R-2"),
    ("r62", 62, "D360", "56f9f2ef8438e06c24e808aeb10e36a147626f70", "588dfeb5f873af720f79a6c4d506b3bc9c0a3ff5", "R-2"),
    ("r63", 63, "D361", "588dfeb5f873af720f79a6c4d506b3bc9c0a3ff5", "1f55363141a641daa9ee4bda08974c008d2492e1", "R-2"),
    ("r64", 64, "D362", "1f55363141a641daa9ee4bda08974c008d2492e1", "28dc35dc0671e4de187dfdd981b52636907d3f03", "R-2"),
    ("r66", 66, "D364", "7cb68e6b1ee1a6801b7ef345de7cf6cbd9c62d70", "1c8b190aba7368063ce5c3cbac133ed4adbb5b7e", "R-1"),
    ("r67", 67, "D365", "1c8b190aba7368063ce5c3cbac133ed4adbb5b7e", "28dfc0eb39496be0a4d06c71b22f5a92b5e6786f", "R-1"),
]


def git(*args: str) -> str:
    r = subprocess.run(["git", *args], capture_output=True, text=True, encoding="utf-8", errors="replace")
    if r.returncode != 0:
        raise SystemExit(f"✗ ARRÊT : git {' '.join(args)} : {r.stderr.strip()[:200]}")
    return r.stdout


preparees: list[tuple[str, bytes, bytes]] = []
for nom, rang, decision, depart, fin, etiquette in LOTS:
    chemin = f"neutralisation/neutralize-{nom}.py"
    brut = open(chemin, "rb").read()
    if brut.count(b"\r\n") != brut.count(b"\n"):
        raise SystemExit(f"✗ ARRÊT : {chemin} n'est pas en CRLF pur")
    texte = brut.decode("utf-8").replace("\r\n", "\n")
    plage = f"{depart[:7]}..{fin[:7]}"
    # la plage doit exister, être un ancêtre → descendant, et n'être pas vide — vérifié ICI aussi, contre l'autorité (`git`)
    if git("merge-base", depart, fin).strip() != depart:
        raise SystemExit(f"✗ ARRÊT : {depart[:7]} n'est pas un ancêtre de {fin[:7]}")
    n_fichiers = len([l for l in git("diff", "--name-only", depart, fin).splitlines() if l.strip()])
    if n_fichiers == 0:
        raise SystemExit(f"✗ ARRÊT : plage {plage} vide")
    print(f"== {chemin} — rang {rang} ({decision}), plage {plage} : {n_fichiers} fichier(s)")

    def remplacer(avant: str, apres: str, libelle: str) -> None:
        global texte
        n = texte.count(avant)
        print(f"  {libelle} : {n} occurrence(s) (attendu 1)")
        if n != 1:
            raise SystemExit(f"✗ ARRÊT : {chemin} « {libelle} »")
        texte = texte.replace(avant, apres)

    remplacer(
        f'SHA_DEPART = "{depart}"\n',
        f'SHA_DEPART = "{depart}"\n'
        f"# ⛔ D366 (rang 68, R-6) : le contrôle porte sur la plage CLOSE du rang {rang}, jamais sur l'arbre d'aujourd'hui — un lot ultérieur a le droit de modifier ce que le rang {rang} s'interdisait. Les mutations, elles, se jouent contre le code courant.\n"
        f'SHA_FIN = "{fin}"\n',
        "la borne de fin",
    )
    remplacer(
        f"    \"\"\"Compare l'arbre d'AUJOURD'HUI à `{depart[:7]}` (`git diff --name-only`, plus les fichiers non suivis) : aucun chemin du périmètre interdit.",
        f"    \"\"\"Compare la plage CLOSE du rang {rang}, `{plage}` (`git diff --name-only`) : aucun chemin du périmètre interdit.",
        "la description du contrôle",
    )
    remplacer(
        '    r = subprocess.run(["git", "diff", "--name-only", SHA_DEPART], capture_output=True, text=True, encoding="utf-8", errors="replace")\n'
        '    n = subprocess.run(["git", "ls-files", "--others", "--exclude-standard"], capture_output=True, text=True, encoding="utf-8", errors="replace")\n'
        "    if r.returncode != 0 or n.returncode != 0:\n"
        f"        print(f\"  contrôle {etiquette} ✗ `git` a échoué : {{(r.stderr or n.stderr).strip()[:200]}}\")\n"
        "        return False\n"
        '    fichiers = sorted({l.strip() for l in (r.stdout + "\\n" + n.stdout).splitlines() if l.strip()})\n',
        '    r = subprocess.run(["git", "diff", "--name-only", SHA_DEPART, SHA_FIN], capture_output=True, text=True, encoding="utf-8", errors="replace")\n'
        "    if r.returncode != 0:\n"
        f"        print(f\"  contrôle {etiquette} ✗ `git` a échoué : {{r.stderr.strip()[:200]}}\")\n"
        "        return False\n"
        '    fichiers = sorted({l.strip() for l in r.stdout.splitlines() if l.strip()})\n'
        "    if not fichiers:\n"
        f'        print("  contrôle {etiquette} ✗ plage vide : 0 fichier examiné — un contrôle qui ne parcourt rien ne dit rien")\n'
        "        return False\n",
        "la comparaison",
    )
    remplacer(
        "fichier(s) modifié(s) ou nouveau(x) depuis `{SHA_DEPART[:7]}` examiné(s)",
        f"fichier(s) du rang {rang} (`{{SHA_DEPART[:7]}}..{{SHA_FIN[:7]}}`) examiné(s)",
        "le compte rendu",
    )
    # l'annonce imprimée avant le contrôle, et l'en-tête du fichier : « depuis `<départ>` » → la plage close
    annonce = [l for l in texte.split("\n") if l.startswith(f'    print("contrôle {etiquette} (') and f"depuis `{depart[:7]}`) :\")" in l]
    if len(annonce) != 1:
        raise SystemExit(f"✗ ARRÊT : {chemin} annonce : {len(annonce)} ligne(s) (attendu 1)")
    remplacer(annonce[0] + "\n", annonce[0].replace(f"depuis `{depart[:7]}`) :\")", f"dans la plage `{plage}` du rang {rang}) :\")") + "\n", "l'annonce du contrôle")
    entete = [l for l in texte.split("\n") if l.startswith("⛔ LE CONTRÔLE R-") and f"depuis `{depart[:7]}`" in l]
    if len(entete) != 1:
        raise SystemExit(f"✗ ARRÊT : {chemin} en-tête : {len(entete)} ligne(s) (attendu 1)")
    remplacer(entete[0] + "\n", entete[0].replace(f"depuis `{depart[:7]}`", f"dans la plage CLOSE `{plage}` du rang {rang} (D366, R-6)") + "\n", "l'en-tête")
    reste = texte.count(f"depuis `{depart[:7]}`")
    print(f"  « depuis `{depart[:7]}` » restant(s) : {reste} (relevé, non bloquant)")
    nouveau = texte.replace("\n", "\r\n").encode("utf-8")
    preparees.append((chemin, brut, nouveau))

for chemin, ancien, nouveau in preparees:
    open(chemin, "wb").write(nouveau)
    b = open(chemin, "rb").read()
    print(
        f"écrit : {chemin} — {len(ancien)} → {len(b)} octets · CRLF {b.count(bytes([13, 10]))} · LF nus {b.count(bytes([10])) - b.count(bytes([13, 10]))} · SHA_FIN présent {b.count(b'SHA_FIN')} (attendu 3)"
        f" · sha256 {hashlib.sha256(ancien).hexdigest()[:16]} → {hashlib.sha256(b).hexdigest()[:16]}"
    )
print(f"{len(preparees)} harnais écrit(s) sur {len(LOTS)} (attendu {len(LOTS)})")
