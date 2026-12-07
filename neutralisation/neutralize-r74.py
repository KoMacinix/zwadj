#!/usr/bin/env python3
"""Campagne de neutralisation — RANG 74 (D372) : MFA-1, le moteur et la base de la MFA des comptes ADMIN (drapeau fermé, AUCUNE route).

Ce que le lot ajoute, et que chaque cible neutralise (`docs/preuves/D372/modes-de-defaillance.md`, colonne « cible ») :
  · le TOTP de la RFC 6238 sur `node:crypto` : la troncature (T-1), l'ordre du compteur (T-2), l'alphabet Base32 (T-3), le rejeu (T-4), la fenêtre ±1 (T-5), le temps constant (T-6) ;
  · la pause au cinquième essai et le verrou au dixième échec (P-1 à P-3) ; l'adaptateur sous verrou et en check-and-set (A-1 à A-3) ;
  · le coffre AES-256-GCM, sa donnée authentifiée et ses deux clés dérivées (V-1, V-2), « illisible » distinct de « faux » (V-3) ; le haché des codes lié au compte (C-1) ;
  · la clé et le drapeau (E-1 à E-4, dont LA-3 : « true » refusé tant que l'imposition n'est pas codée) ; les gardes de SOURCE (S-1 à S-4) ;
  · les scripts : la révocation (R-1), le code d'inscription jamais en clair (R-2), la confirmation (R-3), un seul code vivant (R-4) ; l'audit dans la transaction (D-1) ; l'anonymisation qui efface (L-1).
Usage, depuis la RACINE du monorepo :
    python3 neutralisation/neutralize-r74.py                  # les cibles unitaires (aucune base) — les autres sont COMPTÉES « non jouées »
    python3 neutralisation/neutralize-r74.py --int            # + l'intégration (PostgreSQL réel, la base de test)
    R74_DECOUVERTE=1 python3 neutralisation/neutralize-r74.py --int   # n'écrit AUCUN verdict : liste les tests qui rougissent, par cible
Codes de sortie : 0 = tout joué, tout a mordu ; 1 = au moins une garde MUETTE ; 2 = pré-vol rouge, ERREUR DE SCRIPT, vitest non attendu, calibration manquée, contrôle de périmètre manqué, ou arbre non conforme.

⛔ L'EMPREINTE DU HARNAIS EN TÊTE DE CHAQUE JOURNAL ; un harnais modifié en cours de campagne ⇒ la campagne rejouée EN ENTIER.
⛔ UNE MORSURE SE LIT, ELLE NE SE DÉDUIT PAS D'UN CODE DE SORTIE (D304, D305, D312, D316, D352) : au moins un test en échec, le titre attendu marqué en échec ET la PREMIÈRE ligne du bloc « FAIL … > titre » une
`AssertionError`. Un plantage, un délai, une collecte à zéro, une erreur de requête de Testing Library : jamais une morsure.
⛔ VITEST 3.2.7 : toute autre version ⇒ refus de juger.
⛔ LA MUTATION SE PROUVE POSÉE (D286) : substitution = ancre 1 → 0 ET marqueur n → n + 1 ; insertion = ancre 1 → 1 ET marqueur n → n + 1. Un remplacement n'est jamais une sous-chaîne de son ancre (D325).
⛔ SURVIVRE À UN SIGNAL : sauvegarde sur DISQUE avant toute mutation, restaurée au démarrage suivant.
⛔ LES TITRES ATTENDUS SE RELÈVENT (`R74_DECOUVERTE=1`), ils ne s'écrivent pas de mémoire.
⛔ LE CONTRÔLE DE PÉRIMÈTRE n'est pas une mutation : une COMPARAISON sur la plage CLOSE du lot (`cb1ddb2` → le commit de code `e2dc8fc`, S-373) — aucune ligne d'`apps/client`, d'`apps/pro`, de `packages/`,
aucun contrôleur ni module (R-6 : aucune route, aucun contrat), et dans `apps/api/src` AUCUN fichier hors de `mfa/`, `config/env*`, `admin/first-admin*`, `account/account-deletion.service*` et des deux gardes
de source déclarées (extension 1 de la table).
⛔ CE QUE CETTE CAMPAGNE NE MESURE PAS (écrit, pas tu) : (1) la migration elle-même (la base de test est recréée à chaque passe : elle est mesurée par `migration-non-empty.int-spec.ts`, pas mutée) ;
(2) les enveloppes `admin:promote` et `admin:mfa-reset` hors de leurs sous-processus d'intégration ; (3) MD-13-R (LA-1), ouvert, posé à Ko.

POURQUOI IL EXISTE : CLAUDE.md, « une garde qui ne mord pas n'est pas une garde ». Lecteur, calibration et boucle : COPIÉS de `neutralize-r72.py` par
`docs/preuves/D372/neutralisation/construction/assembler.py` ; changent le jeu de cibles, la table des mesures et le contrôle de périmètre.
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

SAUVEGARDE = ".neutralisation-r74"
MANIFESTE = os.path.join(SAUVEGARDE, "manifeste.json")
JOURNAUX = os.path.join(".neutralisation-journaux", "r74")  # ignoré par git ; ce qu'une décision cite se COPIE (D291), MASQUÉ
ANSI = re.compile(r"\x1b\[[0-9;]*m")
VITEST_ATTENDU = "v3.2.7"
DECOUVERTE = os.environ.get("R74_DECOUVERTE") == "1"
# `R74_FILTRE="N-,F-"` ne joue que les cibles dont l'identifiant commence par l'un de ces préfixes — POUR LA DÉCOUVERTE SEULEMENT : une campagne filtrée n'est pas une campagne verte.
FILTRE = [p for p in os.environ.get("R74_FILTRE", "").split(",") if p]
# `R74_SEULEMENT="N-3,N-4"` rejoue certaines cibles (reprise après un arrêt externe) : DÉCLARÉE, jamais après une modification du harnais (alors : EN ENTIER).
SEULEMENT = [p for p in os.environ.get("R74_SEULEMENT", "").split(",") if p]


def _vitest(paquet: str, fichier: str) -> list[str]:
    return ["pnpm", "--filter", paquet, "exec", "vitest", "run", fichier]


def _vitest_int(fichier: str) -> list[str]:
    # ⚠ `pnpm exec vitest run -c vitest.config.int.ts` échoue sur TOUT fichier d'intégration (« Nest can't resolve dependencies of the JwtAuthGuard »), mesuré à D349 ; la porte passe par le script du paquet.
    return ["pnpm", "--filter", "@zwadj/api", "run", "test:int", fichier]


MESURES = {
    # ── unitaires : les modules purs de `src/mfa/`, le vérificateur, le script, la garde de SOURCE, la configuration, l'effacement, la promotion.
    "totp": _vitest("@zwadj/api", "src/mfa/totp.spec.ts"),
    "coffre": _vitest("@zwadj/api", "src/mfa/mfa-vault.spec.ts"),
    "codes": _vitest("@zwadj/api", "src/mfa/mfa-codes.spec.ts"),
    "essais": _vitest("@zwadj/api", "src/mfa/mfa-attempts.spec.ts"),
    "verif": _vitest("@zwadj/api", "src/mfa/mfa-verifier.spec.ts"),
    "reset": _vitest("@zwadj/api", "src/mfa/admin-mfa-reset.spec.ts"),
    "source": _vitest("@zwadj/api", "src/mfa/mfa-source-guard.spec.ts"),
    "env": _vitest("@zwadj/api", "src/config/env.spec.ts"),
    "effacement": _vitest("@zwadj/api", "src/account/account-deletion.service.spec.ts"),
    "promotion": _vitest("@zwadj/api", "src/admin/first-admin.spec.ts"),
    # ── l'intégration (`--int`) : PostgreSQL réel, la base de test.
    "int-mfa": _vitest_int("test/int/admin-mfa.int-spec.ts"),
    "int-reset": _vitest_int("test/int/admin-mfa-reset.int-spec.ts"),
    "int-promotion": _vitest_int("test/int/first-admin.int-spec.ts"),
}
MESURES_INT = {"int-mfa", "int-reset", "int-promotion"}
MESURES_E2E: set[str] = set()
MODE = {nom: ("e2e" if nom in MESURES_E2E else "vitest") for nom in MESURES}
AVEC_INT = "--int" in sys.argv
AVEC_E2E = "--e2e" in sys.argv

TOTP = "apps/api/src/mfa/totp.ts"
COFFRE = "apps/api/src/mfa/mfa-vault.ts"
CODES = "apps/api/src/mfa/mfa-codes.ts"
ESSAIS = "apps/api/src/mfa/mfa-attempts.ts"
VERIF = "apps/api/src/mfa/mfa-verifier.ts"
MAGASIN = "apps/api/src/mfa/admin-mfa-store.prisma.ts"
RESET = "apps/api/src/mfa/admin-mfa-reset.ts"
ENV = "apps/api/src/config/env.ts"
EFFACEMENT = "apps/api/src/account/account-deletion.service.ts"
PROMOTION = "apps/api/src/admin/first-admin.ts"

CIBLES: list[dict] = []


def cible(libelle: str, fichier: str, avant: str, apres: str, mesures: dict[str, str], genre: str = "substitution") -> None:
    """`mesures` : {nom de mesure → sous-chaîne du titre du test qui doit rougir}. Chaque mesure doit mordre.
    `genre` (D286 — chaque genre a SON arithmétique) : « substitution » = ancre 1→0 ET marqueur n→n+1 ; « insertion » = le remplacement CONTIENT l'ancre, qui doit
    donc SURVIVRE (1→1) tandis que le marqueur passe de n à n+1."""
    CIBLES.append({"libelle": libelle, "fichier": fichier, "avant": avant, "apres": apres, "mesures": mesures, "genre": genre})


A_DECOUVRIR = "?"
# Les titres RELEVÉS (R74_DECOUVERTE=1) : un littéral du harnais, jamais un fichier à côté.
TITRES_RELEVES: dict[str, str] = {
    "T-1:totp": "T = 59 s ⇒ 94287082",
    "T-2:totp": "T = 1111111109 s ⇒ 07081804",
    "T-3:totp": "« foo » ⇔ « MZXW6=== »",
    "T-4:totp": "le pas déjà utilisé est refusé (REPLAY)",
    "T-5:totp": "le pas courant 2 est REFUSÉ",
    "T-6:totp": "TROIS comparaisons `timingSafeEqual` à chaque appel",
    "P-1:essais": "la réservation qui porte le compteur à CINQ pose la pause",
    "P-1:int-mfa": "VINGT mauvais codes en parallèle : CINQ réservés",
    "P-2:essais": "compteur 10 : VERROU dur",
    "P-2:int-mfa": "le DIXIÈME échec VERROUILLE",
    "P-3:essais": "pendant la pause : REFUSÉE (PAUSED)",
    "P-3:int-mfa": "en pause, même le BON code est refusé",
    "A-1:int-mfa": "le check-and-set du succès, FORCÉ",
    "A-2:int-mfa": "VINGT mauvais codes en parallèle : CINQ réservés",
    "A-3:int-mfa": "deux consommations SIMULTANÉES du même code : UNE seule passe",
    "V-1:coffre": "un secret TRANSPLANTÉ sur un autre compte ne s'ouvre pas",
    "V-2:coffre": "la clé de HACHAGE ne déchiffre pas",
    "V-3:verif": "MD-19 — le secret ne s'ouvre pas (clé remplacée)",
    "C-1:codes": "le même code d'un AUTRE compte a un autre haché",
    "E-1:coffre": "33 octets : REFUSÉE",
    "E-1:env": "LA-4 — 31 et 33 oc",
    "E-2:env": "ABSENT ⇒ fermé ; seule la chaîne exacte",
    "E-3:env": "Rang 74 (D372, S-418) — en pr",
    "E-4:env": "LA-3 — « true » est REFUSÉ partou",
    "S-1:source": "aucune horloge de l'API",
    "S-2:source": "la comparaison des codes est à temps constant",
    "S-3:source": "le chiffrement (AES-GCM) ne vit que dans le coffre",
    "S-4:source": "le NOM de la clé n'est lu qu'à deux endroits",
    "R-1:int-reset": "révoque ses jetons VIVANTS",
    "R-2:int-promotion": "PROMU : une ligne vivante dont le haché",
    "R-3:reset": "toute écriture exige le NOM de la base retapé",
    "R-3:int-reset": "sans confirmation, avec le nom d'une AUT",
    "R-4:promotion": "UN vivant par compte : les codes NON consommés",
    "R-4:int-promotion": "le code est imprimé UNE fois",
    "D-1:int-mfa": "une consommation dont le COMMIT échoue",
    "L-1:effacement": "les CINQ tables de la MFA du compte sont effacées",
    "L-1:int-mfa": "approuver la suppression d'un administrateur efface ses cinq tables"
}


def T(cle: str) -> str:
    """Le titre relevé d'une mesure pour une cible (R74_DECOUVERTE=1) : `?` tant qu'il n'est pas relevé."""
    return TITRES_RELEVES.get(cle, A_DECOUVRIR)


