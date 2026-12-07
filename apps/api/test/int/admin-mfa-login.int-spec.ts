// Intégration MFA-2 (D374, rang 76) — LA CONNEXION À DEUX TEMPS D'UN ADMINISTRATEUR, jouée sur PostgreSQL RÉEL.
// Le drapeau est levé par l'OPTION DE TEST (`createTestApp({ adminMfaEnforced: true })`, R-1), jamais par l'environnement : `validateEnv` refuse `ADMIN_MFA_ENFORCED=true` tant que MFA-4 n'existe pas.
// Les modes : `docs/preuves/D374/modes-de-defaillance.md`. Chaque test crée SON administrateur (MD-18 : un pas TOTP ne sert qu'une fois par facteur).
// ⛔ Aucun code, aucun jeton, aucune clé n'est imprimé par ce fichier (masquage des pièces, consigne § 3).
import { Controller, Get } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { PrismaPg } from "@prisma/adapter-pg";
import { createHash } from "node:crypto";
import request, { type Response } from "supertest";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { Roles } from "../../src/auth/auth.decorators";
import { PrismaAdminAccountReader } from "../../src/auth/admin-account.prisma";
import { PrismaClient } from "../../src/generated/prisma/client";
import { hashMfaCode } from "../../src/mfa/mfa-codes";
import { deriveMfaKeys, parseMfaMasterKey, sealSecret } from "../../src/mfa/mfa-vault";
import { totpAt, totpStep } from "../../src/mfa/totp";
import type { PrismaService } from "../../src/prisma/prisma.service";
import { createTestApp, refreshCookieOf, registerUser, truncateAll, verifyLastRegistered, type TestContext } from "./helpers";

@Controller("test-mfa2")
class Mfa2ProbeController {
  @Roles("ADMIN")
  @Get("admin-only")
  adminOnly(): { ok: true } {
    return { ok: true };
  }

  @Roles("PRO")
  @Get("pro-only")
  proOnly(): { ok: true } {
    return { ok: true };
  }

  @Get("any")
  any(): { ok: true } {
    return { ok: true };
  }
}

let ctx: TestContext; // drapeau LEVÉ
let ferme: TestContext; // drapeau FERMÉ (le défaut)
const CLES = () => deriveMfaKeys(parseMfaMasterKey(process.env.MFA_ENCRYPTION_KEY ?? ""));
const SECRET = Buffer.alloc(20, 0x3c);
const MOT_DE_PASSE = "Motdepasse1";
const sha256 = (v: string) => createHash("sha256").update(v).digest("hex");

const TRIGGER = "mfa2_fail_refresh_insert";
async function retirerDeclencheur(prisma: PrismaService): Promise<void> {
  await prisma.$executeRawUnsafe(`DROP TRIGGER IF EXISTS ${TRIGGER} ON refresh_tokens`);
  await prisma.$executeRawUnsafe(`DROP FUNCTION IF EXISTS ${TRIGGER}()`);
}

beforeAll(async () => {
  ctx = await createTestApp({ controllers: [Mfa2ProbeController], adminMfaEnforced: true });
  ferme = await createTestApp({ controllers: [Mfa2ProbeController] });
});
afterAll(async () => {
  await retirerDeclencheur(ctx.prisma);
  await ctx.app.close();
  await ferme.app.close();
});
beforeEach(async () => {
  await retirerDeclencheur(ctx.prisma);
  await truncateAll(ctx.prisma);
  ctx.emails.length = 0;
  ferme.emails.length = 0;
});
afterEach(async () => {
  await retirerDeclencheur(ctx.prisma);
});

