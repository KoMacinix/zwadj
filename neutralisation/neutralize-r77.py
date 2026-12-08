#!/usr/bin/env python3
"""Campagne de neutralisation — RANG 77 (D375) : MFA-3, l'inscription d'un administrateur à la MFA (drapeau fermé ; levé par l'option de test, R-1).

Ce que le lot ajoute, et que chaque cible neutralise (`docs/preuves/D375/modes-de-defaillance.md`, colonne « cible ») :
  · le module PUR de l'inscription : le drapeau, la finalité du défi, le haché du code d'inscription (compte, finalité), le calcul payé par issue, le juge (secret lié au compte, pas du code, dix codes de
    secours liés au compte), la claim, la forme du secret (Base32 groupé, lien otpauth) (E-1 à E-18) ;
  · l'ADAPTATEUR sous le verrou du compte : le rôle et le statut relus et verrouillés, le facteur existant, le code d'inscription (expiré, consommé, présenté), la liaison du secret en attente au défi, le
    remplacement par un second `start`, le pas du premier code, la suppression de l'inscription, l'effacement des anciens codes de secours, la preuve de la session, la ligne de journal, le refus du juge (A-1 à A-21) ;
  · le contrôleur, la limite de débit, le service et le client d'API : `no-store`, le cookie, le levier de test, le drapeau passé aux deux fonctions, la claim, les codes de secours rendus, le jeton gardé ou
    effacé par le client (C-1 à C-8, K-1 à K-3) ; les gardes de SOURCE de `src/mfa/` (S-1 à S-4).
Usage, depuis la RACINE du monorepo :
    python3 neutralisation/neutralize-r77.py                  # les cibles unitaires (aucune base) — les autres sont COMPTÉES « non jouées »
    python3 neutralisation/neutralize-r77.py --int            # + l'intégration (PostgreSQL réel, la base de test)
    R77_DECOUVERTE=1 python3 neutralisation/neutralize-r77.py --int   # n'écrit AUCUN verdict : liste les tests qui rougissent, par cible
Codes de sortie : 0 = tout joué, tout a mordu ; 1 = au moins une garde MUETTE ; 2 = pré-vol rouge, ERREUR DE SCRIPT, vitest non attendu, calibration manquée, contrôle de périmètre manqué, ou arbre non conforme.

⛔ L'EMPREINTE DU HARNAIS EN TÊTE DE CHAQUE JOURNAL ; un harnais modifié en cours de campagne ⇒ la campagne rejouée EN ENTIER.
⛔ UNE MORSURE SE LIT, ELLE NE SE DÉDUIT PAS D'UN CODE DE SORTIE (D304, D305, D312, D316, D352) : au moins un test en échec, le titre attendu marqué en échec ET la PREMIÈRE ligne du bloc « FAIL … > titre » une
`AssertionError`. Un plantage, un délai, une collecte à zéro, une erreur de requête de Testing Library : jamais une morsure.
⛔ VITEST 3.2.7 : toute autre version ⇒ refus de juger.
⛔ LA MUTATION SE PROUVE POSÉE (D286) : substitution = ancre 1 → 0 ET marqueur n → n + 1 ; insertion = ancre 1 → 1 ET marqueur n → n + 1. Un remplacement n'est jamais une sous-chaîne de son ancre (D325).
⛔ SURVIVRE À UN SIGNAL : sauvegarde sur DISQUE avant toute mutation, restaurée au démarrage suivant.
⛔ LES TITRES ATTENDUS SE RELÈVENT (`R77_DECOUVERTE=1`), ils ne s'écrivent pas de mémoire.
⛔ LE CONTRÔLE DE PÉRIMÈTRE n'est pas une mutation : une COMPARAISON sur la plage CLOSE du lot (`c87e19e` → le dernier commit de code, S-373) — chaque fichier de la plage est un fichier de la TABLE
d'ouverture (`docs/preuves/D375/table-ouverture.md`), ou une pièce de `docs/preuves/D375/` : aucune migration, aucun autre fichier.
⛔ CE QUE CETTE CAMPAGNE NE MESURE PAS (écrit, pas tu) : (1) l'atomicité de `confirm` : une écriture sortie de la transaction se BLOQUE sur le verrou du compte (`FOR UPDATE` contre `FOR KEY SHARE` des clés
étrangères) — une mutation « hors transaction » est un blocage, jamais une morsure ; elle est MESURÉE par l'intégration (déclencheurs immédiat et différé), non neutralisée ; (2) les compteurs de lignes
vérifiés (consommation du code et du défi, naissance du facteur, dix codes) : sous les verrous ils ne peuvent différer, leur retrait est une mutation équivalente ; (3) la copie de « se souvenir de moi » au
cookie de la session d'inscription (aucun test ne le joue) ; (4) l'e2e : le drapeau ne se lève pas par l'environnement (R-1, LA-16).

POURQUOI IL EXISTE : CLAUDE.md, « une garde qui ne mord pas n'est pas une garde ». Lecteur, calibration et boucle : COPIÉS de `neutralize-r76.py` (lui-même copié de `neutralize-r74.py`, de `neutralize-r72.py`) ;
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

SAUVEGARDE = ".neutralisation-r77"
MANIFESTE = os.path.join(SAUVEGARDE, "manifeste.json")
JOURNAUX = os.path.join(".neutralisation-journaux", "r77")  # ignoré par git ; ce qu'une décision cite se COPIE (D291), MASQUÉ
ANSI = re.compile(r"\x1b\[[0-9;]*m")
VITEST_ATTENDU = "v3.2.7"
DECOUVERTE = os.environ.get("R77_DECOUVERTE") == "1"
# `R77_FILTRE="N-,F-"` ne joue que les cibles dont l'identifiant commence par l'un de ces préfixes — POUR LA DÉCOUVERTE SEULEMENT : une campagne filtrée n'est pas une campagne verte.
FILTRE = [p for p in os.environ.get("R77_FILTRE", "").split(",") if p]
# `R77_SEULEMENT="N-3,N-4"` rejoue certaines cibles (reprise après un arrêt externe) : DÉCLARÉE, jamais après une modification du harnais (alors : EN ENTIER).
SEULEMENT = [p for p in os.environ.get("R77_SEULEMENT", "").split(",") if p]


def _vitest(paquet: str, fichier: str) -> list[str]:
    return ["pnpm", "--filter", paquet, "exec", "vitest", "run", fichier]


def _vitest_int(fichier: str) -> list[str]:
    # ⚠ `pnpm exec vitest run -c vitest.config.int.ts` échoue sur TOUT fichier d'intégration (« Nest can't resolve dependencies of the JwtAuthGuard »), mesuré à D349 ; la porte passe par le script du paquet.
    return ["pnpm", "--filter", "@zwadj/api", "run", "test:int", fichier]


MESURES = {
    # ── unitaires : le module pur de l'inscription, les gardes de SOURCE de `src/mfa/`, le client d'API.
    "enroll": _vitest("@zwadj/api", "src/mfa/mfa-enroll.spec.ts"),
    "source-mfa": _vitest("@zwadj/api", "src/mfa/mfa-source-guard.spec.ts"),
    "client-api": _vitest("@zwadj/api-client", "src/auth-client.test.ts"),
    # ── l'intégration (`--int`) : PostgreSQL réel, la base de test, le drapeau levé par l'option de test (R-1).
    "int-enroll": _vitest_int("test/int/admin-mfa-enroll.int-spec.ts"),
}
MESURES_INT = {"int-enroll"}
MESURES_E2E: set[str] = set()
MODE = {nom: ("e2e" if nom in MESURES_E2E else "vitest") for nom in MESURES}
AVEC_INT = "--int" in sys.argv
AVEC_E2E = "--e2e" in sys.argv

ENROLL = "apps/api/src/mfa/mfa-enroll.ts"
ADAPT = "apps/api/src/mfa/admin-mfa-enrollment.prisma.ts"
SERVICE_MFA = "apps/api/src/auth/admin-mfa-login.service.ts"
SERVICE = "apps/api/src/auth/auth.service.ts"
CONTROLEUR = "apps/api/src/auth/auth.controller.ts"
LIMITES = "apps/api/src/auth/auth.throttle.ts"
CLIENT_API = "packages/api-client/src/auth-client.ts"

CIBLES: list[dict] = []


def cible(libelle: str, fichier: str, avant: str, apres: str, mesures: dict[str, str], genre: str = "substitution") -> None:
    """`mesures` : {nom de mesure → sous-chaîne du titre du test qui doit rougir}. Chaque mesure doit mordre.
    `genre` (D286 — chaque genre a SON arithmétique) : « substitution » = ancre 1→0 ET marqueur n→n+1 ; « insertion » = le remplacement CONTIENT l'ancre, qui doit
    donc SURVIVRE (1→1) tandis que le marqueur passe de n à n+1."""
    CIBLES.append({"libelle": libelle, "fichier": fichier, "avant": avant, "apres": apres, "mesures": mesures, "genre": genre})


A_DECOUVRIR = "?"
# Les titres RELEVÉS (R77_DECOUVERTE=1) : un littéral du harnais, jamais un fichier à côté.
TITRES_RELEVES: dict[str, str] = {
    "E-1:enroll": "drapeau FERMÉ : refus, AUCUN port lu ni écrit (pas même la r",
    "E-1:int-enroll": "avec un défi ENROLL et un code d'inscription semés à la main",
    "E-2:enroll": "drapeau FERMÉ, défi inconnu, défi VERIFY : refus, `confirm`",
    "E-2:int-enroll": "avec un défi ENROLL et un code d'inscription semés à la main",
    "E-3:enroll": "⛔ MD-9g — un défi de finalité VERIFY à `start` : refus, UN c",
    "E-3:int-enroll": "⛔ MD-9g — un défi VERIFY reste refusé à `start` MÊME si le c",
    "E-4:enroll": "drapeau FERMÉ, défi inconnu, défi VERIFY : refus, `confirm`",
    "E-4:int-enroll": "⛔ MD-9g — un défi VERIFY à `confirm` est refusé MÊME si une",
    "E-5:enroll": "succès : le haché du code est celui de `hashMfaCode(ENROLLME",
    "E-5:int-enroll": "200 : le secret en Base32 groupé et le lien otpauth ; en bas",
    "E-6:enroll": "succès : le haché du code est celui de `hashMfaCode(ENROLLME",
    "E-6:int-enroll": "200 : le secret en Base32 groupé et le lien otpauth ; en bas",
    "E-7:enroll": "le port refuse (code faux, compte inéligible, facteur exista",
    "E-8:enroll": "défi inconnu, expiré ou épuisé (la réservation rend null) :",
    "E-9:enroll": "le juge rend le MÊME refus pour un code faux, un code mal fo",
    "E-10:enroll": "le port refuse AVANT d'appeler le juge (compte inéligible, a",
    "E-11:enroll": "⛔ MD-1E — le juge accepte le code du pas COURANT et le rend",
    "E-12:enroll": "⛔ MD-1E — le juge accepte le code du pas COURANT et le rend",
    "E-12:int-enroll": "⛔ MD-1E — le pas du code qui confirme est INSCRIT : le MÊME",
    "E-13:enroll": "succès : le port reçoit la session, le défi, l'habitude `per",
    "E-13:int-enroll": "⛔ MD-14b — les dix codes ne sont en base que HACHÉS (liés au",
    "E-14:enroll": "succès : le port reçoit la session, le défi, l'habitude `per",
    "E-14:int-enroll": "200 : jeton + cookie + dix codes ; UN facteur (version 1), l",
    "E-15:enroll": "succès : le port reçoit la session, le défi, l'habitude `per",
    "E-15:int-enroll": "⛔ MD-R — le jeton porte la claim `{ v, at }` du facteur NEUF",
    "E-16:enroll": "le Base32 groupé : huit groupes de quatre séparés par UNE es",
    "E-17:enroll": "le lien : étiquette encodée, émetteur, et les paramètres que",
    "E-18:enroll": "le lien : étiquette encodée, émetteur, et les paramètres que",
    "A-1:int-enroll": "⛔ MD-7 — rétrogradé (CLIENT) ou suspendu ENTRE le login et `",
    "A-2:int-enroll": "⛔ MD-7 — rétrogradé (CLIENT) ou suspendu ENTRE le login et `",
    "A-3:int-enroll": "rétrogradé (CLIENT) ou suspendu : le même refus, AUCUN facte",
    "A-4:int-enroll": "rétrogradé (CLIENT) ou suspendu : le même refus, AUCUN facte",
    "A-5:int-enroll": "⛔ MD-7 — la rétrogradation écrite NON validée pendant que `s",
    "A-6:int-enroll": "⛔ MD-7 — la rétrogradation (ou la suspension) écrite NON val",
    "A-7:int-enroll": "⛔ MD-9h — un administrateur DÉJÀ inscrit (un facteur est né",
    "A-8:int-enroll": "⛔ MD-9h — un facteur né ENTRE `start` et `confirm` : `confir",
    "A-9:int-enroll": "cinq bras — inconnu (faux), expiré, consommé, d'un AUTRE com",
    "A-10:int-enroll": "cinq bras — inconnu (faux), expiré, consommé, d'un AUTRE com",
    "A-11:int-enroll": "cinq bras — inconnu (faux), expiré, consommé, d'un AUTRE com",
    "A-12:int-enroll": "⛔ MD-9f — UN AUTRE DÉFI du même compte (un second login) ne",
    "A-13:int-enroll": "en séquence : le second REMPLACE le premier ; le secret du p",
    "A-14:int-enroll": "⛔ MD-9a — un code d'inscription qui n'est plus vivant au `co",
    "A-15:int-enroll": "⛔ MD-9a — un code d'inscription devenu PÉRIMÉ entre `start`",
    "A-16:int-enroll": "⛔ MD-1E — le pas du code qui confirme est INSCRIT : le MÊME",
    "A-17:int-enroll": "200 : jeton + cookie + dix codes ; UN facteur (version 1), l",
    "A-18:int-enroll": "⛔ MD-S — d'ANCIENS codes de secours d'un compte sans facteur",
    "A-19:int-enroll": "⛔ MD-R — le jeton porte la claim `{ v, at }` du facteur NEUF",
    "A-20:int-enroll": "200 : jeton + cookie + dix codes ; UN facteur (version 1), l",
    "A-21:int-enroll": "en séquence : le second REMPLACE le premier ; le secret du p",
    "C-1:int-enroll": "⛔ MD-14a — la réponse porte `Cache-Control: no-store` (mesur",
    "C-2:int-enroll": "⛔ MD-14b — `Cache-Control: no-store` sur la réponse de `conf",
    "C-3:int-enroll": "200 : jeton + cookie + dix codes ; UN facteur (version 1), l",
    "C-4:int-enroll": "⛔ MD-9a — le budget du défi (5) : au sixième essai, même le",
    "C-5:int-enroll": "avec un défi ENROLL et un code d'inscription semés à la main",
    "C-6:int-enroll": "avec un défi ENROLL et un code d'inscription semés à la main",
    "C-7:int-enroll": "⛔ MD-R — le jeton porte la claim `{ v, at }` du facteur NEUF",
    "C-8:int-enroll": "200 : jeton + cookie + dix codes ; UN facteur (version 1), l",
    "K-1:client-api": "enrollStart : POST /auth/mfa/enroll/start { challengeToken,",
    "K-2:client-api": "enrollConfirm : POST /auth/mfa/enroll/confirm { challengeTok",
    "K-3:client-api": "enrollConfirm : POST /auth/mfa/enroll/confirm { challengeTok",
    "S-1:source-mfa": "aucune horloge de l'API (MD-5 : le temps est celui de la bas",
    "S-2:source-mfa": "les modules PURS n'importent que `node:crypto`, d'autres mod",
    "S-3:source-mfa": "seuls cinq fichiers de `src` importent la MFA (liste fermée",
    "S-4:source-mfa": "aucun journal (LA-11 : un code, un secret ou une clé ne peuv"
}


def T(cle: str) -> str:
    """Le titre relevé d'une mesure pour une cible (R77_DECOUVERTE=1) : `?` tant qu'il n'est pas relevé."""
    return TITRES_RELEVES.get(cle, A_DECOUVRIR)