# ═══ LES CIBLES (rang 74, D372) — `docs/preuves/D372/modes-de-defaillance.md`, colonne « cible » ; les titres se RELÈVENT par `R74_DECOUVERTE=1` ═══════════════

# ── T — le TOTP (R-3, MD-1, MD-2, MD-2b).
cible("T-1. ⛔ le décalage de la troncature dynamique ne lit que trois bits (RFC 4226 : quatre)", TOTP,
      "const decalage = (mac[mac.length - 1] ?? 0) & 0x0f;", "const decalage = (mac[mac.length - 1] ?? 0) & 0x07;", {"totp": T("T-1:totp")})
cible("T-2. ⛔ le compteur est écrit petit-boutiste (RFC 4226 : grand-boutiste)", TOTP,
      "message.writeBigUInt64BE(BigInt(counter));", "message.writeBigUInt64LE(BigInt(counter));", {"totp": T("T-2:totp")})
cible("T-3. ⛔ l'alphabet Base32 a deux symboles intervertis (RFC 4648)", TOTP,
      'const BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";', 'const BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234576";', {"totp": T("T-3:totp")})
cible("T-4. ⛔ le rejeu du MÊME pas est admis (MD-1)", TOTP,
      "if (lastUsedStep !== null && trouve <= lastUsedStep)", "if (lastUsedStep !== null && trouve < lastUsedStep)", {"totp": T("T-4:totp")})  # int-mfa : MESURÉ muet — le check-and-set de l'adaptateur refuse aussi le rejeu (A-1 le garde)
