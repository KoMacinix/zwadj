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
      "WHERE user_id = ${userId}::uuid AND revoked_at IS NULL`", "WHERE user_id = ${userId}::uuid AND revoked_at IS NULL AND FALSE`", {"int-reset": T("R-1:int-reset")}, "insertion")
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
