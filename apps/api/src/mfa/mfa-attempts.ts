// Rang 74 (D372, MFA-1, MD-3, S-417, LA-2) — LA décision de pause et de verrou de la MFA ADMIN, module PUR. L'adaptateur lit la ligne du facteur sous `FOR UPDATE`, à l'heure de la BASE, et écrit ce que ce
// module décide (patron du PIN, D356) :
//  - une tentative se RÉSERVE avant d'être vérifiée (le compteur monte à la réservation) ; la réservation qui porte le compteur à CINQ pose la pause de quinze minutes ;
//  - pendant la pause, ou verrouillé, ou au plafond : REFUSÉE, rien ne change ;
//  - l'ÉCHEC qui porte le compteur à DIX pose le verrou dur (le code juste du dixième essai entre encore : le verrou ne se pose jamais à la réservation) ;
//  - un succès remet tout à zéro.
// ⛔ UN seul levier pour toutes les durées et tous les seuils de la MFA : `MFA_LIMITS`.

export const MFA_LIMITS = {
  PAUSE_AFTER_FAILURES: 5,
  PAUSE_MINUTES: 15,
  LOCK_AFTER_FAILURES: 10,
  CHALLENGE_TTL_MINUTES: 5,
  CHALLENGE_MAX_ATTEMPTS: 5,
  ENROLLMENT_CODE_TTL_MINUTES: 30
} as const;

export interface MfaAttemptState {
  failedCount: number;
  pausedUntil: Date | null;
  lockedAt: Date | null;
}

export type MfaReservation = { ok: true; failedCount: number; pausedUntil: Date | null } | { ok: false; reason: "PAUSED" | "LOCKED" };

export const MFA_SUCCESS_STATE: MfaAttemptState = Object.freeze({ failedCount: 0, pausedUntil: null, lockedAt: null }) as MfaAttemptState;

const MS_PAR_MINUTE = 60_000;

export function decideReservation(etat: MfaAttemptState, maintenant: Date): MfaReservation {
  if (etat.lockedAt !== null || etat.failedCount >= MFA_LIMITS.LOCK_AFTER_FAILURES) return { ok: false, reason: "LOCKED" };
  if (etat.pausedUntil !== null && maintenant.getTime() < etat.pausedUntil.getTime()) return { ok: false, reason: "PAUSED" };
  const failedCount = etat.failedCount + 1;
  const pausedUntil = failedCount === MFA_LIMITS.PAUSE_AFTER_FAILURES ? new Date(maintenant.getTime() + MFA_LIMITS.PAUSE_MINUTES * MS_PAR_MINUTE) : etat.pausedUntil;
  return { ok: true, failedCount, pausedUntil };
}

export function decideFailure(etat: Pick<MfaAttemptState, "failedCount">): { lock: boolean } {
  return { lock: etat.failedCount >= MFA_LIMITS.LOCK_AFTER_FAILURES };
}
