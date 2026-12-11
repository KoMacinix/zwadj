#!/usr/bin/env python
"""CALIBRATION de `neutralisation/lancer-campagnes.py` (rang 84, D382). INSTRUMENT de test, PAS une campagne
(son nom ne suit pas `neutralize-*.py` : `lancer-campagnes.py` ne le prend donc pas pour une campagne, D272).

Pourquoi il existe : l'outil de désignation décide QUELLES campagnes se jouent à la fin d'un lot. Un tri qui rate
est pire qu'un tri absent (D269) ; depuis quatre lots chaque session a refait ce tri à la main (S-448, S-501,
S-515, S-526, S-541). Cet instrument le mesure sur un dépôt git JETABLE, construit à chaque lancement : il ne dépend
ni de l'historique du dépôt (un clone superficiel le casserait) ni d'aucun fichier du dépôt.
Instruments concurrents écartés : une plage « connue » du vrai dépôt (périmée par une réécriture d'historique,
absente d'un clone superficiel) ; un test unitaire des fonctions internes (il figerait des NOMS de fonctions : le
contrat mesuré est la sortie de la ligne de commande, la seule chose qu'une session lit).

Usage, depuis la racine du monorepo :
    python neutralisation/calibrer-lancer-campagnes.py                       # mesure l'outil du dépôt
    python neutralisation/calibrer-lancer-campagnes.py <chemin d'un outil>   # mesure une AUTRE version (copie mutée, ancien outil)
Sortie : 0 = tous les bras tenus ; 1 = au moins un bras manqué (chaque bras imprime son MESURÉ et son ATTENDU, D290) ;
2 = la calibration elle-même n'a pas pu se monter (abandon, rien n'a été jugé).
Chaque bras ci-dessous est imprimé avec le nombre d'éléments qu'il a examinés ; un bras qui n'examine rien est un
abandon, jamais un succès (D290).
"""
import os
import re
import shutil
import stat
import subprocess
import sys
import tempfile

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    sys.stderr.reconfigure(encoding="utf-8", errors="replace")

OUTIL = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join("neutralisation", "lancer-campagnes.py"))
if not os.path.isfile(OUTIL):
    print(f"✗ outil introuvable : {OUTIL}")
    sys.exit(2)

DEPOT = tempfile.mkdtemp(prefix="d382-calib-depot-")


def git(*args, check=True):
    r = subprocess.run(["git", "-c", "user.email=calibration@example.invalid", "-c", "user.name=calibration",
                        "-c", "commit.gpgsign=false", "-c", "core.autocrlf=false", *args],
                       cwd=DEPOT, capture_output=True, text=True, encoding="utf-8")
    if check and r.returncode != 0:
        print(f"✗ calibration impossible : git {' '.join(args)} → {r.stderr.strip()}")
        sys.exit(2)
    return r.stdout.strip()


def ecrire(chemin, contenu):
    p = os.path.join(DEPOT, chemin)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, "w", encoding="utf-8", newline="\n") as f:
        f.write(contenu)


def valider(message, *chemins_et_contenus):
    for chemin, contenu in chemins_et_contenus:
        ecrire(chemin, contenu)
    git("add", "-A")
    git("commit", "-q", "-m", message)
    return git("rev-parse", "HEAD")


def lancer(*args):
    """Lance l'outil mesuré dans le dépôt jetable ; rend (code, sortie, désignées, examinés)."""
    r = subprocess.run([sys.executable, OUTIL, *args], cwd=DEPOT, capture_output=True, text=True,
                       encoding="utf-8", errors="replace")
    sortie = (r.stdout or "") + (r.stderr or "")
    designees = sorted(set(re.findall(r"·\s+(neutralize-[\w-]+\.py)\s+\(\d+ fichier", sortie)))
    m = re.search(r"(\d+) fichier\(s\) examiné\(s\)", sortie)
    return r.returncode, sortie, designees, (int(m.group(1)) if m else None)


