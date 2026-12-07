// Intégration MFA-1 (D372, rang 74, R-5) — la REMISE À ZÉRO de la MFA d'un administrateur (`admin:mfa-reset`, patron de `staff:rotate-pins`), jouée sur la base d'INTÉGRATION, et son ENVELOPPE
// lancée pour de vrai en sous-processus contre `zwadj_test` SEULEMENT (garde sur le nom de la base). Jamais sur la base de développement de Ko.
// Ce qui se prouve ici : les cinq tables du compte sont effacées, ses jetons de rafraîchissement VIVANTS révoqués, UNE ligne `mfa.reset` d'acteur SCRIPT, dans UNE transaction (MD-16 : un journal qui
// échoue annule tout) ; un compte qui n'est pas ADMIN est refusé (LA-8) ; `--dry-run` compte sans écrire ; « rien à faire » n'écrit RIEN, pas même une ligne.
import { spawnSync } from "node:child_process";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { resetAdminMfa, type MfaResetDb } from "../../src/mfa/admin-mfa-reset";
import { MFA_AUDIT_ACTION } from "../../src/mfa/mfa-audit";
import { databaseNameOf } from "../../src/staff/staff-pin-rotation";
import { TEST_DB } from "./db-url";
import { createTestApp, truncateAll, type TestContext } from "./helpers";

let ctx: TestContext;
const db = () => ctx.prisma as unknown as MfaResetDb;

beforeAll(async () => {
  ctx = await createTestApp();
});
afterAll(async () => {
  await ctx.prisma.$executeRawUnsafe("DROP TRIGGER IF EXISTS mfa1_fail_reset ON audit_logs");
  await ctx.prisma.$executeRawUnsafe("DROP FUNCTION IF EXISTS mfa1_fail_reset()");
  await ctx.app.close();
});
beforeEach(async () => {
  await ctx.prisma.$executeRawUnsafe("DROP TRIGGER IF EXISTS mfa1_fail_reset ON audit_logs");
  await ctx.prisma.$executeRawUnsafe("DROP FUNCTION IF EXISTS mfa1_fail_reset()");
  await truncateAll(ctx.prisma);
});

async function compte(email: string, role: "ADMIN" | "CLIENT"): Promise<string> {
  const rows = await ctx.prisma.$queryRaw<{ id: string }[]>`
    INSERT INTO users (email, password_hash, role, status, email_verified_at, locale, updated_at)
    VALUES (${email}, '$argon2id$fake', ${role}::"UserRole", 'ACTIVE', now(), 'fr', now()) RETURNING id::text AS id`;
  return rows[0]!.id;
}

/** Un administrateur équipé : facteur (version 3), deux codes de secours, un défi, un code d'inscription, deux jetons vivants et un révoqué. */
async function equiper(id: string): Promise<void> {
  await ctx.prisma.$executeRaw`
    INSERT INTO admin_mfa_factors (user_id, secret_ciphertext, secret_nonce, key_version, version)
    VALUES (${id}::uuid, decode(repeat('ab', 36), 'hex'), decode(repeat('cd', 12), 'hex'), 1, 3)`;
  for (const h of ["s1", "s2"]) await ctx.prisma.$executeRaw`INSERT INTO admin_mfa_backup_codes (user_id, code_hash) VALUES (${id}::uuid, ${`${h}-${id}`})`;
  await ctx.prisma.$executeRaw`INSERT INTO admin_mfa_challenges (user_id, token_hash, purpose, persistent, expires_at) VALUES (${id}::uuid, ${`d-${id}`}, 'VERIFY', true, now() + interval '5 minutes')`;
  await ctx.prisma.$executeRaw`INSERT INTO admin_mfa_enrollment_codes (user_id, code_hash, expires_at) VALUES (${id}::uuid, ${`e-${id}`}, now() + interval '30 minutes')`;
  for (const t of ["v1", "v2"]) await ctx.prisma.$executeRaw`INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES (${id}::uuid, ${`${t}-${id}`}, now() + interval '30 days')`;
  await ctx.prisma.$executeRaw`INSERT INTO refresh_tokens (user_id, token_hash, expires_at, revoked_at) VALUES (${id}::uuid, ${`r-${id}`}, now() + interval '30 days', now() - interval '1 day')`;
}

