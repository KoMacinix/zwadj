// Intégration MFA-1 (D372, rang 74) — l'ADAPTATEUR de la MFA ADMIN (`PrismaAdminMfaStore`) et le vérificateur, joués sur PostgreSQL RÉEL. Ce qui ne se prouve QU'ICI :
//  - MD-3 : la tentative se RÉSERVE sous verrou AVANT la vérification — vingt essais parallèles n'en comptent que CINQ, et la pause de 15 minutes est posée par la BASE (LA-2) ;
//  - MD-1 : un pas TOTP ne sert qu'UNE fois, même à deux requêtes simultanées (check-and-set sur `last_used_step`) ;
//  - le verrou dur au DIXIÈME échec, et rien ne passe après, pas même le bon code ;
//  - MD-5 et LA-6 : un code de secours se consomme UNE fois, et sa consommation, la remise à zéro du compteur et la ligne de journal sont UNE transaction (MD-16 : échec forcé, immédiat puis DIFFÉRÉ) ;
//  - limite 12 et LA-10 : l'approbation d'une suppression de compte efface les CINQ tables de ce compte, et de lui seul.
// ⛔ La clé est celle de TEST posée par `setup-env.ts` ; aucun code ni secret n'est imprimé par ce fichier.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { AccountDeletionService } from "../../src/account/account-deletion.service";
import { PrismaAdminMfaStore } from "../../src/mfa/admin-mfa-store.prisma";
import { MFA_LIMITS } from "../../src/mfa/mfa-attempts";
import { MFA_AUDIT_ACTION } from "../../src/mfa/mfa-audit";
import { hashMfaCode } from "../../src/mfa/mfa-codes";
import { deriveMfaKeys, parseMfaMasterKey, sealSecret } from "../../src/mfa/mfa-vault";
import { verifyAdminMfaCode } from "../../src/mfa/mfa-verifier";
import { totpAt, totpStep } from "../../src/mfa/totp";
import { createTestApp, truncateAll, type TestContext } from "./helpers";

let ctx: TestContext;
const CLES = () => deriveMfaKeys(parseMfaMasterKey(process.env.MFA_ENCRYPTION_KEY ?? ""));
const SECRET = Buffer.alloc(20, 0x5a);
const store = () => new PrismaAdminMfaStore(ctx.prisma);

const TRIGGERS = ["mfa1_fail_audit", "mfa1_fail_audit_deferred"];
async function retirerDeclencheurs(): Promise<void> {
  for (const t of TRIGGERS) {
    await ctx.prisma.$executeRawUnsafe(`DROP TRIGGER IF EXISTS ${t} ON audit_logs`);
    await ctx.prisma.$executeRawUnsafe(`DROP FUNCTION IF EXISTS ${t}()`);
  }
}

beforeAll(async () => {
  ctx = await createTestApp();
});
afterAll(async () => {
  await retirerDeclencheurs();
  await ctx.app.close();
});
beforeEach(async () => {
  await retirerDeclencheurs();
  await truncateAll(ctx.prisma);
});

let n = 0;
async function admin(): Promise<string> {
  n += 1;
  const rows = await ctx.prisma.$queryRaw<{ id: string }[]>`
    INSERT INTO users (email, password_hash, role, status, email_verified_at, locale, updated_at)
    VALUES (${`mfa1-${n}@example.dz`}, '$argon2id$fake', 'ADMIN', 'ACTIVE', now(), 'fr', now()) RETURNING id::text AS id`;
  return rows[0]!.id;
}

async function inscrire(userId: string, champs: { failedCount?: number; version?: number } = {}): Promise<void> {
  const s = sealSecret(CLES(), userId, SECRET);
  await ctx.prisma.$executeRaw`
    INSERT INTO admin_mfa_factors (user_id, secret_ciphertext, secret_nonce, key_version, version, failed_count)
    VALUES (${userId}::uuid, ${s.ciphertext}, ${s.nonce}, ${s.keyVersion}, ${champs.version ?? 1}, ${champs.failedCount ?? 0})`;
}

