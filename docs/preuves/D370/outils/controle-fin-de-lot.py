"""D370 — CONTRÔLE DE FIN DE LOT (D288, D328, D334 item 5 ; `--first-parent`), en lecture seule, depuis la RACINE. Imprime ce qu'il a examiné à côté de chaque verdict (D290) et se calibre sur deux bras. Conditions : [1] le premier
commit = la table seule ; [2] tout fichier modifié ou ajouté est déclaré par la table (chemins COMPLETS, extensions comprises) ; [3] la lecture adverse avant le premier commit de chaque fichier d'autorité, et l'arbitrage de Ko
première écriture d'autorité ; [4] les pièces des rouges avant le premier commit de code ; [4 bis] chaque empreinte d'une pièce de rouge (celle des tests corrigés comprise) est celle du fichier au commit qui la verse ;
[4 ter] la correction des tests après rouges est déclarée et suit son extension ; [5] chaque extension commitée SEULE et avant ses fichiers neufs ; [6] arbre propre ; [7] le périmètre (R-4 et table § D) : aucune ligne d'`apps/client`, d'`apps/pro`, de `packages/`, d'`apps/api/prisma`, aucune migration, et dans `apps/api/src` SEUL `auth/` ;
[8] `.gitattributes` intact ; [9] les tests EXISTANTS modifiés sont exactement celui que déclare la table (`apps/api/src/auth/roles.guard.spec.ts`). Adapté de docs/preuves/D369/outils/controle-fin-de-lot.py."""
import hashlib
import re
import subprocess
import sys

sys.stdout.reconfigure(encoding="utf-8")
DEPART = "d65569f50df22af35f93a6e3c2cf865a8088f991"
TABLE = "docs/preuves/D370/table-ouverture.md"
NB_EXTENSIONS = int(sys.argv[1])


def git(*a):
    return subprocess.run(["git", *a], capture_output=True, text=True, encoding="utf-8").stdout


commits = git("log", "--first-parent", "--reverse", "--format=%h", f"{DEPART}..HEAD").split()
fichiers_de = {c: [f for f in git("show", "--name-only", "--format=", c).split("\n") if f] for c in commits}
rang = {c: i + 1 for i, c in enumerate(commits)}
print(f"D370 — contrôle de fin de lot. SHA de départ {DEPART[:7]} ; HEAD examiné {git('rev-parse', '--short', 'HEAD').strip()}.")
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
invente = "apps/api/src/auth/invente.ts"
reel = "apps/api/src/auth/roles.guard.ts"
print(f"    calibration, bras négatif : un chemin inventé « {invente} » déclaré ? {invente in declares} (attendu False) ; bras positif : « {reel} » déclaré ? {reel in declares} (attendu True)")
ok &= invente not in declares and reel in declares
absents = sorted(d for d in declares if d not in diff)
print(f"[2 bis] déclarés et ABSENTS du diff : {len(absents)} (à lire : conditionnels non réalisés, ou la pièce de ce contrôle)")
for a in absents:
    print(f"      · {a}")


def premier_commit(fichier):
    return next((c for c in commits if fichier in fichiers_de[c]), None)


la = premier_commit("docs/preuves/D370/lecture-adverse/lecture-adverse.md")
autorite = {f: premier_commit(f) for f in ("ZWADJ_CONTINUITE.md", "ZWADJ_BACKLOG.md", "AGENTS.md")}
premiere_autorite = min((rang[c] for c in autorite.values() if c), default=0)
arbitrage_seul = fichiers_de[autorite["ZWADJ_CONTINUITE.md"]] == ["ZWADJ_CONTINUITE.md"] and rang[autorite["ZWADJ_CONTINUITE.md"]] == premiere_autorite
c3 = la is not None and all(c and rang[la] < rang[c] for c in autorite.values()) and arbitrage_seul
ok &= c3
print(f"[3] lecture adverse versée au commit {la} (rang {rang.get(la)}) ; premiers commits des trois .md d'autorité : {list(autorite.values())} (rangs {[rang.get(c) for c in autorite.values()]}) ; la PREMIÈRE écriture d'autorité ({autorite['ZWADJ_CONTINUITE.md']}) ne porte que ZWADJ_CONTINUITE.md : {arbitrage_seul} -> {'✓' if c3 else '✗'}")

familles = ["api", "int", "existants-api", "e2e", "e2e-existant"]
rouges = [premier_commit(f"docs/preuves/D370/rouges/avant-{f}.txt") for f in familles]


def est_code(f):
    return f.startswith(("apps/", "packages/")) and not any(m in f for m in (".test.", ".spec.", "-spec.", "test-support/", "/test/"))