BRAS = []


def bras(nom, args, attendu, examines=None, code=0, contient=(), absent=()):
    c, sortie, des, ex = lancer(*args)
    ok = (des == sorted(attendu)) and c == code and (examines is None or ex == examines)
    ok = ok and all(t in sortie for t in contient) and all(t not in sortie for t in absent)
    BRAS.append(ok)
    marque = "✓" if ok else "✗"
    print(f"  {marque} {nom}")
    print(f"      mesuré  : sortie {c} · désignées {des} · fichiers examinés {ex}")
    print(f"      attendu : sortie {code} · désignées {sorted(attendu)} · fichiers examinés {examines if examines is not None else 'non exigé'}"
          + (f" · contient {list(contient)}" if contient else "") + (f" · absent {list(absent)}" if absent else ""))
    if not ok:
        print("      sortie brute :")
        for l in sortie.splitlines()[:14]:
            print("        | " + l)


def main():
    print(f"calibration de : {OUTIL}")
    print(f"dépôt jetable  : {DEPOT}")
    git("init", "-q", "-b", "main")
    ecrire("pnpm-workspace.yaml", "packages:\n  - apps/*\n")
    # Cinq campagnes factices, chacune lit un fichier d'un GENRE que l'ancien outil ne voyait pas, plus un leurre.
    camp = lambda lignes: "\n".join(lignes) + "\n"
    c0 = valider(
        "base",
        ("neutralisation/neutralize-a.py", camp(['CIBLE = "apps/api/src/a.ts"'])),                       # genre : chemin depuis la racine (vu avant)
        ("neutralisation/neutralize-b.py", camp(['OUTIL = "neutralisation/outil.py"'])),                  # genre : un .py
        ("neutralisation/neutralize-c.py", camp(['SPEC = "specs/c.e2e.ts"'])),                            # genre : une spec relative à e2e/
        ("neutralisation/neutralize-d.py", camp(['TEST = "src/dir/d.test.tsx"'])),                        # genre : un test relatif à une application
        ("neutralisation/neutralize-e.py", camp(["# aucune chaîne qui désigne un fichier"])),             # genre : aucun fichier hors de lui-même
        ("neutralisation/neutralize-f.py", camp(['LEURRE = "apps/pro/src/b.ts"'])),                       # leurre : jamais touché par une plage
        # D383 (rang 85) : le SECOND NIVEAU. g cite une MESURE (un test) ; h cite une CIBLE (un fichier qui n'est pas un test).
        ("neutralisation/neutralize-g.py", camp(['TEST = "src/dir/g.test.tsx"'])),
        ("neutralisation/neutralize-h.py", camp(['CIBLE = "apps/pro/src/lib/h-cible.ts"'])),
        ("apps/pro/src/dir/g.test.tsx", 'const A = "lib/commun.ts";\nconst B = "racine.json";\nconst C = "lib/g-dep.ts";\n'),   # une mesure : cite commun, un nom nu (de la racine), g-dep
        ("apps/pro/src/lib/h-cible.ts", 'const A = "lib/commun.ts";\nconst B = "lib/h-dep.ts";\n'),                       # PAS une mesure : cite commun, h-dep
        ("apps/pro/src/lib/commun.ts", "export const commun = 0;\n"),
        ("apps/pro/src/lib/h-dep.ts", "export const hDep = 0;\n"),
        ("apps/pro/src/lib/g-dep.ts", 'const A = "lib/g-deep.ts";\n'),                                                  # cité par la mesure ; cite lui-même g-deep (3e niveau)
        ("apps/pro/src/lib/g-deep.ts", "export const gDeep = 0;\n"),
        ("racine.json", "{}\n"),                                                                                      # un fichier de la RACINE cité par un nom nu (comme package.json)
        ("apps/api/src/a.ts", "export const a = 0;\n"),
        ("neutralisation/outil.py", "x = 0\n"),
        ("e2e/specs/c.e2e.ts", "export const c = 0;\n"),
        ("apps/pro/src/dir/d.test.tsx", "export const d = 0;\n"),
        ("apps/pro/src/b.ts", "export const b = 0;\n"),
        ("docs/notes.md", "notes\n"),
    )
    p1 = valider("docs seulement", ("docs/notes.md", "notes 2\n"))
    p2 = valider("a", ("apps/api/src/a.ts", "export const a = 1;\n"))
    p3 = valider("outil.py", ("neutralisation/outil.py", "x = 1\n"))
    p4 = valider("spec c", ("e2e/specs/c.e2e.ts", "export const c = 1;\n"))
    p5 = valider("test d", ("apps/pro/src/dir/d.test.tsx", "export const d = 1;\n"))
    p6 = valider("script e", ("neutralisation/neutralize-e.py", camp(["# aucune chaîne qui désigne un fichier", "# modifié"])))
    p7 = valider("a puis retour", ("apps/api/src/a.ts", "export const a = 2;\n"))
    p8 = valider("a revenu", ("apps/api/src/a.ts", "export const a = 1;\n"))
    q1 = valider("commun", ("apps/pro/src/lib/commun.ts", "export const commun = 1;\n"))
    q2 = valider("h-dep", ("apps/pro/src/lib/h-dep.ts", "export const hDep = 1;\n"))
    q3 = valider("g-deep", ("apps/pro/src/lib/g-deep.ts", "export const gDeep = 1;\n"))
    q4 = valider("racine", ("racine.json", '{"v": 1}\n'))
    q5 = valider("g-dep", ("apps/pro/src/lib/g-dep.ts", 'const A = "lib/g-deep.ts"; // modifié\n'))

    print("\nBras de la PLAGE (l'arbre est propre : sans l'option l'outil ne voit rien) :")
    bras("référence : sans option, arbre propre → 0 campagne (comportement d'avant, inchangé)", ["--liste"], [])
    bras("plage connue SANS campagne touchée : un commit de docs → 0", ["--plage", f"{c0}..{p1}", "--liste"], [], examines=1)
    bras("plage connue AVEC une campagne : un chemin depuis la racine → a", ["--plage", f"{p1}..{p2}", "--liste"], ["neutralize-a.py"], examines=1)
    bras("un fichier .py cité par une campagne → b", ["--plage", f"{p2}..{p3}", "--liste"], ["neutralize-b.py"], examines=1)
    bras("une spec relative à e2e/ (`specs/…`) → c", ["--plage", f"{p3}..{p4}", "--liste"], ["neutralize-c.py"], examines=1)
    bras("un test relatif à une application (`src/dir/d.test.tsx`) → d", ["--plage", f"{p4}..{p5}", "--liste"], ["neutralize-d.py"], examines=1)
    bras("le script de la campagne elle-même, quand il change → e", ["--plage", f"{p5}..{p6}", "--liste"], ["neutralize-e.py"], examines=1)
    bras("plusieurs commits dans une plage → l'union (a, b, c, d)", ["--plage", f"{p1}..{p5}", "--liste"],
         ["neutralize-a.py", "neutralize-b.py", "neutralize-c.py", "neutralize-d.py"], examines=4)
    bras("un fichier modifié puis rétabli dans la plage : le diff des deux bouts → 0 (limite écrite : lecture adverse LA-5)",
         ["--plage", f"{p6}..{p8}", "--liste"], [], examines=0)
    bras("le leurre (f) n'est jamais désigné par une plage qui ne touche pas son fichier", ["--plage", f"{c0}..{p8}", "--liste"],
         ["neutralize-a.py", "neutralize-b.py", "neutralize-c.py", "neutralize-d.py", "neutralize-e.py"], absent=["neutralize-f.py  ("])

    print("\nBras de l'EN-TÊTE (D290 : un compteur rend ce qu'il a parcouru) :")
    bras("l'en-tête imprime la plage lue ET le nombre de fichiers examinés", ["--plage", f"{p1}..{p2}", "--liste"], ["neutralize-a.py"],
         examines=1, contient=[f"{p1}..{p2}", "plage lue"])
    bras("plage vide : 0 fichier examiné, dit comme tel (jamais un silence)", ["--plage", f"{p2}..{p2}", "--liste"], [],
         examines=0, contient=["0 fichier(s) examiné(s)"])

    print("\nBras du REFUS (une plage invalide ne rend pas « 0 campagne ») :")
    bras("référence inconnue → sortie 2", ["--plage", "inconnue..HEAD", "--liste"], [], code=2, contient=["plage"])
    bras("trois points `A...B` refusé → sortie 2", ["--plage", f"{p1}...{p2}", "--liste"], [], code=2, contient=["plage"])
    bras("sans `..` → sortie 2", ["--plage", p2, "--liste"], [], code=2, contient=["plage"])
    bras("borne vide `A..` → sortie 2", ["--plage", f"{p2}..", "--liste"], [], code=2, contient=["plage"])

    print("\nBras du SECOND NIVEAU (D383 : ce que citent les MESURES d'une campagne, un niveau, chaînes avec « / ») :")
    bras("un fichier cité par une MESURE désigne la campagne (le même fichier est cité par la cible de h : h non désignée) → g",
         ["--plage", f"{p8}..{q1}", "--liste"], ["neutralize-g.py"], examines=1,
         contient=["cité par apps/pro/src/dir/g.test.tsx"], absent=["neutralize-h.py  ("])
    bras("un fichier cité SEULEMENT par un fichier qui n'est pas une mesure ne désigne pas la campagne (h) → 0",
         ["--plage", f"{q1}..{q2}", "--liste"], [], examines=1)
    bras("un seul niveau : ce que cite un fichier cité par une mesure ne désigne pas → 0", ["--plage", f"{q2}..{q3}", "--liste"], [], examines=1)
    bras("un nom nu (sans « / ») cité par une mesure n'est pas lu au second niveau, même s'il existe à la racine (`package.json` désignerait tout) → 0",
         ["--plage", f"{q3}..{q4}", "--liste"], [], examines=1)
    bras("un AUTRE fichier cité par la même mesure (g-dep.ts) désigne aussi la campagne → g",
         ["--plage", f"{q4}..{q5}", "--liste"], ["neutralize-g.py"], examines=1, contient=["cité par apps/pro/src/dir/g.test.tsx"])

    print("\nBras de l'ARBRE MODIFIÉ (le comportement sans option) :")
    ecrire("apps/pro/src/b.ts", "export const b = 9;\n")
    bras("sans option, un fichier modifié non commité → f (comportement d'avant : arbre depuis HEAD)", ["--liste"], ["neutralize-f.py"], examines=1)
    bras("avec une plage ET un arbre modifié : l'union → a, f", ["--plage", f"{p1}..{p2}", "--liste"], ["neutralize-a.py", "neutralize-f.py"], examines=2)

    print("\nBras de la campagne qui ne lit rien (jamais ignorée en silence) :")
    bras("la campagne e ne lit aucun fichier hors d'elle-même : signalée", ["--liste"], ["neutralize-f.py"],
         contient=["neutralize-e.py", "AUCUN fichier"])

    n_ok = sum(BRAS)
    print(f"\nCALIBRATION : {n_ok} bras tenus sur {len(BRAS)} examinés (attendu : {len(BRAS)} sur {len(BRAS)}), {len(BRAS) - n_ok} manqué(s)")
    return 0 if n_ok == len(BRAS) and BRAS else 1


def _supprimer(fonction, chemin, _):
    os.chmod(chemin, stat.S_IWRITE)
    fonction(chemin)


if __name__ == "__main__":
    try:
        code = main()
    finally:
        shutil.rmtree(DEPOT, onerror=_supprimer)
    sys.exit(code)