const maintenantBase = async () => Number((await ctx.prisma.$queryRaw<{ ms: number }[]>`SELECT (extract(epoch FROM now()) * 1000)::float8 AS ms`)[0]!.ms);
const bonCode = async () => totpAt(SECRET, totpStep(await maintenantBase()));
const facteur = (userId: string) =>
  ctx.prisma.$queryRaw<{ failed_count: number; paused_min: number | null; locked: boolean; last_used_step: bigint | null }[]>`
    SELECT failed_count, EXTRACT(EPOCH FROM (paused_until - now())) / 60 AS paused_min, locked_at IS NOT NULL AS locked, last_used_step
    FROM admin_mfa_factors WHERE user_id = ${userId}::uuid`;
const lignes = (action: string) => ctx.prisma.auditLog.findMany({ where: { action }, orderBy: { createdAt: "asc" } });
const verifier = (userId: string, code: string) => verifyAdminMfaCode(store(), CLES(), userId, code);
/** Un code TOTP FAUX à coup sûr : celui d'un pas lointain. */
const fauxCode = async () => totpAt(SECRET, totpStep(await maintenantBase()) + 100);

describe("un code TOTP, sur la base réelle", () => {
  it("le bon code passe ; le compteur revient à zéro ; le pas utilisé est écrit", async () => {
    const id = await admin();
    await inscrire(id, { failedCount: 3 });
    expect(await verifier(id, await bonCode())).toEqual({ ok: true, method: "TOTP" });
    const f = (await facteur(id))[0]!;
    expect(f.failed_count).toBe(0);
    expect(f.last_used_step).not.toBeNull();
  });

  it("⛔ MD-1 — le MÊME code rejoué est refusé ; deux requêtes SIMULTANÉES du même code : UNE seule passe", async () => {
    const id = await admin();
    await inscrire(id);
    const code = await bonCode();
    expect((await verifier(id, code)).ok).toBe(true);
    expect(await verifier(id, code)).toEqual({ ok: false, reason: "INVALID" });

    const autre = await admin();
    await inscrire(autre);
    const code2 = await bonCode();
    const r = await Promise.all(Array.from({ length: 8 }, () => verifier(autre, code2)));
    expect(r.filter((x) => x.ok).length).toBe(1);
  });

  it("⛔ MD-1 — le check-and-set du succès, FORCÉ : deux succès du MÊME pas (deux lectures concurrentes qui ont vu le même dernier pas) n'en écrivent qu'un ; un pas antérieur est refusé", async () => {
    // Ajouté APRÈS les rouges (D372, déclaré) : la course de vingt requêtes ne FORÇAIT pas l'entrelacement, et la condition du check-and-set n'était jamais seule à décider.
    const id = await admin();
    await inscrire(id);
    const pas = totpStep(await maintenantBase());
    expect(await store().recordTotpSuccess(id, 1, pas)).toBe(true);
    expect(await store().recordTotpSuccess(id, 1, pas)).toBe(false);
    expect(await store().recordTotpSuccess(id, 1, pas - 1)).toBe(false);
    expect(await store().recordTotpSuccess(id, 1, pas + 1)).toBe(true);
  });

  it("un compte sans facteur : NO_FACTOR, rien n'est écrit", async () => {
    const id = await admin();
    expect(await verifier(id, "123456")).toEqual({ ok: false, reason: "NO_FACTOR" });
    expect(await ctx.prisma.auditLog.count()).toBe(0);
  });

  it("MD-19 — une autre clé : UNREADABLE, le bon code ne passe pas", async () => {
    const id = await admin();
    await inscrire(id);
    expect(await verifyAdminMfaCode(store(), deriveMfaKeys(Buffer.alloc(32, 0x01)), id, await bonCode())).toEqual({ ok: false, reason: "UNREADABLE" });
  });
});

