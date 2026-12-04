"""D366 — CONTRÔLE DE FIN DE LOT (D288, D328, D334 item 5 ; `--first-parent`), en lecture seule, depuis la RACINE. Imprime ce qu'il a examiné à côté de chaque verdict (D290) et se calibre sur deux bras. Conditions : [1] le premier
commit = la table seule ; [2] tout fichier modifié ou ajouté est déclaré par la table (chemins COMPLETS, extensions comprises) ; [3] la lecture adverse avant le premier commit de chaque fichier d'autorité, et l'arbitrage de Ko
première écriture d'autorité ; [4] les pièces des rouges avant le premier commit de code ; [4 bis] chaque empreinte d'une pièce de rouge est celle du fichier au commit qui la verse ; [5] chaque extension commitée SEULE et avant
ses fichiers neufs ; [5 bis] les corrections de `r67` et `r68` suivent leur extension ; [6] arbre propre ; [7] R-4 : aucune ligne de `packages/types`, `packages/ui`, `apps/client`, `apps/pro`, `apps/api/prisma`, aucune migration,
et dans `packages/api-client` des commentaires seuls ; [8] `.gitattributes` intact ; [9] aucun test ni spec e2e EXISTANT modifié. Adapté de la source versée dans docs/preuves/D365/controle-fin-de-lot.txt."""
import hashlib
import re
import subprocess
import sys

sys.stdout.reconfigure(encoding="utf-8")
DEPART = "28dfc0eb39496be0a4d06c71b22f5a92b5e6786f"
TABLE = "docs/preuves/D366/table-ouverture.md"
NB_EXTENSIONS = 8


def git(*a):
    return subprocess.run(["git", *a], capture_output=True, text=True, encoding="utf-8").stdout


commits = git("log", "--first-parent", "--reverse", "--format=%h", f"{DEPART}..HEAD").split()
fichiers_de = {c: [f for f in git("show", "--name-only", "--format=", c).split("\n") if f] for c in commits}
rang = {c: i + 1 for i, c in enumerate(commits)}
print(f"D366 — contrôle de fin de lot. SHA de départ {DEPART[:7]} ; HEAD examiné {git('rev-parse', '--short', 'HEAD').strip()}.")
print(f"commits du lot (--first-parent, ordre chronologique) : {len(commits)} ; fusions parmi eux : {len([c for c in commits if len(git('rev-list', '--parents', '-n', '1', c).split()) > 2])}")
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
print(f"[2] fichiers modifiés ou ajoutés depuis le départ : {len(diff)} ; chemins complets déclarés par la table (extensions comprises) : {len(declares)} ; NON déclarés : {len(non_declares)} (attendu 0) {non_declares}")
invente = "apps/api/src/venues/invente.ts"
reel = "apps/api/src/venues/booking-window.ts"
print(f"    calibration, bras négatif : un chemin inventé « {invente} » déclaré ? {invente in declares} (attendu False) ; bras positif : « {reel} » déclaré ? {reel in declares} (attendu True)")
ok &= invente not in declares and reel in declares
absents = sorted(d for d in declares if d not in diff)
print(f"[2 bis] déclarés et ABSENTS du diff : {len(absents)} (à lire : conditionnels non réalisés, ou la pièce de ce contrôle)")
for a in absents:
    print(f"      · {a}")


def premier_commit(fichier):
    return next((c for c in commits if fichier in fichiers_de[c]), None)


la = premier_commit("docs/preuves/D366/lecture-adverse/lecture-adverse.md")
autorite = {f: premier_commit(f) for f in ("ZWADJ_CONTINUITE.md", "ZWADJ_BACKLOG.md", "AGENTS.md")}
premiere_autorite = min((rang[c] for c in autorite.values() if c), default=0)
arbitrage_seul = fichiers_de[autorite["ZWADJ_CONTINUITE.md"]] == ["ZWADJ_CONTINUITE.md"] and rang[autorite["ZWADJ_CONTINUITE.md"]] == premiere_autorite
c3 = la is not None and all(c and rang[la] < rang[c] for c in autorite.values()) and arbitrage_seul
ok &= c3
print(f"[3] lecture adverse versée au commit {la} (rang {rang.get(la)}) ; premiers commits des trois .md d'autorité : {list(autorite.values())} (rangs {[rang.get(c) for c in autorite.values()]}) ; la PREMIÈRE écriture d'autorité ({autorite['ZWADJ_CONTINUITE.md']}) ne porte que ZWADJ_CONTINUITE.md : {arbitrage_seul} -> {'✓' if c3 else '✗'}")

familles = ["api", "int", "existants", "e2e", "corrige-e2e"]
rouges = [premier_commit(f"docs/preuves/D366/rouges/avant-{f}.txt") for f in familles]


def est_code(f):
    return f.startswith(("apps/", "packages/")) and not any(m in f for m in (".test.", ".spec.", "-spec.", "test-support/", "/test/"))