let n = 0;
/** Un compte inscrit par la VRAIE route (argon2), vérifié, puis porté au rôle voulu en base. */
async function compte(c: TestContext, role: "ADMIN" | "CLIENT" | "PRO"): Promise<{ id: string; email: string }> {
  n += 1;
  const email = `mfa2-${role.toLowerCase()}-${n}@example.dz`;
  if (role === "PRO") await registerUser(c, { role: "PRO", email, password: MOT_DE_PASSE, businessName: `Salle ${n}`, phone: `+21355${String(1000000 + n).slice(-7)}` });
  else await registerUser(c, { role: "CLIENT", email, password: MOT_DE_PASSE, firstName: "Adm", lastName: "In" });
  await verifyLastRegistered(c);
  if (role === "ADMIN") await c.prisma.user.update({ where: { email }, data: { role: "ADMIN" } });
  const u = await c.prisma.user.findUniqueOrThrow({ where: { email }, select: { id: true } });
  return { id: u.id, email };
}

async function inscrire(c: TestContext, userId: string, champs: { version?: number } = {}): Promise<void> {
  const s = sealSecret(CLES(), userId, SECRET);
  await c.prisma.$executeRaw`
    INSERT INTO admin_mfa_factors (user_id, secret_ciphertext, secret_nonce, key_version, version)
    VALUES (${userId}::uuid, ${s.ciphertext}, ${s.nonce}, ${s.keyVersion}, ${champs.version ?? 1})`;
}

const maintenantBase = async (c: TestContext) => Number((await c.prisma.$queryRaw<{ ms: number }[]>`SELECT (extract(epoch FROM now()) * 1000)::float8 AS ms`)[0]!.ms);
const bonCode = async (c: TestContext = ctx) => totpAt(SECRET, totpStep(await maintenantBase(c)));
const fauxCode = async (c: TestContext = ctx) => totpAt(SECRET, totpStep(await maintenantBase(c)) + 100);

const http = (c: TestContext = ctx) => request(c.app.getHttpServer());
const login = (email: string, c: TestContext = ctx, rememberMe?: boolean) =>
  http(c).post("/api/v1/auth/login").send(rememberMe === undefined ? { email, password: MOT_DE_PASSE } : { email, password: MOT_DE_PASSE, rememberMe });
const verifier = (challengeToken: string, code: string, c: TestContext = ctx) => http(c).post("/api/v1/auth/mfa/verify").send({ challengeToken, code });
const renouveler = (raw: string, c: TestContext = ctx) => http(c).post("/api/v1/auth/refresh").set("Cookie", `zwadj_rt=${raw}`);
const adminOnly = (token: string, c: TestContext = ctx) => http(c).get("/api/v1/test-mfa2/admin-only").set("Authorization", `Bearer ${token}`);
const claimDe = (jwt: string): Record<string, unknown> => JSON.parse(Buffer.from(jwt.split(".")[1] ?? "", "base64url").toString("utf8")) as Record<string, unknown>;
const lignesRefresh = (c: TestContext, userId: string) =>
  c.prisma.$queryRaw<{ token_hash: string; mfa_verified_at: Date | null; revoked_at: Date | null }[]>`SELECT token_hash, mfa_verified_at, revoked_at FROM refresh_tokens WHERE user_id = ${userId}::uuid ORDER BY created_at`;
const defis = (userId: string) =>
  ctx.prisma.$queryRaw<{ token_hash: string; purpose: string; persistent: boolean; consumed: boolean; attempts: number; ttl_min: number }[]>`
    SELECT token_hash, purpose::text AS purpose, persistent, consumed_at IS NOT NULL AS consumed, attempts, (EXTRACT(EPOCH FROM (expires_at - now())) / 60)::float8 AS ttl_min
    FROM admin_mfa_challenges WHERE user_id = ${userId}::uuid ORDER BY id`;
/** Le contrat d'un refus, sans `path` ni `timestamp` (qui varient par appel). */
const contrat = (res: Response): string => JSON.stringify({ status: res.status, statusCode: (res.body as { statusCode?: unknown }).statusCode, message: (res.body as { message?: unknown }).message });
const MFA_INVALID = JSON.stringify({ status: 401, statusCode: 401, message: { code: "MFA_INVALID", message: "auth.errors.mfaInvalid" } });