code = [c for c in commits if any(est_code(f) for f in fichiers_de[c])]
c4 = all(rouges) and bool(code) and max(rang[c] for c in rouges) < rang[code[0]]
ok &= c4
print(f"[4] pièces des rouges ({', '.join(familles)}) aux commits {sorted(set(rouges), key=lambda c: rang.get(c, 0))} (rang max {max(rang[c] for c in rouges)}) ; premier commit de code {code[0] if code else None} (rang {rang.get(code[0]) if code else None}), {len([f for f in fichiers_de[code[0]] if est_code(f)]) if code else 0} fichier(s) de code ; commits de code {code} -> {'✓' if c4 else '✗'}")
lues = conformes = 0
ecarts = []
corriges = ["avant-corrige-api", "avant-corrige-int"]
# Écart DÉCLARÉ (note `corrections-tests-apres-rouges.txt`, « Précision ») : le rejeu contre le code d'avant a précédé le retrait d'un commentaire de ce fichier.
ECART_DECLARE = {("avant-corrige-api.txt", "apps/api/src/auth/admin-routes-source-guard.spec.ts")}
pieces = [f"docs/preuves/D370/rouges/avant-{f}.txt" for f in familles] + [f"docs/preuves/D370/rouges/{f}.txt" for f in corriges]
for chemin in pieces:
    commit = premier_commit(chemin)
    for sha, p in re.findall(r"^#\s+([0-9a-f]{64})\s+(\S+)\s*$", open(chemin, encoding="utf-8").read(), re.M):
        lues += 1
        b = subprocess.run(["git", "show", f"{commit}:{p}"], capture_output=True).stdout
        formes = {hashlib.sha256(b).hexdigest(), hashlib.sha256(b.replace(b"\r\n", b"\n").replace(b"\n", b"\r\n")).hexdigest()}
        if b and sha in formes:
            conformes += 1
        else:
            ecarts.append((chemin.rsplit("/", 1)[1], p))
ecarts_declares = [e for e in ecarts if e in ECART_DECLARE]
ecarts = [e for e in ecarts if e not in ECART_DECLARE]
c4b = lues > 0 and not ecarts
ok &= c4b
print(f"[4 bis] {len(pieces)} pièces de rouge ; empreintes lues : {lues} ; conformes au fichier du commit qui les verse (octets ou forme CRLF) : {conformes} ; écarts : {ecarts} (attendu []) ; écart DÉCLARÉ par la note : {ecarts_declares} -> {'✓' if c4b else '✗'}")

CORRECTIONS = [  # (extension, la note, la pièce du rejeu, les tests corrigés que le commit de la note porte)
    (4, "docs/preuves/D370/corrections-tests-apres-rouges.txt", "docs/preuves/D370/rouges/avant-corrige-int.txt", ["apps/api/src/auth/roles.guard.spec.ts", "apps/api/src/auth/admin-routes-source-guard.spec.ts", "apps/api/test/int/admin-live-role.int-spec.ts"]),
]
for num, corr_note, piece, tests_lot in CORRECTIONS:
    corr = premier_commit(corr_note)
    ext = next((k for k in commits if TABLE in fichiers_de[k] and f"+**Extension {num}** " in git("show", k, "--", TABLE).replace("\r", "")), None)
    porte = [f for f in tests_lot if f in fichiers_de.get(corr, [])]
    c4t = bool(corr) and bool(ext) and rang[ext] < rang[corr] and len(porte) == len(tests_lot) and corr_note in fichiers_de[corr]
    ok &= c4t
    print(f"[4 ter] correction après rouges ({piece.rsplit('/', 1)[1]}) : commit {corr} (rang {rang.get(corr)}), après l'extension {num} {ext} (rang {rang.get(ext)}) ; tests portés : {len(porte)} sur {len(tests_lot)} ; la note dans le même commit : {corr_note in fichiers_de.get(corr, [])} -> {'✓' if c4t else '✗'}")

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
statut = [l for l in git("status", "--short").split("\n") if l]
ok &= not statut
print(f"[6] git status --short : {len(statut)} ligne(s) (attendu 0) {statut}")
def interdit(f):
    """R-4 : apps/client, apps/pro, packages/, apps/api/prisma et toute migration sont interdits ; dans apps/api/src, SEUL auth/ est permis (aucun contrôleur touché)."""
    return f.startswith(("apps/client/", "apps/pro/", "packages/", "apps/api/prisma/")) or "/migrations/" in f or (f.startswith("apps/api/src/") and not f.startswith("apps/api/src/auth/"))


assert all(interdit(f) for f in ("apps/pro/src/admin/a.tsx", "apps/api/src/app.module.ts", "packages/types/src/a.ts", "apps/api/prisma/migrations/x/migration.sql")) and not any(interdit(f) for f in ("apps/api/src/auth/roles.guard.ts", "apps/api/test/int/a.int-spec.ts", "e2e/specs/a.ts")), "calibration du périmètre manquée"
interdits = [f for f in diff if interdit(f)]
ok &= not interdits
print(f"[7] le périmètre (aucune ligne d'apps/client, apps/pro, packages/, apps/api/prisma, aucune migration ; dans apps/api/src seul auth/) : {len(diff)} fichiers examinés, {len(interdits)} interdits (attendu 0) {interdits} ; calibration 2 bras ✓")
ga = ".gitattributes" in diff
ok &= not ga
print(f"[8] .gitattributes touché par le lot : {ga} (attendu False)")
touches = [f for f in git("diff", "--name-only", "--diff-filter=MDR", f"{DEPART}..HEAD").split("\n") if f and (".test." in f or ".spec." in f or "-spec." in f or f.startswith("e2e/"))]
neufs = [f for f in git("diff", "--name-only", "--diff-filter=A", f"{DEPART}..HEAD").split("\n") if f and not f.startswith("docs/") and (".spec." in f or "-spec." in f or f.startswith("e2e/"))]
attendu = ["apps/api/src/auth/roles.guard.spec.ts"]
ok &= sorted(touches) == attendu
print(f"[9] tests et specs e2e EXISTANTS modifiés ou supprimés : {len(touches)} {touches} (attendu exactement {attendu}) ; neufs : {neufs}")
print("VERDICT : " + ("✓ toutes les conditions tenues" if ok else "✗ au moins une condition manque"))
