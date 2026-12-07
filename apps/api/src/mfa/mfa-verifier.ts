// Rang 74 (D372, MFA-1) — le VÉRIFICATEUR d'un code de la MFA ADMIN, sur un PORT (aucun Prisma, aucune horloge). L'ordre est la garantie :
//  1. RÉSERVER la tentative sous verrou, AVANT toute vérification (MD-3) — refusée : rien d'autre n'est appelé ;
//  2. OUVRIR le secret (MD-4) — il ne s'ouvre pas : UNREADABLE (MD-19), aucun succès possible ;
//  3. une saisie de six chiffres est un TOTP, vérifié à l'instant RENDU PAR LA BASE (MD-2, MD-5) puis écrit par check-and-set (MD-1) ; toute autre saisie est un code de SECOURS, consommé par son haché (MD-5) ;
//  4. sinon : l'échec est ENREGISTRÉ (il était déjà compté à la réservation ; l'adaptateur pose le verrou au dixième).
// Aucune route n'appelle ce module en MFA-1 (le drapeau est fermé) : il est mesuré par ses tests et par l'intégration sur PostgreSQL réel.
import { hashMfaCode, looksLikeTotp } from "./mfa-codes";
import type { AdminMfaStore } from "./mfa-store.types";
import { openSecret, type MfaKeys } from "./mfa-vault";
import { verifyTotp } from "./totp";

export type MfaVerifyResult = { ok: true; method: "TOTP" | "BACKUP" } | { ok: false; reason: "NO_FACTOR" | "LOCKED" | "PAUSED" | "INVALID" | "UNREADABLE" };

export async function verifyAdminMfaCode(store: AdminMfaStore, keys: MfaKeys, userId: string, saisie: string): Promise<MfaVerifyResult> {
  const r = await store.reserveAttempt(userId);
  if (!r.reserved) return { ok: false, reason: r.reason };

  const secret = openSecret(keys, userId, r.keyVersion, r.secretCiphertext, r.secretNonce);
  if (secret === null) return { ok: false, reason: "UNREADABLE" };

  if (looksLikeTotp(saisie)) {
    const verdict = verifyTotp(secret, saisie.replace(/\s+/gu, ""), r.nowMs, r.lastUsedStep);
    if (verdict.ok && (await store.recordTotpSuccess(userId, r.version, verdict.step))) return { ok: true, method: "TOTP" };
  } else if (await store.consumeBackupCode(userId, r.version, hashMfaCode(keys.hashing, userId, "BACKUP", saisie))) {
    return { ok: true, method: "BACKUP" };
  }

  await store.recordFailure(userId);
  return { ok: false, reason: "INVALID" };
}