/** Un administrateur inscrit, son défi de connexion lu dans la réponse. */
async function adminAvecDefi(rememberMe?: boolean): Promise<{ id: string; email: string; challengeToken: string }> {
  const a = await compte(ctx, "ADMIN");
  await inscrire(ctx, a.id);
  const res = await login(a.email, ctx, rememberMe);
  expect(res.status).toBe(200);
  const corps = res.body as { mfaRequired?: unknown; challengeToken?: unknown };
  expect(corps.mfaRequired).toBe(true);
  return { ...a, challengeToken: String(corps.challengeToken) };
}

/** Un administrateur connecté jusqu'au bout : son jeton d'accès et son cookie. */
async function adminConnecte(): Promise<{ id: string; accessToken: string; raw: string }> {
  const a = await adminAvecDefi();
  const res = await verifier(a.challengeToken, await bonCode());
  expect(res.status).toBe(200);
  const cookie = refreshCookieOf(res);
  expect(cookie).toBeDefined();
  return { id: a.id, accessToken: (res.body as { accessToken: string }).accessToken, raw: cookie?.raw ?? "" };
}

describe("MFA-2, drapeau LEVÉ — le login d'un administrateur rend un défi, jamais une session", () => {
  it("un ADMIN qui donne son seul mot de passe ne reçoit ni jeton ni cookie : un défi, dont seul le haché est en base", async () => {
    const a = await compte(ctx, "ADMIN");
    await inscrire(ctx, a.id);
    const res = await login(a.email);
    expect(res.status).toBe(200);
    const corps = res.body as Record<string, unknown>;
    expect(corps.accessToken).toBeUndefined();
    expect(refreshCookieOf(res)).toBeUndefined();
    expect(corps.mfaRequired).toBe(true);
    expect(corps.purpose).toBe("VERIFY");
    expect(String(corps.challengeToken)).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(Object.keys(corps).sort()).toEqual(["challengeToken", "mfaRequired", "purpose"]);
    expect(await lignesRefresh(ctx, a.id)).toEqual([]);
    const d = await defis(a.id);
    expect(d.length).toBe(1);
    expect(d[0]!.token_hash).toBe(sha256(String(corps.challengeToken)));
    expect(d[0]!.token_hash.includes(String(corps.challengeToken))).toBe(false);
    expect(d[0]!.consumed).toBe(false);
    expect(d[0]!.attempts).toBe(0);
    expect(d[0]!.persistent).toBe(true);
    expect(d[0]!.ttl_min).toBeGreaterThan(4.9);
    expect(d[0]!.ttl_min).toBeLessThanOrEqual(5);
  });

  it("sans facteur, le défi est d'INSCRIPTION (ENROLL) — et il n'ouvre aucune session à la vérification", async () => {
    const a = await compte(ctx, "ADMIN");
    const res = await login(a.email);
    expect(res.status).toBe(200);
    expect((res.body as { purpose?: unknown }).purpose).toBe("ENROLL");
    const v = await verifier(String((res.body as { challengeToken: string }).challengeToken), "123456");
    expect(contrat(v)).toBe(MFA_INVALID);
    expect(await lignesRefresh(ctx, a.id)).toEqual([]);
  });

  it("« se souvenir de moi » décoché est porté par le défi, puis par le cookie (sans échéance)", async () => {
    const a = await adminAvecDefi(false);
    expect((await defis(a.id))[0]!.persistent).toBe(false);
    const res = await verifier(a.challengeToken, await bonCode());
    expect(res.status).toBe(200);
    const cookie = refreshCookieOf(res);
    expect(cookie).toBeDefined();
    expect(/expires=/i.test(cookie?.attributes ?? "")).toBe(false);
  });

  it("un CLIENT et un PRO ne voient JAMAIS de défi : la session d'aujourd'hui", async () => {
    for (const role of ["CLIENT", "PRO"] as const) {
      const c = await compte(ctx, role);
      const res = await login(c.email);
      expect(res.status, role).toBe(200);
      expect(typeof (res.body as { accessToken?: unknown }).accessToken, role).toBe("string");
      expect((res.body as { mfaRequired?: unknown }).mfaRequired, role).toBeUndefined();
      expect(refreshCookieOf(res), role).toBeDefined();
      expect(await defis(c.id), role).toEqual([]);
    }
  });

  it("le bon code ouvre la session : un jeton à claim (version, date d'inscription), un cookie, la preuve posée, le défi consommé", async () => {
    const a = await adminAvecDefi();
    const res = await verifier(a.challengeToken, await bonCode());
    expect(res.status).toBe(200);
    const corps = res.body as { accessToken: string; user: { id: string; role: string } };
    expect(corps.user.id).toBe(a.id);
    expect(corps.user.role).toBe("ADMIN");
    const facteur = (await ctx.prisma.$queryRaw<{ version: number; ms: number }[]>`
      SELECT version, (extract(epoch FROM date_trunc('milliseconds', enrolled_at)) * 1000)::float8 AS ms FROM admin_mfa_factors WHERE user_id = ${a.id}::uuid`)[0]!;
    expect(claimDe(corps.accessToken).mfa).toEqual({ v: facteur.version, at: facteur.ms });
    const cookie = refreshCookieOf(res);
    expect(cookie).toBeDefined();
    const lignes = await lignesRefresh(ctx, a.id);
    expect(lignes.length).toBe(1);
    expect(lignes[0]!.token_hash).toBe(sha256(cookie?.raw ?? ""));
    expect(lignes[0]!.mfa_verified_at).not.toBeNull();
    expect((await defis(a.id))[0]!.consumed).toBe(true);
    expect((await adminOnly(corps.accessToken)).status).toBe(200);
  });
});