describe("⛔ MD-3, LA-2 — la tentative se RÉSERVE sous verrou, avant la vérification", () => {
  it("VINGT mauvais codes en parallèle : CINQ réservés, quinze refusés en pause ; la pause dure 15 minutes, mesurée PAR LA BASE", async () => {
    const id = await admin();
    await inscrire(id);
    const faux = await fauxCode();
    const r = await Promise.all(Array.from({ length: 20 }, () => verifier(id, faux)));
    expect(r.filter((x) => !x.ok && x.reason === "INVALID").length).toBe(MFA_LIMITS.PAUSE_AFTER_FAILURES);
    expect(r.filter((x) => !x.ok && x.reason === "PAUSED").length).toBe(20 - MFA_LIMITS.PAUSE_AFTER_FAILURES);
    const f = (await facteur(id))[0]!;
    expect(f.failed_count).toBe(MFA_LIMITS.PAUSE_AFTER_FAILURES);
    expect(Number(f.paused_min)).toBeGreaterThan(MFA_LIMITS.PAUSE_MINUTES - 1);
    expect(Number(f.paused_min)).toBeLessThanOrEqual(MFA_LIMITS.PAUSE_MINUTES);
    expect((await lignes(MFA_AUDIT_ACTION.VERIFY_FAILED)).length).toBe(MFA_LIMITS.PAUSE_AFTER_FAILURES);
  });

  it("en pause, même le BON code est refusé sans être vérifié (PAUSED), et le compteur ne bouge pas", async () => {
    const id = await admin();
    await inscrire(id);
    const faux = await fauxCode();
    for (let i = 0; i < MFA_LIMITS.PAUSE_AFTER_FAILURES; i += 1) await verifier(id, faux);
    expect(await verifier(id, await bonCode())).toEqual({ ok: false, reason: "PAUSED" });
    expect((await facteur(id))[0]!.failed_count).toBe(MFA_LIMITS.PAUSE_AFTER_FAILURES);
  });

  it("la pause ÉCHUE : un essai de plus est réservé ; le bon code passe et remet tout à zéro", async () => {
    const id = await admin();
    await inscrire(id);
    const faux = await fauxCode();
    for (let i = 0; i < MFA_LIMITS.PAUSE_AFTER_FAILURES; i += 1) await verifier(id, faux);
    await ctx.prisma.$executeRaw`UPDATE admin_mfa_factors SET paused_until = now() - interval '1 second' WHERE user_id = ${id}::uuid`;
    expect(await verifier(id, await bonCode())).toEqual({ ok: true, method: "TOTP" });
    expect((await facteur(id))[0]).toMatchObject({ failed_count: 0, paused_min: null, locked: false });
  });

  it("le DIXIÈME échec VERROUILLE (une ligne `mfa.lock`), la pause est effacée ; ensuite rien ne passe, pas même le bon code, et aucun essai n'est compté", async () => {
    const id = await admin();
    await inscrire(id, { failedCount: MFA_LIMITS.LOCK_AFTER_FAILURES - 1 });
    expect(await verifier(id, await fauxCode())).toEqual({ ok: false, reason: "INVALID" });
    expect((await facteur(id))[0]).toMatchObject({ failed_count: MFA_LIMITS.LOCK_AFTER_FAILURES, paused_min: null, locked: true });
    const verrou = await lignes(MFA_AUDIT_ACTION.LOCK);
    expect(verrou.length).toBe(1);
    expect(verrou[0]).toMatchObject({ actorId: id, entityId: id, after: { locked: true, failedCount: MFA_LIMITS.LOCK_AFTER_FAILURES } });
    expect(await verifier(id, await bonCode())).toEqual({ ok: false, reason: "LOCKED" });
    expect((await facteur(id))[0]!.failed_count).toBe(MFA_LIMITS.LOCK_AFTER_FAILURES);
  });
});

