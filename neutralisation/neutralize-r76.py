#!/usr/bin/env python3
"""Campagne de neutralisation — RANG 76 (D374) : MFA-2, la connexion à deux temps d'un administrateur (drapeau fermé ; levé par l'option de test, R-1).

Ce que le lot ajoute, et que chaque cible neutralise (`docs/preuves/D374/modes-de-defaillance.md`, colonne « cible ») :
  · le login rend un DÉFI à un ADMIN et à lui seul, haché, porteur de « se souvenir », cinq minutes, sans cookie (L-1 à L-7) ;
  · la vérification : le drapeau, la finalité, le compte relu, le calcul payé, la claim de la réservation, l'échéance, le budget, la consommation unique (V-1 à V-9) ;
  · le renouvellement : le refus d'une ligne sans preuve (rotation ET grâce), la copie de la preuve, la preuve antérieure au facteur (R-1 à R-5) ;
  · le garde : la claim exigée, comparée en version ET en date, le drapeau lu, le facteur lu, UNE requête (G-1 à G-6) ; la claim du jeton à la requête (J-1, J-2) ;
  · le client d'API et ses deux consommateurs (K-1 à K-6) ; les gardes de SOURCE de `src/mfa/` (S-1, S-2).
Usage, depuis la RACINE du monorepo :
    python3 neutralisation/neutralize-r76.py                  # les cibles unitaires (aucune base) — les autres sont COMPTÉES « non jouées »
    python3 neutralisation/neutralize-r76.py --int            # + l'intégration (PostgreSQL réel, la base de test)
    R76_DECOUVERTE=1 python3 neutralisation/neutralize-r76.py --int   # n'écrit AUCUN verdict : liste les tests qui rougissent, par cible
Codes de sortie : 0 = tout joué, tout a mordu ; 1 = au moins une garde MUETTE ; 2 = pré-vol rouge, ERREUR DE SCRIPT, vitest non attendu, calibration manquée, contrôle de périmètre manqué, ou arbre non conforme.

⛔ L'EMPREINTE DU HARNAIS EN TÊTE DE CHAQUE JOURNAL ; un harnais modifié en cours de campagne ⇒ la campagne rejouée EN ENTIER.
⛔ UNE MORSURE SE LIT, ELLE NE SE DÉDUIT PAS D'UN CODE DE SORTIE (D304, D305, D312, D316, D352) : au moins un test en échec, le titre attendu marqué en échec ET la PREMIÈRE ligne du bloc « FAIL … > titre » une
`AssertionError`. Un plantage, un délai, une collecte à zéro, une erreur de requête de Testing Library : jamais une morsure.
⛔ VITEST 3.2.7 : toute autre version ⇒ refus de juger.
⛔ LA MUTATION SE PROUVE POSÉE (D286) : substitution = ancre 1 → 0 ET marqueur n → n + 1 ; insertion = ancre 1 → 1 ET marqueur n → n + 1. Un remplacement n'est jamais une sous-chaîne de son ancre (D325).
⛔ SURVIVRE À UN SIGNAL : sauvegarde sur DISQUE avant toute mutation, restaurée au démarrage suivant.
⛔ LES TITRES ATTENDUS SE RELÈVENT (`R76_DECOUVERTE=1`), ils ne s'écrivent pas de mémoire.
⛔ LE CONTRÔLE DE PÉRIMÈTRE n'est pas une mutation : une COMPARAISON sur la plage CLOSE du lot (`31c8c3d` → le dernier commit de code, S-373) — chaque fichier de la plage est un fichier de la TABLE
d'ouverture (`docs/preuves/D374/table-ouverture.md`), ou une pièce de `docs/preuves/D374/` : aucune migration, aucun autre fichier.
⛔ CE QUE CETTE CAMPAGNE NE MESURE PAS (écrit, pas tu) : (1) MD-15 (la panne à l'ouverture de la session) — la consommation et l'insertion sont dans le MÊME rappel de transaction : toute mutation d'une
seule substitution qui les sépare laisse l'exception annuler la consommation (mutation équivalente) ; le comportement est MESURÉ par l'intégration, non neutralisé ; (2) le contrôle « consommé »
de la RÉSERVATION du défi : doublé par le check-and-set de la consommation (V-9) et par le rejeu du pas TOTP (MFA-1) — sa mutation est équivalente ; (3) l'e2e : le drapeau ne se lève pas par
l'environnement (R-1, LA-18).

POURQUOI IL EXISTE : CLAUDE.md, « une garde qui ne mord pas n'est pas une garde ». Lecteur, calibration et boucle : COPIÉS de `neutralize-r74.py` (lui-même copié de `neutralize-r72.py`) ;
changent le jeu de cibles, la table des mesures et le contrôle de périmètre.
"""

import hashlib
import io
import json
import os
import re
import shutil
import subprocess
import sys

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    sys.stderr.reconfigure(encoding="utf-8", errors="replace")

if not os.path.isfile("pnpm-workspace.yaml"):
    print("✗ À LANCER DEPUIS LA RACINE DU MONOREPO (pnpm-workspace.yaml introuvable).")
    print(f"  dossier courant : {os.getcwd()}")
    print(f"  → python3 neutralisation/{os.path.basename(__file__)}")
    sys.exit(2)

# ⛔ LA PREMIÈRE LIGNE DE LA SORTIE : l'empreinte du fichier qui joue la passe.
EMPREINTE_HARNAIS = hashlib.sha256(open(__file__, "rb").read()).hexdigest()
print(f"empreinte du harnais (sha256) : {EMPREINTE_HARNAIS}  ({os.path.basename(__file__)})")

SAUVEGARDE = ".neutralisation-r76"
MANIFESTE = os.path.join(SAUVEGARDE, "manifeste.json")
JOURNAUX = os.path.join(".neutralisation-journaux", "r76")  # ignoré par git ; ce qu'une décision cite se COPIE (D291), MASQUÉ
ANSI = re.compile(r"\x1b\[[0-9;]*m")
VITEST_ATTENDU = "v3.2.7"
DECOUVERTE = os.environ.get("R76_DECOUVERTE") == "1"
# `R76_FILTRE="N-,F-"` ne joue que les cibles dont l'identifiant commence par l'un de ces préfixes — POUR LA DÉCOUVERTE SEULEMENT : une campagne filtrée n'est pas une campagne verte.
FILTRE = [p for p in os.environ.get("R76_FILTRE", "").split(",") if p]
# `R76_SEULEMENT="N-3,N-4"` rejoue certaines cibles (reprise après un arrêt externe) : DÉCLARÉE, jamais après une modification du harnais (alors : EN ENTIER).
SEULEMENT = [p for p in os.environ.get("R76_SEULEMENT", "").split(",") if p]


def _vitest(paquet: str, fichier: str) -> list[str]:
    return ["pnpm", "--filter", paquet, "exec", "vitest", "run", fichier]


def _vitest_int(fichier: str) -> list[str]:
    # ⚠ `pnpm exec vitest run -c vitest.config.int.ts` échoue sur TOUT fichier d'intégration (« Nest can't resolve dependencies of the JwtAuthGuard »), mesuré à D349 ; la porte passe par le script du paquet.
    return ["pnpm", "--filter", "@zwadj/api", "run", "test:int", fichier]