const TABLES = ["admin_mfa_factors", "admin_mfa_enrollments", "admin_mfa_backup_codes", "admin_mfa_challenges", "admin_mfa_enrollment_codes"];
async function instantane(): Promise<unknown> {
  const out: Record<string, unknown> = {};
  for (const t of [...TABLES, "refresh_tokens", "audit_logs"]) out[t] = await ctx.prisma.$queryRawUnsafe(`SELECT to_jsonb(x)::text AS l FROM ${t} x ORDER BY 1`);
  return out;
}
const parCompte = async (t: string, id: string) => Number((await ctx.prisma.$queryRawUnsafe<{ n: bigint }[]>(`SELECT count(*) AS n FROM ${t} WHERE user_id = $1::uuid`, id))[0]!.n);

describe("la remise à zéro, sur la base réelle", () => {
  it("efface les cinq tables DU compte, révoque ses jetons VIVANTS (pas l'ancien révoqué), UNE ligne `mfa.reset` d'acteur SCRIPT qui compte ; un autre administrateur n'est pas touché", async () => {
    const ko = await compte("ko@example.dz", "ADMIN");
    const temoin = await compte("temoin@example.dz", "ADMIN");
    await equiper(ko);
    await equiper(temoin);
    const revoqueAvant = await ctx.prisma.refreshToken.findUniqueOrThrow({ where: { tokenHash: `r-${ko}` } });

    const r = await resetAdminMfa(db(), " KO@example.dz ", { dryRun: false });
    const attendu = { factorVersion: 3, backupCodes: 2, enrollments: 0, challenges: 1, enrollmentCodes: 1, refreshTokensRevoked: 2 };
    expect(r).toEqual({ outcome: "RESET", userId: ko, counts: attendu });

    for (const t of TABLES) {
      expect(await parCompte(t, ko), t).toBe(0);
    }
    expect(await parCompte("admin_mfa_factors", temoin)).toBe(1);
    expect(await parCompte("admin_mfa_backup_codes", temoin)).toBe(2);
    expect(await ctx.prisma.refreshToken.count({ where: { userId: ko, revokedAt: null } })).toBe(0);
    expect(await ctx.prisma.refreshToken.count({ where: { userId: temoin, revokedAt: null } })).toBe(2);
    expect((await ctx.prisma.refreshToken.findUniqueOrThrow({ where: { tokenHash: `r-${ko}` } })).revokedAt).toEqual(revoqueAvant.revokedAt);

    const lignes = await ctx.prisma.auditLog.findMany({ where: { action: MFA_AUDIT_ACTION.RESET } });
    expect(lignes.length).toBe(1);
    expect(lignes[0]).toMatchObject({ actorId: null, actorRole: "SCRIPT", entityType: "user", entityId: ko, before: attendu });
    expect(JSON.stringify(lignes[0]).includes("ko@example.dz")).toBe(false);
  });

  it("--dry-run : compte ce qui SERAIT fait, n'écrit RIEN", async () => {
    const ko = await compte("ko@example.dz", "ADMIN");
    await equiper(ko);
    const avant = await instantane();
    expect(await resetAdminMfa(db(), "ko@example.dz", { dryRun: true })).toEqual({
      outcome: "WOULD_RESET",
      userId: ko,
      counts: { factorVersion: 3, backupCodes: 2, enrollments: 0, challenges: 1, enrollmentCodes: 1, refreshTokensRevoked: 2 }
    });
    expect(await instantane()).toEqual(avant);
  });

  it("LA-8 — un compte inconnu ou qui n'est pas ADMIN : REFUSÉ, rien n'est écrit (même s'il porte des lignes de MFA)", async () => {
    const client = await compte("client@example.dz", "CLIENT");
    await equiper(client);
    const avant = await instantane();
    expect(await resetAdminMfa(db(), "personne@example.dz", { dryRun: false })).toEqual({ outcome: "REFUSED", reason: "NOT_FOUND" });
    expect(await resetAdminMfa(db(), "client@example.dz", { dryRun: false })).toEqual({ outcome: "REFUSED", reason: "NOT_ADMIN" });
    expect(await instantane()).toEqual(avant);
  });

  it("un administrateur SANS aucune ligne de MFA : « rien à faire », AUCUNE écriture, aucune ligne, ses jetons restent vivants", async () => {
    const ko = await compte("ko@example.dz", "ADMIN");
    await ctx.prisma.$executeRaw`INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES (${ko}::uuid, 'vivant', now() + interval '30 days')`;
    const avant = await instantane();
    expect(await resetAdminMfa(db(), "ko@example.dz", { dryRun: false })).toEqual({ outcome: "NOTHING_TO_DO", userId: ko });
    expect(await instantane()).toEqual(avant);
  });

  it("⛔ MD-16 — un journal qui échoue ANNULE TOUT : rien n'est effacé ni révoqué ; sans le déclencheur, le même appel passe", async () => {
    const ko = await compte("ko@example.dz", "ADMIN");
    await equiper(ko);
    const avant = await instantane();
    await ctx.prisma.$executeRawUnsafe("CREATE OR REPLACE FUNCTION mfa1_fail_reset() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'échec forcé (MFA-1)'; END; $$");
    await ctx.prisma.$executeRawUnsafe(
      `CREATE TRIGGER mfa1_fail_reset BEFORE INSERT ON audit_logs FOR EACH ROW WHEN (NEW.action = '${MFA_AUDIT_ACTION.RESET}') EXECUTE FUNCTION mfa1_fail_reset()`
    );
    await expect(resetAdminMfa(db(), "ko@example.dz", { dryRun: false })).rejects.toThrow();
    await ctx.prisma.$executeRawUnsafe("DROP TRIGGER IF EXISTS mfa1_fail_reset ON audit_logs");
    expect(await instantane()).toEqual(avant);
    expect((await resetAdminMfa(db(), "ko@example.dz", { dryRun: false })).outcome).toBe("RESET");
  });
});

