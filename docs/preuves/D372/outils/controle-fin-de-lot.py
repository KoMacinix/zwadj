"""D372 — CONTRÔLE DE FIN DE LOT (D288, D328, D334 item 5 ; `--first-parent`), en lecture seule, depuis la RACINE. Imprime ce qu'il a examiné à côté de chaque verdict (D290) et se calibre sur deux bras. Conditions : [1] le premier
commit = la table seule ; [2] tout fichier modifié ou ajouté est déclaré par la table (chemins COMPLETS, extensions comprises) ; [3] la lecture adverse avant le premier commit de chaque fichier d'autorité, et l'arbitrage de Ko
première écriture d'autorité, SEUL ; [4] les pièces des rouges avant le premier commit de code ; [4 bis] chaque empreinte d'une pièce de rouge est celle du fichier au commit qui la verse ; [4 ter] la note des corrections de
tests après rouges : chaque empreinte « avant » est celle du fichier au commit des rouges, chaque « après » celle du fichier à HEAD, et le rejeu contre le code d'avant est versé (ÉCART DE FORME DÉCLARÉ : la note est commitée
APRÈS les tests corrigés, avec les pièces — à D370 elle les accompagnait) ; [5] chaque extension commitée SEULE et avant ses fichiers neufs ; [6] arbre propre ; [7] le périmètre (R-6 et table § D) : aucune ligne d'`apps/client`,
d'`apps/pro`, de `packages/`, aucun contrôleur ni module Nest ; dans `apps/api/src`, seuls `mfa/`, `config/`, `admin/`, `account/`, et les deux gardes de source déclarées par l'extension 1 ; [8] `.gitattributes` intact ; [9] les tests
EXISTANTS modifiés sont exactement ceux que déclarent la table et l'extension 1 ; [10] L'ORDRE DES AUDITS (consigne, § 3) : le commit qui verse la sortie de l'audit « a » précède ou est celui des pièces des rouges, celui de « b »
précède ou est celui des pièces des campagnes et des portes ; [11] aucun code ni clé dans les pièces versées (`outils/chercher-codes.py`, rejoué). Adapté de docs/preuves/D370/outils/controle-fin-de-lot.py.
Usage, depuis la RACINE : python3 docs/preuves/D372/outils/controle-fin-de-lot.py <nombre d'extensions attendu>"""
import hashlib
import re
import subprocess
import sys

sys.stdout.reconfigure(encoding="utf-8")
DEPART = "cb1ddb223cf0be997e8d2deed841c9226314a22d"
P = "docs/preuves/D372"
TABLE = f"{P}/table-ouverture.md"
NB_EXTENSIONS = int(sys.argv[1])


def git(*a):
    return subprocess.run(["git", *a], capture_output=True, text=True, encoding="utf-8").stdout


commits = git("log", "--first-parent", "--reverse", "--format=%h", f"{DEPART}..HEAD").split()
fichiers_de = {c: [f for f in git("show", "--name-only", "--format=", c).split("\n") if f] for c in commits}
rang = {c: i + 1 for i, c in enumerate(commits)}
print(f"D372 — contrôle de fin de lot. SHA de départ {DEPART[:7]} ; HEAD examiné {git('rev-parse', '--short', 'HEAD').strip()}.")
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
invente = "apps/api/src/mfa/invente.ts"
reel = "apps/api/src/mfa/totp.ts"
print(f"    calibration, bras négatif : un chemin inventé « {invente} » déclaré ? {invente in declares} (attendu False) ; bras positif : « {reel} » déclaré ? {reel in declares} (attendu True)")
ok &= invente not in declares and reel in declares
absents = sorted(d for d in declares if d not in diff)
print(f"[2 bis] déclarés et ABSENTS du diff : {len(absents)} (à lire : conditionnels non réalisés, ou la pièce de ce contrôle)")
for a in absents:
    print(f"      · {a}")


def premier_commit(fichier):
    return next((c for c in commits if fichier in fichiers_de[c]), None)


la = premier_commit(f"{P}/lecture-adverse/lecture-adverse.md")
autorite = {f: premier_commit(f) for f in ("ZWADJ_CONTINUITE.md", "ZWADJ_BACKLOG.md", "AGENTS.md")}
premiere_autorite = min((rang[c] for c in autorite.values() if c), default=0)
arbitrage_seul = autorite["ZWADJ_CONTINUITE.md"] is not None and fichiers_de[autorite["ZWADJ_CONTINUITE.md"]] == ["ZWADJ_CONTINUITE.md"] and rang[autorite["ZWADJ_CONTINUITE.md"]] == premiere_autorite
c3 = la is not None and all(c and rang[la] < rang[c] for c in autorite.values()) and arbitrage_seul
ok &= c3
print(f"[3] lecture adverse versée au commit {la} (rang {rang.get(la)}) ; premiers commits des trois .md d'autorité : {list(autorite.values())} (rangs {[rang.get(c) for c in autorite.values()]}) ; la PREMIÈRE écriture d'autorité ({autorite['ZWADJ_CONTINUITE.md']}) ne porte que ZWADJ_CONTINUITE.md : {arbitrage_seul} -> {'✓' if c3 else '✗'}")

