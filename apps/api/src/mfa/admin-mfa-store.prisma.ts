// Rang 74 (D372, MFA-1) — l'ADAPTATEUR Prisma du magasin de la MFA ADMIN (port : `mfa-store.types.ts`). Il lit et écrit ; il ne DÉCIDE rien — la pause et le verrou sont décidés par `mfa-attempts.ts`.
// ⛔ Chaque écriture qui dépend d'un état se fait DANS une transaction, sur la ligne du facteur verrouillée (`FOR UPDATE`) ou par check-and-set (D117, D121) ; le TEMPS est celui de la BASE (`now()`, MD-5) : aucune
// horloge de l'API n'entre ici. Une ligne de journal s'écrit dans la MÊME transaction que l'acte (MD-16).
// ⛔ Ce n'est PAS un fournisseur Nest (LA-12) : MFA-1 n'ouvre aucune route ; MFA-2 le déclarera dans un module.
import { decideFailure, decideReservation } from "./mfa-attempts";
import { mfaBackupUsedEntry, mfaLockEntry, mfaVerifyFailedEntry, type MfaAuditEntry } from "./mfa-audit";
import type { AdminMfaStore, MfaReserveResult } from "./mfa-store.types";

type ParCompte = { where: { userId: string } };

/** La transaction, vue par l'adaptateur. */
export interface AdminMfaTx {
  $queryRaw<T = unknown>(query: TemplateStringsArray, ...values: unknown[]): Promise<T>;
  $executeRaw(query: TemplateStringsArray, ...values: unknown[]): Promise<number>;
  auditLog: { create(args: { data: MfaAuditEntry }): Promise<unknown> };
}

export interface AdminMfaDb {
  $transaction<T>(fn: (tx: AdminMfaTx) => Promise<T>): Promise<T>;
}

/** Les cinq tables d'un compte, vues par l'effacement de l'anonymisation (limite 12, LA-10). */
export interface AdminMfaEraseTx {
  adminMfaFactor: { deleteMany(args: ParCompte): Promise<{ count: number }> };
  adminMfaEnrollment: { deleteMany(args: ParCompte): Promise<{ count: number }> };
  adminMfaBackupCode: { deleteMany(args: ParCompte): Promise<{ count: number }> };
  adminMfaChallenge: { deleteMany(args: ParCompte): Promise<{ count: number }> };
  adminMfaEnrollmentCode: { deleteMany(args: ParCompte): Promise<{ count: number }> };
}

/** EFFACE toute la MFA d'un compte, dans la transaction de l'appelant (l'approbation d'une suppression de compte). */
export async function eraseAdminMfa(tx: AdminMfaEraseTx, userId: string): Promise<void> {
  const parCompte = { where: { userId } };
  await tx.adminMfaFactor.deleteMany(parCompte);
  await tx.adminMfaEnrollment.deleteMany(parCompte);
  await tx.adminMfaBackupCode.deleteMany(parCompte);
  await tx.adminMfaChallenge.deleteMany(parCompte);
  await tx.adminMfaEnrollmentCode.deleteMany(parCompte);
}

interface LigneFacteur {
  secret_ciphertext: Uint8Array;
  secret_nonce: Uint8Array;
  key_version: number;
  version: number;
  enrolled_at: Date;
  last_used_step: bigint | null;
  failed_count: number;
  paused_until: Date | null;
  locked_at: Date | null;
  maintenant: Date;
}

export class PrismaAdminMfaStore implements AdminMfaStore {
  private readonly db: AdminMfaDb;

  constructor(prisma: unknown) {
    // ⚠ Le client Prisma n'est pas assignable à l'interface minimale (délégués génériques surchargés) : le cast est à la FRONTIÈRE, une seule fois.
    this.db = prisma as AdminMfaDb;
  }