cible("T-5. ⛔ la fenêtre s'élargit à ±2 pas (MD-2)", TOTP,
      "for (let d = -TOTP_WINDOW_STEPS; d <= TOTP_WINDOW_STEPS; d += 1)", "for (let d = -TOTP_WINDOW_STEPS - 1; d <= TOTP_WINDOW_STEPS + 1; d += 1)", {"totp": T("T-5:totp")})
cible("T-6. ⛔ la comparaison s'arrête au premier code trouvé : le nombre de calculs trahit le pas (MD-2b)", TOTP,
      "const egal = timingSafeEqual(attendu, recu);", "if (trouve !== null) break;\n    const egal = timingSafeEqual(attendu, recu);", {"totp": T("T-6:totp")}, "insertion")

# ── P — la pause et le verrou (MD-3, LA-2).
cible("P-1. ⛔ la pause tombe au sixième essai au lieu du cinquième", ESSAIS,
      "failedCount === MFA_LIMITS.PAUSE_AFTER_FAILURES ?", "failedCount === MFA_LIMITS.PAUSE_AFTER_FAILURES + 1 ?", {"essais": T("P-1:essais"), "int-mfa": T("P-1:int-mfa")})
cible("P-2. ⛔ le verrou tombe après le dixième échec au lieu du dixième", ESSAIS,
      "return { lock: etat.failedCount >= MFA_LIMITS.LOCK_AFTER_FAILURES };", "return { lock: etat.failedCount > MFA_LIMITS.LOCK_AFTER_FAILURES };", {"essais": T("P-2:essais"), "int-mfa": T("P-2:int-mfa")})