MESURES = {
    # ── unitaires : la session pure, le verdict du garde, la claim du jeton, les gardes de SOURCE ; le client d'API et les deux consommateurs du login.
    "session": _vitest("@zwadj/api", "src/mfa/mfa-session.spec.ts"),
    "acces": _vitest("@zwadj/api", "src/auth/admin-access-mfa.spec.ts"),
    "jwt": _vitest("@zwadj/api", "src/auth/jwt-auth.guard.spec.ts"),
    "source-mfa": _vitest("@zwadj/api", "src/mfa/mfa-source-guard.spec.ts"),
    "client-api": _vitest("@zwadj/api-client", "src/auth-client.test.ts"),
    "pro": _vitest("@zwadj/pro", "src/auth/auth-context-mfa.test.tsx"),
    "client": _vitest("@zwadj/client", "src/lib/auth/auth-context-mfa.test.tsx"),
    # ── l'intégration (`--int`) : PostgreSQL réel, la base de test, le drapeau levé par l'option de test (R-1).
    "int-login": _vitest_int("test/int/admin-mfa-login.int-spec.ts"),
}
MESURES_INT = {"int-login"}
MESURES_E2E: set[str] = set()
MODE = {nom: ("e2e" if nom in MESURES_E2E else "vitest") for nom in MESURES}
AVEC_INT = "--int" in sys.argv
AVEC_E2E = "--e2e" in sys.argv

SESSION = "apps/api/src/mfa/mfa-session.ts"
DEFIS = "apps/api/src/mfa/admin-mfa-challenges.prisma.ts"
SERVICE_MFA = "apps/api/src/auth/admin-mfa-login.service.ts"
SERVICE = "apps/api/src/auth/auth.service.ts"
CONTROLEUR = "apps/api/src/auth/auth.controller.ts"
ACCES = "apps/api/src/auth/admin-access.ts"
LECTEUR = "apps/api/src/auth/admin-account.prisma.ts"
GARDE = "apps/api/src/auth/roles.guard.ts"
JWT = "apps/api/src/auth/jwt-auth.guard.ts"
CLIENT_API = "packages/api-client/src/auth-client.ts"
CTX_PRO = "apps/pro/src/auth/auth-context.tsx"
CTX_CLIENT = "apps/client/src/lib/auth/auth-context.tsx"

CIBLES: list[dict] = []


def cible(libelle: str, fichier: str, avant: str, apres: str, mesures: dict[str, str], genre: str = "substitution") -> None:
    """`mesures` : {nom de mesure → sous-chaîne du titre du test qui doit rougir}. Chaque mesure doit mordre.
    `genre` (D286 — chaque genre a SON arithmétique) : « substitution » = ancre 1→0 ET marqueur n→n+1 ; « insertion » = le remplacement CONTIENT l'ancre, qui doit
    donc SURVIVRE (1→1) tandis que le marqueur passe de n à n+1."""
    CIBLES.append({"libelle": libelle, "fichier": fichier, "avant": avant, "apres": apres, "mesures": mesures, "genre": genre})


A_DECOUVRIR = "?"
# Les titres RELEVÉS (R76_DECOUVERTE=1) : un littéral du harnais, jamais un fichier à côté.
TITRES_RELEVES: dict[str, str] = {
    'L-1:int-login': 'un ADMIN qui donne son seul mot de passe ne reçoit ni jeton',
    'L-2:int-login': "un CLIENT et un PRO ne voient JAMAIS de défi : la session d'",
    'L-2:session': 'drapeau levé : un ADMIN doit passer par un défi ; un CLIENT',
    'L-3:int-login': "sans facteur, le défi est d'INSCRIPTION (ENROLL) — et il n'o",
    'L-3:session': 'la finalité : VERIFY si le compte a un facteur, ENROLL sinon',
    'L-4:int-login': 'un ADMIN qui donne son seul mot de passe ne reçoit ni jeton',
    'L-5:int-login': '« se souvenir de moi » décoché est porté par le défi, puis p',
    'L-6:int-login': 'un ADMIN qui donne son seul mot de passe ne reçoit ni jeton',
    'L-7:int-login': 'un ADMIN qui donne son seul mot de passe ne reçoit ni jeton',
    'V-1:session': 'drapeau FERMÉ : refusé sans même réserver le défi (aucun déf',
    'V-2:int-login': "le MÊME 401 MFA_INVALID, à l'octet, pour un défi inconnu, ex",
    'V-2:session': "un défi d'INSCRIPTION présenté à la vérification : refusé (M",
    'V-3:int-login': "un compte rétrogradé entre le login et la vérification n'obt",
    'V-3:session': "le compte relu n'est plus un ADMIN actif (rétrogradé, suspen",
    'V-4:session': 'un défi inconnu, expiré, consommé ou épuisé (la réservation',
    'V-5:int-login': 'le bon code ouvre la session : un jeton à claim (version, da',
    'V-5:session': "le bon code : la claim est la version ET la date d'inscripti",
    'V-6:session': 'une réservation REFUSÉE (pause, verrou, aucun facteur) : ref',
    'V-7:int-login': "le MÊME 401 MFA_INVALID, à l'octet, pour un défi inconnu, ex",
    'V-8:int-login': 'le budget du défi : la tentative se réserve AVANT la vérific',
    'V-9:int-login': 'DEUX codes de secours valides, en parallèle, sur le même déf',
    'R-1:int-login': "un CLIENT connecté puis PROMU ADMIN n'obtient pas de jeton A",
    'R-2:int-login': "une ligne d'administrateur SANS preuve est refusée — à la ro",
    'R-3:int-login': 'un ADMIN vérifié renouvelle : la preuve est COPIÉE sur la li',
    'R-4:int-login': "une ligne dont la preuve PRÉCÈDE l'inscription du facteur co",
    'R-4:session': "drapeau levé, une preuve ANTÉRIEURE à l'inscription du facte",
    'R-5:int-login': "une ligne d'administrateur SANS preuve est refusée — à la ro",
    'R-5:session': "drapeau levé, un ADMIN dont la ligne n'a AUCUNE preuve (prom",
    'G-1:int-login': 'un jeton ADMIN SANS claim est refusé sur une route ADMIN (40',
    'G-1:acces': 'un jeton SANS claim (émis drapeau fermé, ou sans preuve) : r',
    'G-2:acces': 'une version DIFFÉRENTE (remise à zéro puis réinscription) :',
    'G-3:int-login': "remise à zéro puis réinscription, MÊME version, date d'inscr",
    'G-3:acces': "la MÊME version, une date d'inscription DIFFÉRENTE (la renai",
    'G-4:int-login': 'un jeton ADMIN SANS claim est refusé sur une route ADMIN (40',
    'G-5:int-login': 'le bon code ouvre la session : un jeton à claim (version, da',
    'G-6:int-login': 'R-4 : la relecture du garde est UNE requête SQL (journal des',
    'J-1:int-login': 'le bon code ouvre la session : un jeton à claim (version, da',
    'J-1:jwt': "token d'administrateur vérifié : la claim `mfa` (version, da",
    'J-2:jwt': "une claim `mfa` mal formée n'est PAS attachée (elle ne peut",
    'K-1:client-api': 'un DÉFI au login : le client le rend tel quel et ne garde AU',
    'K-2:client-api': 'verifyMfa : POST /auth/mfa/verify { challengeToken, code } ;',
    'K-3:pro': 'un DÉFI : le fournisseur reste anonyme, sans utilisateur, et',
    'K-3:client-api': 'requireSession : une session passe telle quelle ; un défi LÈ',
    'K-3:client': 'un DÉFI : le fournisseur reste anonyme, sans utilisateur, et',
    'K-4:pro': 'un DÉFI : le fournisseur reste anonyme, sans utilisateur, et',
    'K-4:client-api': "login stocke l'access token en mémoire ; /me part avec le Be",
    'K-4:client': 'un DÉFI : le fournisseur reste anonyme, sans utilisateur, et',
    'K-5:pro': 'un DÉFI : le fournisseur reste anonyme, sans utilisateur, et',
    'K-6:client': 'un DÉFI : le fournisseur reste anonyme, sans utilisateur, et',
    'S-1:source-mfa': "aucune horloge de l'API (MD-5 : le temps est celui de la bas",
    'S-2:source-mfa': "les modules PURS n'importent que `node:crypto`"
}


