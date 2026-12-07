// ⛔ Rang 74 (D372, MFA-1) : la promotion délivre désormais le code d'inscription à la MFA (Q4 c) ; ce fichier est DÉCLARÉ modifié (table d'ouverture) : les appels portent la clé de
// hachage de TEST, et un bloc neuf mesure le code — haché seul en base, échéance de la BASE, un vivant par compte, aucun code pour un admin qui a déjà un facteur, l'enveloppe jouée pour de vrai.
// Intégration ADM-1 (D349, rang 51, R-6, D-3) — le PREMIER admin : la fonction que le script `prisma/promote-first-admin.ts` appelle, jouée sur la base d'INTÉGRATION (jamais sur la base de
// développement de Ko). « Promeut un compte EXISTANT, vérifié et actif, refuse sinon. Aucun mot de passe manipulé. »
//
// Ce qui ne se prouve QU'ICI : le rôle devient réellement ADMIN pour l'API (une connexion neuve porte le rôle, une route ADMIN s'ouvre), le hachage du mot de passe est INTACT, deux promotions
// simultanées n'écrivent qu'UNE ligne de journal, et un journal qui échoue annule la promotion.
import { spawnSync } from "node:child_process";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { AdminAuditAction, AdminAuditEntity } from "@zwadj/types";
import { promoteFirstAdmin, type PromotionDb } from "../../src/admin/first-admin";
import { MFA_AUDIT_ACTION } from "../../src/mfa/mfa-audit";
import { hashMfaCode } from "../../src/mfa/mfa-codes";
import { deriveMfaKeys, parseMfaMasterKey } from "../../src/mfa/mfa-vault";
import { TEST_DB } from "./db-url";
import { createTestApp, loginAs, registerUser, truncateAll, verifyLastRegistered, type TestContext } from "./helpers";

let ctx: TestContext;

const KO = { role: "CLIENT", email: "ko@example.dz", password: "Motdepasse1", firstName: "Ko", lastName: "Admin" };
const PRO = { role: "PRO", email: "pro@example.dz", password: "Motdepasse1", businessName: "Salles Pro", phone: "+213550000009" };

const api = () => request(ctx.app.getHttpServer());
// ⚠ Le client Prisma n'est pas assignable à l'interface minimale de la fonction (ses délégués sont des génériques surchargés) : le cast est à la FRONTIÈRE, une seule fois.
const db = () => ctx.prisma as unknown as PromotionDb;
// Rang 74 (D372, Q4 c) — la promotion délivre le code d'inscription : la clé de hachage est DÉRIVÉE de la clé de TEST posée par `setup-env.ts` (jamais une valeur réelle).
const CLE_HACHAGE = () => deriveMfaKeys(parseMfaMasterKey(process.env.MFA_ENCRYPTION_KEY ?? "")).hashing;
const OPT = () => ({ hashingKey: CLE_HACHAGE() });

async function inscrire(user: Record<string, unknown>, verifier = true): Promise<void> {
  await registerUser(ctx, user);
  if (verifier) await verifyLastRegistered(ctx);
}
const compte = (email: string) => ctx.prisma.user.findUniqueOrThrow({ where: { email } });
const lignesDePromotion = () => ctx.prisma.auditLog.findMany({ where: { action: AdminAuditAction.USER_PROMOTE_ADMIN } });

beforeAll(async () => {
  ctx = await createTestApp();
});
afterAll(async () => {
  await ctx.prisma.$executeRawUnsafe("DROP TRIGGER IF EXISTS adm1_fail_promote ON audit_logs");
  await ctx.prisma.$executeRawUnsafe("DROP FUNCTION IF EXISTS adm1_fail_promote()");
  await ctx.app.close();
});
beforeEach(async () => {
  await ctx.prisma.$executeRawUnsafe("DROP TRIGGER IF EXISTS adm1_fail_promote ON audit_logs");
  await ctx.prisma.$executeRawUnsafe("DROP FUNCTION IF EXISTS adm1_fail_promote()");
  await truncateAll(ctx.prisma);
});

