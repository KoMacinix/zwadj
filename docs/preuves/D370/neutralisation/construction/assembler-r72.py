#!/usr/bin/env python3
"""D370 — assemble `neutralisation/neutralize-r72.py` à partir de `neutralisation/neutralize-r69.py` (PIÈCE, D291 : jamais promue en instrument).
Ce qui est COPIÉ tel quel : l'infrastructure calibrée (empreinte du harnais, lecteurs vitest et Playwright, calibration à chaque lancement, sauvegarde sur disque et restauration, pré-vol,
preuve de pose de chaque mutation, journaux). Ce qui CHANGE : l'en-tête, les noms (r69 → r72), les mesures, les cibles, le contrôle de périmètre sur la plage CLOSE du lot (S-373).
Usage, depuis la RACINE : python3 docs/preuves/D370/neutralisation/construction/assembler-r72.py <SHA_FIN> [titres.json]
Chaque assemblage s'imprime avec le nombre de remplacements de chaque segment (un segment qui ne remplace rien = un remplacement fantôme, D289) ; il s'abandonne si l'un manque."""
import json
import os
import re
import sys

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
assert os.path.isfile("pnpm-workspace.yaml")
SHA_FIN = sys.argv[1]
TITRES = json.load(open(sys.argv[2], encoding="utf-8")) if len(sys.argv) > 2 else {}
SRC = open("neutralisation/neutralize-r69.py", encoding="utf-8", newline="").read().replace("\r\n", "\n")
SHA_DEPART = "d65569f50df22af35f93a6e3c2cf865a8088f991"


def segment(texte: str, debut: str, fin: str) -> tuple[int, int]:
    assert texte.count(debut) == 1, f"début introuvable ou multiple : {debut[:60]}"
    i = texte.index(debut)
    assert texte.count(fin) >= 1 and texte.index(fin, i) > i, f"fin introuvable : {fin[:60]}"
    return i, texte.index(fin, i)