describe("MFA-2 — le MÊME refus, quelle qu'en soit la cause (MD-10, MD-11)", () => {
  it("le MÊME 401 MFA_INVALID, à l'octet, pour un défi inconnu, expiré, consommé, d'inscription, d'un autre compte, ou un code faux", async () => {
    const refus: Record<string, string> = {};

    refus.inconnu = contrat(await verifier("A".repeat(43), await bonCode()));

    const expire = await adminAvecDefi();
    await ctx.prisma.$executeRaw`UPDATE admin_mfa_challenges SET expires_at = now() - interval '1 second' WHERE user_id = ${expire.id}::uuid`;
    refus.expire = contrat(await verifier(expire.challengeToken, await bonCode()));

    const consomme = await adminAvecDefi();
    expect((await verifier(consomme.challengeToken, await bonCode())).status).toBe(200);
    refus.consomme = contrat(await verifier(consomme.challengeToken, await fauxCode()));

    const inscription = await adminAvecDefi();
    await ctx.prisma.$executeRaw`UPDATE admin_mfa_challenges SET purpose = 'ENROLL' WHERE user_id = ${inscription.id}::uuid`;
    refus.inscription = contrat(await verifier(inscription.challengeToken, await bonCode()));

    const faux = await adminAvecDefi();
    refus.faux = contrat(await verifier(faux.challengeToken, await fauxCode()));

    // Le défi du compte A, le code du facteur d'un compte B (un AUTRE secret).
    const a = await adminAvecDefi();
    const b = await compte(ctx, "ADMIN");
    const autre = Buffer.alloc(20, 0x77);
    const s = sealSecret(CLES(), b.id, autre);
    await ctx.prisma.$executeRaw`INSERT INTO admin_mfa_factors (user_id, secret_ciphertext, secret_nonce, key_version) VALUES (${b.id}::uuid, ${s.ciphertext}, ${s.nonce}, ${s.keyVersion})`;
    refus.autreCompte = contrat(await verifier(a.challengeToken, totpAt(autre, totpStep(await maintenantBase(ctx)))));

    for (const [cause, corps] of Object.entries(refus)) expect(corps, cause).toBe(MFA_INVALID);
    expect(Object.keys(refus).length).toBe(6);
    // Aucune de ces causes n'a ouvert de session pour le compte refusé.
    for (const id of [expire.id, inscription.id, faux.id, a.id]) expect(await lignesRefresh(ctx, id), id).toEqual([]);
  });

  it("un code rejoué dans la même fenêtre est refusé (deux défis, le même code)", async () => {
    const a = await compte(ctx, "ADMIN");
    await inscrire(ctx, a.id);
    const d1 = String((await login(a.email)).body.challengeToken);
    const d2 = String((await login(a.email)).body.challengeToken);
    const code = await bonCode();
    expect((await verifier(d1, code)).status).toBe(200);
    expect(contrat(await verifier(d2, code))).toBe(MFA_INVALID);
    expect((await lignesRefresh(ctx, a.id)).length).toBe(1);
  });

  it("le budget du défi : la tentative se réserve AVANT la vérification ; au sixième essai, même le bon code est refusé", async () => {
    const a = await adminAvecDefi();
    for (let i = 0; i < 5; i += 1) expect(contrat(await verifier(a.challengeToken, await fauxCode())), `essai ${i + 1}`).toBe(MFA_INVALID);
    expect((await defis(a.id))[0]!.attempts).toBe(5);
    expect(contrat(await verifier(a.challengeToken, await bonCode()))).toBe(MFA_INVALID);
    expect(await lignesRefresh(ctx, a.id)).toEqual([]);
  });

  it("un compte rétrogradé entre le login et la vérification n'obtient pas de session", async () => {
    const a = await adminAvecDefi();
    await ctx.prisma.user.update({ where: { id: a.id }, data: { role: "CLIENT" } });
    expect(contrat(await verifier(a.challengeToken, await bonCode()))).toBe(MFA_INVALID);
    const s = await adminAvecDefi();
    await ctx.prisma.user.update({ where: { id: s.id }, data: { status: "SUSPENDED" } });
    expect(contrat(await verifier(s.challengeToken, await bonCode()))).toBe(MFA_INVALID);
    expect(await lignesRefresh(ctx, a.id)).toEqual([]);
    expect(await lignesRefresh(ctx, s.id)).toEqual([]);
  });

  it("VINGT vérifications parallèles du même défi et du même code : UNE seule session", async () => {
    const a = await adminAvecDefi();
    const code = await bonCode();
    const reponses = await Promise.all(Array.from({ length: 20 }, () => verifier(a.challengeToken, code)));
    expect(reponses.filter((r) => r.status === 200).length).toBe(1);
    expect(reponses.filter((r) => contrat(r) === MFA_INVALID).length).toBe(19);
    expect((await lignesRefresh(ctx, a.id)).length).toBe(1);
  });

  it("DEUX codes de secours valides, en parallèle, sur le même défi : UNE seule session (la consommation du défi, pas le pas TOTP, tranche)", async () => {
    const a = await adminAvecDefi();
    const codes = ["AAAAA-BBBBB", "CCCCC-DDDDD"];
    for (const code of codes) {
      await ctx.prisma.$executeRaw`INSERT INTO admin_mfa_backup_codes (user_id, code_hash) VALUES (${a.id}::uuid, ${hashMfaCode(CLES().hashing, a.id, "BACKUP", code)})`;
    }
    const reponses = await Promise.all(codes.map((code) => verifier(a.challengeToken, code)));
    expect(reponses.filter((r) => r.status === 200).length).toBe(1);
    expect(reponses.filter((r) => contrat(r) === MFA_INVALID).length).toBe(1);
    expect((await lignesRefresh(ctx, a.id)).length).toBe(1);
  });

  it("une panne à l'ouverture de la session : 500, AUCUNE ligne refresh_tokens, le défi NON consommé", async () => {
    const a = await adminAvecDefi();
    await ctx.prisma.$executeRawUnsafe(`CREATE FUNCTION ${TRIGGER}() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'panne forcee (D374, MD-15)'; END $$`);
    await ctx.prisma.$executeRawUnsafe(`CREATE TRIGGER ${TRIGGER} BEFORE INSERT ON refresh_tokens FOR EACH ROW EXECUTE FUNCTION ${TRIGGER}()`);
    const res = await verifier(a.challengeToken, await bonCode());
    expect(res.status).toBe(500);
    expect(refreshCookieOf(res)).toBeUndefined();
    expect(await lignesRefresh(ctx, a.id)).toEqual([]);
    expect((await defis(a.id))[0]!.consumed).toBe(false);
  });
});