def T(cle: str) -> str:
    """Le titre relevé d'une mesure pour une cible (R76_DECOUVERTE=1) : `?` tant qu'il n'est pas relevé."""
    return TITRES_RELEVES.get(cle, A_DECOUVRIR)


# ═══ LES CIBLES (rang 76, D374) — `docs/preuves/D374/modes-de-defaillance.md`, colonne « cible » ; les titres se RELÈVENT par `R76_DECOUVERTE=1` ═══════════════

# ── L — le login rend un défi (MD-A, MD-A2, MD-J).
cible("L-1. ⛔ le login d'un ADMIN rend une SESSION au lieu d'un défi (S-415)", SERVICE,
      "if (this.adminMfa.needsChallenge(user.role)) {", "if (this.adminMfa.needsChallenge(user.role) && user.id === \"\") {", {"int-login": T("L-1:int-login")})
cible("L-2. ⛔ un CLIENT et un PRO reçoivent aussi un défi (MD-A2)", SESSION,
      'return enforced && role === "ADMIN";', "return enforced;", {"session": T("L-2:session"), "int-login": T("L-2:int-login")})
cible("L-3. ⛔ un compte SANS facteur reçoit un défi de vérification au lieu d'inscription", SESSION,
      'return hasFactor ? "VERIFY" : "ENROLL";', 'return "VERIFY";', {"session": T("L-3:session"), "int-login": T("L-3:int-login")})
cible("L-4. ⛔ le jeton de défi est écrit EN CLAIR en base (MD-J)", SERVICE_MFA,
      "tokenHash: this.tokens.hash(challengeToken), purpose,", "tokenHash: challengeToken, purpose,", {"int-login": T("L-4:int-login")})
cible("L-5. ⛔ « se souvenir de moi » n'est plus porté par le défi", SERVICE_MFA,
      "purpose, persistent, ttlMinutes: MFA_LIMITS.CHALLENGE_TTL_MINUTES", "purpose, persistent: true, ttlMinutes: MFA_LIMITS.CHALLENGE_TTL_MINUTES", {"int-login": T("L-5:int-login")})
cible("L-6. ⛔ le défi vit plus de cinq minutes", SERVICE_MFA,
      "ttlMinutes: MFA_LIMITS.CHALLENGE_TTL_MINUTES });", "ttlMinutes: MFA_LIMITS.CHALLENGE_TTL_MINUTES * 12 });", {"int-login": T("L-6:int-login")})
cible("L-7. ⛔ le contrôleur pose un cookie sur un défi (S-415)", CONTROLEUR,
      "if (refreshCookie) res.cookie(AUTH.REFRESH_COOKIE_NAME, refreshCookie.value, this.refreshCookieOptions(refreshCookie));",
      'res.cookie(AUTH.REFRESH_COOKIE_NAME, refreshCookie?.value ?? "defi", this.clearCookieOptions());', {"int-login": T("L-7:int-login")})

# ── V — la vérification d'un défi (MD-10, MD-11, MD-F, MD-G, MD-12).
cible("V-1. ⛔ drapeau fermé, la vérification réserve et vérifie quand même", SESSION,
      "  if (!enforced) {", "  if (enforced === null) {", {"session": T("V-1:session")})
cible("V-2. ⛔ un défi d'INSCRIPTION ouvre une session à la vérification (MD-10)", SESSION,
      'if (defi === null || defi.purpose !== "VERIFY") {', "if (defi === null) {", {"session": T("V-2:session"), "int-login": T("V-2:int-login")})
cible("V-3. ⛔ le compte n'est plus relu : un ADMIN rétrogradé entre le login et la vérification obtient une session (MD-F)", SESSION,
      'if (compte === null || compte.status !== "ACTIVE" || compte.role !== "ADMIN") {', "if (compte === null) {", {"session": T("V-3:session"), "int-login": T("V-3:int-login")})
cible("V-4. ⛔ un défi inconnu ne paie plus de calcul (MD-11 : le nombre de calculs trahit la cause)", SESSION,
      'if (defi === null || defi.purpose !== "VERIFY") {\n    ports.payDummyCost(code);', 'if (defi === null || defi.purpose !== "VERIFY") {\n    void ports;', {"session": T("V-4:session")})
cible("V-5. ⛔ la claim ne porte plus la date d'inscription du facteur qui a vérifié (LA-1 b)", SESSION,
      "claim: { v: r.version, at: r.enrolledAtMs } };", "claim: { v: r.version, at: 0 } };", {"session": T("V-5:session"), "int-login": T("V-5:int-login")})
cible("V-6. ⛔ une réservation de facteur refusée ne paie plus de calcul factice (MD-11)", SESSION,
      "  if (r === null || !r.reserved) {\n    payDummyCost(code);", "  if (r === null || !r.reserved) {\n    void payDummyCost;", {"session": T("V-6:session")})
cible("V-7. ⛔ un défi EXPIRÉ se réserve encore (MD-10)", DEFIS,
      "consumed_at IS NULL AND expires_at > now() AND attempts <", "consumed_at IS NULL AND attempts <", {"int-login": T("V-7:int-login")})
cible("V-8. ⛔ le budget du défi passe de cinq à six essais (MD-G)", SERVICE_MFA,
      "this.challenges.reserve(tokenHash, MFA_LIMITS.CHALLENGE_MAX_ATTEMPTS),\n        readAccount:", "this.challenges.reserve(tokenHash, MFA_LIMITS.CHALLENGE_MAX_ATTEMPTS + 1),\n        readAccount:", {"int-login": T("V-8:int-login")})
cible("V-9. ⛔ la consommation du défi n'est plus un check-and-set : deux vérifications simultanées ouvrent deux sessions (MD-12)", DEFIS,
      "WHERE id = ${challengeId}::uuid AND consumed_at IS NULL`;", "WHERE id = ${challengeId}::uuid`;", {"int-login": T("V-9:int-login")})

