// Rang 76 (D374, MFA-2) — les DÉCISIONS de la session d'un administrateur, module PUR (D187 : il se rejoue en millisecondes, donc se neutralise à chaque passage). Aucun Prisma,
// aucune horloge, aucun journal : les ports lisent et écrivent, ce module DÉCIDE.
//  · au LOGIN : drapeau levé, un ADMIN ne reçoit JAMAIS une session du seul mot de passe, mais un défi — `VERIFY` s'il a un facteur, `ENROLL` sinon (S-415) ;
//  · à la VÉRIFICATION : le défi se réserve (une tentative de plus, atomique) AVANT toute vérification ; il doit être de finalité `VERIFY` ; le compte est RELU (ADMIN, actif) ;
//    le code est vérifié par le vérificateur de MFA-1 ; la CLAIM vient de la réservation du facteur qui a vérifié (LA-1) ; tout refus est le même, et paie un calcul (MD-11) ;
//  · au RENOUVELLEMENT : drapeau levé, une ligne d'administrateur sans preuve, ou à preuve antérieure à l'inscription du facteur courant, est refusée (MD-6, LA-4).
import type { MfaClaim } from "../auth/admin-access";
import { hashMfaCode } from "./mfa-codes";
import type { AdminMfaStore, MfaReserveResult } from "./mfa-store.types";
import type { MfaKeys } from "./mfa-vault";
import { verifyAdminMfaCode } from "./mfa-verifier";
import { verifyTotp } from "./totp";

export type MfaChallengePurpose = "VERIFY" | "ENROLL";

/** Drapeau levé, seul un ADMIN passe par un défi ; drapeau fermé, personne (MD-A, MD-A2, MD-B). */
export function loginNeedsMfa(enforced: boolean, role: string): boolean {
  return enforced && role === "ADMIN";
}

/** La finalité du défi : vérifier un facteur existant, ou s'inscrire (MFA-3). */
export function challengePurpose(hasFactor: boolean): MfaChallengePurpose {
  return hasFactor ? "VERIFY" : "ENROLL";
}

/** Ce que la réservation d'un défi rend : la ligne réservée (une tentative de plus, défi vivant, non consommé, sous son budget). */
export interface MfaChallengeReservation {
  id: string;
  userId: string;
  persistent: boolean;
  purpose: string;
}

/** Les ports de la vérification d'un défi. */
export interface MfaVerifyPorts {
  /** Réserve UNE tentative sur le défi de ce haché, atomiquement, AVANT la vérification (LA-8) ; `null` : inconnu, expiré, consommé ou épuisé. */
  reserveChallenge(tokenHash: string): Promise<MfaChallengeReservation | null>;
  /** Le compte, relu au moment de la vérification (LA-9). */
  readAccount(userId: string): Promise<{ role: string; status: string } | null>;
  /** Vérifie le code ; rend la claim du facteur qui l'a vérifié. */
  verifyCode(userId: string, code: string): Promise<{ ok: true; claim: MfaClaim } | { ok: false }>;
  /** Paie un calcul FACTICE (MD-11) : sur tout chemin qui ne vérifie pas un code réel. */
  payDummyCost(code: string): void;
}

export type MfaVerifyOutcome = { ok: true; challengeId: string; userId: string; persistent: boolean; claim: MfaClaim } | { ok: false };

const REFUS: MfaVerifyOutcome = Object.freeze({ ok: false }) as MfaVerifyOutcome;

/** La vérification d'un défi. EXACTEMENT un calcul (réel ou factice) par issue ; le même refus pour toutes les causes. */
export async function verifyMfaChallenge(enforced: boolean, ports: MfaVerifyPorts, tokenHash: string, code: string): Promise<MfaVerifyOutcome> {
  if (!enforced) {
    ports.payDummyCost(code);
    return { ...REFUS };
  }
  const defi = await ports.reserveChallenge(tokenHash);
  if (defi === null || defi.purpose !== "VERIFY") {
    ports.payDummyCost(code);
    return { ...REFUS };
  }
  const compte = await ports.readAccount(defi.userId);
  if (compte === null || compte.status !== "ACTIVE" || compte.role !== "ADMIN") {
    ports.payDummyCost(code);
    return { ...REFUS };
  }
  const verdict = await ports.verifyCode(defi.userId, code);
  if (!verdict.ok) return { ...REFUS };
  return { ok: true, challengeId: defi.id, userId: defi.userId, persistent: defi.persistent, claim: verdict.claim };
}

/**
 * Vérifie un code par le vérificateur de MFA-1 en CAPTURANT la réservation qu'il a faite (LA-1) : la claim est la version et la date d'inscription du facteur qui a VÉRIFIÉ,
 * lues dans la même instruction `FOR UPDATE` — jamais un facteur relu après coup. Une réservation refusée (pause, verrou, aucun facteur) n'a payé aucun calcul : le factice le paie.
 */