describe("⛔ R-5 — l'ENVELOPPE `admin:mfa-reset`, jouée pour de vrai contre la base de TEST (jamais celle de développement)", () => {
  function lancer(args: string[]): { status: number | null; sortie: string } {
    const url = process.env.DATABASE_URL ?? "";
    expect(databaseNameOf(url), "GARDE : ce test ne vise QUE la base de test").toBe(TEST_DB);
    const r = spawnSync(process.execPath, ["--import", "tsx", "prisma/reset-admin-mfa.ts", ...args], {
      cwd: process.cwd(),
      env: { ...process.env, DATABASE_URL: url },
      encoding: "utf8",
      timeout: 90_000
    });
    return { status: r.status, sortie: `${r.stdout}\n${r.stderr}` };
  }

  it("sans confirmation, avec le nom d'une AUTRE base, ou avec une option inconnue : REFUSÉ et RIEN n'est écrit ; `--dry-run` : code 0, rien n'est écrit", async () => {
    const ko = await compte("ko@example.dz", "ADMIN");
    await equiper(ko);
    const avant = await instantane();

    const sans = lancer(["ko@example.dz"]);
    expect(sans.status, sans.sortie).toBe(1);
    expect(sans.sortie).toContain("Base visée : ");
    expect(lancer(["--confirmer", "zwadj", "ko@example.dz"]).status).toBe(1);
    expect(lancer(["--force", "ko@example.dz"]).status).toBe(2);
    const essai = lancer(["--dry-run", "ko@example.dz"]);
    expect(essai.status, essai.sortie).toBe(0);
    expect(essai.sortie).toContain("--dry-run");

    expect(await instantane(), "aucun de ces appels n'a écrit").toEqual(avant);
  }, 240_000);

  it("avec le nom de la base, retapé : code 0, la MFA du compte est effacée, UNE ligne `mfa.reset` ; la sortie ne porte ni l'identifiant de connexion ni la clé", async () => {
    const ko = await compte("ko@example.dz", "ADMIN");
    await equiper(ko);
    const r = lancer(["--confirmer", TEST_DB, "ko@example.dz"]);
    expect(r.status, r.sortie).toBe(0);
    expect(await parCompte("admin_mfa_factors", ko)).toBe(0);
    expect((await ctx.prisma.auditLog.findMany({ where: { action: MFA_AUDIT_ACTION.RESET } })).length).toBe(1);
    expect(r.sortie.includes("zwadj:zwadj")).toBe(false);
    expect(r.sortie.includes(process.env.MFA_ENCRYPTION_KEY ?? "#")).toBe(false);
  }, 120_000);
});