describe("un compte vérifié et actif est promu", () => {
  it("le rôle devient ADMIN ; une connexion NEUVE ouvre les routes ADMIN ; le hachage du mot de passe est INTACT ; UNE ligne de journal sans e-mail", async () => {
    await inscrire(KO);
    const avant = await compte(KO.email);
    expect(avant.role).toBe("CLIENT");
    expect((await api().get("/api/v1/admin/venues/pending-publication").set({ Authorization: `Bearer ${await loginAs(ctx, KO.email, KO.password)}` })).status).toBe(403);

    const r = await promoteFirstAdmin(db(), KO.email, OPT());
    expect(r).toMatchObject({ outcome: "PROMOTED", userId: avant.id });

    const apres = await compte(KO.email);
    expect(apres.role).toBe("ADMIN");
    expect(apres.passwordHash).toBe(avant.passwordHash); // « aucun mot de passe manipulé »
    expect(apres.status).toBe("ACTIVE");
    // le rôle est une claim du jeton : c'est la connexion SUIVANTE qui le porte (D4 — borné par JWT_ACCESS_TTL, écrit)
    const token = await loginAs(ctx, KO.email, KO.password);
    expect((await api().get("/api/v1/admin/venues/pending-publication").set({ Authorization: `Bearer ${token}` })).status).toBe(200);

    const lignes = await lignesDePromotion();
    expect(lignes).toHaveLength(1);
    expect(lignes[0]).toMatchObject({
      actorId: null,
      actorRole: "SCRIPT",
      action: AdminAuditAction.USER_PROMOTE_ADMIN,
      entityType: AdminAuditEntity.USER,
      entityId: avant.id,
      before: { role: "CLIENT" },
      after: { role: "ADMIN" }
    });
    expect(JSON.stringify(lignes[0])).not.toContain(KO.email);
  });

  it("l'adresse saisie au terminal est normalisée : majuscules et espaces autour ne font pas échouer", async () => {
    await inscrire(KO);
    expect((await promoteFirstAdmin(db(), `  ${KO.email.toUpperCase()} `, OPT())).outcome).toBe("PROMOTED");
  });

  it("--dry-run : dit ce qui SERAIT fait, n'écrit RIEN (ni rôle, ni ligne)", async () => {
    await inscrire(KO);
    expect((await promoteFirstAdmin(db(), KO.email, { ...OPT(), dryRun: true })).outcome).toBe("WOULD_PROMOTE");
    expect((await compte(KO.email)).role).toBe("CLIENT");
    expect(await lignesDePromotion()).toHaveLength(0);
  });
});

describe("tout autre compte est REFUSÉ — et rien n'est écrit", () => {
  it("adresse inconnue : NOT_FOUND", async () => {
    expect(await promoteFirstAdmin(db(), "personne@example.dz", OPT())).toEqual({ outcome: "REFUSED", reason: "NOT_FOUND" });
    expect(await lignesDePromotion()).toHaveLength(0);
  });

  it("e-mail NON vérifié : EMAIL_NOT_VERIFIED, le rôle ne bouge pas", async () => {
    await inscrire(KO, false);
    expect(await promoteFirstAdmin(db(), KO.email, OPT())).toMatchObject({ outcome: "REFUSED", reason: "EMAIL_NOT_VERIFIED" });
    expect((await compte(KO.email)).role).toBe("CLIENT");
    expect(await lignesDePromotion()).toHaveLength(0);
  });

  it("compte suspendu : NOT_ACTIVE", async () => {
    await inscrire(KO);
    await ctx.prisma.user.update({ where: { email: KO.email }, data: { status: "SUSPENDED" } });
    expect(await promoteFirstAdmin(db(), KO.email, OPT())).toMatchObject({ outcome: "REFUSED", reason: "NOT_ACTIVE" });
    expect((await compte(KO.email)).role).toBe("CLIENT");
  });

  it("MD-ADM-3 « le mauvais compte » — un compte PRO : IS_PRO, il garde son rôle et l'accès à ses salles", async () => {
    await inscrire(PRO);
    expect(await promoteFirstAdmin(db(), PRO.email, OPT())).toMatchObject({ outcome: "REFUSED", reason: "IS_PRO" });
    expect((await compte(PRO.email)).role).toBe("PRO");
    expect(await lignesDePromotion()).toHaveLength(0);
  });

  it("un compte déjà ADMIN : ALREADY_ADMIN, rien n'est écrit — relancer le script est sans danger", async () => {
    await inscrire(KO);
    await promoteFirstAdmin(db(), KO.email, OPT());
    const r = await promoteFirstAdmin(db(), KO.email, OPT());
    expect(r.outcome).toBe("ALREADY_ADMIN");
    expect(await lignesDePromotion()).toHaveLength(1);
  });
});