describe("MFA-2 — le renouvellement ne contourne pas le second facteur (MD-6, le trou du § 1.2 C et D)", () => {
  it("un CLIENT connecté puis PROMU ADMIN n'obtient pas de jeton ADMIN au renouvellement", async () => {
    const c = await compte(ctx, "CLIENT");
    const res = await login(c.email);
    expect(res.status).toBe(200);
    const raw = refreshCookieOf(res)?.raw ?? "";
    expect(raw).not.toBe("");
    await ctx.prisma.user.update({ where: { id: c.id }, data: { role: "ADMIN" } });
    const r = await renouveler(raw);
    expect(r.status).toBe(401);
    expect((r.body as { accessToken?: unknown }).accessToken).toBeUndefined();
    expect(refreshCookieOf(r)).toBeUndefined();
    expect((r.body as { message?: unknown }).message).toEqual({ code: "UNAUTHENTICATED", message: "auth.errors.unauthenticated" });
  });

  it("un ADMIN vérifié renouvelle : la preuve est COPIÉE sur la ligne neuve, et le jeton porte la claim", async () => {
    const a = await adminConnecte();
    const r = await renouveler(a.raw);
    expect(r.status).toBe(200);
    const lignes = await lignesRefresh(ctx, a.id);
    expect(lignes.length).toBe(2);
    expect(lignes[0]!.mfa_verified_at).not.toBeNull();
    expect(lignes[1]!.mfa_verified_at?.getTime()).toBe(lignes[0]!.mfa_verified_at?.getTime());
    const jeton = (r.body as { accessToken: string }).accessToken;
    expect(claimDe(jeton).mfa).toEqual(claimDe(a.accessToken).mfa);
    expect((await adminOnly(jeton)).status).toBe(200);
  });

  it("une ligne d'administrateur SANS preuve est refusée — à la rotation ET au renouvellement GRACIÉ", async () => {
    const a = await compte(ctx, "ADMIN");
    await inscrire(ctx, a.id);
    // Rotation : une ligne vivante, sans preuve (émise drapeau fermé, ou d'avant la promotion).
    const vivant = "B".repeat(43);
    await ctx.prisma.$executeRaw`INSERT INTO refresh_tokens (user_id, token_hash, expires_at, persistent) VALUES (${a.id}::uuid, ${sha256(vivant)}, now() + interval '1 day', true)`;
    const r1 = await renouveler(vivant);
    expect(r1.status).toBe(401);
    expect(refreshCookieOf(r1)).toBeUndefined();
    // Grâce : une ligne ROTÉE à l'instant, et son héritier vivant — la grâce rendrait un jeton sans rotation.
    const rote = "C".repeat(43);
    await ctx.prisma.$executeRaw`INSERT INTO refresh_tokens (user_id, token_hash, expires_at, persistent, revoked_at, rotated_at, created_at) VALUES (${a.id}::uuid, ${sha256(rote)}, now() + interval '1 day', true, now(), now(), now() - interval '1 minute')`;
    await ctx.prisma.$executeRaw`INSERT INTO refresh_tokens (user_id, token_hash, expires_at, persistent) VALUES (${a.id}::uuid, ${sha256("D".repeat(43))}, now() + interval '1 day', true)`;
    const r2 = await renouveler(rote);
    expect(r2.status).toBe(401);
    expect((r2.body as { accessToken?: unknown }).accessToken).toBeUndefined();
  });

  it("une ligne dont la preuve PRÉCÈDE l'inscription du facteur courant est refusée (MD-6 e)", async () => {
    const a = await compte(ctx, "ADMIN");
    await inscrire(ctx, a.id);
    const raw = "E".repeat(43);
    await ctx.prisma.$executeRaw`INSERT INTO refresh_tokens (user_id, token_hash, expires_at, persistent, mfa_verified_at) VALUES (${a.id}::uuid, ${sha256(raw)}, now() + interval '1 day', true, now() - interval '1 day')`;
    const r = await renouveler(raw);
    expect(r.status).toBe(401);
    expect((r.body as { accessToken?: unknown }).accessToken).toBeUndefined();
  });

  it("Google : un ADMIN reste refusé (GOOGLE_ACCOUNT_NOT_CLIENT), drapeau levé", async () => {
    const a = await compte(ctx, "ADMIN");
    ctx.googleTokens.set("tok-admin-mfa2", { sub: "google-sub-admin-mfa2", email: a.email, emailVerified: true, givenName: "Adm", familyName: "In" });
    const res = await http().post("/api/v1/auth/google").send({ idToken: "tok-admin-mfa2" });
    expect(res.status).toBe(403);
    expect((res.body as { message?: { code?: unknown } }).message?.code).toBe("GOOGLE_ACCOUNT_NOT_CLIENT");
  });
});