# ═══ LES CIBLES (rang 77, D375) — `docs/preuves/D375/modes-de-defaillance.md`, colonne « cible » ; les titres se RELÈVENT par `R77_DECOUVERTE=1` ═══════════════

# ── E — le module PUR de l'inscription : le drapeau, la finalité, le haché du code, le calcul payé, le juge, la forme du secret (MD-B2, MD-9g, MD-9a, MD-11E, MD-4E, MD-1E, MD-S, MD-U).
cible("E-1. ⛔ drapeau fermé, `start` réserve et écrit quand même (MD-B2)", ENROLL,
      "  if (!enforced) {\n    ports.payDummyCost(enrollmentCode);", "  if (enforced === null) {\n    ports.payDummyCost(enrollmentCode);", {"enroll": T("E-1:enroll"), "int-enroll": T("E-1:int-enroll")})
cible("E-2. ⛔ drapeau fermé, `confirm` réserve et écrit quand même (MD-B2)", ENROLL,
      "  if (!enforced) {\n    ports.payDummyCost(saisie);", "  if (enforced === null) {\n    ports.payDummyCost(saisie);", {"enroll": T("E-2:enroll"), "int-enroll": T("E-2:int-enroll")})
cible("E-3. ⛔ un défi de vérification (VERIFY) ouvre `start` (MD-9g)", ENROLL,
      '  if (defi === null || defi.purpose !== "ENROLL") {\n    ports.payDummyCost(enrollmentCode);', "  if (defi === null) {\n    ports.payDummyCost(enrollmentCode);", {"enroll": T("E-3:enroll"), "int-enroll": T("E-3:int-enroll")})
