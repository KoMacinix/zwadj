// Rang 76 (D374, MFA-2) — l'ADAPTATEUR des DÉFIS de connexion d'un administrateur (`admin_mfa_challenges`, migration de D372). Il lit et écrit ; il ne DÉCIDE rien — les décisions
// sont dans `mfa-session.ts` (pur).
// ⛔ Le TEMPS est celui de la BASE (`now()`) : l'échéance d'un défi est calculée PAR la base, et « vivant » se juge contre `now()` (aucune horloge de l'API ici).
// ⛔ Seul le HACHÉ du jeton de défi entre en base (MD-J) ; le jeton lui-même ne traverse cet adaptateur que sous forme de haché.
// ⛔ La tentative sur un défi se RÉSERVE par UNE instruction atomique (`UPDATE … RETURNING`, la ligne verrouillée par l'`UPDATE`) AVANT toute vérification (LA-8) ; la consommation du
// défi et l'insertion de la ligne de rafraîchissement (avec sa preuve) sont UNE transaction (LA-5, MD-15) : une panne n'écrit ni l'une ni l'autre.
// Ce n'est PAS un fournisseur Nest (la garde de source de `src/mfa/` l'interdit) : `AuthModule` le construit par une fabrique.
import type { MfaClaim } from "../auth/admin-access";
import type { MfaChallengePurpose, MfaChallengeReservation } from "./mfa-session";

/** Une requête SQL paramétrée, vue par l'adaptateur. */
interface Sql {
  $queryRaw<T = unknown>(query: TemplateStringsArray, ...values: unknown[]): Promise<T>;
  $executeRaw(query: TemplateStringsArray, ...values: unknown[]): Promise<number>;
}

export interface AdminMfaChallengeDb extends Sql {
  $transaction<T>(fn: (tx: Sql) => Promise<T>): Promise<T>;
}

/** Le port des défis, tel que le service de la connexion l'emploie. */
export interface AdminMfaChallengeStore {
  hasFactor(userId: string): Promise<boolean>;
  create(input: { userId: string; tokenHash: string; purpose: MfaChallengePurpose; persistent: boolean; ttlMinutes: number }): Promise<void>;
  reserve(tokenHash: string, maxAttempts: number): Promise<MfaChallengeReservation | null>;
  readAccount(userId: string): Promise<{ role: string; status: string } | null>;
  consumeAndOpenSession(challengeId: string, session: { userId: string; refreshTokenHash: string; expiresAt: Date; persistent: boolean }): Promise<boolean>;
  readFactorClaim(userId: string): Promise<MfaClaim | null>;
}

export class PrismaAdminMfaChallenges implements AdminMfaChallengeStore {
  private readonly db: AdminMfaChallengeDb;

  constructor(prisma: unknown) {
    // ⚠ Le client Prisma n'est pas assignable à l'interface minimale (délégués génériques surchargés) : le cast est à la FRONTIÈRE, une seule fois (patron de `admin-mfa-store.prisma.ts`).
    this.db = prisma as AdminMfaChallengeDb;
  }

  async hasFactor(userId: string): Promise<boolean> {
    const lignes = await this.db.$queryRaw<{ un: number }[]>`SELECT 1 AS un FROM admin_mfa_factors WHERE user_id = ${userId}::uuid`;
    return lignes.length === 1;
  }

  async create(input: { userId: string; tokenHash: string; purpose: MfaChallengePurpose; persistent: boolean; ttlMinutes: number }): Promise<void> {
    await this.db.$executeRaw`
      INSERT INTO admin_mfa_challenges (user_id, token_hash, purpose, persistent, expires_at)
      VALUES (${input.userId}::uuid, ${input.tokenHash}, ${input.purpose}::"AdminMfaChallengePurpose", ${input.persistent}, now() + make_interval(mins => ${input.ttlMinutes}::int))`;
  }

  async reserve(tokenHash: string, maxAttempts: number): Promise<MfaChallengeReservation | null> {
    const lignes = await this.db.$queryRaw<{ id: string; user_id: string; persistent: boolean; purpose: string }[]>`
      UPDATE admin_mfa_challenges SET attempts = attempts + 1
      WHERE token_hash = ${tokenHash} AND consumed_at IS NULL AND expires_at > now() AND attempts < ${maxAttempts}::int
      RETURNING id::text AS id, user_id::text AS user_id, persistent, purpose::text AS purpose`;
    const l = lignes[0];
    return l === undefined ? null : { id: l.id, userId: l.user_id, persistent: l.persistent, purpose: l.purpose };
  }

  async readAccount(userId: string): Promise<{ role: string; status: string } | null> {
    const lignes = await this.db.$queryRaw<{ role: string; status: string }[]>`SELECT role::text AS role, status::text AS status FROM users WHERE id = ${userId}::uuid`;
    return lignes[0] ?? null;
  }

  async consumeAndOpenSession(challengeId: string, session: { userId: string; refreshTokenHash: string; expiresAt: Date; persistent: boolean }): Promise<boolean> {
    return this.db.$transaction(async (tx) => {
      // L'échéance est jugée UNE fois, à la réservation (une seule autorité par question, D78) ; ici, seul le check-and-set de la consommation (MD-12).
      const consomme = await tx.$executeRaw`
        UPDATE admin_mfa_challenges SET consumed_at = now() WHERE id = ${challengeId}::uuid AND consumed_at IS NULL`;
      if (consomme !== 1) return false;
      await tx.$executeRaw`
        INSERT INTO refresh_tokens (user_id, token_hash, expires_at, persistent, mfa_verified_at)
        VALUES (${session.userId}::uuid, ${session.refreshTokenHash}, ${session.expiresAt}, ${session.persistent}, now())`;
      return true;
    });
  }

  async readFactorClaim(userId: string): Promise<MfaClaim | null> {
    const lignes = await this.db.$queryRaw<{ version: number; enrolled_at: Date }[]>`SELECT version, enrolled_at FROM admin_mfa_factors WHERE user_id = ${userId}::uuid`;
    const l = lignes[0];
    return l === undefined ? null : { v: l.version, at: l.enrolled_at.getTime() };
  }
}