# 1. l'en-tête (docstring)
ENTETE = '''#!/usr/bin/env python3
"""Campagne de neutralisation — RANG 72 (D370) : e3-c (D-9), sur toute route qui exige ADMIN le rôle et le statut du compte sont RELUS EN BASE à chaque appel ; `apps/api/src/auth` seul.

Ce que le lot ajoute, et que chaque cible neutralise (une garde neuve dont on n'a pas montré qu'elle mord est une assurance sans mesure) :
  · le garde LIT le compte, une fois, sur une route qui exige ADMIN (G-1, G-7, S-2) et ne lit RIEN ailleurs (G-3) ni pour un jeton CLIENT/PRO (G-2) ;
  · le rôle LU, jamais celui du jeton, est ce que le handler voit (G-4, V-5) ; deux rôles dont ADMIN (V-4) ;
  · le statut : seul « ACTIVE » passe (V-1) ; le rôle lu doit figurer dans la liste (V-2) ; un compte absent est refusé (V-3) ;
  · le refus est UN seul, au corps du refus de rôle (G-6) ; une panne de la base REFUSE, elle n'admet jamais (G-5) ; aucune mémoire entre deux appels (G-7) ;
  · l'adaptateur : deux colonnes, une requête par clé primaire (A-1, A-3) ; les gardes de SOURCE : un fichier qui nomme ADMIN hors de la liste fermée (S-1), le module pur sans dépendance (S-4) ;
  · le navigateur réel (`--e2e`) : la spec `e2e/specs/r72-admin-retrograde.e2e.ts` (X-*).
Usage, depuis la RACINE du monorepo :
    python3 neutralisation/neutralize-r72.py                  # les cibles unitaires (aucune base, aucun navigateur) — les autres sont COMPTÉES « non jouées »
    python3 neutralisation/neutralize-r72.py --int            # + l'intégration (PostgreSQL réel, la base de test)
    python3 neutralisation/neutralize-r72.py --int --e2e      # + le navigateur réel (Playwright, la pile e2e sur 3100/3101/5273/5274)
    R72_DECOUVERTE=1 python3 neutralisation/neutralize-r72.py --int --e2e   # n'écrit AUCUN verdict : liste les tests qui rougissent, par cible
Codes de sortie : 0 = tout joué, tout a mordu ; 1 = au moins une garde MUETTE ; 2 = pré-vol rouge, ERREUR DE SCRIPT, vitest non attendu, calibration manquée, contrôle de périmètre manqué, ou arbre non conforme.

⛔ L'EMPREINTE DU HARNAIS EN TÊTE DE CHAQUE JOURNAL ; un harnais modifié en cours de campagne ⇒ la campagne rejouée EN ENTIER.
⛔ UNE MORSURE SE LIT, ELLE NE SE DÉDUIT PAS D'UN CODE DE SORTIE (D304, D305, D312, D316, D352) : au moins un test en échec, le titre attendu marqué en échec ET la PREMIÈRE ligne du bloc « FAIL … > titre » une
`AssertionError`. Un plantage, un délai, une collecte à zéro, une erreur de requête de Testing Library : jamais une morsure. Dans le navigateur, une assertion web-first expirée ou un `expect(` avec son attendu et son reçu.
⛔ VITEST 3.2.7 : toute autre version ⇒ refus de juger.
⛔ LA MUTATION SE PROUVE POSÉE (D286) : substitution = ancre 1 → 0 ET marqueur n → n + 1 ; insertion = ancre 1 → 1 ET marqueur n → n + 1. Un remplacement n'est jamais une sous-chaîne de son ancre (D325).
⛔ SURVIVRE À UN SIGNAL : sauvegarde sur DISQUE avant toute mutation, restaurée au démarrage suivant.
⛔ LES TITRES ATTENDUS SE RELÈVENT (`R72_DECOUVERTE=1`), ils ne s'écrivent pas de mémoire.
⛔ LE CONTRÔLE DE PÉRIMÈTRE n'est pas une mutation : une COMPARAISON — sur la plage CLOSE du lot (`d65569f` → le dernier commit de code, forme de S-373 : jamais l'arbre d'aujourd'hui), aucune ligne d'`apps/client`, d'`apps/pro`,
de `packages/`, de `apps/api/prisma` ni de migration, et dans `apps/api/src` AUCUN fichier hors de `auth/` (R-4 : « les contrôleurs seulement si R-2 l'exige » — aucun n'est touché).
⛔ CE QUE CETTE CAMPAGNE NE MESURE PAS (écrit, pas tu) : (1) l'amorçage de l'injection du lecteur (le fournisseur et son export : une erreur d'injection est un plantage à l'amorçage, jamais une assertion — mesurée par
la première exécution du lot, versée dans `docs/preuves/D370/`) ; (2) le coût d'une lecture de plus par appel ADMIN (MD-16) ; (3) la fenêtre de MD-5 (rétrogradé pendant une action), écrite comme limite.

POURQUOI IL EXISTE : CLAUDE.md, « une garde qui ne mord pas n'est pas une garde ». Lecteur, calibration et boucle : COPIÉS de `neutralize-r69.py` par `docs/preuves/D370/neutralisation/construction/assembler-r72.py` ; changent le jeu de cibles,
la table des mesures et le contrôle de périmètre.
"""
'''
i, j = segment(SRC, '#!/usr/bin/env python3\n"""', "import hashlib\n")
n_entete = 1
corps = ENTETE + "\n" + SRC[j:]

# 2. les noms de campagne
for a, b in [(".neutralisation-r69", ".neutralisation-r72"), ('"r69")', '"r72")'), ("R69_", "R72_")]:
    assert a in corps, a
    corps = corps.replace(a, b)