cible("E-4. ⛔ un défi de vérification (VERIFY) ouvre `confirm` (MD-9g)", ENROLL,
      '  if (defi === null || defi.purpose !== "ENROLL") {\n    ports.payDummyCost(saisie);', "  if (defi === null) {\n    ports.payDummyCost(saisie);", {"enroll": T("E-4:enroll"), "int-enroll": T("E-4:int-enroll")})
cible("E-5. ⛔ le haché du code d'inscription n'est plus lié au COMPTE (MD-9a : le code d'un autre compte vaudrait)", ENROLL,
      'hashMfaCode(keys.hashing, defi.userId, "ENROLLMENT", enrollmentCode)', 'hashMfaCode(keys.hashing, "", "ENROLLMENT", enrollmentCode)', {"enroll": T("E-5:enroll"), "int-enroll": T("E-5:int-enroll")})
cible("E-6. ⛔ le haché du code d'inscription n'est plus lié à sa FINALITÉ (un code de secours vaudrait un code d'inscription)", ENROLL,
      'defi.userId, "ENROLLMENT", enrollmentCode)', 'defi.userId, "BACKUP", enrollmentCode)', {"enroll": T("E-6:enroll"), "int-enroll": T("E-6:int-enroll")})
cible("E-7. ⛔ un refus du port paie AUSSI un calcul factice : deux calculs pour une issue (MD-11E)", ENROLL,
      "  if (!ecrit.ok) return refus();\n  return { ok: true, secret:", "  if (!ecrit.ok) { ports.payDummyCost(enrollmentCode); return refus(); }\n  return { ok: true, secret:", {"enroll": T("E-7:enroll")})