familles = ["api", "int", "existants-int"]
rouges = [premier_commit(f"{P}/rouges/avant-{f}.txt") for f in familles]


def est_code(f):
    return f.startswith(("apps/", "packages/")) and not any(m in f for m in (".test.", ".spec.", "-spec.", "test-support/", "/test/"))


code = [c for c in commits if any(est_code(f) for f in fichiers_de[c])]
c4 = all(rouges) and bool(code) and max(rang[c] for c in rouges) < rang[code[0]]
ok &= c4
print(f"[4] pièces des rouges ({', '.join(familles)}) aux commits {sorted(set(rouges), key=lambda c: rang.get(c, 0))} (rang max {max(rang[c] for c in rouges) if all(rouges) else None}) ; premier commit de code {code[0] if code else None} (rang {rang.get(code[0]) if code else None}), {len([f for f in fichiers_de[code[0]] if est_code(f)]) if code else 0} fichier(s) de code ; commits de code {code} -> {'✓' if c4 else '✗'}")


def empreinte_au(commit, p):
    b = subprocess.run(["git", "show", f"{commit}:{p}"], capture_output=True).stdout
    return b, {hashlib.sha256(b).hexdigest(), hashlib.sha256(b.replace(b"\r\n", b"\n").replace(b"\n", b"\r\n")).hexdigest()}


lues = conformes = 0
ecarts = []
pieces = [f"{P}/rouges/avant-{f}.txt" for f in familles]
for chemin in pieces:
    commit = premier_commit(chemin)
    for sha, p in re.findall(r"^#\s+([0-9a-f]{64})\s+(\S+)\s*$", open(chemin, encoding="utf-8").read(), re.M):
        lues += 1
        b, formes = empreinte_au(commit, p)
        if b and sha in formes:
            conformes += 1
        else:
            ecarts.append((chemin.rsplit("/", 1)[1], p))
c4b = lues > 0 and not ecarts
ok &= c4b
print(f"[4 bis] {len(pieces)} pièces de rouge ; empreintes lues : {lues} ; conformes au fichier du commit qui les verse (octets ou forme CRLF) : {conformes} ; écarts : {ecarts} (attendu []) -> {'✓' if c4b else '✗'}")

NOTE = f"{P}/corrections-tests-apres-rouges.txt"
note = open(NOTE, encoding="utf-8").read()
blocs = re.findall(r"^(\S+)\n\s+avant : ([0-9a-f]{64})\n\s+après : ([0-9a-f]{64})", note, re.M)
commit_rouges = rouges[0]
bons = [p for p, av, ap in blocs if av in empreinte_au(commit_rouges, p)[1] and ap in empreinte_au("HEAD", p)[1]]
note_c = premier_commit(NOTE)
rejeu = [f"{P}/rejeu/avant-api.txt", f"{P}/rejeu/avant-int.txt"]
rejeu_ok = all(premier_commit(r) == note_c for r in rejeu)
tests_c = [premier_commit(p) for p, _, _ in blocs]
c4t = len(blocs) == 4 and len(bons) == 4 and rejeu_ok and note_c is not None
ok &= c4t
print(f"[4 ter] la note des corrections : {len(blocs)} fichier(s) déclarés (attendu 4) ; empreintes « avant » = commit des rouges {commit_rouges} ET « après » = HEAD : {len(bons)} sur {len(blocs)} ; note commitée en {note_c} (rang {rang.get(note_c)}) avec le rejeu : {rejeu_ok} ; ÉCART DE FORME DÉCLARÉ : les tests corrigés sont commités avant la note -> {'✓' if c4t else '✗'}")

sections = re.split(r"\n\*\*Extension (\d+)\*\* ", table)
nb_ext = 0
for k in range(1, len(sections), 2):
    num, corps = sections[k], sections[k + 1]
    nb_ext += 1
    ses = chemins(corps)
    ext_commit = next((c for c in commits if TABLE in fichiers_de[c] and f"+**Extension {num}** " in git("show", c, "--", TABLE).replace("\r", "")), None)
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

PERMIS_SRC = ("apps/api/src/mfa/", "apps/api/src/config/", "apps/api/src/admin/", "apps/api/src/account/")
PERMIS_GARDES = ("apps/api/src/auth/admin-routes-source-guard.spec.ts", "apps/api/src/staff/staff-source-guards.spec.ts")