# ── R — le renouvellement (MD-6, le trou du § 1.2 C et D).
cible("R-1. ⛔ le renouvellement ne refuse plus une ligne d'ADMIN sans preuve (MD-6 a, c)", SERVICE,
      "if (!mfa.ok) throw this.unauthenticated();", "if (mfa.ok === null) throw this.unauthenticated();", {"int-login": T("R-1:int-login")})
cible("R-2. ⛔ la GRÂCE est jugée avant la preuve : une ligne rotée d'ADMIN sans preuve rend un jeton (LA-3)", SERVICE,
      "    const mfa = await this.adminMfa.refreshVerdict(user.role, user.id, row.mfaVerifiedAt);",
      "    if (row.revokedAt) return this.graceResult(row, user, undefined);\n    const mfa = await this.adminMfa.refreshVerdict(user.role, user.id, row.mfaVerifiedAt);",
      {"int-login": T("R-2:int-login")}, "insertion")
cible("R-3. ⛔ la rotation ne copie plus la preuve sur la ligne neuve (MD-6 b)", SERVICE,
      "persistent: row.persistent, mfaVerifiedAt: row.mfaVerifiedAt }", "persistent: row.persistent }", {"int-login": T("R-3:int-login")})
cible("R-4. ⛔ une preuve ANTÉRIEURE au facteur courant est acceptée (MD-6 e, LA-4)", SESSION,
      "if (input.mfaVerifiedAtMs < input.factor.at) return { ok: false };", "if (input.mfaVerifiedAtMs < 0) return { ok: false };", {"session": T("R-4:session"), "int-login": T("R-4:int-login")})
cible("R-5. ⛔ une ligne SANS preuve est acceptée quand le facteur existe (MD-6 a)", SESSION,
      "if (input.mfaVerifiedAtMs === null || input.factor === null) return { ok: false };",
      "if (input.factor === null) return { ok: false };\n  if (input.mfaVerifiedAtMs === null) return { ok: true, claim: input.factor };", {"session": T("R-5:session"), "int-login": T("R-5:int-login")})

# ── G — le garde compare la claim au facteur (MD-13, MD-I, R-4).
cible("G-1. ⛔ drapeau levé, le garde n'exige plus la claim d'un ADMIN (MD-I)", ACCES,
      'if (mfa.enforced && fresh.role === "ADMIN" && !claimDuFacteur(mfa.claim, fresh)) return { ok: false };',
      'if (mfa.enforced && fresh.role === "PERSONNE" && !claimDuFacteur(mfa.claim, fresh)) return { ok: false };', {"acces": T("G-1:acces"), "int-login": T("G-1:int-login")})
cible("G-2. ⛔ la claim n'est plus comparée à la VERSION du facteur (MD-13)", ACCES,
      "return claim.v === fresh.mfaVersion && claim.at === fresh.mfaEnrolledAtMs;", "return claim.at === fresh.mfaEnrolledAtMs;", {"acces": T("G-2:acces")})
cible("G-3. ⛔ la claim n'est plus comparée à la DATE d'inscription : un facteur réinscrit avec la même version garde les jetons d'avant (LA-1 b)", ACCES,
      "return claim.v === fresh.mfaVersion && claim.at === fresh.mfaEnrolledAtMs;", "return claim.v === fresh.mfaVersion;", {"acces": T("G-3:acces"), "int-login": T("G-3:int-login")})
cible("G-4. ⛔ le garde ignore le drapeau (il passe « fermé » au verdict)", GARDE,
      "{ enforced: this.mfaEnforced, claim: user.mfa }", "{ enforced: false, claim: user.mfa }", {"int-login": T("G-4:int-login")})
cible("G-5. ⛔ la relecture ne lit plus le facteur : un administrateur vérifié est refusé partout", LECTEUR,
      "f.version AS mfa_version", "NULL::int AS mfa_version", {"int-login": T("G-5:int-login")})
cible("G-6. ⛔ la relecture émet DEUX requêtes (R-4)", LECTEUR,
      "    const lignes = await this.prisma.$queryRaw<LigneDuCompte[]>`",
      "    await this.prisma.$queryRaw`SELECT 1`;\n    const lignes = await this.prisma.$queryRaw<LigneDuCompte[]>`", {"int-login": T("G-6:int-login")}, "insertion")

# ── J — la claim du jeton à la requête.
cible("J-1. ⛔ la claim ne passe plus du jeton à la requête", JWT,
      "const mfa = claimMfa(payload.mfa);", "const mfa = claimMfa(undefined);", {"jwt": T("J-1:jwt"), "int-login": T("J-1:int-login")})
cible("J-2. ⛔ une claim mal formée est attachée telle quelle", JWT,
      'return typeof v === "number" && typeof at === "number" ? { v, at } : undefined;', "return { v: v as number, at: at as number };", {"jwt": T("J-2:jwt")})

# ── K — le client d'API et les deux consommateurs (MD-20).
cible("K-1. ⛔ le client garde le « jeton » d'un défi", CLIENT_API,
      "accessToken = isMfaChallenge(outcome) ? null : outcome.accessToken;", "accessToken = (outcome as { accessToken: string }).accessToken;", {"client-api": T("K-1:client-api")})
cible("K-2. ⛔ verifyMfa ne garde pas le jeton de la session", CLIENT_API,
      'const session = await raw<MfaVerifyResponse>("/auth/mfa/verify", { method: "POST", body: input });\n      accessToken = session.accessToken;',
      'const session = await raw<MfaVerifyResponse>("/auth/mfa/verify", { method: "POST", body: input });\n      void session.accessToken;', {"client-api": T("K-2:client-api")})
cible("K-3. ⛔ requireSession laisse passer un défi (code PARTAGÉ : les deux consommateurs doivent rougir)", CLIENT_API,
      "if (isMfaChallenge(outcome)) throw new MfaRequiredError();", "if (isMfaChallenge(outcome) && outcome.purpose === \"AUCUNE\") throw new MfaRequiredError();",
      {"client-api": T("K-3:client-api"), "pro": T("K-3:pro"), "client": T("K-3:client")})
cible("K-4. ⛔ le discriminant de l'union est inversé", CLIENT_API,
      "return (outcome as Partial<MfaChallengeResponse>).mfaRequired === true;", "return (outcome as Partial<MfaChallengeResponse>).mfaRequired === undefined;",
      {"client-api": T("K-4:client-api"), "pro": T("K-4:pro"), "client": T("K-4:client")})
cible("K-5. ⛔ le Pro ouvre une session sur un défi", CTX_PRO,
      "const session = requireSession(await api.login(input));", "const session = (await api.login(input)) as { user: AuthUserDTO };", {"pro": T("K-5:pro")})
cible("K-6. ⛔ le site client ouvre une session sur un défi", CTX_CLIENT,
      "const session = requireSession(await api.login(input));", "const session = (await api.login(input)) as { user: AuthUserDTO };", {"client": T("K-6:client")})