cible("P-3. ⛔ une pause EN COURS n'arrête plus rien (la comparaison est inversée)", ESSAIS,
      "maintenant.getTime() < etat.pausedUntil.getTime()) return", "maintenant.getTime() > etat.pausedUntil.getTime()) return", {"essais": T("P-3:essais"), "int-mfa": T("P-3:int-mfa")})

# ── A — l'adaptateur (MD-1, MD-3, MD-5).
cible("A-1. ⛔ le check-and-set du succès TOTP admet le pas DÉJÀ consommé (MD-1, sous course)", MAGASIN,
      "OR last_used_step < ${step})", "OR last_used_step <= ${step})", {"int-mfa": T("A-1:int-mfa")})
cible("A-2. ⛔ la réservation d'un essai ne verrouille plus la ligne (`FOR UPDATE` retiré) : vingt essais parallèles en comptent plus de cinq", MAGASIN,
      "now() AS maintenant\n        FROM admin_mfa_factors WHERE user_id = ${userId}::uuid FOR UPDATE`", "now() AS maintenant\n        FROM admin_mfa_factors WHERE user_id = ${userId}::uuid`",
      {"int-mfa": T("A-2:int-mfa")})
cible("A-3. ⛔ un code de secours DÉJÀ utilisé se consomme de nouveau (MD-5)", MAGASIN,
      "code_hash = ${codeHash} AND used_at IS NULL", "code_hash = ${codeHash} AND TRUE", {"int-mfa": T("A-3:int-mfa")})