def interdit(f):
    """R-6 : apps/client, apps/pro, packages/, tout contrôleur et tout module Nest sont interdits ; dans apps/api/src, seuls les dossiers du lot et les deux gardes de l'extension 1."""
    if f.startswith(("apps/client/", "apps/pro/", "packages/")) or f.endswith((".controller.ts", ".module.ts")):
        return True
    return f.startswith("apps/api/src/") and not f.startswith(PERMIS_SRC) and f not in PERMIS_GARDES


assert all(interdit(f) for f in ("apps/pro/src/admin/a.tsx", "apps/api/src/app.module.ts", "packages/types/src/a.ts", "apps/api/src/mfa/mfa.controller.ts", "apps/api/src/auth/roles.guard.ts")) and not any(interdit(f) for f in ("apps/api/src/mfa/totp.ts", "apps/api/test/int/a.int-spec.ts", "e2e/playwright.config.ts", "apps/api/prisma/schema.prisma", "apps/api/src/staff/staff-source-guards.spec.ts")), "calibration du périmètre manquée"
interdits = [f for f in diff if interdit(f)]
ok &= not interdits
print(f"[7] le périmètre (aucune ligne d'apps/client, apps/pro, packages/, aucun contrôleur ni module ; dans apps/api/src seuls mfa/, config/, admin/, account/ et les deux gardes de l'extension 1) : {len(diff)} fichiers examinés, {len(interdits)} interdits (attendu 0) {interdits} ; calibration 2 bras ✓")
ga = ".gitattributes" in diff
ok &= not ga
print(f"[8] .gitattributes touché par le lot : {ga} (attendu False)")
touches = sorted(f for f in git("diff", "--name-only", "--diff-filter=MDR", f"{DEPART}..HEAD").split("\n") if f and (".test." in f or ".spec." in f or "-spec." in f or f.startswith("e2e/")))
attendu = sorted([
    "apps/api/src/account/account-deletion.service.spec.ts", "apps/api/src/admin/first-admin.spec.ts", "apps/api/src/auth/admin-routes-source-guard.spec.ts", "apps/api/src/config/env.spec.ts",
    "apps/api/src/staff/staff-source-guards.spec.ts", "apps/api/test/int/first-admin.int-spec.ts", "apps/api/test/int/migration-non-empty.int-spec.ts", "e2e/playwright.config.ts",
])
c9 = touches == attendu and all(t in declares for t in attendu)
ok &= c9
print(f"[9] tests et fichiers e2e EXISTANTS modifiés ou supprimés : {len(touches)} {touches} (attendu exactement les {len(attendu)} déclarés par la table § B et l'extension 1) -> {'✓' if c9 else '✗'}")

audit_a, audit_b = premier_commit(f"{P}/audit-secrets-d372a.txt"), premier_commit(f"{P}/audit-secrets-d372b.txt")
pieces_rouges = max((rang[c] for c in rouges if c), default=0)
pieces_b = [premier_commit(f"{P}/{f}") for f in ("portes/_index.txt", "neutralisation/campagne-r74.txt", "neutralisation/bilan-touchees.txt", "mesures/derive-prisma.txt")]
c10 = bool(audit_a) and bool(audit_b) and rang[audit_a] <= pieces_rouges and all(pieces_b) and rang[audit_b] <= min(rang[c] for c in pieces_b)
ok &= c10
print(f"[10] ordre des audits : « a » au commit {audit_a} (rang {rang.get(audit_a)}) ≤ pièces des rouges (rang {pieces_rouges}) ; « b » au commit {audit_b} (rang {rang.get(audit_b)}) ≤ pièces des campagnes et des portes (rangs {[rang.get(c) for c in pieces_b]}) -> {'✓' if c10 else '✗'}")

versees = sorted(f for f in git("ls-files", P).split("\n") if f.endswith((".txt", ".md", ".log")) and "/outils/" not in f)
r = subprocess.run([sys.executable, f"{P}/outils/chercher-codes.py", *versees], capture_output=True, text=True, encoding="utf-8")
total = re.search(r"TOTAL : (\d+) occurrence\(s\) sur (\d+) fichier", r.stdout)
c11 = r.returncode == 0 and total is not None and total.group(1) == "0" and int(total.group(2)) == len(versees) > 0
ok &= c11
print(f"[11] codes et clés dans les pièces versées (.txt, .md, .log de {P}, hors outils) : {total.group(1) if total else '?'} sur {len(versees)} fichier(s) (attendu 0) ; calibration du chercheur : {'rejouée' if 'calibration :' in r.stdout else 'ABSENTE'} -> {'✓' if c11 else '✗'}")
print("VERDICT : " + ("✓ toutes les conditions tenues" if ok else "✗ au moins une condition manque"))