# 3. les mesures et les cibles : du premier `def _vitest(` jusqu'à `def _est_int`
MESURES_ET_CIBLES = '''def _vitest(paquet: str, fichier: str) -> list[str]:
    return ["pnpm", "--filter", paquet, "exec", "vitest", "run", fichier]


def _vitest_int(fichier: str) -> list[str]:
    # ⚠ `pnpm exec vitest run -c vitest.config.int.ts` échoue sur TOUT fichier d'intégration (« Nest can't resolve dependencies of the JwtAuthGuard »), mesuré à D349 ; la porte passe par le script du paquet.
    return ["pnpm", "--filter", "@zwadj/api", "run", "test:int", fichier]


MESURES = {
    # ── unitaires : le garde (la lecture, le rôle lu, le refus), le module pur (le verdict), les gardes de SOURCE.
    "garde": _vitest("@zwadj/api", "src/auth/roles.guard.spec.ts"),
    "verdict": _vitest("@zwadj/api", "src/auth/admin-access.spec.ts"),
    "source": _vitest("@zwadj/api", "src/auth/admin-routes-source-guard.spec.ts"),
    # ── l'intégration (`--int`) : PostgreSQL réel, la vraie application, les huit routes dérivées du routeur.
    "int": _vitest_int("test/int/admin-live-role.int-spec.ts"),
    # ── la spec e2e (`--e2e`) : le navigateur réel ; lue par le lecteur Playwright (D323, D347). Les cibles du navigateur mutent le code de l'APPLICATION, jamais la spec.
    "e2e-r72": ["pnpm", "--filter", "@zwadj/e2e", "exec", "playwright", "test", "specs/r72-admin-retrograde.e2e.ts", "--reporter=list"],
}
MESURES_INT = {"int"}
MESURES_E2E = {"e2e-r72"}
MODE = {nom: ("e2e" if nom in MESURES_E2E else "vitest") for nom in MESURES}
AVEC_INT = "--int" in sys.argv
AVEC_E2E = "--e2e" in sys.argv

GARDE = "apps/api/src/auth/roles.guard.ts"
VERDICT = "apps/api/src/auth/admin-access.ts"
ADAPTATEUR = "apps/api/src/auth/admin-account.prisma.ts"
CONTROLEUR_AUTH = "apps/api/src/auth/auth.controller.ts"

CIBLES: list[dict] = []


def cible(libelle: str, fichier: str, avant: str, apres: str, mesures: dict[str, str], genre: str = "substitution") -> None:
    """`mesures` : {nom de mesure → sous-chaîne du titre du test qui doit rougir}. Chaque mesure doit mordre.
    `genre` (D286 — chaque genre a SON arithmétique) : « substitution » = ancre 1→0 ET marqueur n→n+1 ; « insertion » = le remplacement CONTIENT l'ancre, qui doit
    donc SURVIVRE (1→1) tandis que le marqueur passe de n à n+1."""
    CIBLES.append({"libelle": libelle, "fichier": fichier, "avant": avant, "apres": apres, "mesures": mesures, "genre": genre})


A_DECOUVRIR = "?"


def T(cle: str) -> str:
    """Le titre relevé d'une mesure pour une cible (R72_DECOUVERTE=1) : `?` tant qu'il n'est pas relevé."""
    return TITRES_RELEVES.get(cle, A_DECOUVRIR)


# ═══ LES CIBLES (rang 72, D370) — chaque garde neuve est neutralisée ; les titres se RELÈVENT par `R72_DECOUVERTE=1`, ils ne s'écrivent pas de mémoire ═══════════════

LIRE = "await this.accounts.read(user.userId)"
PORTE_JETON = "if (!requiredRoles.includes(user.role)) throw this.forbidden();"
PORTE_ADMIN = "if (!requiresAdmin(requiredRoles)) return true;"
ROLE_LU = "user.role = verdict.role;"
CORPS_DU_REFUS = 'message: "auth.errors.forbidden"'
VERDICT_LECTURE = "const verdict = adminAccessVerdict(requiredRoles, await this.accounts.read(user.userId));"

# ── G — le garde.
cible("G-1. ⛔ la lecture du compte est supprimée : le jeton est cru de nouveau (le défaut d'origine, D-9)", GARDE,
      PORTE_ADMIN, "if (requiredRoles.length > 0) return true;", {"garde": T("G-1:garde"), "int": T("G-1:int")})
cible("G-2. ⛔ le rôle du JETON n'est plus la première porte : un CLIENT qui martèle une route ADMIN coûte une lecture", GARDE,
      PORTE_JETON, "if (user.role === undefined) throw this.forbidden();", {"garde": T("G-2:garde"), "int": T("G-2:int")})
cible("G-3. ⛔ la lecture a lieu sur TOUTE route à @Roles, pas seulement sur celles qui exigent ADMIN", GARDE,
      PORTE_ADMIN, "if (requiredRoles.length === 0) return true;", {"garde": T("G-3:garde"), "int": T("G-3:int")})
cible("G-4. ⛔ le rôle LU n'est plus posé sur la requête : le handler voit celui du jeton", GARDE,
      ROLE_LU, "user.role = user.role;", {"garde": T("G-4:garde"), "int": T("G-4:int")})
cible("G-5. ⛔ une panne de la base est AVALÉE et se lit « ADMIN actif » : la requête passe sur une panne (MD-6)", GARDE,
      VERDICT_LECTURE,
      "const verdict = adminAccessVerdict(requiredRoles, await this.accounts.read(user.userId).catch(() => ({ role: \\"ADMIN\\", status: \\"ACTIVE\\" })));",
      {"garde": T("G-5:garde"), "int": T("G-5:int"), "source": T("G-5:source")})
cible("G-6. ⛔ le refus du compte n'a plus le corps du refus de rôle (une clé i18n différente)", GARDE,
      CORPS_DU_REFUS, 'message: "auth.errors.forbidden.admin"', {"garde": T("G-6:garde")})
cible("G-7. ⛔ le compte est MÉMORISÉ entre deux appels : la fenêtre de quinze minutes se rouvre (MD-12)", GARDE,
      LIRE,
      "await ((((globalThis as Record<string, unknown>).__d370 ??= {}) as Record<string, Promise<AdminAccountRow | null>>)[user.userId] ??= this.accounts.read(user.userId))",
      {"garde": T("G-7:garde"), "int": T("G-7:int")})

# ── V — le verdict pur.
cible("V-1. ⛔ seul « SUSPENDED » est refusé : un compte ANONYMIZED, ou un statut inconnu, passe (on n'énumère plus le permis)", VERDICT,
      'if (fresh.status !== "ACTIVE") return { ok: false };', 'if (fresh.status === "SUSPENDED") return { ok: false };', {"verdict": T("V-1:verdict"), "garde": T("V-1:garde"), "int": T("V-1:int")})
cible("V-2. ⛔ le rôle LU n'est plus jugé contre la liste de la route : un ADMIN rétrogradé passe", VERDICT,
      "if (!isRoleOf(requiredRoles, fresh.role)) return { ok: false };", 'if (fresh.role === "") return { ok: false };', {"verdict": T("V-2:verdict"), "garde": T("V-2:garde"), "int": T("V-2:int")})
cible("V-3. ⛔ un compte ABSENT n'est plus refusé proprement : le verdict plante (une erreur 500, pas un 403)", VERDICT,
      "if (fresh === null) return { ok: false };", "if (fresh === undefined) return { ok: false };", {"garde": T("V-3:garde"), "int": T("V-3:int")})
cible("V-4. ⛔ « exige ADMIN » ne regarde que le PREMIER rôle de la liste (deux rôles dont ADMIN, MD-8)", VERDICT,
      'return requiredRoles.includes("ADMIN");', 'return requiredRoles[0] === "ADMIN";', {"verdict": T("V-4:verdict")})
cible("V-5. ⛔ le verdict rend le premier rôle de la LISTE au lieu du rôle LU (un PRO passe « comme ADMIN »)", VERDICT,
      "return { ok: true, role: fresh.role };", "return { ok: true, role: requiredRoles[0] as UserRole };", {"verdict": T("V-5:verdict"), "garde": T("V-5:garde"), "int": T("V-5:int")})

# ── A — l'adaptateur.
cible("A-1. ⛔ la lecture ne rend plus le statut : tout compte se lit « non actif » (aucun ADMIN n'entre)", ADAPTATEUR,
      "select: { role: true, status: true }", "select: { role: true }", {"int": T("A-1:int"), "source": T("A-1:source")})
cible("A-3. ⛔ la lecture n'est plus par clé primaire (`findFirst` au lieu de `findUnique`)", ADAPTATEUR,
      "this.prisma.user.findUnique(", "this.prisma.user.findFirst(", {"source": T("A-3:source")})

# ── S — les gardes de SOURCE.
cible("S-1. ⛔ un contrôleur qui n'est pas dans la liste fermée nomme ADMIN comme valeur (une route « marquée autrement »)", CONTROLEUR_AUTH,
      '@Controller("auth")', 'export const D370_MUETTE = "ADMIN";\\n@Controller("auth")', {"source": T("S-1:source")}, "insertion")
cible("S-2. ⛔ le garde lit le compte DEUX fois par appel", GARDE,
      LIRE, "(void this.accounts.read(user.userId), await this.accounts.read(user.userId))", {"garde": T("S-2:garde"), "source": T("S-2:source")}, "insertion")
cible("S-4. ⛔ le module pur importe une dépendance (de la base)", VERDICT,
      'import type { UserRole } from "@zwadj/types";', 'import type { UserRole } from "@zwadj/types";\\nimport type { Prisma } from "@prisma/client";', {"source": T("S-4:source")}, "insertion")

# ── X — le navigateur réel (`--e2e`) : la spec `e2e/specs/r72-admin-retrograde.e2e.ts`.
cible("X-1. ⛔ (navigateur) la lecture est supprimée : l'admin rétrogradé garde ses droits au geste suivant", GARDE,
      PORTE_ADMIN, "if (requiredRoles.length > 0) return true;", {"e2e-r72": T("X-1:a"), "e2e-r72#2": T("X-1:b")})
cible("X-2. ⛔ (navigateur) un compte SUSPENDU n'est plus refusé : « Publier » réussit", VERDICT,
      'if (fresh.status !== "ACTIVE") return { ok: false };', 'if (fresh.status === "ANONYMIZED") return { ok: false };', {"e2e-r72": T("X-2:b")})


'''
i, j = segment(corps, "def _vitest(paquet: str, fichier: str)", "def _est_int(c: dict)")
corps = corps[:i] + MESURES_ET_CIBLES.replace('\\"', '\\"') + corps[j:]
# TITRES_RELEVES : lus d'un fichier à côté (jamais écrits de mémoire)
# TITRES_RELEVES : un littéral du harnais, rempli par l'assembleur depuis les titres RELEVÉS (jamais écrits de mémoire)
corps = corps.replace('A_DECOUVRIR = "?"\n', 'A_DECOUVRIR = "?"\n# Les titres RELEVÉS (R72_DECOUVERTE=1) : un littéral du harnais, jamais un fichier à côté.\nTITRES_RELEVES: dict[str, str] = ' + json.dumps(TITRES, ensure_ascii=False, indent=4) + '\n', 1)