cible("E-8. ⛔ un défi refusé ne paie plus de calcul factice à `start` (MD-11E)", ENROLL,
      "    ports.payDummyCost(enrollmentCode);\n    return refus();\n  }\n  const secret = generateTotpSecret", "    void ports;\n    return refus();\n  }\n  const secret = generateTotpSecret", {"enroll": T("E-8:enroll")})
cible("E-9. ⛔ un juge qui a tourné paie AUSSI un calcul factice à `confirm` (MD-11E)", ENROLL,
      "    if (!etat.juge) ports.payDummyCost(saisie);", "    { ports.payDummyCost(saisie); }", {"enroll": T("E-9:enroll")})
cible("E-10. ⛔ un refus du port AVANT le juge ne paie plus de calcul factice à `confirm` (MD-11E)", ENROLL,
      "    if (!etat.juge) ports.payDummyCost(saisie);", "    if (etat.juge === null) ports.payDummyCost(saisie);", {"enroll": T("E-10:enroll")})
cible("E-11. ⛔ le juge ouvre le secret sans le lier au COMPTE (MD-4E : un secret transplanté s'ouvrirait)", ENROLL,
      "openSecret(keys, defi.userId, pending.keyVersion,", 'openSecret(keys, "", pending.keyVersion,', {"enroll": T("E-11:enroll")})
cible("E-12. ⛔ le juge ne rend plus le PAS du code qui confirme (MD-1E : le même code ouvrirait une seconde session)", ENROLL,
      "return { ok: true, step: verdict.step, backupCodeHashes", "return { ok: true, step: 0, backupCodeHashes", {"enroll": T("E-12:enroll"), "int-enroll": T("E-12:int-enroll")})