describe("⛔ MD-5, LA-6 — un code de secours", () => {
  async function avecCodes(id: string, codes: string[]): Promise<void> {
    for (const c of codes) {
      await ctx.prisma.$executeRaw`INSERT INTO admin_mfa_backup_codes (user_id, code_hash) VALUES (${id}::uuid, ${hashMfaCode(CLES().hashing, id, "BACKUP", c)})`;
    }
  }
  const CODES = ["ABCDE-FGHJK", "BCDEF-GHJKM", "CDEFG-HJKMN"];

  it("consommé UNE fois, par sa saisie tolérante ; le compteur revient à zéro ; UNE ligne `mfa.backup_used` qui dit ce qui reste, sans le code", async () => {
    const id = await admin();
    await inscrire(id, { failedCount: 2 });
    await avecCodes(id, CODES);
    expect(await verifier(id, " abcde fghjk ")).toEqual({ ok: true, method: "BACKUP" });
    expect((await facteur(id))[0]!.failed_count).toBe(0);
    const l = await lignes(MFA_AUDIT_ACTION.BACKUP_USED);
    expect(l.length).toBe(1);
    expect(l[0]).toMatchObject({ actorId: id, after: { remainingBackupCodes: CODES.length - 1 } });
    expect(JSON.stringify(l[0]).includes("ABCDE")).toBe(false);
    expect(await verifier(id, CODES[0]!)).toEqual({ ok: false, reason: "INVALID" });
  });

  it("deux consommations SIMULTANÉES du même code : UNE seule passe", async () => {
    const id = await admin();
    await inscrire(id);
    await avecCodes(id, CODES);
    const r = await Promise.all(Array.from({ length: 6 }, () => verifier(id, CODES[1]!)));
    expect(r.filter((x) => x.ok).length).toBe(1);
  });

  it("⛔ MD-16 — un journal qui échoue ANNULE la consommation (le code reste utilisable) ; immédiat PUIS différé ; sans déclencheur le même appel passe", async () => {
    const id = await admin();
    await inscrire(id);
    await avecCodes(id, CODES);
    await ctx.prisma.$executeRawUnsafe("CREATE OR REPLACE FUNCTION mfa1_fail_audit() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'échec forcé (MFA-1)'; END; $$");
    await ctx.prisma.$executeRawUnsafe(
      `CREATE TRIGGER mfa1_fail_audit BEFORE INSERT ON audit_logs FOR EACH ROW WHEN (NEW.action = '${MFA_AUDIT_ACTION.BACKUP_USED}') EXECUTE FUNCTION mfa1_fail_audit()`
    );
    await expect(verifier(id, CODES[2]!)).rejects.toThrow();
    await retirerDeclencheurs();
    expect(await ctx.prisma.$queryRaw<{ n: bigint }[]>`SELECT count(*) AS n FROM admin_mfa_backup_codes WHERE used_at IS NOT NULL`).toEqual([{ n: 0n }]);

    await ctx.prisma.$executeRawUnsafe("CREATE OR REPLACE FUNCTION mfa1_fail_audit_deferred() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'échec forcé différé (MFA-1)'; END; $$");
    await ctx.prisma.$executeRawUnsafe(
      `CREATE CONSTRAINT TRIGGER mfa1_fail_audit_deferred AFTER INSERT ON audit_logs DEFERRABLE INITIALLY DEFERRED FOR EACH ROW WHEN (NEW.action = '${MFA_AUDIT_ACTION.BACKUP_USED}') EXECUTE FUNCTION mfa1_fail_audit_deferred()`
    );
    await expect(verifier(id, CODES[2]!)).rejects.toThrow();
    await retirerDeclencheurs();
    expect(await ctx.prisma.$queryRaw<{ n: bigint }[]>`SELECT count(*) AS n FROM admin_mfa_backup_codes WHERE used_at IS NOT NULL`).toEqual([{ n: 0n }]);
    expect((await lignes(MFA_AUDIT_ACTION.BACKUP_USED)).length).toBe(0);

    expect(await verifier(id, CODES[2]!)).toEqual({ ok: true, method: "BACKUP" });
  });

  it("⛔ MD-16 — une consommation dont le COMMIT échoue ne laisse AUCUNE ligne `mfa.backup_used` (pas de trace sans acte)", async () => {
    // Ajouté APRÈS les rouges (D372, déclaré) : un déclencheur sur `audit_logs` ne distingue pas une ligne écrite DANS la transaction d'une ligne écrite à côté ; un refus DIFFÉRÉ sur l'acte lui-même, si.
    const id = await admin();
    await inscrire(id);
    await avecCodes(id, CODES);
    await ctx.prisma.$executeRawUnsafe("CREATE OR REPLACE FUNCTION mfa1_fail_backup_deferred() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'échec forcé différé de l''acte (MFA-1)'; END; $$");
    await ctx.prisma.$executeRawUnsafe(
      "CREATE CONSTRAINT TRIGGER mfa1_fail_backup_deferred AFTER UPDATE ON admin_mfa_backup_codes DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION mfa1_fail_backup_deferred()"
    );
    try {
      await expect(verifier(id, CODES[0]!)).rejects.toThrow();
    } finally {
      await ctx.prisma.$executeRawUnsafe("DROP TRIGGER IF EXISTS mfa1_fail_backup_deferred ON admin_mfa_backup_codes");
    }
    expect(await ctx.prisma.$queryRaw<{ n: bigint }[]>`SELECT count(*) AS n FROM admin_mfa_backup_codes WHERE used_at IS NOT NULL`).toEqual([{ n: 0n }]);
    expect((await lignes(MFA_AUDIT_ACTION.BACKUP_USED)).length).toBe(0);
  });

  it("⛔ MD-16 — un journal d'échec qui échoue ANNULE l'enregistrement de l'échec : le compteur reste celui de la réservation", async () => {
    const id = await admin();
    await inscrire(id);
    await ctx.prisma.$executeRawUnsafe("CREATE OR REPLACE FUNCTION mfa1_fail_audit() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'échec forcé (MFA-1)'; END; $$");
    await ctx.prisma.$executeRawUnsafe(
      `CREATE TRIGGER mfa1_fail_audit BEFORE INSERT ON audit_logs FOR EACH ROW WHEN (NEW.action = '${MFA_AUDIT_ACTION.VERIFY_FAILED}') EXECUTE FUNCTION mfa1_fail_audit()`
    );
    await expect(verifier(id, await fauxCode())).rejects.toThrow();
    await retirerDeclencheurs();
    // la RÉSERVATION a eu lieu (MD-3 : elle précède la vérification, dans sa propre transaction) ; l'échec, lui, n'a laissé aucune trace partielle
    expect((await facteur(id))[0]!.failed_count).toBe(1);
    expect((await lignes(MFA_AUDIT_ACTION.VERIFY_FAILED)).length).toBe(0);
  });
});