  reserveAttempt(userId: string): Promise<MfaReserveResult> {
    return this.db.$transaction(async (tx): Promise<MfaReserveResult> => {
      const lignes = await tx.$queryRaw<LigneFacteur[]>`
        SELECT secret_ciphertext, secret_nonce, key_version, version, enrolled_at, last_used_step, failed_count, paused_until, locked_at, now() AS maintenant
        FROM admin_mfa_factors WHERE user_id = ${userId}::uuid FOR UPDATE`;
      const f = lignes[0];
      if (f === undefined) return { reserved: false, reason: "NO_FACTOR" };
      const d = decideReservation({ failedCount: f.failed_count, pausedUntil: f.paused_until, lockedAt: f.locked_at }, f.maintenant);
      if (!d.ok) return { reserved: false, reason: d.reason };
      await tx.$executeRaw`UPDATE admin_mfa_factors SET failed_count = ${d.failedCount}, paused_until = ${d.pausedUntil} WHERE user_id = ${userId}::uuid`;
      return {
        reserved: true,
        secretCiphertext: Buffer.from(f.secret_ciphertext),
        secretNonce: Buffer.from(f.secret_nonce),
        keyVersion: f.key_version,
        version: f.version,
        enrolledAtMs: f.enrolled_at.getTime(),
        lastUsedStep: f.last_used_step === null ? null : Number(f.last_used_step),
        failedCount: d.failedCount,
        nowMs: f.maintenant.getTime()
      };
    });
  }

  async recordTotpSuccess(userId: string, version: number, step: number): Promise<boolean> {
    return this.db.$transaction(async (tx) => {
      const n = await tx.$executeRaw`
        UPDATE admin_mfa_factors SET last_used_step = ${step}, failed_count = 0, paused_until = NULL
        WHERE user_id = ${userId}::uuid AND version = ${version} AND locked_at IS NULL AND (last_used_step IS NULL OR last_used_step < ${step})`;
      return n === 1;
    });
  }

  async consumeBackupCode(userId: string, version: number, codeHash: string): Promise<boolean> {
    return this.db.$transaction(async (tx) => {
      const n = await tx.$executeRaw`
        UPDATE admin_mfa_backup_codes SET used_at = now()
        WHERE user_id = ${userId}::uuid AND code_hash = ${codeHash} AND used_at IS NULL
          AND EXISTS (SELECT 1 FROM admin_mfa_factors WHERE user_id = ${userId}::uuid AND version = ${version} AND locked_at IS NULL)`;
      if (n !== 1) return false;
      await tx.$executeRaw`UPDATE admin_mfa_factors SET failed_count = 0, paused_until = NULL WHERE user_id = ${userId}::uuid`;
      const reste = await tx.$queryRaw<{ n: number }[]>`SELECT count(*)::int AS n FROM admin_mfa_backup_codes WHERE user_id = ${userId}::uuid AND used_at IS NULL`;
      await tx.auditLog.create({ data: mfaBackupUsedEntry(userId, reste[0]?.n ?? 0) });
      return true;
    });
  }

  async recordFailure(userId: string): Promise<{ locked: boolean }> {
    return this.db.$transaction(async (tx) => {
      const lignes = await tx.$queryRaw<{ failed_count: number; locked: boolean }[]>`
        SELECT failed_count, locked_at IS NOT NULL AS locked FROM admin_mfa_factors WHERE user_id = ${userId}::uuid FOR UPDATE`;
      const f = lignes[0];
      if (f === undefined) return { locked: false };
      await tx.auditLog.create({ data: mfaVerifyFailedEntry(userId, f.failed_count) });
      if (f.locked || !decideFailure({ failedCount: f.failed_count }).lock) return { locked: f.locked };
      await tx.$executeRaw`UPDATE admin_mfa_factors SET locked_at = now(), paused_until = NULL WHERE user_id = ${userId}::uuid`;
      await tx.auditLog.create({ data: mfaLockEntry(userId, f.failed_count) });
      return { locked: true };
    });
  }
}