# ── S — les gardes de SOURCE de `src/mfa/`.
cible("S-1. ⛔ une horloge de l'API dans le module pur de la session (MD-5)", SESSION,
      "export function loginNeedsMfa(", "export const D374_HORLOGE = Date.now();\nexport function loginNeedsMfa(", {"source-mfa": T("S-1:source-mfa")}, "insertion")
cible("S-2. ⛔ le module pur de la session importe la base (D187)", SESSION,
      'import { verifyTotp } from "./totp";', 'import { verifyTotp } from "./totp";\nimport { PrismaService } from "../prisma/prisma.service";\nexport type D374_BASE = PrismaService;', {"source-mfa": T("S-2:source-mfa")}, "insertion")


def _est_int(c: dict) -> bool:
    return any(_mesure_de(m) in MESURES_INT for m in c["mesures"])


def _est_e2e(c: dict) -> bool:
    return any(_mesure_de(m) in MESURES_E2E for m in c["mesures"])


def _jouees() -> list[dict]:
    """Les cibles jouées. Sans `--int`, les cibles d'INTÉGRATION (PostgreSQL réel) ne sont pas jouées : elles sont COMPTÉES comme telles, jamais comme mordues.
    ⚠ Une cible qui a une mesure d'intégration ET une mesure unitaire n'est jouée qu'avec `--int` : ses deux mesures se jugent ensemble."""
    return [{**c, "mesures": dict(c["mesures"])} for c in CIBLES if (AVEC_INT or not _est_int(c)) and (AVEC_E2E or not _est_e2e(c))]


def _mesure_de(cle: str) -> str:
    return cle.split("#")[0]


def _binaire(nom: str) -> str:
    """Résout l'exécutable AVANT `subprocess.run` (Windows : `pnpm.cmd`)."""
    return shutil.which(nom) or nom


def lancer(mesure: str) -> tuple[int, str]:
    cmd = MESURES[_mesure_de(mesure)]
    r = subprocess.run([_binaire(cmd[0]), *cmd[1:]], capture_output=True, text=True, encoding="utf-8", errors="replace", env={**os.environ, "NO_COLOR": "1", "FORCE_COLOR": "0"})
    return r.returncode, ANSI.sub("", (r.stdout or "") + "\n" + (r.stderr or ""))


def lire_vitest(sortie: str, titre: str | None) -> tuple[str, str]:
    """Rend (verdict, détail). Verdicts : VERT, ROUGE, MORD, SANS-TITRE, PAS-ASSERTION, NON-DÉMARRÉE, VERSION.
    Copie du lecteur de `neutralize-r43.py` (calibré par D316 et D325) — mêmes verdicts, mêmes bras de calibration ci-dessous."""
    if f"RUN  {VITEST_ATTENDU}" not in sortie:
        m = re.search(r"RUN\s+(v\S+)", sortie)
        return "VERSION", f"vitest {m.group(1) if m else 'introuvable'}, {VITEST_ATTENDU} attendu"
    ligne = re.search(r"^\s*Tests\s+(.*)$", sortie, re.M)
    if not ligne:
        return "NON-DÉMARRÉE", "aucune ligne « Tests »"
    echecs = int(m.group(1)) if (m := re.search(r"(\d+) failed", ligne.group(1))) else 0
    passes = int(m.group(1)) if (m := re.search(r"(\d+) passed", ligne.group(1))) else 0
    if passes + echecs == 0:
        return "NON-DÉMARRÉE", f"exécutés 0 ({ligne.group(0).strip()})"
    if titre is None or echecs == 0:
        return ("VERT" if echecs == 0 else "ROUGE"), f"passés {passes} · en échec {echecs}"
    if not any("×" in l and titre in l for l in sortie.splitlines()):
        return "SANS-TITRE", f"en échec {echecs}, aucun « × » ne porte « {titre} »"
    lignes = sortie.splitlines()
    premiere = "—"
    for i, l in enumerate(lignes):
        if l.strip().startswith("FAIL ") and titre in l:
            premiere = next((x.strip() for x in lignes[i + 1:] if x.strip() and not x.strip().startswith("FAIL ")), "—")
            break
    if premiere.startswith("AssertionError"):
        return "MORD", f"passés {passes} · en échec {echecs} · {premiere[:140]}"
    # ⛔ (D352, S-192 REFUSÉE) : une erreur de REQUÊTE de Testing Library (`TestingLibraryElementError`, « Unable to find an element… ») n'est PLUS une morsure — comme un plantage (`TypeError`, délai dépassé,
    # plafond de console) elle tombe ici en PAS-ASSERTION, et la cible est MUETTE : la garde doit recevoir une assertion NATIVE dans son test (`apps/pro/src/test-support/native-presence.ts`).
    return "PAS-ASSERTION", f"première ligne du bloc : {premiere[:140]}"


def echecs_de(sortie: str) -> list[tuple[str, str]]:
    """Mode DÉCOUVERTE : (titre, première ligne de son bloc) pour chaque test en échec. Les en-têtes REGROUPÉS partagent le message qui les suit."""
    lignes = sortie.splitlines()
    rendus: list[tuple[str, str]] = []
    i = 0
    while i < len(lignes):
        if lignes[i].strip().startswith("FAIL ") and ">" in lignes[i]:
            titres = []
            while i < len(lignes) and (lignes[i].strip().startswith("FAIL ") or not lignes[i].strip()):
                if lignes[i].strip():
                    titres.append(lignes[i].strip())
                i += 1
            message = lignes[i].strip() if i < len(lignes) else "—"
            rendus += [(t, message) for t in titres]
        else:
            i += 1
    return rendus


def lire_playwright(sortie: str, titre: str | None) -> tuple[str, str]:
    """Copie du lecteur de `neutralize-r49.py` (calibré D323, D347) : une assertion web-first de Playwright qui expire EST un échec d'assertion si le bloc d'erreur porte l'appel `expect(` (décision du relecteur de D323)."""
    echecs = [l for l in sortie.splitlines() if re.match(r"^\s+x\s+\d+ \[chromium\]", l)]
    oks = [l for l in sortie.splitlines() if re.match(r"^\s+ok\s+\d+ \[chromium\]", l)]
    if not echecs and not oks:
        return "NON-DÉMARRÉE", "aucune ligne de test [chromium] (serveurs ? base ?)"
    if titre is None or not echecs:
        return ("VERT" if not echecs else "ROUGE"), f"ok {len(oks)} · x {len(echecs)}"
    if not any(titre in l for l in echecs):
        return "SANS-TITRE", f"x {len(echecs)}, aucun ne porte « {titre} »"
    # Un `beforeAll` en échec marque le test « x … (0ms) » : son CORPS n'a jamais tourné — mesure NON DÉMARRÉE, le harnais refuse de juger (D298, D312).
    if any(titre in l and l.rstrip().endswith("(0ms)") for l in echecs):
        return "NON-DÉMARRÉE", "le test visé a échoué en 0 ms : son corps n'a pas tourné (crochet en échec)"
    bloc = re.search(rf"\d+\) \[chromium\] .*{re.escape(titre)}.*?\n(.*?)attachment #1", sortie, re.S)
    texte = bloc.group(1) if bloc else ""
    if "expect(" not in texte:
        return "PAS-ASSERTION", "le bloc d'erreur ne porte pas « expect( »"
    premiere = next((l.strip() for l in texte.splitlines() if l.strip().startswith("Error:")), "—")
    return "MORD", f"ok {len(oks)} · x {len(echecs)} · {premiere[:140]}"