describe("MFA-2 — le garde compare la claim au facteur (MD-13, MD-I)", () => {
  it("un jeton ADMIN SANS claim est refusé sur une route ADMIN (403), un jeton vérifié passe", async () => {
    const a = await adminConnecte();
    expect((await adminOnly(a.accessToken)).status).toBe(200);
    const sansClaim = await ctx.app.get(JwtService, { strict: false }).signAsync({ sub: a.id, role: "ADMIN" });
    const r = await adminOnly(sansClaim);
    expect(r.status).toBe(403);
    expect((r.body as { message?: unknown }).message).toEqual({ code: "FORBIDDEN", message: "auth.errors.forbidden" });
  });

  it("remise à zéro puis réinscription, version DIFFÉRENTE : le jeton d'avant reçoit 403 au geste suivant", async () => {
    const a = await adminConnecte();
    expect((await adminOnly(a.accessToken)).status).toBe(200);
    await ctx.prisma.$executeRaw`DELETE FROM admin_mfa_factors WHERE user_id = ${a.id}::uuid`;
    await inscrire(ctx, a.id, { version: 2 });
    expect((await adminOnly(a.accessToken)).status).toBe(403);
  });

  it("remise à zéro puis réinscription, MÊME version, date d'inscription DIFFÉRENTE (LA-1 b) : 403", async () => {
    const a = await adminConnecte();
    expect((await adminOnly(a.accessToken)).status).toBe(200);
    const avant = (await ctx.prisma.$queryRaw<{ enrolled_at: Date }[]>`SELECT enrolled_at FROM admin_mfa_factors WHERE user_id = ${a.id}::uuid`)[0]!.enrolled_at;
    await ctx.prisma.$executeRaw`DELETE FROM admin_mfa_factors WHERE user_id = ${a.id}::uuid`;
    await inscrire(ctx, a.id, { version: 1 });
    await ctx.prisma.$executeRaw`UPDATE admin_mfa_factors SET enrolled_at = ${avant}::timestamptz + interval '1 second' WHERE user_id = ${a.id}::uuid`;
    expect((await adminOnly(a.accessToken)).status).toBe(403);
  });

  it("un facteur SUPPRIMÉ (remise à zéro sans réinscription) : 403", async () => {
    const a = await adminConnecte();
    expect((await adminOnly(a.accessToken)).status).toBe(200);
    await ctx.prisma.$executeRaw`DELETE FROM admin_mfa_factors WHERE user_id = ${a.id}::uuid`;
    expect((await adminOnly(a.accessToken)).status).toBe(403);
  });

  it("R-4 : la relecture du garde est UNE requête SQL (journal des requêtes) ; la route sans ADMIN n'en lit aucune", async () => {
    const a = await adminConnecte();
    const client = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL ?? "" }), log: [{ emit: "event", level: "query" }] });
    const requetes: string[] = [];
    client.$on("query", (e: { query: string }) => requetes.push(e.query));
    try {
      // Calibration (D286) : une requête connue en donne UNE ; le journal voit.
      await client.$queryRaw`SELECT 1`;
      expect(requetes.length, "calibration : SELECT 1 = une requête").toBe(1);
      requetes.length = 0;
      const lu = await new PrismaAdminAccountReader(client as unknown as PrismaService).read(a.id);
      expect(requetes.length, `requêtes émises par la relecture : ${requetes.length}`).toBe(1);
      expect(lu).toMatchObject({ role: "ADMIN", status: "ACTIVE" });
      console.info(`[D374 R-4] requêtes émises par une relecture du garde : ${requetes.length} (attendu 1)`);
    } finally {
      await client.$disconnect();
    }
    // Les routes : sur une route ADMIN, le port est lu UNE fois ; sur une route sans ADMIN, ZÉRO.
    const lecteur = ctx.app.get<{ read: (id: string) => Promise<unknown> }>("ADMIN_ACCOUNT_READER", { strict: false });
    const original = lecteur.read.bind(lecteur);
    let appels = 0;
    lecteur.read = async (id: string) => {
      appels += 1;
      return original(id);
    };
    try {
      expect((await adminOnly(a.accessToken)).status).toBe(200);
      expect(appels).toBe(1);
      appels = 0;
      expect((await http().get("/api/v1/test-mfa2/any").set("Authorization", `Bearer ${a.accessToken}`)).status).toBe(200);
      expect(appels).toBe(0);
      console.info(`[D374 R-4] lectures du port sur une route sans ADMIN : ${appels} (attendu 0)`);
    } finally {
      lecteur.read = original;
    }
  });
});