describe("⛔ limite 12, LA-10 — l'anonymisation d'un compte EFFACE sa MFA, et seulement la sienne", () => {
  it("approuver la suppression d'un administrateur efface ses cinq tables dans la transaction ; un autre administrateur garde les siennes", async () => {
    const decideur = await admin();
    const cible = await admin();
    const temoin = await admin();
    for (const id of [cible, temoin]) {
      await inscrire(id);
      await ctx.prisma.$executeRaw`INSERT INTO admin_mfa_backup_codes (user_id, code_hash) VALUES (${id}::uuid, ${`h-${id}`})`;
      const s = sealSecret(CLES(), id, SECRET);
      await ctx.prisma.$executeRaw`INSERT INTO admin_mfa_enrollments (user_id, secret_ciphertext, secret_nonce, key_version, expires_at) VALUES (${id}::uuid, ${s.ciphertext}, ${s.nonce}, ${s.keyVersion}, now())`;
      await ctx.prisma.$executeRaw`INSERT INTO admin_mfa_challenges (user_id, token_hash, purpose, persistent, expires_at) VALUES (${id}::uuid, ${`d-${id}`}, 'VERIFY', true, now())`;
      await ctx.prisma.$executeRaw`INSERT INTO admin_mfa_enrollment_codes (user_id, code_hash, expires_at) VALUES (${id}::uuid, ${`e-${id}`}, now())`;
    }
    const demande = await ctx.prisma.accountDeletionRequest.create({ data: { userId: cible } });
    await ctx.app.get(AccountDeletionService).approve(demande.id, decideur, undefined);

    const tables = ["admin_mfa_factors", "admin_mfa_enrollments", "admin_mfa_backup_codes", "admin_mfa_challenges", "admin_mfa_enrollment_codes"];
    for (const t of tables) {
      const parCompte = await ctx.prisma.$queryRawUnsafe<{ user_id: string; n: bigint }[]>(`SELECT user_id::text AS user_id, count(*) AS n FROM ${t} GROUP BY user_id`);
      expect(parCompte, t).toEqual([{ user_id: temoin, n: 1n }]);
    }
  });
});