def lire(mesure: str, sortie: str, titre: str | None) -> tuple[str, str]:
    return lire_playwright(sortie, titre) if MODE[mesure] == "e2e" else lire_vitest(sortie, titre)


CALIBRATION_E2E = [
    ("playwright, assertion", "  x  2 [chromium] › specs\\a.e2e.ts:1:1 › titre (1.0s)\n\n  1) [chromium] › specs\\a.e2e.ts:1:1 › titre \n\n    Error: message\n\n    Timed out 7000ms waiting for expect(locator).toHaveCount(expected)\n\n    attachment #1: screenshot\n", "titre", "MORD"),
    ("playwright, plantage sans expect(", "  x  2 [chromium] › specs\\a.e2e.ts:1:1 › titre (1.0s)\n\n  1) [chromium] › specs\\a.e2e.ts:1:1 › titre \n\n    TypeError: x is not a function\n\n    attachment #1: screenshot\n", "titre", "PAS-ASSERTION"),
    ("playwright, rien d'exécuté", "Error: Timed out waiting 180000ms from config.webServer.\n", "titre", "NON-DÉMARRÉE"),
    ("playwright, crochet en échec (0 ms)", "  x  2 [chromium] › specs\\a.e2e.ts:1:1 › titre (0ms)\n", "titre", "NON-DÉMARRÉE"),
]


# ── CALIBRATION DU LECTEUR, à chaque lancement (D286) — les bras de `neutralize-r43.py`, formes réelles versées sous `docs/preuves/D316/` et `docs/preuves/D304/`.
_V = " RUN  v3.2.7 C:/x\n"
CALIBRATION = [
    ("en-têtes REGROUPÉS puis AssertionError", _V
     + "   × d > 93 jour(s) : t 8ms\n   × d > 182 jour(s) : t 1ms\n"
       " FAIL  a.test.ts > d > 93 jour(s) : t\n FAIL  a.test.ts > d > 182 jour(s) : t\n"
       "AssertionError: expected false to be true // Object.is equality\n      Tests  7 failed | 9 passed (16)\n",
     "182 jour(s) : t", "MORD"),
    ("plantage (TypeError)", _V
     + "   × d > t 219ms\n FAIL  a.test.ts > d > t\nTypeError: .toMatch() expects to receive a string, but got undefined\n"
       "      Tests  1 failed | 18 passed (19)\n", "t", "PAS-ASSERTION"),
    ("erreur de REQUÊTE Testing Library : PAS une morsure (S-192 refusée, D352)", _V
     + "   × d > t 1105ms\n FAIL  a.test.ts > d > t\nTestingLibraryElementError: Unable to find an element with the text: x\n"
       "      Tests  1 failed | 13 passed (14)\n", "t", "PAS-ASSERTION"),
    ("plantage à l'intérieur du rendu (TypeError), même si le DOM est vide ensuite", _V
     + "   × d > t 40ms\n FAIL  a.test.ts > d > t\nTypeError: Cannot read properties of undefined (reading 'x')\n"
       "      Tests  1 failed | 13 passed (14)\n", "t", "PAS-ASSERTION"),
    ("rien d'exécuté sous filtre", _V + "      Tests  25 skipped (25)\n", "t", "NON-DÉMARRÉE"),
    ("autre version", " RUN  v3.2.6 C:/x\n      Tests  1 failed (1)\n", "t", "VERSION"),
    ("crochet en échec (bloc de FICHIER, 1 skipped)", _V
     + " Test Files  1 failed (1)\n      Tests  1 skipped (1)\n FAIL  cas/crochet.cas.ts [ cas/crochet.cas.ts ]\n"
       "Error: crochet en panne\n", "t", "NON-DÉMARRÉE"),
    ("le titre attendu n'échoue pas (un autre, si)", _V
     + "   × d > une autre garde 3ms\n FAIL  a.test.ts > d > une autre garde\nAssertionError: expected 1 to be 2\n"
       "      Tests  1 failed | 4 passed (5)\n", "garde visée par la cible", "SANS-TITRE"),
    ("délai dépassé (jamais une morsure)", _V
     + "   × d > t 5001ms\n FAIL  a.test.ts > d > t\nError: Test timed out in 5000ms.\n      Tests  1 failed | 7 passed (8)\n", "t", "PAS-ASSERTION"),
    ("plafond de console (Error de test-setup, pas une assertion)", _V
     + "   × d > t 30ms\n FAIL  a.test.ts > d > t\nError: 3 avertissement(s) de console dans un fichier NON exempté.\n      Tests  1 failed | 3 passed (4)\n", "t", "PAS-ASSERTION"),
]


def calibrer() -> bool:
    manques = 0
    for nom, texte, titre, attendu in CALIBRATION:
        verdict, _ = lire_vitest(texte, titre)
        manques += verdict != attendu
        print(f"  calibration {'✓' if verdict == attendu else '✗'} {nom} : {verdict} (attendu {attendu})")
    for nom, texte, titre, attendu in CALIBRATION_E2E:
        verdict, _ = lire_playwright(texte, titre)
        manques += verdict != attendu
        print(f"  calibration {'✓' if verdict == attendu else '✗'} {nom} : {verdict} (attendu {attendu})")
    decouverte = echecs_de(_V + " FAIL  a.test.ts > d > un\n FAIL  a.test.ts > d > deux\nAssertionError: m1\n\n FAIL  a.test.ts > d > trois\nTypeError: m2\n")
    attendu_decouverte = [("FAIL  a.test.ts > d > un", "AssertionError: m1"), ("FAIL  a.test.ts > d > deux", "AssertionError: m1"),
                          ("FAIL  a.test.ts > d > trois", "TypeError: m2")]
    ok = decouverte == attendu_decouverte
    manques += not ok
    print(f"  calibration {'✓' if ok else '✗'} découverte : {len(decouverte)} échec(s) lu(s) (attendu 3)")
    print(f"  calibration : {len(CALIBRATION) + len(CALIBRATION_E2E) + 1} bras · {manques} manqué(s) (attendu 0)")
    return manques == 0