code = [c for c in commits if any(est_code(f) for f in fichiers_de[c])]
c4 = all(rouges) and bool(code) and max(rang[c] for c in rouges) < rang[code[0]]
ok &= c4
print(f"[4] pièces des rouges ({', '.join(familles)}) aux commits {sorted(set(rouges), key=lambda c: rang.get(c, 0))} (rang max {max(rang[c] for c in rouges)}) ; premier commit de code {code[0] if code else None} (rang {rang.get(code[0]) if code else None}), {len([f for f in fichiers_de[code[0]] if est_code(f)]) if code else 0} fichier(s) de code ; commits de code {code} -> {'✓' if c4 else '✗'}")
lues = conformes = 0
ecarts = []
for f, commit in zip(familles, rouges):
    chemin = f"docs/preuves/D366/rouges/avant-{f}.txt"
    for sha, p in re.findall(r"^#\s+([0-9a-f]{64})\s+(\S+)\s*$", open(chemin, encoding="utf-8").read(), re.M):
        lues += 1
        b = subprocess.run(["git", "show", f"{commit}:{p}"], capture_output=True).stdout
        formes = {hashlib.sha256(b).hexdigest(), hashlib.sha256(b.replace(b"\r\n", b"\n").replace(b"\n", b"\r\n")).hexdigest()}
        if b and sha in formes:
            conformes += 1
        else:
            ecarts.append((f, p))
c4b = lues > 0 and not ecarts
ok &= c4b
print(f"[4 bis] empreintes lues dans les pièces de rouge : {lues} ; conformes au fichier du commit qui les verse (octets ou forme CRLF) : {conformes} ; écarts : {ecarts} (attendu []) -> {'✓' if c4b else '✗'}")

sections = re.split(r"\n\*\*Extension (\d+)\*\* ", table)
nb_ext = 0
for k in range(1, len(sections), 2):
    num, corps = sections[k], sections[k + 1]
    nb_ext += 1
    ses = chemins(corps)
    ext_commit = next((c for c in commits if TABLE in fichiers_de[c] and f"+**Extension {num}** " in git("show", c, "--", TABLE).replace("\r", "")), None)
    # un fichier DÉJÀ déclaré au § B (ou par une extension antérieure) peut avoir été commité avant : seuls les chemins NEUFS de cette extension sont soumis à l'ordre
    anterieur = chemins(table.split(f"**Extension {num}** ")[0])
    neufs = ses - anterieur
    premiers = [rang[premier_commit(f)] for f in neufs if premier_commit(f)]
    seul = ext_commit is not None and fichiers_de[ext_commit] == [TABLE]
    cx = seul and (not premiers or rang[ext_commit] < min(premiers))
    ok &= cx
    print(f"[5] extension {num} : {len(ses)} fichier(s) dont {len(neufs)} neuf(s), commit de l'extension {ext_commit} (rang {rang.get(ext_commit)}, SEUL : {seul}) ; premier commit d'un de ses fichiers neufs au rang {min(premiers) if premiers else '—'} ; commités : {len(premiers)} -> {'✓' if cx else '✗'}")
c5n = nb_ext == NB_EXTENSIONS
ok &= c5n
print(f"    extensions lues : {nb_ext} (attendu {NB_EXTENSIONS}) -> {'✓' if c5n else '✗'}")
for harnais, num, nb in [("neutralisation/neutralize-r67.py", 6, 2), ("neutralisation/neutralize-r68.py", 7, 2)]:
    ext = next((c for c in commits if TABLE in fichiers_de[c] and f"+**Extension {num}** " in git("show", c, "--", TABLE).replace("\r", "")), None)
    modifs = [rang[c] for c in commits if harnais in fichiers_de[c]]
    cb = ext is not None and len(modifs) == nb and modifs[-1] > rang[ext]
    ok &= cb
    print(f"[5 bis] {harnais} : modifié aux rangs {modifs} (attendu {nb} commits, le dernier après l'extension {num}, rang {rang.get(ext)}) -> {'✓' if cb else '✗'}")

statut = [l for l in git("status", "--short").split("\n") if l]
ok &= not statut
print(f"[6] git status --short : {len(statut)} ligne(s) (attendu 0) {statut}")
interdits = [f for f in diff if f.startswith(("packages/types/", "packages/ui/", "apps/client/", "apps/pro/", "apps/api/prisma/")) or "/migrations/" in f]
api_client = [f for f in diff if f.startswith("packages/api-client/")]
lignes = [l[1:] for l in git("diff", "-U0", f"{DEPART}..HEAD", "--", "packages/api-client").split("\n") if l[:1] in "+-" and not l.startswith(("+++", "---"))]
de_code = [l for l in lignes if l.strip() and not l.strip().startswith(("//", "/*", "*"))]
ok &= not interdits and not de_code
print(f"[7] R-4 : {len(diff)} fichiers examinés, {len(interdits)} dans le périmètre interdit (attendu 0) {interdits} ; packages/api-client : {api_client}, {len(lignes)} ligne(s) changée(s) dont {len(de_code)} de code (attendu 0)")
ga = ".gitattributes" in diff
ok &= not ga
print(f"[8] .gitattributes touché par le lot : {ga} (attendu False)")
touches = [f for f in git("diff", "--name-only", "--diff-filter=MDR", f"{DEPART}..HEAD").split("\n") if f and (".test." in f or ".spec." in f or "-spec." in f or f.startswith("e2e/"))]
neufs = [f for f in git("diff", "--name-only", "--diff-filter=A", f"{DEPART}..HEAD").split("\n") if f and not f.startswith("docs/") and (".spec." in f or "-spec." in f or f.startswith("e2e/"))]
ok &= not touches
print(f"[9] tests et specs e2e EXISTANTS modifiés ou supprimés : {len(touches)} (attendu 0) {touches} ; neufs : {neufs}")
print("VERDICT : " + ("✓ toutes les conditions tenues" if ok else "✗ au moins une condition manque"))
