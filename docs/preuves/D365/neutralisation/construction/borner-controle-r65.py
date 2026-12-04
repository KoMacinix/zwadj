#!/usr/bin/env python3
"""D365 — BORNE le contrôle R-1 de `neutralisation/neutralize-r65.py` à la plage CLOSE du rang 65 (`28dc35d..7cb68e6`) au lieu de « `28dc35d` contre l'arbre d'aujourd'hui », qui accuse le rang 65 de tout ce qu'un lot
ultérieur modifie légitimement (extension 4 de la table). Chaque remplacement COMPTE ses occurrences avant (attendu exact) ; un compte inattendu arrête tout avant l'écriture. Le fichier est en CRLF.
Usage, depuis la RACINE : python3 borner-controle-r65.py   — PIÈCE (D291)."""
import sys

for flux in (sys.stdout, sys.stderr):
    flux.reconfigure(encoding="utf-8", errors="replace")

CIBLE = "neutralisation/neutralize-r65.py"
brut = open(CIBLE, "rb").read()
assert brut.count(b"\r\n") == brut.count(b"\n"), "le fichier n'est pas en CRLF pur"
texte = brut.decode("utf-8").replace("\r\n", "\n")


def remplacer(avant: str, apres: str, libelle: str) -> None:
    global texte
    n = texte.count(avant)
    print(f"  {libelle} : {n} occurrence(s) (attendu 1)")
    if n != 1:
        raise SystemExit(f"✗ ARRÊT : « {libelle} »")
    texte = texte.replace(avant, apres)


remplacer(
    'SHA_DEPART = "28dc35dc0671e4de187dfdd981b52636907d3f03"\n',
    'SHA_DEPART = "28dc35dc0671e4de187dfdd981b52636907d3f03"\n'
    "# ⛔ D365 (rang 67) : le contrôle porte sur la plage CLOSE du rang 65, jamais sur l'arbre d'aujourd'hui — un lot ultérieur a le droit de modifier `apps/api`. Les mutations, elles, se jouent contre le code courant.\n"
    'SHA_FIN = "7cb68e6b1ee1a6801b7ef345de7cf6cbd9c62d70"\n',
    "la borne de fin",
)
remplacer(
    '    """Compare l\'arbre d\'AUJOURD\'HUI à `28dc35d` (`git diff --name-only`, plus les fichiers non suivis) : aucun chemin du périmètre interdit.',
    '    """Compare la plage CLOSE du rang 65, `28dc35d..7cb68e6` (`git diff --name-only`) : aucun chemin du périmètre interdit.',
    "la description du contrôle",
)
remplacer(
    '    r = subprocess.run(["git", "diff", "--name-only", SHA_DEPART], capture_output=True, text=True, encoding="utf-8", errors="replace")\n'
    '    n = subprocess.run(["git", "ls-files", "--others", "--exclude-standard"], capture_output=True, text=True, encoding="utf-8", errors="replace")\n'
    "    if r.returncode != 0 or n.returncode != 0:\n"
    "        print(f\"  contrôle R-1 ✗ `git` a échoué : {(r.stderr or n.stderr).strip()[:200]}\")\n"
    "        return False\n"
    '    fichiers = sorted({l.strip() for l in (r.stdout + "\\n" + n.stdout).splitlines() if l.strip()})\n',
    '    r = subprocess.run(["git", "diff", "--name-only", SHA_DEPART, SHA_FIN], capture_output=True, text=True, encoding="utf-8", errors="replace")\n'
    "    if r.returncode != 0:\n"
    "        print(f\"  contrôle R-1 ✗ `git` a échoué : {r.stderr.strip()[:200]}\")\n"
    "        return False\n"
    '    fichiers = sorted({l.strip() for l in r.stdout.splitlines() if l.strip()})\n'
    "    if not fichiers:\n"
    '        print("  contrôle R-1 ✗ plage vide : 0 fichier examiné — un contrôle qui ne parcourt rien ne dit rien")\n'
    "        return False\n",
    "la comparaison",
)
remplacer(
    "fichier(s) modifié(s) ou nouveau(x) depuis `{SHA_DEPART[:7]}` examiné(s)",
    "fichier(s) du rang 65 (`{SHA_DEPART[:7]}..{SHA_FIN[:7]}`) examiné(s)",
    "le compte rendu",
)
remplacer(
    "ni la table des accès, depuis `28dc35d`) :\")",
    "ni la table des accès, dans la plage `28dc35d..7cb68e6` du rang 65) :\")",
    "l'annonce du contrôle",
)
open(CIBLE, "wb").write(texte.replace("\n", "\r\n").encode("utf-8"))
b = open(CIBLE, "rb").read()
print(f"écrit : {CIBLE} — {len(b)} octets · CRLF {b.count(bytes([13, 10]))} · LF nus {b.count(bytes([10])) - b.count(bytes([13, 10]))} · SHA_FIN présent {b.count(b'SHA_FIN')} (attendu 3)")