# ── LE CONTRÔLE DE PÉRIMÈTRE (consigne du rang 76, R-5 : aucun contrat hors du cadrage § 5, aucune migration) — pas une mutation : une COMPARAISON sur la plage CLOSE (S-373).
SHA_DEPART = "31c8c3d08ef43e9d87716ecfb711e57960ec1800"
SHA_FIN = "3c1eabf"
TABLE = (
    "apps/api/src/auth/auth.service.ts", "apps/api/src/auth/auth.controller.ts", "apps/api/src/auth/auth.module.ts", "apps/api/src/auth/auth.types.ts", "apps/api/src/auth/auth.throttle.ts",
    "apps/api/src/auth/jwt-auth.guard.ts", "apps/api/src/auth/roles.guard.ts", "apps/api/src/auth/admin-access.ts", "apps/api/src/auth/admin-account.prisma.ts", "apps/api/src/auth/admin-mfa-login.service.ts",
    "apps/api/src/config/env.ts", "apps/api/src/mfa/mfa-store.types.ts", "apps/api/src/mfa/admin-mfa-store.prisma.ts", "apps/api/src/mfa/mfa-session.ts", "apps/api/src/mfa/admin-mfa-challenges.prisma.ts",
    "packages/types/src/auth.ts", "packages/api-client/src/auth-client.ts", "packages/api-client/src/index.ts", "apps/pro/src/auth/auth-context.tsx", "apps/client/src/lib/auth/auth-context.tsx",
    "apps/api/src/mfa/mfa-session.spec.ts", "apps/api/src/auth/admin-access-mfa.spec.ts", "apps/api/test/int/admin-mfa-login.int-spec.ts", "apps/pro/src/auth/auth-context-mfa.test.tsx",
    "apps/client/src/lib/auth/auth-context-mfa.test.tsx", "apps/api/src/mfa/mfa-verifier.spec.ts", "apps/api/src/mfa/mfa-source-guard.spec.ts", "apps/api/src/auth/admin-routes-source-guard.spec.ts",
    "apps/api/src/auth/roles.guard.spec.ts", "apps/api/src/auth/auth.service.spec.ts", "apps/api/src/auth/google-auth.spec.ts", "apps/api/src/auth/jwt-auth.guard.spec.ts", "apps/api/test/int/helpers.ts",
    "apps/api/test/int/setup-env.ts", "packages/api-client/src/auth-client.test.ts",
)
PIECES = "docs/preuves/D374/"


def _interdit(chemin: str) -> bool:
    c = chemin.replace("\\", "/")
    return not (c in TABLE or c.startswith(PIECES))


def controle_r2() -> bool:
    """Compare la plage CLOSE du rang 76 (`git diff`) à la table d'ouverture. Calibration à deux bras, en mémoire. Le contrôle imprime ce qu'il a COMPARÉ (D290)."""
    positifs = ["apps/api/prisma/migrations/x/migration.sql", "apps/api/prisma/schema.prisma", "apps/api/src/app.module.ts", "apps/pro/src/admin/a.tsx", "packages/i18n/messages/fr.json",
                "e2e/specs/a.e2e.ts", "docs/preuves/D373/a.md", "apps/api/src/auth/auth.service.ts.bak"]
    negatifs = list(TABLE[:3]) + ["apps/api/src/mfa/mfa-session.ts", "packages/types/src/auth.ts", "docs/preuves/D374/rouges/avant-int.txt"]
    cal_pos, cal_neg = all(_interdit(p) for p in positifs), not any(_interdit(n) for n in negatifs)
    if not (cal_pos and cal_neg):
        print(f"  contrôle de périmètre ✗ calibration manquée (positifs {cal_pos}, négatifs {cal_neg})")
        return False
    r = subprocess.run(["git", "diff", "--name-only", SHA_DEPART, SHA_FIN], capture_output=True, text=True, encoding="utf-8", errors="replace")
    if r.returncode != 0:
        print(f"  contrôle de périmètre ✗ `git` a échoué : {r.stderr.strip()[:200]}")
        return False
    fichiers = sorted({l.strip() for l in r.stdout.splitlines() if l.strip()})
    if not fichiers:
        print("  contrôle de périmètre ✗ plage vide : 0 fichier examiné — un contrôle qui ne parcourt rien ne dit rien")
        return False
    interdits = [f for f in fichiers if _interdit(f)]
    ok = not interdits
    print(f"  contrôle de périmètre {'✓' if ok else '✗'} {len(fichiers)} fichier(s) du rang 76 (`{SHA_DEPART[:7]}..{SHA_FIN[:7]}`) examiné(s) · {len(interdits)} hors de la table (attendu 0) · calibration 2 bras ✓")
    for f in interdits[:10]:
        print(f"      ✗ {f}")
    return ok


def _ecrire_manifeste(actions: list) -> None:
    os.makedirs(SAUVEGARDE, exist_ok=True)
    io.open(MANIFESTE, "w", encoding="utf-8", newline="").write(json.dumps(actions, ensure_ascii=False))


def _defaire(actions: list) -> None:
    for action in reversed(actions):
        io.open(action["chemin"], "w", encoding="utf-8", newline="").write(action["contenu"])


def restaurer_si_interrompu() -> None:
    if os.path.isfile(MANIFESTE):
        actions = json.load(io.open(MANIFESTE, encoding="utf-8"))
        _defaire(actions)
        print(f"↺ arbre restauré après une exécution interrompue ({len(actions)} fichier(s)).")
    shutil.rmtree(SAUVEGARDE, ignore_errors=True)


def empreintes() -> dict[str, str]:
    return {f: hashlib.sha256(open(f, "rb").read()).hexdigest() for f in sorted({c["fichier"] for c in CIBLES})}


def _adapter(texte: str, source: str) -> str:
    """Les ancres multi-lignes sont écrites en `\\n` : un fichier en CRLF les porte en `\\r\\n` (D325 : « un motif multi-lignes doit porter `\\r\\n` »)."""
    return texte.replace("\n", "\r\n") if "\r\n" in source else texte


def verifier_arbre(moment: str, depart: dict[str, str] | None = None) -> bool:
    """Chaque ancre est là, UNE fois ; à l'arrivée, chaque fichier ciblé a l'EMPREINTE du départ (restauration prouvée à l'octet)."""
    ecarts = []
    for c in CIBLES:
        src = io.open(c["fichier"], encoding="utf-8", newline="").read()
        n = src.count(_adapter(c["avant"], src))
        if n != 1:
            ecarts.append(f"{c['libelle'][:5]} : ancre ×{n}")
    if depart is not None:
        maintenant = empreintes()
        ecarts += [f"{f} : empreinte changée" for f in depart if depart[f] != maintenant[f]]
        print(f"  empreintes : {len(depart)} fichier(s) ciblé(s) comparé(s) au départ · {sum(depart[f] != maintenant[f] for f in depart)} différent(s) (attendu 0)")
    if ecarts:
        print(f"✗ ARBRE NON CONFORME {moment} : " + " ; ".join(ecarts))
        return False
    return True


def _entete_journal() -> str:
    """⛔ R-9 : la PREMIÈRE ligne de chaque journal est l'empreinte du harnais."""
    return f"empreinte du harnais (sha256) : {EMPREINTE_HARNAIS}  ({os.path.basename(__file__)})\n"