# ── V — le coffre (MD-4, MD-19).
cible("V-1. ⛔ la donnée authentifiée ne porte plus le compte : un secret se TRANSPLANTE d'un compte à un autre (MD-4)", COFFRE,
      'JSON.stringify(["zwadj.admin-mfa.secret.v1", userId, keyVersion])', 'JSON.stringify(["zwadj.admin-mfa.secret.v1", keyVersion])', {"coffre": T("V-1:coffre")})
cible("V-2. ⛔ la clé de HACHAGE des codes est la clé de CHIFFREMENT (S-419 : deux clés dérivées)", COFFRE,
      'hashing: deriver(maitresse, "hashing")', 'hashing: deriver(maitresse, "encryption")', {"coffre": T("V-2:coffre")})
cible("V-3. ⛔ un secret illisible (clé remplacée) se lit « code faux » au lieu d'« illisible » (MD-19)", VERIF,
      'if (secret === null) return { ok: false, reason: "UNREADABLE" };', 'if (secret === null) return { ok: false, reason: "INVALID" };', {"verif": T("V-3:verif")})

# ── C — les codes (MD-5).
cible("C-1. ⛔ le haché d'un code ne porte plus le compte : le code d'un compte vaut pour un autre", CODES,
      'JSON.stringify(["zwadj.admin-mfa.code.v1", purpose, userId, normalizeMfaCode(code)])', 'JSON.stringify(["zwadj.admin-mfa.code.v1", purpose, normalizeMfaCode(code)])',
      {"codes": T("C-1:codes")})  # int-mfa : MESURÉ muet — `consumeBackupCode` filtre aussi par `user_id`

# ── E — la configuration (MD-4b, MD-17, LA-3).
cible("E-1. ⛔ une clé de plus de 32 octets, ou non canonique, est acceptée (MD-4b)", COFFRE,
      'if (octets.length !== MASTER_KEY_BYTES || octets.toString("base64") !== valeur)', "if (octets.length < MASTER_KEY_BYTES)", {"coffre": T("E-1:coffre"), "env": T("E-1:env")})
cible("E-2. ⛔ le drapeau s'ouvre sur toute valeur qui n'est pas « false » (MD-17)", ENV,
      '.transform((v) => v === "true"),', '.transform((v) => v !== undefined && v !== "false"),', {"env": T("E-2:env")})
cible("E-3. ⛔ la production démarre sans la MFA imposée (S-418)", ENV,
      'if (parsed.data.NODE_ENV === "production" && !parsed.data.ADMIN_MFA_ENFORCED) {', 'if (parsed.data.NODE_ENV === "jamais" && !parsed.data.ADMIN_MFA_ENFORCED) {', {"env": T("E-3:env")})