export async function verifyCodeWithClaim(store: AdminMfaStore, keys: MfaKeys, userId: string, code: string, payDummyCost: (code: string) => void): Promise<{ ok: true; claim: MfaClaim } | { ok: false }> {
  const vu: { r: MfaReserveResult | null } = { r: null };
  const espion: AdminMfaStore = {
    reserveAttempt: async (id) => {
      vu.r = await store.reserveAttempt(id);
      return vu.r;
    },
    recordTotpSuccess: (id, version, step) => store.recordTotpSuccess(id, version, step),
    consumeBackupCode: (id, version, hash) => store.consumeBackupCode(id, version, hash),
    recordFailure: (id) => store.recordFailure(id)
  };
  const verdict = await verifyAdminMfaCode(espion, keys, userId, code);
  const r = vu.r;
  if (r === null || !r.reserved) {
    payDummyCost(code);
    return { ok: false };
  }
  if (!verdict.ok) return { ok: false };
  return { ok: true, claim: { v: r.version, at: r.enrolledAtMs } };
}

const SECRET_FACTICE = Buffer.alloc(20, 0);
const COMPTE_FACTICE = "00000000-0000-0000-0000-000000000000";
/** Un instant FIXE (aucune horloge, MD-5) : la fenêtre ±1 autour de lui doit rester dans les compteurs positifs (à 0, le pas précédent vaut −1 et le calcul lève). */
const INSTANT_FACTICE_MS = 1_700_000_000_000;

/** Le calcul FACTICE (MD-11, S-452) : la fenêtre TOTP sur un secret factice et le haché d'un code de secours — ce que paie une vérification réelle, à la base près (LA-7). */
export function payMfaDummyCost(keys: MfaKeys, code: string): void {
  verifyTotp(SECRET_FACTICE, "000000", INSTANT_FACTICE_MS, null);
  hashMfaCode(keys.hashing, COMPTE_FACTICE, "BACKUP", code);
}

export type RefreshMfaVerdict = { ok: true; claim: MfaClaim | undefined } | { ok: false };

/** Le verdict du renouvellement : drapeau levé, un ADMIN doit porter une preuve, postérieure à l'inscription du facteur courant ; la claim signée est celle de ce facteur. */
export function refreshMfaVerdict(input: { enforced: boolean; role: string; mfaVerifiedAtMs: number | null; factor: MfaClaim | null }): RefreshMfaVerdict {
  if (!loginNeedsMfa(input.enforced, input.role)) return { ok: true, claim: undefined };
  if (input.mfaVerifiedAtMs === null || input.factor === null) return { ok: false };
  if (input.mfaVerifiedAtMs < input.factor.at) return { ok: false };
  return { ok: true, claim: input.factor };
}

// ── Rang 79 (D377, MFA-5) — l'ÉTAPE SUPPLÉMENTAIRE avant l'approbation irréversible d'une suppression de compte ───────────────────────────────────────────────────────────
// ⛔ AUCUNE ANONYMISATION SANS UN CODE VÉRIFIÉ DANS LA MÊME REQUÊTE (R-2). Drapeau FERMÉ : l'approbation est celle d'avant — aucun code demandé, AUCUN code lu (un code fourni est ignoré : ni réservation, ni compteur, ni ligne).
// Drapeau LEVÉ : un code ABSENT est refusé SANS réservation (S-493 : un code absent n'est pas une tentative — sinon un porteur du seul mot de passe pauserait puis verrouillerait le facteur du vrai administrateur
// en envois vides) et paie un calcul factice (MD-11) ; un code PRÉSENT passe par le vérificateur de la CONNEXION (la même réservation sous verrou, la même protection contre le rejeu, le même compteur de pause et de verrou).
// `verified` dit si un code a été vérifié : c'est lui qui décide de la ligne `mfa.stepup`, écrite par l'appelant DANS la transaction d'approbation.

/** Les ports de l'étape : le vérificateur de la connexion, et le calcul factice. */
export interface MfaStepUpPorts {
  /** Vérifie le code par le vérificateur de la CONNEXION ; rend la claim du facteur qui l'a vérifié. */
  verifyCode(userId: string, code: string): Promise<{ ok: true; claim: MfaClaim } | { ok: false }>;
  /** Paie un calcul FACTICE (MD-11) : sur le chemin d'un code absent, que le vérificateur ne voit pas. */
  payDummyCost(code: string): void;
}

export type MfaStepUpOutcome = { ok: true; verified: boolean } | { ok: false };

export async function decideStepUp(enforced: boolean, ports: MfaStepUpPorts, userId: string, mfaCode: string | undefined): Promise<MfaStepUpOutcome> {
  if (!enforced) return { ok: true, verified: false };
  if (mfaCode === undefined) {
    ports.payDummyCost("");
    return { ok: false };
  }
  const verdict = await ports.verifyCode(userId, mfaCode);
  if (!verdict.ok) return { ok: false };
  return { ok: true, verified: true };
}
