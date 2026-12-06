"""D371 — CONTRÔLE DE FIN DE LOT (D288, D328 ; `--first-parent`), pour un lot DOCUMENTAIRE, en lecture seule, depuis la RACINE. Imprime ce qu'il a examiné à côté de chaque verdict (D290) et se calibre sur deux bras.
Conditions : [1] le premier commit est la table SEULE ; [2] tout fichier modifié ou ajouté est déclaré par la table (chemins COMPLETS) ; [3] la lecture adverse est versée AVANT chacun des trois `.md` d'autorité, et la PREMIÈRE
écriture d'autorité ne porte que `ZWADJ_CONTINUITE.md` ; [4] AUCUN fichier de code : le diff ne contient que `docs/preuves/D371/` et les trois `.md` d'autorité (calibré sur deux bras) ; [5] aucune extension de la table (attendu 0)
et la table n'a jamais été modifiée après son premier commit ; [6] arbre propre ; [7] `.gitattributes` intact ; [8] aucune fusion parmi les commits du lot ; [9] aucun test ni spec e2e touché ; [10] la copie de la table dans
`ZWADJ_CONTINUITE.md` est IDENTIQUE à la table ; [11] le registre : D371 une seule fois, et c'est le dernier numéro. Adapté de docs/preuves/D370/outils/controle-fin-de-lot.py (lot de CODE) : les conditions de code (rouges, harnais, tests existants)
sont sans objet ici et RETIRÉES — pièce (D291).
Usage, depuis la RACINE : python -I -X utf8 docs/preuves/D371/outils/controle-fin-de-lot.py"""
import re
import subprocess
import sys

sys.stdout.reconfigure(encoding="utf-8")
DEPART = "f37204b68a85dc61b74552b4dadf6f0b5f626caf"
TABLE = "docs/preuves/D371/table-ouverture.md"
AUTORITE = ("ZWADJ_CONTINUITE.md", "ZWADJ_BACKLOG.md", "AGENTS.md")


def git(*a):
    return subprocess.run(["git", *a], capture_output=True, text=True, encoding="utf-8").stdout


commits = git("log", "--first-parent", "--reverse", "--format=%h", f"{DEPART}..HEAD").split()
fichiers_de = {c: [f for f in git("show", "--name-only", "--format=", c).split("\n") if f] for c in commits}
rang = {c: i + 1 for i, c in enumerate(commits)}
fusions = [c for c in commits if len(git("rev-list", "--parents", "-n", "1", c).split()) > 2]
print(f"D371 — contrôle de fin de lot. SHA de départ {DEPART[:7]} ; HEAD examiné {git('rev-parse', '--short', 'HEAD').strip()}.")
print(f"commits du lot (--first-parent, ordre chronologique) : {len(commits)} ; fusions parmi eux : {len(fusions)}")
ok = True

premier = commits[0]
c1 = fichiers_de[premier] == [TABLE]
ok &= c1
print(f"[1] premier commit {premier} : fichiers {fichiers_de[premier]} -> {'✓' if c1 else '✗'} (attendu : table-ouverture.md seul)")

table = open(TABLE, encoding="utf-8").read().replace("\r\n", "\n")


def chemins(texte):
    return {l.strip() for b in re.findall(r"```\n(.*?)```", texte, re.S) for l in b.split("\n") if l.strip() and not l.strip().endswith("/")}


declares = chemins(table)
diff = [f for f in git("diff", "--name-only", f"{DEPART}..HEAD").split("\n") if f]
non_declares = [f for f in diff if f not in declares]
c2 = not non_declares
ok &= c2
print(f"[2] fichiers modifiés ou ajoutés depuis le départ : {len(diff)} ; chemins complets déclarés par la table : {len(declares)} ; NON déclarés : {len(non_declares)} (attendu 0) {non_declares}")
invente, reel = "docs/preuves/D371/invente.md", "docs/preuves/D371/cadrage.md"
print(f"    calibration, bras négatif : un chemin inventé « {invente} » déclaré ? {invente in declares} (attendu False) ; bras positif : « {reel} » déclaré ? {reel in declares} (attendu True)")
ok &= invente not in declares and reel in declares
absents = sorted(d for d in declares if d not in diff)
print(f"[2 bis] déclarés et ABSENTS du diff : {len(absents)} (à lire : conditionnels non réalisés, ou la pièce de ce contrôle)")
for a in absents:
    print(f"      · {a}")