cible("E-4. ⛔ « true » est accepté alors que l'imposition n'est pas codée (LA-3 : D-7 n'est plus mécanique)", ENV,
      "if (parsed.data.ADMIN_MFA_ENFORCED && !options.mfaEnforcementAvailable) {", "if (parsed.data.ADMIN_MFA_ENFORCED && options.mfaEnforcementAvailable === undefined) {", {"env": T("E-4:env")})

# ── S — les gardes de SOURCE.
cible("S-1. ⛔ une lecture de l'horloge de l'API dans `src/mfa/` (MD-2 : le temps est celui de la base)", VERIF,
      "export async function verifyAdminMfaCode(", "export const D372_HORLOGE = Date.now();\nexport async function verifyAdminMfaCode(", {"source": T("S-1:source")}, "insertion")
cible("S-2. ⛔ un code comparé par `===` (MD-2b : à temps constant seulement)", TOTP,
      "  let trouve: number | null = null;", "  if (code === totpAt(secret, courant)) return { ok: true, step: courant };\n  let trouve: number | null = null;", {"source": T("S-2:source")}, "insertion")
cible("S-3. ⛔ le chiffrement hors du coffre (`createCipheriv` dans un autre fichier, MD-4)", CODES,
      'import { createHmac, randomInt } from "node:crypto";', 'import { createCipheriv, createHmac, randomInt } from "node:crypto";\nexport const D372_CHIFFRE = () => createCipheriv("aes-256-gcm", Buffer.alloc(32), Buffer.alloc(12));', {"source": T("S-3:source")})
cible("S-4. ⛔ le NOM de la clé lu hors de la configuration (R-1)", VERIF,
      'import { verifyTotp } from "./totp";', 'import { verifyTotp } from "./totp";\nexport const D372_CLE = process.env.MFA_ENCRYPTION_KEY;', {"source": T("S-4:source")}, "insertion")

# ── R — les scripts (MD-R1, MD-R2, MD-14).
cible("R-1. ⛔ la remise à zéro ne révoque plus les jetons de rafraîchissement du compte", RESET,
      "WHERE user_id = ${userId}::uuid AND revoked_at IS NULL`", "WHERE user_id = ${userId}::uuid AND revoked_at IS NULL AND FALSE`", {"int-reset": T("R-1:int-reset")})
cible("R-2. ⛔ le code d'inscription EN CLAIR est écrit en base (MD-14)", PROMOTION,
      '${hashMfaCode(options.hashingKey, userId, "ENROLLMENT", code)}', "${code}", {"int-promotion": T("R-2:int-promotion")})
cible("R-3. ⛔ la confirmation par le nom de la base est contournée (toute écriture passe)", RESET,
      "export const judgeMfaResetConfirmation = judgeRotationConfirmation;",
      "export const judgeMfaResetConfirmation = (..._a: Parameters<typeof judgeRotationConfirmation>): ReturnType<typeof judgeRotationConfirmation> => ({ ok: true });",
      {"reset": T("R-3:reset"), "int-reset": T("R-3:int-reset")})
cible("R-4. ⛔ la délivrance n'efface plus les codes vivants d'avant (MD-R2 : deux vivants, ou un refus de la base)", PROMOTION,
      "await tx.adminMfaEnrollmentCode.deleteMany({ where: { userId, consumedAt: null } });", 'await tx.adminMfaEnrollmentCode.deleteMany({ where: { userId: "", consumedAt: null } });',
      {"promotion": T("R-4:promotion"), "int-promotion": T("R-4:int-promotion")})

# ── D — l'audit dans la transaction (MD-16).
cible("D-1. ⛔ la ligne `mfa.backup_used` est écrite HORS de la transaction de la consommation", MAGASIN,
      "await tx.auditLog.create({ data: mfaBackupUsedEntry(", "await (this.db as unknown as AdminMfaTx).auditLog.create({ data: mfaBackupUsedEntry(", {"int-mfa": T("D-1:int-mfa")})

# ── L — l'anonymisation (limite 12, LA-10).
cible("L-1. ⛔ l'approbation d'une suppression n'efface plus la MFA du compte anonymisé", EFFACEMENT,
      "await eraseAdminMfa(tx, pending.userId);", 'await eraseAdminMfa(tx, "00000000-0000-0000-0000-000000000000");', {"effacement": T("L-1:effacement"), "int-mfa": T("L-1:int-mfa")})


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