describe("MFA-2, drapeau FERMÉ — la connexion d'aujourd'hui, à l'identique", () => {
  it("drapeau fermé : un ADMIN se connecte comme aujourd'hui (jeton sans claim, cookie, aucun défi) ; le garde n'exige aucune claim ; verify refuse", async () => {
    const a = await compte(ferme, "ADMIN");
    await inscrire(ferme, a.id);
    const res = await login(a.email, ferme);
    expect(res.status).toBe(200);
    const corps = res.body as { accessToken?: string; mfaRequired?: unknown };
    expect(typeof corps.accessToken).toBe("string");
    expect(corps.mfaRequired).toBeUndefined();
    expect(refreshCookieOf(res)).toBeDefined();
    expect(claimDe(corps.accessToken ?? "").mfa).toBeUndefined();
    expect(await ferme.prisma.$queryRaw<unknown[]>`SELECT 1 FROM admin_mfa_challenges`).toEqual([]);
    expect((await adminOnly(corps.accessToken ?? "", ferme)).status).toBe(200);
    // Le renouvellement d'une ligne sans preuve passe (drapeau fermé : rien ne change).
    expect((await renouveler(refreshCookieOf(res)?.raw ?? "", ferme)).status).toBe(200);
    // La route neuve existe et refuse : aucun défi ne peut exister drapeau fermé.
    expect(contrat(await verifier("A".repeat(43), await bonCode(ferme), ferme))).toBe(MFA_INVALID);
  });
});
