// Rang 74 (D372, MFA-1, R-5, Q3 c, S-423, LA-8) — la REMISE À ZÉRO de la MFA d'un administrateur (`pnpm --filter @zwadj/api run admin:mfa-reset`), patron de `staff:rotate-pins` (D357) : module PUR sur une base
// ABSTRAITE ; l'enveloppe (`prisma/reset-admin-mfa.ts`) ne fait que lui donner une connexion et imprimer.
//  - `--dry-run` COMPTE sans écrire ; toute écriture exige le NOM DE LA BASE retapé (`--confirmer <nom>`) — la MÊME règle que la rotation, importée, jamais recopiée ;
//  - un compte inconnu, ou qui n'est pas ADMIN, est REFUSÉ (LA-8) ; un administrateur sans aucune ligne de MFA : « rien à faire », rien n'est écrit ;
//  - sinon, dans UNE transaction, sous le verrou de la ligne du compte : les CINQ tables du compte sont effacées, ses jetons de rafraîchissement VIVANTS révoqués (à l'heure de la base), et UNE ligne
//    `mfa.reset` d'acteur SCRIPT écrite — un journal qui échoue annule tout (MD-16).
// ⚠ ÉCRIT POUR NE PAS SE LIRE COMME TENU (LA-1, question à Ko) : le facteur est EFFACÉ ; sa `version` ne peut donc pas être « incrémentée » — une inscription future renaît à la version 1. La version
// effacée est écrite dans la ligne de journal (`before.factorVersion`).
import { judgeRotationConfirmation } from "../staff/staff-pin-rotation";
import { mfaResetEntry, type MfaAuditEntry, type MfaResetCounts } from "./mfa-audit";

/** LA confirmation : celle de la rotation, la même fonction (une règle, pas une copie). */
export const judgeMfaResetConfirmation = judgeRotationConfirmation;

export type MfaResetArgs = { ok: true; dryRun: boolean; confirm: string | null; email: string } | { ok: false };

/** Les arguments : `--dry-run`, `--confirmer <nom>` (ou `--confirmer=<nom>`), et UNE adresse. Un `--` seul est ignoré (pnpm le transmet). Tout autre appel est refusé. */
export function parseMfaResetArgs(args: readonly string[]): MfaResetArgs {
  let dryRun = false;
  let confirm: string | null = null;
  const positionnels: string[] = [];
  const liste = args.filter((a) => a !== "--");
  for (let i = 0; i < liste.length; i += 1) {
    const a = liste[i] as string;
    if (a === "--dry-run") {
      if (dryRun) return { ok: false };
      dryRun = true;
    } else if (a === "--confirmer" || a.startsWith("--confirmer=")) {
      if (confirm !== null) return { ok: false };
      const valeur = a === "--confirmer" ? liste[++i] : a.slice("--confirmer=".length);
      if (valeur === undefined || valeur === "" || valeur.startsWith("--")) return { ok: false };
      confirm = valeur;
    } else if (a.startsWith("--")) {
      return { ok: false };
    } else {
      positionnels.push(a);
    }
  }
  if (positionnels.length !== 1) return { ok: false };
  return { ok: true, dryRun, confirm, email: positionnels[0] as string };
}

type ParCompte = { where: { userId: string } };

/** La transaction, vue par ce module : ce qu'il lit et écrit, et pas plus. */
export interface MfaResetTx {
  user: { findUnique(args: { where: { email: string }; select: { id: true; role: true } }): Promise<{ id: string; role: string } | null> };
  adminMfaFactor: { findUnique(args: { where: { userId: string }; select: { version: true } }): Promise<{ version: number } | null>; deleteMany(args: ParCompte): Promise<{ count: number }> };
  adminMfaBackupCode: { count(args: ParCompte): Promise<number>; deleteMany(args: ParCompte): Promise<{ count: number }> };
  adminMfaEnrollment: { count(args: ParCompte): Promise<number>; deleteMany(args: ParCompte): Promise<{ count: number }> };
  adminMfaChallenge: { count(args: ParCompte): Promise<number>; deleteMany(args: ParCompte): Promise<{ count: number }> };
  adminMfaEnrollmentCode: { count(args: ParCompte): Promise<number>; deleteMany(args: ParCompte): Promise<{ count: number }> };
  refreshToken: { count(args: { where: { userId: string; revokedAt: null } }): Promise<number> };
  auditLog: { create(args: { data: MfaAuditEntry }): Promise<unknown> };
  $queryRaw<T = unknown>(query: TemplateStringsArray, ...values: unknown[]): Promise<T>;
  $executeRaw(query: TemplateStringsArray, ...values: unknown[]): Promise<number>;
}

export interface MfaResetDb {
  $transaction<T>(fn: (tx: MfaResetTx) => Promise<T>): Promise<T>;
}

export type MfaResetResult =
  | { outcome: "RESET" | "WOULD_RESET"; userId: string; counts: MfaResetCounts }
  | { outcome: "NOTHING_TO_DO"; userId: string }
  | { outcome: "REFUSED"; reason: "NOT_FOUND" | "NOT_ADMIN" };

export async function resetAdminMfa(db: MfaResetDb, rawEmail: string, options: { dryRun: boolean }): Promise<MfaResetResult> {
  const email = rawEmail.trim().toLowerCase();
  return db.$transaction(async (tx): Promise<MfaResetResult> => {
    const compte = await tx.user.findUnique({ where: { email }, select: { id: true, role: true } });
    if (compte === null) return { outcome: "REFUSED", reason: "NOT_FOUND" };
    if (compte.role !== "ADMIN") return { outcome: "REFUSED", reason: "NOT_ADMIN" };
    const userId = compte.id;
    await tx.$queryRaw`SELECT id FROM users WHERE id = ${userId}::uuid FOR UPDATE`;

    const parCompte = { where: { userId } };
    const facteur = await tx.adminMfaFactor.findUnique({ where: { userId }, select: { version: true } });
    const counts: MfaResetCounts = {
      factorVersion: facteur?.version ?? null,
      backupCodes: await tx.adminMfaBackupCode.count(parCompte),
      enrollments: await tx.adminMfaEnrollment.count(parCompte),
      challenges: await tx.adminMfaChallenge.count(parCompte),
      enrollmentCodes: await tx.adminMfaEnrollmentCode.count(parCompte),
      refreshTokensRevoked: await tx.refreshToken.count({ where: { userId, revokedAt: null } })
    };
    const rienDeMfa = counts.factorVersion === null && counts.backupCodes + counts.enrollments + counts.challenges + counts.enrollmentCodes === 0;
    if (rienDeMfa) return { outcome: "NOTHING_TO_DO", userId };
    if (options.dryRun) return { outcome: "WOULD_RESET", userId, counts };

    await tx.adminMfaFactor.deleteMany(parCompte);
    await tx.adminMfaBackupCode.deleteMany(parCompte);
    await tx.adminMfaEnrollment.deleteMany(parCompte);
    await tx.adminMfaChallenge.deleteMany(parCompte);
    await tx.adminMfaEnrollmentCode.deleteMany(parCompte);
    const revoques = await tx.$executeRaw`UPDATE refresh_tokens SET revoked_at = now() WHERE user_id = ${userId}::uuid AND revoked_at IS NULL`;
    const faits: MfaResetCounts = { ...counts, refreshTokensRevoked: revoques };
    await tx.auditLog.create({ data: mfaResetEntry(userId, faits) });
    return { outcome: "RESET", userId, counts: faits };
  });
}