cible("E-13. ⛔ le haché d'un code de secours n'est plus lié au COMPTE", ENROLL,
      'hashMfaCode(keys.hashing, defi.userId, "BACKUP", c)', 'hashMfaCode(keys.hashing, "", "BACKUP", c)', {"enroll": T("E-13:enroll"), "int-enroll": T("E-13:int-enroll")})
cible("E-14. ⛔ le juge ne tire que CINQ codes de secours", ENROLL,
      "const clairs = generateBackupCodes(random.int);", "const clairs = generateBackupCodes(random.int).slice(0, 5);", {"enroll": T("E-14:enroll"), "int-enroll": T("E-14:int-enroll")})
cible("E-15. ⛔ la claim de la session n'est plus celle du facteur écrit (MD-R)", ENROLL,
      "claim: ecrit.claim, backupCodes: etat.clairs", "claim: { v: 0, at: 0 }, backupCodes: etat.clairs", {"enroll": T("E-15:enroll"), "int-enroll": T("E-15:int-enroll")})
cible("E-16. ⛔ le Base32 n'est plus groupé par quatre (MD-U)", ENROLL,
      "(compact.match(/.{1,4}/gu) ?? [])", "(compact.match(/.{1,5}/gu) ?? [])", {"enroll": T("E-16:enroll")})
cible("E-17. ⛔ le lien otpauth annonce huit chiffres (MD-U)", ENROLL,
      "&digits=${TOTP_DIGITS}&period", "&digits=8&period", {"enroll": T("E-17:enroll")})
cible("E-18. ⛔ l'étiquette du lien otpauth n'est plus encodée (MD-U)", ENROLL,
      "${encodeURIComponent(label)}?secret", "${label}?secret", {"enroll": T("E-18:enroll")})

# ── A — l'ADAPTATEUR sous le verrou du compte (MD-7, MD-9a, MD-9b, MD-9f, MD-9h, MD-1E, MD-S, MD-R, MD-14d, MD-15E).
cible("A-1. ⛔ `start` ne relit plus le RÔLE du compte (MD-7)", ADAPT,
      'if (compte === undefined || compte.role !== "ADMIN" || compte.status !== "ACTIVE") return { ok: false };\n      // 2. un administrateur',
      'if (compte === undefined || compte.status !== "ACTIVE") return { ok: false };\n      // 2. un administrateur', {"int-enroll": T("A-1:int-enroll")})
cible("A-2. ⛔ `start` ne relit plus le STATUT du compte (MD-7)", ADAPT,
      'if (compte === undefined || compte.role !== "ADMIN" || compte.status !== "ACTIVE") return { ok: false };\n      // 2. un administrateur',
      'if (compte === undefined || compte.role !== "ADMIN") return { ok: false };\n      // 2. un administrateur', {"int-enroll": T("A-2:int-enroll")})
cible("A-3. ⛔ `confirm` ne relit plus le RÔLE du compte (MD-7)", ADAPT,
      'if (compte === undefined || compte.role !== "ADMIN" || compte.status !== "ACTIVE") return { ok: false };\n      // 2. pas de facteur',
      'if (compte === undefined || compte.status !== "ACTIVE") return { ok: false };\n      // 2. pas de facteur', {"int-enroll": T("A-3:int-enroll")})
cible("A-4. ⛔ `confirm` ne relit plus le STATUT du compte (MD-7)", ADAPT,
      'if (compte === undefined || compte.role !== "ADMIN" || compte.status !== "ACTIVE") return { ok: false };\n      // 2. pas de facteur',
      'if (compte === undefined || compte.role !== "ADMIN") return { ok: false };\n      // 2. pas de facteur', {"int-enroll": T("A-4:int-enroll")})
cible("A-5. ⛔ `start` lit le compte SANS le verrouiller : une rétrogradation écrite non validée passe (MD-7)", ADAPT,
      "FROM users WHERE id = ${input.userId}::uuid FOR UPDATE`;\n      const compte = comptes[0];\n      if (compte === undefined || compte.role !== \"ADMIN\" || compte.status !== \"ACTIVE\") return { ok: false };\n      // 2. un administrateur",
      "FROM users WHERE id = ${input.userId}::uuid`;\n      const compte = comptes[0];\n      if (compte === undefined || compte.role !== \"ADMIN\" || compte.status !== \"ACTIVE\") return { ok: false };\n      // 2. un administrateur", {"int-enroll": T("A-5:int-enroll")})
cible("A-6. ⛔ `confirm` lit le compte SANS le verrouiller (MD-7)", ADAPT,
      "FROM users WHERE id = ${input.userId}::uuid FOR UPDATE`;\n      const compte = comptes[0];\n      if (compte === undefined || compte.role !== \"ADMIN\" || compte.status !== \"ACTIVE\") return { ok: false };\n      // 2. pas de facteur",
      "FROM users WHERE id = ${input.userId}::uuid`;\n      const compte = comptes[0];\n      if (compte === undefined || compte.role !== \"ADMIN\" || compte.status !== \"ACTIVE\") return { ok: false };\n      // 2. pas de facteur", {"int-enroll": T("A-6:int-enroll")})
cible("A-7. ⛔ `start` n'écarte plus un administrateur DÉJÀ inscrit (MD-9h)", ADAPT,
      "if (facteur.length > 0) return { ok: false };\n      // 3. le code d'inscription", "if (facteur.length < 0) return { ok: false };\n      // 3. le code d'inscription", {"int-enroll": T("A-7:int-enroll")})