def premier_commit(fichier):
    return next((c for c in commits if fichier in fichiers_de[c]), None)


la = premier_commit("docs/preuves/D371/lecture-adverse/lecture-adverse.md")
cad = premier_commit("docs/preuves/D371/cadrage.md")
autorite = {f: premier_commit(f) for f in AUTORITE}
premiere_autorite = min((rang[c] for c in autorite.values() if c), default=0)
arbitrage_seul = fichiers_de[autorite["ZWADJ_CONTINUITE.md"]] == ["ZWADJ_CONTINUITE.md"] and rang[autorite["ZWADJ_CONTINUITE.md"]] == premiere_autorite
c3 = la is not None and cad is not None and rang[cad] <= rang[la] and all(c and rang[la] < rang[c] for c in autorite.values()) and arbitrage_seul
ok &= c3
print(f"[3] cadrage versé au commit {cad} (rang {rang.get(cad)}), lecture adverse au commit {la} (rang {rang.get(la)}) ; premiers commits des trois .md d'autorité : {list(autorite.values())} (rangs {[rang.get(c) for c in autorite.values()]}) ; la PREMIÈRE écriture d'autorité ({autorite['ZWADJ_CONTINUITE.md']}) ne porte que ZWADJ_CONTINUITE.md : {arbitrage_seul} -> {'✓' if c3 else '✗'}")


def permis(f):
    return f.startswith("docs/preuves/D371/") or f in AUTORITE


assert permis("docs/preuves/D371/cadrage.md") and permis("AGENTS.md") and not permis("apps/api/src/auth/roles.guard.ts") and not permis("docs/preuves/D370/x.md") and not permis("neutralisation/neutralize-r72.py"), "calibration du périmètre manquée"
hors = [f for f in diff if not permis(f)]
c4 = not hors
ok &= c4
print(f"[4] PÉRIMÈTRE (rien hors docs/preuves/D371/ et des trois .md d'autorité) : {len(diff)} fichiers examinés, {len(hors)} hors périmètre (attendu 0) {hors} ; calibration 2 bras ✓")

modifs_table = [c for c in commits if TABLE in fichiers_de[c]]
ext = len(re.findall(r"\*\*Extension \d+\*\*", table))
c5 = modifs_table == [premier] and ext == 0
ok &= c5
print(f"[5] extensions de la table : {ext} (attendu 0) ; commits qui touchent la table : {modifs_table} (attendu le seul {premier}) -> {'✓' if c5 else '✗'}")

statut = [l for l in git("status", "--short").split("\n") if l]
ok &= not statut
print(f"[6] git status --short : {len(statut)} ligne(s) (attendu 0) {statut}")

ga = ".gitattributes" in diff
ok &= not ga
print(f"[7] .gitattributes touché par le lot : {ga} (attendu False)")

ok &= not fusions
print(f"[8] fusions parmi les commits du lot : {len(fusions)} (attendu 0) {fusions}")

tests = [f for f in diff if ".test." in f or ".spec." in f or "-spec." in f or f.startswith("e2e/")]
ok &= not tests
print(f"[9] tests et specs e2e touchés : {len(tests)} (attendu 0) {tests}")

cont = open("ZWADJ_CONTINUITE.md", encoding="utf-8").read().replace("\r\n", "\n")
m = re.search(r"~~~~markdown\n(# D371 — rang 73 — table d'ouverture.*?)\n~~~~\n", cont, re.S)
copie = m.group(1) if m else None
c10 = copie is not None and copie.rstrip("\n") == table.rstrip("\n")
ok &= c10
print(f"[10] la copie de la table dans ZWADJ_CONTINUITE.md : trouvée {copie is not None}, {len(copie or '')} caractères, table {len(table.rstrip(chr(10)))} ; identique : {c10} -> {'✓' if c10 else '✗'}")

numeros = re.findall(r"^\| (D\d+) \|", cont, re.M)
c11 = numeros.count("D371") == 1 and numeros[-1] == "D371"
ok &= c11
print(f"[11] le registre : {len(numeros)} lignes examinées ; D371 : {numeros.count('D371')} fois (attendu 1) ; dernière ligne : {numeros[-1]} (attendu D371) -> {'✓' if c11 else '✗'}")

print("VERDICT : " + ("✓ toutes les conditions tenues" if ok else "✗ au moins une condition manque"))