describe("atomicité (MD-ADM-6 appliqué au premier admin)", () => {
  it("DEUX promotions simultanées : un seul PROMOTED, UNE seule ligne de journal", async () => {
    for (let tour = 0; tour < 5; tour += 1) {
      await truncateAll(ctx.prisma);
      await inscrire(KO);
      const [a, b] = await Promise.all([promoteFirstAdmin(db(), KO.email, OPT()), promoteFirstAdmin(db(), KO.email, OPT())]);
      expect([a.outcome, b.outcome].filter((o) => o === "PROMOTED"), `tour ${tour}`).toHaveLength(1);
      expect(await lignesDePromotion(), `tour ${tour}`).toHaveLength(1);
      expect((await compte(KO.email)).role).toBe("ADMIN");
    }
  });

  it("un journal qui échoue ANNULE la promotion : le compte reste CLIENT ; sans le déclencheur, le même appel réussit", async () => {
    await inscrire(KO);
    try {
      await ctx.prisma.$executeRawUnsafe(
        "CREATE OR REPLACE FUNCTION adm1_fail_promote() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'échec forcé du journal (test ADM-1)'; END; $$"
      );
      await ctx.prisma.$executeRawUnsafe(
        `CREATE TRIGGER adm1_fail_promote BEFORE INSERT ON audit_logs FOR EACH ROW WHEN (NEW.action = '${AdminAuditAction.USER_PROMOTE_ADMIN}') EXECUTE FUNCTION adm1_fail_promote()`
      );
      await expect(promoteFirstAdmin(db(), KO.email, OPT())).rejects.toThrow();
    } finally {
      await ctx.prisma.$executeRawUnsafe("DROP TRIGGER IF EXISTS adm1_fail_promote ON audit_logs");
      await ctx.prisma.$executeRawUnsafe("DROP FUNCTION IF EXISTS adm1_fail_promote()");
    }
    expect((await compte(KO.email)).role).toBe("CLIENT");
    expect(await lignesDePromotion()).toHaveLength(0);

    expect((await promoteFirstAdmin(db(), KO.email, OPT())).outcome).toBe("PROMOTED");
  });
});

// ── Rang 74 (D372, MFA-1, Q4 c, LA-7) — le code d'inscription à la MFA, délivré par la promotion ──────────────────────────────────────────────
const codesVivants = (userId: string) =>
  ctx.prisma.$queryRaw<{ code_hash: string; minutes: number; expires_at: string }[]>`
    SELECT code_hash, EXTRACT(EPOCH FROM (expires_at - now())) / 60 AS minutes, expires_at::text AS expires_at FROM admin_mfa_enrollment_codes WHERE user_id = ${userId}::uuid AND consumed_at IS NULL`;
const lignesDEmission = () => ctx.prisma.auditLog.findMany({ where: { action: MFA_AUDIT_ACTION.ENROLLMENT_CODE_ISSUE } });