cible("A-8. ⛔ `confirm` n'écarte plus un administrateur DÉJÀ inscrit (MD-9h)", ADAPT,
      "if (facteur.length > 0) return { ok: false };\n      // 3. l'inscription en attente", "if (facteur.length < 0) return { ok: false };\n      // 3. l'inscription en attente", {"int-enroll": T("A-8:int-enroll")})
cible("A-9. ⛔ `start` accepte un code d'inscription PÉRIMÉ (MD-9a)", ADAPT,
      "AND code_hash = ${input.codeHash} AND consumed_at IS NULL AND expires_at > now()", "AND code_hash = ${input.codeHash} AND consumed_at IS NULL AND expires_at IS NOT NULL", {"int-enroll": T("A-9:int-enroll")})
cible("A-10. ⛔ `start` accepte un code d'inscription CONSOMMÉ (MD-9a)", ADAPT,
      "AND code_hash = ${input.codeHash} AND consumed_at IS NULL AND expires_at > now()", "AND code_hash = ${input.codeHash} AND expires_at > now()", {"int-enroll": T("A-10:int-enroll")})
cible("A-11. ⛔ `start` ne compare plus le code présenté au code délivré (MD-9a)", ADAPT,
      "AND code_hash = ${input.codeHash} AND consumed_at IS NULL AND expires_at > now()", "AND code_hash IS NOT NULL AND consumed_at IS NULL AND expires_at > now()", {"int-enroll": T("A-11:int-enroll")})
cible("A-12. ⛔ `confirm` ne lie plus le secret en attente au DÉFI qui l'a fait naître : un second login confirme (MD-9f)", ADAPT,
      "WHERE e.user_id = ${input.userId}::uuid AND e.expires_at = c.expires_at", "WHERE e.user_id = ${input.userId}::uuid AND c.expires_at IS NOT NULL", {"int-enroll": T("A-12:int-enroll")})
cible("A-13. ⛔ un second `start` ne REMPLACE plus le secret en attente (MD-9b)", ADAPT,
      "ON CONFLICT (user_id) DO UPDATE SET secret_ciphertext = EXCLUDED.secret_ciphertext, secret_nonce = EXCLUDED.secret_nonce, key_version = EXCLUDED.key_version, expires_at = EXCLUDED.expires_at",
      "ON CONFLICT (user_id) DO NOTHING", {"int-enroll": T("A-13:int-enroll")})
cible("A-14. ⛔ `confirm` accepte un code d'inscription CONSOMMÉ (MD-9a)", ADAPT,
      "WHERE user_id = ${input.userId}::uuid AND consumed_at IS NULL AND expires_at > now() FOR UPDATE", "WHERE user_id = ${input.userId}::uuid AND expires_at > now() FOR UPDATE", {"int-enroll": T("A-14:int-enroll")})
cible("A-15. ⛔ `confirm` accepte un code d'inscription PÉRIMÉ (MD-9a)", ADAPT,
      "WHERE user_id = ${input.userId}::uuid AND consumed_at IS NULL AND expires_at > now() FOR UPDATE", "WHERE user_id = ${input.userId}::uuid AND consumed_at IS NULL FOR UPDATE", {"int-enroll": T("A-15:int-enroll")})
cible("A-16. ⛔ le facteur naît SANS le pas du code qui confirme (MD-1E)", ADAPT,
      "key_version, ${verdict.step}::bigint FROM admin_mfa_enrollments", "key_version, NULL::bigint FROM admin_mfa_enrollments", {"int-enroll": T("A-16:int-enroll")})
cible("A-17. ⛔ l'inscription en attente n'est pas supprimée à la confirmation (MD-9b)", ADAPT,
      "await tx.$executeRaw`DELETE FROM admin_mfa_enrollments WHERE user_id = ${input.userId}::uuid`;", "void 0;", {"int-enroll": T("A-17:int-enroll")})
cible("A-18. ⛔ d'anciens codes de secours survivent à un facteur neuf (MD-S)", ADAPT,
      "await tx.$executeRaw`DELETE FROM admin_mfa_backup_codes WHERE user_id = ${input.userId}::uuid`;", "void 0;", {"int-enroll": T("A-18:int-enroll")})
cible("A-19. ⛔ la session ouverte à l'inscription ne porte pas de preuve (MD-R)", ADAPT,
      "${input.persistent}, now())", "${input.persistent}, NULL)", {"int-enroll": T("A-19:int-enroll")})
cible("A-20. ⛔ `confirm` n'écrit pas sa ligne de journal (MD-14d, MD-15E)", ADAPT,
      "await tx.auditLog.create({ data: mfaEnrollEntry(input.userId) });", "void mfaEnrollEntry;", {"int-enroll": T("A-20:int-enroll")})
cible("A-21. ⛔ un refus du juge n'arrête plus l'écriture (un code faux inscrit le facteur)", ADAPT,
      "if (!verdict.ok) return { ok: false };\n      // 6. les écritures", "if (verdict.ok === null) return { ok: false };\n      // 6. les écritures", {"int-enroll": T("A-21:int-enroll")})