# 4. le contrôle de périmètre sur la plage close
i, j = segment(corps, "# ── LE CONTRÔLE D'INVARIANCE DE R-1", "def _ecrire_manifeste")
CONTROLE = f'''# ── LE CONTRÔLE DE PÉRIMÈTRE (consigne du rang 72, R-4 : « apps/api (auth, et les contrôleurs seulement si R-2 l'exige) … AUCUN contrat neuf, aucune migration, rien dans packages/types ni api-client ») — pas une mutation : une COMPARAISON sur la plage CLOSE.
SHA_DEPART = "{SHA_DEPART}"
SHA_FIN = "{SHA_FIN}"
PERIMETRE_INTERDIT = ("apps/client/", "apps/pro/", "packages/", "apps/api/prisma/")


def _interdit(chemin: str) -> bool:
    c = chemin.replace("\\\\", "/")
    return c.startswith(PERIMETRE_INTERDIT) or "/migrations/" in c or (c.startswith("apps/api/src/") and not c.startswith("apps/api/src/auth/"))


def controle_r2() -> bool:
    """Compare la plage CLOSE du rang 72 (`git diff`) : aucun chemin du périmètre interdit. Calibration à deux bras, en mémoire. Le contrôle imprime ce qu'il a COMPARÉ (D290)."""
    positifs = ["apps/api/src/venues/venues-admin.controller.ts", "apps/api/src/app.module.ts", "apps/client/src/a.ts", "apps/pro/src/admin/a.tsx", "packages/types/src/a.ts", "packages/api-client/src/a.ts", "packages/i18n/messages/fr.json", "apps/api/prisma/migrations/x/migration.sql", "apps/api/prisma/schema.prisma"]
    negatifs = ["apps/api/src/auth/roles.guard.ts", "apps/api/src/auth/admin-access.ts", "apps/api/test/int/a.int-spec.ts", "e2e/specs/a.ts", "docs/preuves/D370/a.md", "neutralisation/a.py"]
    cal_pos, cal_neg = all(_interdit(p) for p in positifs), not any(_interdit(n) for n in negatifs)
    if not (cal_pos and cal_neg):
        print(f"  contrôle de périmètre ✗ calibration manquée (positifs {{cal_pos}}, négatifs {{cal_neg}})")
        return False
    r = subprocess.run(["git", "diff", "--name-only", SHA_DEPART, SHA_FIN], capture_output=True, text=True, encoding="utf-8", errors="replace")
    if r.returncode != 0:
        print(f"  contrôle de périmètre ✗ `git` a échoué : {{r.stderr.strip()[:200]}}")
        return False
    fichiers = sorted({{l.strip() for l in r.stdout.splitlines() if l.strip()}})
    if not fichiers:
        print("  contrôle de périmètre ✗ plage vide : 0 fichier examiné — un contrôle qui ne parcourt rien ne dit rien")
        return False
    interdits = [f for f in fichiers if _interdit(f)]
    ok = not interdits
    print(f"  contrôle de périmètre {{'✓' if ok else '✗'}} {{len(fichiers)}} fichier(s) du rang 72 (`{{SHA_DEPART[:7]}}..{{SHA_FIN[:7]}}`) examiné(s) · {{len(interdits)}} dans le périmètre interdit (attendu 0) · calibration 2 bras ✓")
    for f in interdits[:10]:
        print(f"      ✗ {{f}}")
    return ok


'''
corps = corps[:i] + CONTROLE + corps[j:]