def main() -> int:
    restaurer_si_interrompu()
    if not calibrer():
        print("✗ ABANDON : le lecteur manque un bras de sa calibration — rien n'est mesuré.")
        return 2
    if not verifier_arbre("AU DÉPART"):
        return 2
    print("contrôle de périmètre (chaque fichier de la plage close du rang 76 est dans la table d’ouverture, ou une pièce de docs/preuves/D374/) :")
    if not controle_r2():
        print("✗ ABANDON : le périmètre n'est pas tenu (le lot a touché un fichier interdit) — rien n'est mesuré.")
        return 2
    if FILTRE and not DECOUVERTE:
        print("✗ R76_FILTRE n'est admis qu'avec R76_DECOUVERTE=1 : une campagne filtrée n'est pas une campagne verte, aucun verdict n'est rendu.")
        return 2
    toutes = _jouees()
    sans_titre = [c["libelle"].split(".")[0] for c in toutes for t in c["mesures"].values() if t == A_DECOUVRIR]
    if sans_titre and not DECOUVERTE:
        print(f"✗ TITRE NON RELEVÉ pour {len(sans_titre)} mesure(s) ({', '.join(sorted(set(sans_titre)))}) : relever par R76_DECOUVERTE=1, puis écrire le titre — aucun verdict n'est rendu sur « ? ».")
        return 2
    actives = [c for c in toutes if (not FILTRE or any(c["libelle"].startswith(p) for p in FILTRE))
               and (not SEULEMENT or c["libelle"].split(".")[0] in SEULEMENT)]
    if SEULEMENT:
        print(f"⚠ REPRISE DÉCLARÉE : seules les cibles {', '.join(SEULEMENT)} sont jouées (R76_SEULEMENT) — jamais après une modification du harnais.")
    depart = empreintes()
    os.makedirs(JOURNAUX, exist_ok=True)
    mesures_utilisees = sorted({_mesure_de(m) for c in actives for m in c["mesures"]})
    non_jouees = sum(1 for c in CIBLES if (_est_int(c) and not AVEC_INT) or (_est_e2e(c) and not AVEC_E2E))
    print(f"cibles : {len(CIBLES)} déclarées · {len(actives)} jouées · {non_jouees} non jouée(s) (sans --e2e) · {len(mesures_utilisees)} mesure(s) distincte(s) · {len({c['fichier'] for c in actives})} fichier(s) muté(s)")

    # ── PRÉ-VOL : chaque mesure, SANS mutation, doit être verte et avoir DÉMARRÉ.
    for mesure in mesures_utilisees:
        code, sortie = lancer(mesure)
        io.open(os.path.join(JOURNAUX, f"prevol-{mesure}.log"), "w", encoding="utf-8").write(_entete_journal() + sortie)
        verdict, detail = lire(mesure, sortie, None)
        if code != 0 or verdict != "VERT":
            print(f"✗ PRÉ-VOL {mesure} : code {code}, {verdict} — {detail}")
            print(sortie[-3000:])
            return 2
        print(f"  pré-vol {mesure} : code 0 · {detail}")

    mordu, muettes, erreurs = 0, [], []
    for cible_ in actives:
        chemin = cible_["fichier"]
        source = io.open(chemin, encoding="utf-8", newline="").read()
        avant, apres = _adapter(cible_["avant"], source), _adapter(cible_["apres"], source)
        ancre_avant, marque_avant = source.count(avant), source.count(apres)
        if ancre_avant != 1:
            print(f"✗ {cible_['libelle']}\n   ERREUR DE SCRIPT : {ancre_avant} occurrence(s), 1 attendue dans {chemin}")
            erreurs.append(cible_["libelle"])
            break
        mute = source.replace(avant, apres)
        ancre_apres, marque_apres = mute.count(avant), mute.count(apres)
        ancre_attendue = 1 if cible_["genre"] == "insertion" else 0
        if (ancre_apres, marque_apres) != (ancre_attendue, marque_avant + 1):
            print(f"✗ {cible_['libelle']}\n   MUTATION NON POSÉE : ancre {ancre_avant}→{ancre_apres}, "
                  f"marqueur {marque_avant}→{marque_apres} (attendu 1→{ancre_attendue} et {marque_avant}→{marque_avant + 1}, genre {cible_['genre']})")
            erreurs.append(cible_["libelle"])
            break
        annuler = [{"chemin": chemin, "contenu": source}]
        _ecrire_manifeste(annuler)
        io.open(chemin, "w", encoding="utf-8", newline="").write(mute)
        sorties: dict[str, tuple[int, str]] = {}
        try:
            for mesure in {_mesure_de(m) for m in cible_["mesures"]}:
                sorties[mesure] = lancer(mesure)
        finally:
            _defaire(annuler)
            shutil.rmtree(SAUVEGARDE, ignore_errors=True)
        ident = cible_["libelle"].split(".")[0]
        posee = f"ancre 1→{ancre_attendue} · marqueur {marque_avant}→{marque_avant + 1} · genre {cible_['genre']}"
        # La sortie ENTIÈRE se journalise, après l'empreinte du harnais (R-9) : un rouge qu'on ne peut plus relire se relance sans être lu (D270).
        for mesure, (code, sortie) in sorties.items():
            io.open(os.path.join(JOURNAUX, f"{ident}-{mesure}.log"), "w", encoding="utf-8").write(_entete_journal() + sortie)
        if DECOUVERTE:
            print(f"■ {cible_['libelle']}\n   {posee}")
            for mesure, (code, sortie) in sorties.items():
                verdict, detail = lire(mesure, sortie, None)
                print(f"   [{mesure}] code {code} · {verdict} — {detail}")
                for titre, message in echecs_de(sortie):
                    print(f"      {titre[:200]}\n         ↳ {message[:150]}")
            continue
        verdicts = []
        for cle, titre in cible_["mesures"].items():
            code, sortie = sorties[_mesure_de(cle)]
            verdict, detail = lire(_mesure_de(cle), sortie, titre)
            verdicts.append((cle, code, verdict, detail))
        if any(v in ("NON-DÉMARRÉE", "VERSION") for _, _, v, _ in verdicts):
            for mesure, code, verdict, detail in verdicts:
                print(f"✗ {cible_['libelle']}\n   [{mesure}] MESURE NON DÉMARRÉE ({verdict}) : {detail}")
            erreurs.append(cible_["libelle"])
            break
        if all(v == "MORD" and code != 0 for _, code, v, _ in verdicts):
            mordu += 1
            print(f"✓ {cible_['libelle']}\n   {posee}")
            for mesure, code, verdict, detail in verdicts:
                print(f"   [{mesure}] code {code} · {detail}")
        else:
            muettes.append(cible_["libelle"])
            print(f"✗ {cible_['libelle']}\n   {posee}")
            for mesure, code, verdict, detail in verdicts:
                print(f"   [{mesure}] code {code} · {verdict} — {detail}")

    conforme = verifier_arbre("À L'ARRIVÉE", depart)
    if DECOUVERTE:
        print(f"\nDÉCOUVERTE : {len(actives)} cible(s) jouée(s) sur {len(CIBLES)}, aucun verdict écrit.")
    else:
        print(f"\n{mordu} garde(s) mordue(s) sur {len(actives)} cible(s) jouée(s) · toutes lues en AssertionError (S-192 refusée) · {len(muettes)} muette(s) · {len(erreurs)} non mesurée(s) · {non_jouees} non jouée(s) (sans --e2e) "
              f"(attendu : {len(actives)} sur {len(actives)}, 0, 0, {0 if AVEC_INT else non_jouees})")
    if conforme:
        print("arbre rendu à son état de départ : vérifié.")
    if erreurs or not conforme:
        return 2
    return 1 if muettes else 0


if __name__ == "__main__":
    sys.exit(main())