# ── C — le contrôleur, la limite, le service, le client (MD-14a, MD-14b, MD-L, MD-B2, MD-20E).
cible("C-1. ⛔ la réponse de `start` n'est plus marquée `no-store` (MD-14a, R-4)", CONTROLEUR,
      '@Header("Cache-Control", "no-store")\n  @Throttle({ default: AUTH_THROTTLE.mfaEnroll })\n  @ApiOperation({ summary: "Inscription à la MFA, 1/2',
      '@Header("X-D375", "neutralise")\n  @Throttle({ default: AUTH_THROTTLE.mfaEnroll })\n  @ApiOperation({ summary: "Inscription à la MFA, 1/2', {"int-enroll": T("C-1:int-enroll")})
cible("C-2. ⛔ la réponse de `confirm` n'est plus marquée `no-store` (MD-14b, R-4)", CONTROLEUR,
      '@Header("Cache-Control", "no-store")\n  @Throttle({ default: AUTH_THROTTLE.mfaEnroll })\n  @ApiOperation({ summary: "Inscription à la MFA, 2/2',
      '@Header("X-D375", "neutralise")\n  @Throttle({ default: AUTH_THROTTLE.mfaEnroll })\n  @ApiOperation({ summary: "Inscription à la MFA, 2/2', {"int-enroll": T("C-2:int-enroll")})
cible("C-3. ⛔ `confirm` ne pose pas le cookie de la session", CONTROLEUR,
      "    res.cookie(AUTH.REFRESH_COOKIE_NAME, refreshCookie.value, this.refreshCookieOptions(refreshCookie));\n    return response;\n  }\n\n  @Public()\n  @Post(\"google\")",
      "    void refreshCookie;\n    return response;\n  }\n\n  @Public()\n  @Post(\"google\")", {"int-enroll": T("C-3:int-enroll")})
cible("C-4. ⛔ la limite des routes d'inscription ignore le levier de test (D128)", LIMITES,
      'mfaEnroll: { limit: num("THROTTLE_MFA_ENROLL_LIMIT", 10), ttl: TTL }', "mfaEnroll: { limit: 10, ttl: TTL }", {"int-enroll": T("C-4:int-enroll")})
cible("C-5. ⛔ le service passe un drapeau LEVÉ à `start`, quoi que dise la configuration (MD-B2)", SERVICE_MFA,
      "return startMfaEnrollment(\n      this.enforced,", "return startMfaEnrollment(\n      true,", {"int-enroll": T("C-5:int-enroll")})
cible("C-6. ⛔ le service passe un drapeau LEVÉ à `confirm`, quoi que dise la configuration (MD-B2)", SERVICE_MFA,
      "return confirmMfaEnrollment(\n      this.enforced,", "return confirmMfaEnrollment(\n      true,", {"int-enroll": T("C-6:int-enroll")})
cible("C-7. ⛔ le jeton de la session d'inscription ne porte pas la claim du facteur (MD-R)", SERVICE,
      "response: { accessToken: await this.jwt.signAsync(this.accessPayload(user, verdict.claim)), user: this.toAuthUserDTO(user), backupCodes: verdict.backupCodes },",
      "response: { accessToken: await this.jwt.signAsync(this.accessPayload(user, undefined)), user: this.toAuthUserDTO(user), backupCodes: verdict.backupCodes },", {"int-enroll": T("C-7:int-enroll")})
cible("C-8. ⛔ la réponse de `confirm` ne rend plus les codes de secours (MD-14b)", SERVICE,
      "user: this.toAuthUserDTO(user), backupCodes: verdict.backupCodes },", "user: this.toAuthUserDTO(user), backupCodes: [] },", {"int-enroll": T("C-8:int-enroll")})
cible("K-1. ⛔ `enrollStart` du client EFFACE le jeton de la session en cours (un secret n'est pas une session)", CLIENT_API,
      "async enrollStart(input) {\n      return raw<MfaEnrollStartResponse>", "async enrollStart(input) {\n      accessToken = null;\n      return raw<MfaEnrollStartResponse>", {"client-api": T("K-1:client-api")})
cible("K-2. ⛔ `enrollConfirm` du client ne garde pas le jeton de la session ouverte", CLIENT_API,
      'const session = await raw<MfaEnrollConfirmResponse>("/auth/mfa/enroll/confirm", { method: "POST", body: input });\n      accessToken = session.accessToken;',
      'const session = await raw<MfaEnrollConfirmResponse>("/auth/mfa/enroll/confirm", { method: "POST", body: input });\n      void session.accessToken;', {"client-api": T("K-2:client-api")})
cible("K-3. ⛔ `enrollConfirm` du client ne rend plus les codes de secours à l'appelant (MD-14b)", CLIENT_API,
      "accessToken = session.accessToken;\n      return session;\n    },\n\n    async googleAuth", "accessToken = session.accessToken;\n      return { accessToken: session.accessToken, user: session.user } as MfaEnrollConfirmResponse;\n    },\n\n    async googleAuth", {"client-api": T("K-3:client-api")})

# ── S — les gardes de SOURCE de `src/mfa/` (MD-SRC).
cible("S-1. ⛔ une horloge de l'API dans le module pur de l'inscription (MD-5)", ENROLL,
      'export const OTPAUTH_ISSUER = "Zwadj";', 'export const OTPAUTH_ISSUER = "Zwadj";\nexport const D375_HORLOGE = Date.now();', {"source-mfa": T("S-1:source-mfa")}, "insertion")