# 5. les phrases de `main` qui nommaient le rang 69
subs = [
    ("print(\"contrôle R-1 (aucune ligne d'`apps/api`, d'`apps/client`, de `packages/` ni de migration ; plage close du rang 69) :\")",
     "print(\"contrôle de périmètre (apps/api/src/auth seul ; aucune ligne d'`apps/client`, `apps/pro`, `packages/`, `apps/api/prisma` ni de migration ; plage close du rang 72) :\")"),
    ("print(\"✗ ABANDON : R-1 n'est pas tenu (le lot a touché un fichier interdit) — rien n'est mesuré.\")",
     "print(\"✗ ABANDON : le périmètre n'est pas tenu (le lot a touché un fichier interdit) — rien n'est mesuré.\")"),
]
for a, b in subs:
    assert corps.count(a) == 1, a[:70]
    corps = corps.replace(a, b)
reste = [m.group(0) for m in re.finditer(r".{40}69.{25}", corps.split("import hashlib", 1)[1].replace(SHA_DEPART, "<sha>"))]
assert not reste, reste[:6]
open("neutralisation/neutralize-r72.py", "w", encoding="utf-8", newline="").write(corps.replace("\n", "\r\n"))
print(f"assemblé : {len(corps.splitlines())} lignes, {corps.count('cible(') - 1} cibles déclarées, plage {SHA_DEPART[:7]}..{SHA_FIN[:7]}")