# ── LE CONTRÔLE DE PÉRIMÈTRE (consigne du rang 74, R-6 : « aucune route, aucune ligne de packages/api-client ni d'apps/pro ») — pas une mutation : une COMPARAISON sur la plage CLOSE (S-373).
SHA_DEPART = "cb1ddb223cf0be997e8d2deed841c9226314a22d"
SHA_FIN = "e2dc8fc"
PERIMETRE_INTERDIT = ("apps/client/", "apps/pro/", "packages/")
SRC_PERMIS = ("apps/api/src/mfa/", "apps/api/src/config/env", "apps/api/src/admin/first-admin", "apps/api/src/account/account-deletion.service",
              "apps/api/src/staff/staff-source-guards.spec.ts", "apps/api/src/auth/admin-routes-source-guard.spec.ts")


def _interdit(chemin: str) -> bool:
    c = chemin.replace("\\", "/")
    return c.startswith(PERIMETRE_INTERDIT) or c.endswith(".controller.ts") or c.endswith(".module.ts") or (c.startswith("apps/api/src/") and not c.startswith(SRC_PERMIS))


def controle_r2() -> bool:
    """Compare la plage CLOSE du rang 74 (`git diff`) : aucun chemin du périmètre interdit. Calibration à deux bras, en mémoire. Le contrôle imprime ce qu'il a COMPARÉ (D290)."""
    positifs = ["apps/api/src/auth/auth.controller.ts", "apps/api/src/mfa/mfa.controller.ts", "apps/api/src/mfa/mfa.module.ts", "apps/api/src/app.module.ts", "apps/api/src/auth/roles.guard.ts",
                "apps/client/src/a.ts", "apps/pro/src/admin/a.tsx", "packages/types/src/a.ts", "packages/api-client/src/a.ts"]
    negatifs = ["apps/api/src/mfa/totp.ts", "apps/api/src/config/env.ts", "apps/api/src/admin/first-admin.ts", "apps/api/src/account/account-deletion.service.ts", "apps/api/prisma/schema.prisma",
                "apps/api/prisma/migrations/x/migration.sql", "apps/api/test/int/a.int-spec.ts", "e2e/playwright.config.ts", "docs/preuves/D372/a.md"]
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
    print(f"  contrôle de périmètre {'✓' if ok else '✗'} {len(fichiers)} fichier(s) du rang 74 (`{SHA_DEPART[:7]}..{SHA_FIN[:7]}`) examiné(s) · {len(interdits)} dans le périmètre interdit (attendu 0) · calibration 2 bras ✓")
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
    print("contrôle de périmètre (aucune route, aucun contrôleur ni module, aucune ligne d'`apps/client`, `apps/pro`, `packages/` ; dans `apps/api/src`, la MFA et les fichiers déclarés seuls ; plage close du rang 74) :")
    if not controle_r2():
        print("✗ ABANDON : le périmètre n'est pas tenu (le lot a touché un fichier interdit) — rien n'est mesuré.")
        return 2
    if FILTRE and not DECOUVERTE:
        print("✗ R74_FILTRE n'est admis qu'avec R74_DECOUVERTE=1 : une campagne filtrée n'est pas une campagne verte, aucun verdict n'est rendu.")
        return 2
    toutes = _jouees()
    sans_titre = [c["libelle"].split(".")[0] for c in toutes for t in c["mesures"].values() if t == A_DECOUVRIR]
    if sans_titre and not DECOUVERTE:
        print(f"✗ TITRE NON RELEVÉ pour {len(sans_titre)} mesure(s) ({', '.join(sorted(set(sans_titre)))}) : relever par R74_DECOUVERTE=1, puis écrire le titre — aucun verdict n'est rendu sur « ? ».")
        return 2
    actives = [c for c in toutes if (not FILTRE or any(c["libelle"].startswith(p) for p in FILTRE))
               and (not SEULEMENT or c["libelle"].split(".")[0] in SEULEMENT)]
    if SEULEMENT:
        print(f"⚠ REPRISE DÉCLARÉE : seules les cibles {', '.join(SEULEMENT)} sont jouées (R74_SEULEMENT) — jamais après une modification du harnais.")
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