describe("Rang 74 — la promotion délivre UN code d'inscription : seul son haché est en base, l'échéance est celle de la base", () => {
  it("PROMU : une ligne vivante dont le haché est celui du code rendu ; échéance ≈ 30 minutes mesurée PAR LA BASE ; le texte du code n'est nulle part en base ; UNE ligne d'émission", async () => {
    await inscrire(KO);
    const r = await promoteFirstAdmin(db(), KO.email, OPT());
    expect(r.outcome).toBe("PROMOTED");
    const code = (r as { enrollmentCode: string | null }).enrollmentCode as string;
    const userId = (r as { userId: string }).userId;
    expect(code).toMatch(/^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{4}(-[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{4}){2}$/u);

    const vivants = await codesVivants(userId);
    expect(vivants.length).toBe(1);
    expect(vivants[0]!.code_hash).toBe(hashMfaCode(CLE_HACHAGE(), userId, "ENROLLMENT", code));
    expect(Number(vivants[0]!.minutes)).toBeGreaterThan(29);
    expect(Number(vivants[0]!.minutes)).toBeLessThanOrEqual(30);

    const brut = await ctx.prisma.$queryRawUnsafe<{ t: string }[]>("SELECT row_to_json(c)::text AS t FROM admin_mfa_enrollment_codes c");
    expect(brut.map((x) => x.t).join("|").includes(code.replace(/-/g, ""))).toBe(false);
    const emissions = await lignesDEmission();
    expect(emissions.length).toBe(1);
    expect(emissions[0]).toMatchObject({ actorId: null, actorRole: "SCRIPT", entityId: userId, after: { liveEnrollmentCodes: 1 } });
    expect(JSON.stringify(emissions[0]).includes(code)).toBe(false);
  });

  it("relancer sur un admin SANS facteur : un code NEUF remplace l'ancien — toujours UN seul vivant, l'ancien haché a disparu", async () => {
    await inscrire(KO);
    const a = (await promoteFirstAdmin(db(), KO.email, OPT())) as { userId: string; enrollmentCode: string };
    const b = (await promoteFirstAdmin(db(), KO.email, OPT())) as { outcome: string; userId: string; enrollmentCode: string };
    expect(b.outcome).toBe("ALREADY_ADMIN");
    expect(b.enrollmentCode).not.toBe(a.enrollmentCode);
    const vivants = await codesVivants(a.userId);
    expect(vivants.map((v) => v.code_hash)).toEqual([hashMfaCode(CLE_HACHAGE(), a.userId, "ENROLLMENT", b.enrollmentCode)]);
    expect((await lignesDEmission()).length).toBe(2);
    expect(await lignesDePromotion()).toHaveLength(1);
  });

  it("un admin qui a DÉJÀ un facteur : aucun code, aucune écriture, aucune ligne", async () => {
    await inscrire(KO);
    const a = (await promoteFirstAdmin(db(), KO.email, OPT())) as { userId: string };
    await ctx.prisma.$executeRawUnsafe(
      `INSERT INTO admin_mfa_factors (user_id, secret_ciphertext, secret_nonce, key_version) VALUES ('${a.userId}'::uuid, decode(repeat('ab', 36), 'hex'), decode(repeat('cd', 12), 'hex'), 1)`
    );
    const avant = await codesVivants(a.userId);
    const r = await promoteFirstAdmin(db(), KO.email, OPT());
    expect(r).toEqual({ outcome: "ALREADY_ADMIN", userId: a.userId, enrollmentCode: null });
    // L'échéance STOCKÉE se compare, jamais les minutes RESTANTES (elles bougent avec now()).
    const sansRestant = (l: { code_hash: string; expires_at: string }[]) => l.map((x) => ({ code_hash: x.code_hash, expires_at: x.expires_at }));
    expect(sansRestant(await codesVivants(a.userId))).toEqual(sansRestant(avant));
    expect((await lignesDEmission()).length).toBe(1);
  });

  it("--dry-run : aucun code, aucune ligne de code", async () => {
    await inscrire(KO);
    const r = await promoteFirstAdmin(db(), KO.email, { ...OPT(), dryRun: true });
    expect((r as { enrollmentCode: string | null }).enrollmentCode).toBeNull();
    expect((await ctx.prisma.$queryRawUnsafe<{ n: bigint }[]>("SELECT count(*) AS n FROM admin_mfa_enrollment_codes"))[0]!.n).toBe(0n);
  });

  it("la BASE refuse DEUX codes vivants pour un compte (index unique partiel) ; un code CONSOMMÉ ne compte pas", async () => {
    await inscrire(KO);
    const { userId } = (await promoteFirstAdmin(db(), KO.email, OPT())) as { userId: string };
    await expect(
      ctx.prisma.$executeRawUnsafe(`INSERT INTO admin_mfa_enrollment_codes (user_id, code_hash, expires_at) VALUES ('${userId}'::uuid, 'autre-hache', now())`)
    ).rejects.toThrow();
    await ctx.prisma.$executeRawUnsafe(
      `INSERT INTO admin_mfa_enrollment_codes (user_id, code_hash, expires_at, consumed_at) VALUES ('${userId}'::uuid, 'consomme-hache', now(), now())`
    );
    expect((await codesVivants(userId)).length).toBe(1);
  });
});

describe("Rang 74 (LA-7) — l'ENVELOPPE `admin:promote`, jouée pour de vrai contre la base de TEST (jamais celle de développement)", () => {
  function lancer(args: string[], env: Record<string, string> = {}): { status: number | null; sortie: string } {
    const url = process.env.DATABASE_URL ?? "";
    expect(new URL(url).pathname.replace(/^\//, ""), "GARDE : ce test ne vise QUE la base de test").toBe(TEST_DB);
    const r = spawnSync(process.execPath, ["--import", "tsx", "prisma/promote-first-admin.ts", ...args], {
      cwd: process.cwd(),
      env: { ...process.env, DATABASE_URL: url, ...env },
      encoding: "utf8",
      timeout: 90_000
    });
    return { status: r.status, sortie: `${r.stdout}\n${r.stderr}` };
  }

  it("le code est imprimé UNE fois, et c'est celui dont le haché est en base ; la sortie ne porte ni la clé ni l'identifiant de connexion", async () => {
    await inscrire(KO);
    const r = lancer([KO.email]);
    expect(r.status, r.sortie).toBe(0);
    const codes = r.sortie.match(/[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{4}-[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{4}-[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{4}/gu) ?? [];
    expect(codes.length).toBe(1);
    const userId = (await compte(KO.email)).id;
    expect((await codesVivants(userId)).map((v) => v.code_hash)).toEqual([hashMfaCode(CLE_HACHAGE(), userId, "ENROLLMENT", codes[0]!)]);
    expect(r.sortie.includes(process.env.MFA_ENCRYPTION_KEY ?? "#")).toBe(false);
    expect(r.sortie.includes("zwadj:zwadj")).toBe(false);
  }, 120_000);

  it("SANS la clé, ou avec une clé mal formée : code 2, et RIEN n'est écrit (ni rôle, ni code, ni ligne) ; la valeur fournie n'est pas recopiée", async () => {
    await inscrire(KO);
    for (const cle of ["", "pas-une-cle-valable"]) {
      const r = lancer([KO.email], { MFA_ENCRYPTION_KEY: cle });
      expect(r.status, r.sortie).toBe(2);
      if (cle !== "") expect(r.sortie.includes(cle)).toBe(false);
    }
    expect((await compte(KO.email)).role).toBe("CLIENT");
    expect(await lignesDePromotion()).toHaveLength(0);
    expect((await ctx.prisma.$queryRawUnsafe<{ n: bigint }[]>("SELECT count(*) AS n FROM admin_mfa_enrollment_codes"))[0]!.n).toBe(0n);
  }, 240_000);
});