cible("S-2. ⛔ le module pur de l'inscription importe la base (D187)", ENROLL,
      'import { randomBytes, randomInt } from "node:crypto";', 'import { randomBytes, randomInt } from "node:crypto";\nimport { PrismaService } from "../prisma/prisma.service";\nexport type D375_BASE = PrismaService;', {"source-mfa": T("S-2:source-mfa")}, "insertion")
cible("S-3. ⛔ le service d'authentification importe la MFA : un sixième importeur (LA-12)", SERVICE,
      'import { PasswordService } from "./password.service";', 'import { PasswordService } from "./password.service";\nimport { MFA_LIMITS as D375_LIMITES } from "../mfa/mfa-attempts";\nexport const D375_LIMITES_LUES = D375_LIMITES;', {"source-mfa": T("S-3:source-mfa")}, "insertion")
cible("S-4. ⛔ un journal dans l'adaptateur de l'inscription (LA-11 : un secret pourrait y passer)", ADAPT,
      'import { mfaEnrollEntry } from "./mfa-audit";', 'import { mfaEnrollEntry } from "./mfa-audit";\nconsole.log("D375");', {"source-mfa": T("S-4:source-mfa")}, "insertion")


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


# ── LE CONTRÔLE DE PÉRIMÈTRE (consigne du rang 77, R-5 : aucune migration ; 1 d : les deux routes du cadrage § 5 et rien de plus) — pas une mutation : une COMPARAISON sur la plage CLOSE (S-373).
SHA_DEPART = "c87e19ee3828c76b7b91d5beedb803bb197e02ac"
SHA_FIN = "e52ed93"
TABLE = (
    "apps/api/src/mfa/mfa-enroll.ts", "apps/api/src/mfa/admin-mfa-enrollment.prisma.ts", "apps/api/src/auth/admin-mfa-login.service.ts", "apps/api/src/auth/auth.service.ts",
    "apps/api/src/auth/auth.controller.ts", "apps/api/src/auth/auth.module.ts", "apps/api/src/auth/auth.throttle.ts", "packages/types/src/auth.ts", "packages/api-client/src/auth-client.ts",
    "apps/api/src/mfa/mfa-enroll.spec.ts", "apps/api/test/int/admin-mfa-enroll.int-spec.ts", "apps/api/src/mfa/mfa-source-guard.spec.ts", "apps/api/test/int/setup-env.ts",
    "apps/api/test/int/row-lock.ts", "apps/api/test/int/log-capture.ts", "packages/api-client/src/auth-client.test.ts",
)
PIECES = "docs/preuves/D375/"


def _interdit(chemin: str) -> bool:
    c = chemin.replace("\\", "/")
    return not (c in TABLE or c.startswith(PIECES))


def controle_r2() -> bool:
    """Compare la plage CLOSE du rang 77 (`git diff`) à la table d'ouverture. Calibration à deux bras, en mémoire. Le contrôle imprime ce qu'il a COMPARÉ (D290)."""
    positifs = ["apps/api/prisma/migrations/x/migration.sql", "apps/api/prisma/schema.prisma", "apps/api/src/app.module.ts", "apps/pro/src/admin/a.tsx", "packages/i18n/messages/fr.json",
                "e2e/specs/a.e2e.ts", "docs/preuves/D373/a.md", "apps/api/src/auth/auth.service.ts.bak"]
    negatifs = list(TABLE[:3]) + ["apps/api/src/mfa/mfa-enroll.spec.ts", "packages/types/src/auth.ts", "docs/preuves/D375/rouges/avant-int.txt"]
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
    print(f"  contrôle de périmètre {'✓' if ok else '✗'} {len(fichiers)} fichier(s) du rang 77 (`{SHA_DEPART[:7]}..{SHA_FIN[:7]}`) examiné(s) · {len(interdits)} hors de la table (attendu 0) · calibration 2 bras ✓")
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
    print("contrôle de périmètre (chaque fichier de la plage close du rang 77 est dans la table d’ouverture, ou une pièce de docs/preuves/D375/) :")
    if not controle_r2():
        print("✗ ABANDON : le périmètre n'est pas tenu (le lot a touché un fichier interdit) — rien n'est mesuré.")
        return 2
    if FILTRE and not DECOUVERTE:
        print("✗ R77_FILTRE n'est admis qu'avec R77_DECOUVERTE=1 : une campagne filtrée n'est pas une campagne verte, aucun verdict n'est rendu.")
        return 2
    toutes = _jouees()
    sans_titre = [c["libelle"].split(".")[0] for c in toutes for t in c["mesures"].values() if t == A_DECOUVRIR]
    if sans_titre and not DECOUVERTE:
        print(f"✗ TITRE NON RELEVÉ pour {len(sans_titre)} mesure(s) ({', '.join(sorted(set(sans_titre)))}) : relever par R77_DECOUVERTE=1, puis écrire le titre — aucun verdict n'est rendu sur « ? ».")
        return 2
    actives = [c for c in toutes if (not FILTRE or any(c["libelle"].startswith(p) for p in FILTRE))
               and (not SEULEMENT or c["libelle"].split(".")[0] in SEULEMENT)]
    if SEULEMENT:
        print(f"⚠ REPRISE DÉCLARÉE : seules les cibles {', '.join(SEULEMENT)} sont jouées (R77_SEULEMENT) — jamais après une modification du harnais.")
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
