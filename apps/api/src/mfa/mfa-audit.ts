// Rang 74 (D372, MFA-1, MD-14, MD-16) — les LIGNES de journal de la MFA ADMIN, module PUR (patron d'`admin-audit.ts` et de `staff-pin-rotation.ts`) : la charge utile d'`audit_logs.create`, écrite par
// l'adaptateur ou le script DANS la transaction de l'acte (une action sans trace, ou une trace sans action, est MD-16).
// ⛔ MD-14 : aucune ligne ne porte un code, un haché, un secret, une clé, un nom ni une adresse — `before` et `after` ne portent que des NOMBRES, des BOOLÉENS ou `null`. Une entrée incomprise LÈVE.
// Les actions `mfa.enroll` et `mfa.stepup` sont construites ici et écrites par leurs lots (MFA-3, MFA-5) ; MFA-1 écrit les cinq autres.

export const MFA_AUDIT_ACTION = {
  ENROLL: "mfa.enroll",
  VERIFY_FAILED: "mfa.verify_failed",
  LOCK: "mfa.lock",
  BACKUP_USED: "mfa.backup_used",
  RESET: "mfa.reset",
  STEPUP: "mfa.stepup",
  ENROLLMENT_CODE_ISSUE: "mfa.enrollment_code_issue"
} as const;

export type MfaAuditAction = (typeof MFA_AUDIT_ACTION)[keyof typeof MFA_AUDIT_ACTION];
type Valeur = number | boolean | null;

/** Les sept clés d'`audit_logs` que la MFA écrit (`actorMemberId` reste `null` : un admin n'est pas un membre du personnel d'un pro). */
export interface MfaAuditEntry {
  actorId: string | null;
  actorRole: "ADMIN" | "SCRIPT";
  action: MfaAuditAction;
  entityType: "user" | "account_deletion_request";
  entityId: string;
  before: Record<string, Valeur>;
  after: Record<string, Valeur>;
}

function compte(id: string): string {
  if (typeof id !== "string" || id.length === 0) throw new Error("mfa-audit : compte vide");
  return id;
}

function entier(n: number, nom: string): number {
  if (!Number.isInteger(n) || n < 0) throw new Error(`mfa-audit : ${nom} n'est pas un entier positif ou nul`);
  return n;
}

function parLeCompte(id: string, action: MfaAuditAction, before: Record<string, Valeur>, after: Record<string, Valeur>): MfaAuditEntry {
  return { actorId: compte(id), actorRole: "ADMIN", action, entityType: "user", entityId: id, before, after };
}

export function mfaVerifyFailedEntry(userId: string, failedCount: number): MfaAuditEntry {
  return parLeCompte(userId, MFA_AUDIT_ACTION.VERIFY_FAILED, {}, { failedCount: entier(failedCount, "le compteur") });
}

export function mfaLockEntry(userId: string, failedCount: number): MfaAuditEntry {
  return parLeCompte(userId, MFA_AUDIT_ACTION.LOCK, { locked: false }, { locked: true, failedCount: entier(failedCount, "le compteur") });
}

export function mfaBackupUsedEntry(userId: string, remainingBackupCodes: number): MfaAuditEntry {
  return parLeCompte(userId, MFA_AUDIT_ACTION.BACKUP_USED, {}, { remainingBackupCodes: entier(remainingBackupCodes, "le reste") });
}

export function mfaEnrollEntry(userId: string): MfaAuditEntry {
  return parLeCompte(userId, MFA_AUDIT_ACTION.ENROLL, {}, { enrolled: true });
}

export function mfaStepUpEntry(userId: string, deletionRequestId: string): MfaAuditEntry {
  return { actorId: compte(userId), actorRole: "ADMIN", action: MFA_AUDIT_ACTION.STEPUP, entityType: "account_deletion_request", entityId: compte(deletionRequestId), before: {}, after: { verified: true } };
}

export function mfaEnrollmentCodeIssueEntry(userId: string): MfaAuditEntry {
  return { actorId: null, actorRole: "SCRIPT", action: MFA_AUDIT_ACTION.ENROLLMENT_CODE_ISSUE, entityType: "user", entityId: compte(userId), before: {}, after: { liveEnrollmentCodes: 1 } };
}

export interface MfaResetCounts {
  factorVersion: number | null;
  backupCodes: number;
  enrollments: number;
  challenges: number;
  enrollmentCodes: number;
  refreshTokensRevoked: number;
}

/** La remise à zéro (script) : ce qui a été effacé et révoqué. LÈVE si rien n'a été fait (une trace sans acte). */
export function mfaResetEntry(userId: string, counts: MfaResetCounts): MfaAuditEntry {
  const before: Record<string, Valeur> = {
    factorVersion: counts.factorVersion === null ? null : entier(counts.factorVersion, "la version"),
    backupCodes: entier(counts.backupCodes, "les codes de secours"),
    enrollments: entier(counts.enrollments, "les inscriptions"),
    challenges: entier(counts.challenges, "les défis"),
    enrollmentCodes: entier(counts.enrollmentCodes, "les codes d'inscription"),
    refreshTokensRevoked: entier(counts.refreshTokensRevoked, "les jetons révoqués")
  };
  const rien = counts.factorVersion === null && counts.backupCodes + counts.enrollments + counts.challenges + counts.enrollmentCodes + counts.refreshTokensRevoked === 0;
  if (rien) throw new Error("mfa-audit : une remise à zéro qui n'a rien fait n'a pas de ligne");
  return {
    actorId: null,
    actorRole: "SCRIPT",
    action: MFA_AUDIT_ACTION.RESET,
    entityType: "user",
    entityId: compte(userId),
    before,
    after: { factor: false, backupCodes: 0, enrollments: 0, challenges: 0, enrollmentCodes: 0 }
  };
}
