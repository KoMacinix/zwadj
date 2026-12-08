// Intégration MFA-3 (D375, rang 77) — L'INSCRIPTION D'UN ADMINISTRATEUR À LA MFA, jouée sur PostgreSQL RÉEL.
// Le drapeau est levé par l'OPTION DE TEST (`createTestApp({ adminMfaEnforced: true })`, R-1), jamais par l'environnement : `validateEnv` refuse `ADMIN_MFA_ENFORCED=true` tant que MFA-4 n'existe pas.
// Les modes : `docs/preuves/D375/modes-de-defaillance.md`. Chaque test crée SON administrateur (un pas TOTP ne sert qu'une fois par facteur, MD-18).
// ⛔ Aucun secret, aucun code, aucun jeton, aucune clé n'est imprimé par ce fichier (règle des portes § 6) : les mesures n'impriment que des COMPTES et des EN-TÊTES.
// ⚠ Contre `c87e19e` les tests qui passent par `start` ou `confirm` sont rouges PAR ABSENCE (404) ; les bras de contrôle (un défi `ENROLL` à `verify`, le login) sont verts (lecture adverse § 1).
import { Controller, Get } from "@nestjs/common";
import { createHash } from "node:crypto";
import request, { type Response } from "supertest";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { promoteFirstAdmin, type PromotionDb } from "../../src/admin/first-admin";
import { Roles } from "../../src/auth/auth.decorators";
import { AUTH_THROTTLE } from "../../src/auth/auth.throttle";
import { hashMfaCode, generateEnrollmentCode } from "../../src/mfa/mfa-codes";
import { MFA_LIMITS } from "../../src/mfa/mfa-attempts";
import { deriveMfaKeys, openSecret, parseMfaMasterKey, sealSecret } from "../../src/mfa/mfa-vault";
import { base32Decode, totpAt, totpStep } from "../../src/mfa/totp";
import type { PrismaService } from "../../src/prisma/prisma.service";
import { creerApplicationJournalisee, type ContexteJournalise } from "./log-capture";
import { createTestApp, refreshCookieOf, registerUser, truncateAll, verifyLastRegistered, type TestContext } from "./helpers";
import { holdRow, waitBlocked } from "./row-lock";

@Controller("test-mfa3")
class Mfa3ProbeController {
  @Roles("ADMIN")
  @Get("admin-only")
  adminOnly(): { ok: true } {
    return { ok: true };
  }
}

let ctx: TestContext; // drapeau LEVÉ
let ferme: TestContext; // drapeau FERMÉ (le défaut)
const CLES = () => deriveMfaKeys(parseMfaMasterKey(process.env.MFA_ENCRYPTION_KEY ?? ""));
const MOT_DE_PASSE = "Motdepasse1";
const sha256 = (v: string) => createHash("sha256").update(v).digest("hex");

const DECLENCHEURS = ["mfa3_fail_audit", "mfa3_fail_audit_deferred", "mfa3_fail_refresh_deferred"] as const;
async function retirerDeclencheurs(prisma: PrismaService): Promise<void> {
  await prisma.$executeRawUnsafe("DROP TRIGGER IF EXISTS mfa3_fail_audit ON audit_logs");
  await prisma.$executeRawUnsafe("DROP TRIGGER IF EXISTS mfa3_fail_audit_deferred ON audit_logs");
  await prisma.$executeRawUnsafe("DROP TRIGGER IF EXISTS mfa3_fail_refresh_deferred ON refresh_tokens");
  for (const f of DECLENCHEURS) await prisma.$executeRawUnsafe(`DROP FUNCTION IF EXISTS ${f}()`);
}

beforeAll(async () => {
  ctx = await createTestApp({ controllers: [Mfa3ProbeController], adminMfaEnforced: true });
  ferme = await createTestApp({ controllers: [Mfa3ProbeController] });
});
afterAll(async () => {
  await retirerDeclencheurs(ctx.prisma);
  await ctx.app.close();
  await ferme.app.close();
});
beforeEach(async () => {
  await retirerDeclencheurs(ctx.prisma);
  await truncateAll(ctx.prisma);
  ctx.emails.length = 0;
  ferme.emails.length = 0;
});
afterEach(async () => {
  await retirerDeclencheurs(ctx.prisma);
});

let n = 0;
/** Un compte inscrit par la VRAIE route (argon2), vérifié, puis porté au rôle voulu en base. */
async function compte(c: TestContext, role: "ADMIN" | "CLIENT"): Promise<{ id: string; email: string }> {
  n += 1;
  const email = `mfa3-${role.toLowerCase()}-${n}@example.dz`;
  await registerUser(c, { role: "CLIENT", email, password: MOT_DE_PASSE, firstName: "Adm", lastName: "In" });
  await verifyLastRegistered(c);
  if (role === "ADMIN") await c.prisma.user.update({ where: { email }, data: { role: "ADMIN" } });
  const u = await c.prisma.user.findUniqueOrThrow({ where: { email }, select: { id: true } });
  return { id: u.id, email };
}

/** Un code d'inscription semé comme `admin:promote` le fait (haché lié au compte et à la finalité, échéance calculée par la base). */
async function donnerCode(c: TestContext, userId: string, o: { code?: string; secondes?: number; consomme?: boolean } = {}): Promise<string> {
  const code = o.code ?? generateEnrollmentCode();
  const secondes = o.secondes ?? MFA_LIMITS.ENROLLMENT_CODE_TTL_MINUTES * 60;
  const consomme = o.consomme === true;
  await c.prisma.$executeRaw`
    INSERT INTO admin_mfa_enrollment_codes (user_id, code_hash, expires_at, consumed_at)
    VALUES (${userId}::uuid, ${hashMfaCode(CLES().hashing, userId, "ENROLLMENT", code)}, now() + make_interval(secs => ${secondes}::int), CASE WHEN ${consomme}::boolean THEN now() ELSE NULL END)`;
  return code;
}

async function inscrireDirect(c: TestContext, userId: string, secret = Buffer.alloc(20, 0x3c)): Promise<void> {
  const s = sealSecret(CLES(), userId, secret);
  await c.prisma.$executeRaw`
    INSERT INTO admin_mfa_factors (user_id, secret_ciphertext, secret_nonce, key_version, version)
    VALUES (${userId}::uuid, ${s.ciphertext}, ${s.nonce}, ${s.keyVersion}, 1)`;
}

const maintenantBase = async (c: TestContext = ctx) => Number((await c.prisma.$queryRaw<{ ms: number }[]>`SELECT (extract(epoch FROM now()) * 1000)::float8 AS ms`)[0]!.ms);
/** Le code TOTP du pas COURANT de la base (+ `decalage` pas) pour un secret donné. */
const codeDe = async (secret: Buffer, decalage = 0, c: TestContext = ctx) => totpAt(secret, totpStep(await maintenantBase(c)) + decalage);

const http = (c: TestContext = ctx) => request(c.app.getHttpServer());
const login = (email: string, c: TestContext = ctx) => http(c).post("/api/v1/auth/login").send({ email, password: MOT_DE_PASSE });
const demarrer = (challengeToken: string, enrollmentCode: string, c: TestContext = ctx) => http(c).post("/api/v1/auth/mfa/enroll/start").send({ challengeToken, enrollmentCode });
const confirmer = (challengeToken: string, code: string, c: TestContext = ctx) => http(c).post("/api/v1/auth/mfa/enroll/confirm").send({ challengeToken, code });
const verifier = (challengeToken: string, code: string, c: TestContext = ctx) => http(c).post("/api/v1/auth/mfa/verify").send({ challengeToken, code });
const renouveler = (raw: string, c: TestContext = ctx) => http(c).post("/api/v1/auth/refresh").set("Cookie", `zwadj_rt=${raw}`);
const adminOnly = (token: string, c: TestContext = ctx) => http(c).get("/api/v1/test-mfa3/admin-only").set("Authorization", `Bearer ${token}`);
const claimDe = (jwt: string): Record<string, unknown> => JSON.parse(Buffer.from(jwt.split(".")[1] ?? "", "base64url").toString("utf8")) as Record<string, unknown>;

/** Le contrat d'un refus, sans `path` ni `timestamp` (qui varient par appel). */
const contrat = (res: Response): string => JSON.stringify({ status: res.status, statusCode: (res.body as { statusCode?: unknown }).statusCode, message: (res.body as { message?: unknown }).message });
const MFA_INVALID = JSON.stringify({ status: 401, statusCode: 401, message: { code: "MFA_INVALID", message: "auth.errors.mfaInvalid" } });

interface Defi { id: string; email: string; challengeToken: string; code: string }
/** Un administrateur SANS facteur, son code d'inscription semé, son défi `ENROLL` lu dans la réponse du login. */
async function adminAvecDefiEnroll(c: TestContext = ctx): Promise<Defi> {
  const a = await compte(c, "ADMIN");
  const code = await donnerCode(c, a.id);
  const res = await login(a.email, c);
  expect(res.status).toBe(200);
  const corps = res.body as { mfaRequired?: unknown; purpose?: unknown; challengeToken?: unknown };
  expect(corps.mfaRequired).toBe(true);
  expect(corps.purpose).toBe("ENROLL");
  return { ...a, code, challengeToken: String(corps.challengeToken) };
}
/** Un administrateur sans facteur dont le SEUL code d'inscription est dans l'état voulu (expiré, consommé), et son défi `ENROLL`. */
async function adminAvecCode(o: { secondes?: number; consomme?: boolean }): Promise<Defi> {
  const a = await compte(ctx, "ADMIN");
  const code = await donnerCode(ctx, a.id, o);
  const res = await login(a.email);
  expect(res.status).toBe(200);
  return { ...a, code, challengeToken: String((res.body as { challengeToken?: unknown }).challengeToken) };
}
/** Un NOUVEAU défi `ENROLL` du même compte (un second login). */
async function nouveauDefi(a: { email: string }): Promise<string> {
  const res = await login(a.email);
  expect(res.status).toBe(200);
  return String((res.body as { challengeToken?: unknown }).challengeToken);
}

interface Demarrage { secret: string; otpauthUrl: string }
interface Confirmation { accessToken: string; user: { id: string; role: string }; backupCodes: string[] }

/** Le secret rendu par `start`, décodé. Le STATUT est asserté d'abord : une route qui échoue se lit en `AssertionError` (D304, R1), jamais en `TypeError` d'un décodage de `undefined`. */
function secretDe(res: Response): { corps: Demarrage; secret: Buffer } {
  expect(res.status, "`start` doit rendre 200").toBe(200);
  const corps = res.body as Demarrage;
  return { corps, secret: base32Decode(corps.secret) };
}

/** Le parcours complet réussi : `start` puis `confirm`. */
async function inscrireParLaVoie(): Promise<Defi & { secret: Buffer; groupe: string; res: Response; confirmation: Confirmation; raw: string }> {
  const a = await adminAvecDefiEnroll();
  const d = await demarrer(a.challengeToken, a.code);
  expect(d.status).toBe(200);
  const groupe = (d.body as Demarrage).secret;
  const secret = base32Decode(groupe);
  const res = await confirmer(a.challengeToken, await codeDe(secret));
  expect(res.status).toBe(200);
  return { ...a, secret, groupe, res, confirmation: res.body as Confirmation, raw: refreshCookieOf(res)?.raw ?? "" };
}

interface Etat { facteurs: number; inscriptions: number; codesDeSecours: number; codesVivants: number; defisConsommes: number; rafraichissements: number; journal: number }
async function etat(userId: string, c: TestContext = ctx): Promise<Etat> {
  const l = await c.prisma.$queryRaw<{ facteurs: number; inscriptions: number; secours: number; vivants: number; defis: number; refresh: number; journal: number }[]>`
    SELECT
      (SELECT count(*)::int FROM admin_mfa_factors WHERE user_id = ${userId}::uuid) AS facteurs,
      (SELECT count(*)::int FROM admin_mfa_enrollments WHERE user_id = ${userId}::uuid) AS inscriptions,
      (SELECT count(*)::int FROM admin_mfa_backup_codes WHERE user_id = ${userId}::uuid) AS secours,
      (SELECT count(*)::int FROM admin_mfa_enrollment_codes WHERE user_id = ${userId}::uuid AND consumed_at IS NULL) AS vivants,
      (SELECT count(*)::int FROM admin_mfa_challenges WHERE user_id = ${userId}::uuid AND consumed_at IS NOT NULL) AS defis,
      (SELECT count(*)::int FROM refresh_tokens WHERE user_id = ${userId}::uuid) AS refresh,
      (SELECT count(*)::int FROM audit_logs WHERE action = 'mfa.enroll' AND entity_id = ${userId}) AS journal`;
  const r = l[0]!;
  return { facteurs: r.facteurs, inscriptions: r.inscriptions, codesDeSecours: r.secours, codesVivants: r.vivants, defisConsommes: r.defis, rafraichissements: r.refresh, journal: r.journal };
}
const RIEN_ECRIT = (vivants: number): Etat => ({ facteurs: 0, inscriptions: 0, codesDeSecours: 0, codesVivants: vivants, defisConsommes: 0, rafraichissements: 0, journal: 0 });

const defiLigne = async (token: string) =>
  (await ctx.prisma.$queryRaw<{ attempts: number; consumed: boolean }[]>`SELECT attempts, consumed_at IS NOT NULL AS consumed FROM admin_mfa_challenges WHERE token_hash = ${sha256(token)}`)[0]!;

describe("start — le secret est tiré, scellé, gardé NON confirmé, et rendu UNE fois (MD-14a, MD-4E, S-465, S-471)", () => {
  it("200 : le secret en Base32 groupé et le lien otpauth ; en base, SEUL le chiffré ; il est lié au défi ; rien n'est consommé ni journalisé ; aucun cookie, aucun jeton", async () => {
    const a = await adminAvecDefiEnroll();
    const res = await demarrer(a.challengeToken, a.code);
    expect(res.status).toBe(200);
    const corps = res.body as Demarrage;
    expect(Object.keys(corps).sort()).toEqual(["otpauthUrl", "secret"]);
    expect(corps.secret.split(" ")).toHaveLength(8);
    const secret = base32Decode(corps.secret);
    expect(secret.length).toBe(20);
    expect(corps.otpauthUrl.startsWith(`otpauth://totp/Zwadj:${encodeURIComponent(a.email)}?`)).toBe(true);
    expect(corps.otpauthUrl).toContain(`secret=${corps.secret.replace(/ /gu, "")}`);
    expect(refreshCookieOf(res)).toBeUndefined();
    expect(JSON.stringify(res.body)).not.toContain("accessToken");

    const lignes = await ctx.prisma.$queryRaw<{ secret_ciphertext: Uint8Array; secret_nonce: Uint8Array; key_version: number; lie: boolean }[]>`
      SELECT e.secret_ciphertext, e.secret_nonce, e.key_version, (e.expires_at = c.expires_at) AS lie
      FROM admin_mfa_enrollments e JOIN admin_mfa_challenges c ON c.token_hash = ${sha256(a.challengeToken)} WHERE e.user_id = ${a.id}::uuid`;
    expect(lignes).toHaveLength(1);
    const l = lignes[0]!;
    // MD-4E : le chiffré, ouvert pour CE compte, redonne les octets que le Base32 rendu décode ; il ne les contient pas ; un autre compte ne l'ouvre pas.
    const ouvert = openSecret(CLES(), a.id, l.key_version, Buffer.from(l.secret_ciphertext), Buffer.from(l.secret_nonce));
    expect(ouvert?.equals(secret)).toBe(true);
    expect(Buffer.from(l.secret_ciphertext).includes(secret)).toBe(false);
    expect(openSecret(CLES(), "99999999-9999-4999-8999-999999999999", l.key_version, Buffer.from(l.secret_ciphertext), Buffer.from(l.secret_nonce))).toBeNull();
    // S-465 : le secret en attente vit exactement autant que le défi qui l'a fait naître.
    expect(l.lie).toBe(true);
    // rien n'est consommé ni journalisé (S-471) ; le défi n'est PAS consommé par `start`.
    expect(await etat(a.id)).toEqual({ ...RIEN_ECRIT(1), inscriptions: 1 });
    expect((await defiLigne(a.challengeToken)).consumed).toBe(false);
  });

  it("MD-4E — `SELECT *` des tables de la MFA ne contient NI le Base32 (groupé ou non), NI les octets du secret, NI le code d'inscription en clair", async () => {
    const a = await adminAvecDefiEnroll();
    const { corps, secret } = secretDe(await demarrer(a.challengeToken, a.code));
    // Les octets sont rendus en hexadécimal ET en base64 : sinon un secret écrit en clair dans une colonne `bytea` ne s'y reconnaîtrait pas (`JSON.stringify` d'un tableau d'octets donne des nombres).
    const vue = (_k: string, v: unknown): unknown => (v instanceof Uint8Array ? `${Buffer.from(v).toString("hex")}|${Buffer.from(v).toString("base64")}` : v);
    const tout = JSON.stringify(
      {
        e: await ctx.prisma.$queryRaw`SELECT * FROM admin_mfa_enrollments`,
        c: await ctx.prisma.$queryRaw`SELECT * FROM admin_mfa_enrollment_codes`,
        d: await ctx.prisma.$queryRaw`SELECT * FROM admin_mfa_challenges`,
        l: await ctx.prisma.$queryRaw`SELECT action, before, after FROM audit_logs`
      },
      vue
    );
    // le bras POSITIF : le relevé MONTRE les octets (le chiffré s'y trouve en hexadécimal) — sans cela, « le secret n'y est pas » ne dirait rien.
    const chiffre = (await ctx.prisma.$queryRaw<{ secret_ciphertext: Uint8Array }[]>`SELECT secret_ciphertext FROM admin_mfa_enrollments WHERE user_id = ${a.id}::uuid`)[0]!.secret_ciphertext;
    expect(tout.includes(Buffer.from(chiffre).toString("hex"))).toBe(true);
    for (const interdit of [corps.secret, corps.secret.replace(/ /gu, ""), secret.toString("hex"), secret.toString("base64"), a.code, a.code.replace(/-/gu, ""), a.challengeToken]) {
      expect(tout.includes(interdit)).toBe(false);
    }
  });

  it("⛔ MD-14a — la réponse porte `Cache-Control: no-store` (mesuré)", async () => {
    const a = await adminAvecDefiEnroll();
    const res = await demarrer(a.challengeToken, a.code);
    expect(res.status).toBe(200);
    expect(res.headers["cache-control"]).toBe("no-store");
    process.stdout.write(`MESURE cache-control start : ${String(res.headers["cache-control"])}\n`);
  });

  it("le code d'inscription se tape comme un humain le tape : minuscules, sans tirets, espaces autour (la saisie est normalisée AVANT le hachage)", async () => {
    const a = await adminAvecDefiEnroll();
    const res = await demarrer(a.challengeToken, `  ${a.code.replace(/-/gu, "").toLowerCase()} `);
    expect(res.status).toBe(200);
  });

  it("de bout en bout avec `admin:promote` (la VRAIE fonction) : le compte promu reçoit un défi ENROLL, et le code qu'elle délivre ouvre `start`", async () => {
    const c = await compte(ctx, "CLIENT");
    const promu = await promoteFirstAdmin(ctx.prisma as unknown as PromotionDb, c.email, { hashingKey: CLES().hashing });
    expect(promu.outcome).toBe("PROMOTED");
    const code = (promu as { enrollmentCode: string | null }).enrollmentCode;
    expect(code).not.toBeNull();
    const defi = await login(c.email);
    expect((defi.body as { purpose?: unknown }).purpose).toBe("ENROLL");
    expect((await demarrer(String((defi.body as { challengeToken?: unknown }).challengeToken), code as string)).status).toBe(200);
  });
});

describe("start — un code d'inscription refusé : le MÊME 401, rien d'écrit, rien de consommé (MD-9a)", () => {
  it("cinq bras — inconnu (faux), expiré, consommé, d'un AUTRE compte, et défi inconnu : corps identiques à l'octet", async () => {
    const a = await adminAvecDefiEnroll();
    const autre = await compte(ctx, "ADMIN");
    const codeDeLAutre = await donnerCode(ctx, autre.id);
    // ⚠ l'index partiel « UN code vivant par compte » : un code expiré mais non consommé occupe cette place, donc chaque état a SON administrateur.
    const expire = await adminAvecCode({ secondes: -60 });
    const consomme = await adminAvecCode({ consomme: true });
    const refus: Array<[string, Response]> = [
      ["faux", await demarrer(a.challengeToken, generateEnrollmentCode())],
      ["expiré", await demarrer(expire.challengeToken, expire.code)],
      ["consommé", await demarrer(consomme.challengeToken, consomme.code)],
      ["d'un autre compte", await demarrer(await nouveauDefi(a), codeDeLAutre)],
      ["défi inconnu", await demarrer("Z".repeat(43), a.code)]
    ];
    for (const [nom, res] of refus) {
      expect(contrat(res), nom).toBe(MFA_INVALID);
      expect(refreshCookieOf(res), nom).toBeUndefined();
    }
    const e = await etat(a.id);
    expect(e.inscriptions).toBe(0);
    expect(e.facteurs).toBe(0);
    // aucun code n'a été consommé par un refus : celui de `a`, celui de l'autre compte
    expect(e.codesVivants).toBe(1);
    expect(await etat(autre.id)).toEqual(RIEN_ECRIT(1));
    // un code EXPIRÉ n'est pas CONSOMMÉ : `etat()` compte les codes non consommés (l'index partiel « un vivant par compte » aussi) — le refus n'y a rien changé.
    expect(await etat(expire.id)).toEqual(RIEN_ECRIT(1));
    expect((await etat(consomme.id)).codesVivants).toBe(0);
  });

  it("⛔ MD-9a — le budget du défi (5) : au sixième essai, même le BON code est refusé ; la tentative se compte avant d'être vérifiée", async () => {
    const a = await adminAvecDefiEnroll();
    for (let i = 0; i < MFA_LIMITS.CHALLENGE_MAX_ATTEMPTS; i += 1) expect(contrat(await demarrer(a.challengeToken, generateEnrollmentCode()))).toBe(MFA_INVALID);
    expect((await defiLigne(a.challengeToken)).attempts).toBe(MFA_LIMITS.CHALLENGE_MAX_ATTEMPTS);
    expect(contrat(await demarrer(a.challengeToken, a.code))).toBe(MFA_INVALID);
    expect((await etat(a.id)).inscriptions).toBe(0);
  });

  it("⛔ MD-9a — un code dont l'échéance est PASSÉE est refusé même s'il n'est pas consommé (`expires_at > now()`, à l'heure de la base)", async () => {
    const a = await compte(ctx, "ADMIN");
    const expire = await donnerCode(ctx, a.id, { secondes: -1 });
    const res = await login(a.email);
    const jeton = String((res.body as { challengeToken?: unknown }).challengeToken);
    expect(contrat(await demarrer(jeton, expire))).toBe(MFA_INVALID);
    expect((await etat(a.id)).inscriptions).toBe(0);
  });
});

describe("start — finalités, facteur existant, compte (MD-9g, MD-9h, MD-7)", () => {
  it("⛔ MD-9g — un défi VERIFY à `start` et à `confirm` : le même refus, aucune écriture ; un défi ENROLL à `verify` : refusé (le contrôle d'aujourd'hui, inchangé)", async () => {
    const a = await compte(ctx, "ADMIN");
    await inscrireDirect(ctx, a.id);
    const code = await donnerCode(ctx, a.id);
    const verifier1 = String(((await login(a.email)).body as { challengeToken?: unknown }).challengeToken);
    expect(((await login(a.email)).body as { purpose?: unknown }).purpose).toBe("VERIFY");
    expect(contrat(await demarrer(verifier1, code))).toBe(MFA_INVALID);
    expect(contrat(await confirmer(verifier1, "123456"))).toBe(MFA_INVALID);
    expect((await etat(a.id)).inscriptions).toBe(0);
    expect((await etat(a.id)).codesVivants).toBe(1);
    // l'inverse : un défi ENROLL à `verify`
    const e = await adminAvecDefiEnroll();
    expect(contrat(await verifier(e.challengeToken, "123456"))).toBe(MFA_INVALID);
  });

  it("⛔ MD-9g — un défi VERIFY reste refusé à `start` MÊME si le compte n'a plus de facteur (remise à zéro pendant la vie du défi) : la finalité du DÉFI décide, jamais l'état du compte", async () => {
    // Ajouté APRÈS les rouges (D375, déclaré) : le bras « VERIFY à start » du test précédent portait un administrateur AVEC facteur, que le refus « facteur existant » écarte de toute façon — la vérification de la finalité y était muette.
    const a = await compte(ctx, "ADMIN");
    await inscrireDirect(ctx, a.id);
    const code = await donnerCode(ctx, a.id);
    const defi = String(((await login(a.email)).body as { challengeToken?: unknown }).challengeToken);
    await ctx.prisma.$executeRaw`DELETE FROM admin_mfa_factors WHERE user_id = ${a.id}::uuid`;
    expect(contrat(await demarrer(defi, code))).toBe(MFA_INVALID);
    expect((await etat(a.id)).inscriptions).toBe(0);
  });

  it("⛔ MD-9g — un défi VERIFY à `confirm` est refusé MÊME si une inscription en attente lui est liée et que le compte n'a plus de facteur : la finalité du DÉFI décide", async () => {
    const a = await compte(ctx, "ADMIN");
    await inscrireDirect(ctx, a.id);
    await donnerCode(ctx, a.id);
    const defi = String(((await login(a.email)).body as { challengeToken?: unknown }).challengeToken);
    await ctx.prisma.$executeRaw`DELETE FROM admin_mfa_factors WHERE user_id = ${a.id}::uuid`;
    const secret = Buffer.alloc(20, 0x44);
    const s = sealSecret(CLES(), a.id, secret);
    await ctx.prisma.$executeRaw`
      INSERT INTO admin_mfa_enrollments (user_id, secret_ciphertext, secret_nonce, key_version, expires_at)
      SELECT ${a.id}::uuid, ${s.ciphertext}::bytea, ${s.nonce}::bytea, ${s.keyVersion}::smallint, c.expires_at FROM admin_mfa_challenges c WHERE c.token_hash = ${sha256(defi)}`;
    expect(contrat(await confirmer(defi, await codeDe(secret)))).toBe(MFA_INVALID);
    expect((await etat(a.id)).facteurs).toBe(0);
  });

  it("⛔ MD-9h — un administrateur DÉJÀ inscrit (un facteur est né après le défi) : `start` refusé, le facteur n'est ni remplacé ni modifié, aucune inscription n'est écrite", async () => {
    const a = await adminAvecDefiEnroll();
    await inscrireDirect(ctx, a.id, Buffer.alloc(20, 0x21));
    const avant = JSON.stringify(await ctx.prisma.$queryRaw`SELECT user_id, secret_ciphertext, secret_nonce, version, enrolled_at, last_used_step FROM admin_mfa_factors`);
    expect(contrat(await demarrer(a.challengeToken, a.code))).toBe(MFA_INVALID);
    expect(JSON.stringify(await ctx.prisma.$queryRaw`SELECT user_id, secret_ciphertext, secret_nonce, version, enrolled_at, last_used_step FROM admin_mfa_factors`)).toBe(avant);
    expect((await etat(a.id)).inscriptions).toBe(0);
  });

  it("⛔ MD-7 — rétrogradé (CLIENT) ou suspendu ENTRE le login et `start` : le même refus, aucune inscription", async () => {
    for (const changement of ["role", "statut"] as const) {
      const a = await adminAvecDefiEnroll();
      if (changement === "role") await ctx.prisma.user.update({ where: { id: a.id }, data: { role: "CLIENT" } });
      else await ctx.prisma.user.update({ where: { id: a.id }, data: { status: "SUSPENDED" } });
      expect(contrat(await demarrer(a.challengeToken, a.code)), changement).toBe(MFA_INVALID);
      expect((await etat(a.id)).inscriptions, changement).toBe(0);
    }
  });

  it("⛔ MD-7 — la rétrogradation écrite NON validée pendant que `start` attend le verrou du compte : `start` relit le rôle SOUS le verrou, refus, rien d'écrit (entrelacement FORCÉ)", async () => {
    const a = await adminAvecDefiEnroll();
    const verrou = holdRow(ctx.prisma, "users", a.id, async (tx) => {
      await tx.$executeRaw`UPDATE users SET role = 'CLIENT' WHERE id = ${a.id}::uuid`;
    });
    await verrou.ready;
    const attente = demarrer(a.challengeToken, a.code);
    const fin = attente.then((r) => r);
    await waitBlocked(ctx.prisma, 1);
    verrou.release();
    await verrou.done;
    expect(contrat(await fin)).toBe(MFA_INVALID);
    expect((await etat(a.id)).inscriptions).toBe(0);
  });
});

describe("start — deux `start` du même compte : UN seul secret non confirmé vivant (MD-9b, S-466)", () => {
  it("en séquence : le second REMPLACE le premier ; le secret du premier ne confirme plus, celui du second, si", async () => {
    const a = await adminAvecDefiEnroll();
    const un = secretDe(await demarrer(a.challengeToken, a.code)).secret;
    const deux = secretDe(await demarrer(a.challengeToken, a.code)).secret;
    expect(un.equals(deux)).toBe(false);
    expect((await etat(a.id)).inscriptions).toBe(1);
    expect(contrat(await confirmer(a.challengeToken, await codeDe(un)))).toBe(MFA_INVALID);
    expect((await confirmer(a.challengeToken, await codeDe(deux))).status).toBe(200);
  });

  it("en PARALLÈLE : une seule ligne ; EXACTEMENT un des deux secrets rendus est celui qui est gardé (celui-là confirme)", async () => {
    const a = await adminAvecDefiEnroll();
    const [r1, r2] = await Promise.all([demarrer(a.challengeToken, a.code), demarrer(a.challengeToken, a.code)]);
    expect([r1.status, r2.status]).toEqual([200, 200]);
    expect((await etat(a.id)).inscriptions).toBe(1);
    const secrets = [r1, r2].map((r) => base32Decode((r.body as Demarrage).secret));
    const gardes = await ctx.prisma.$queryRaw<{ secret_ciphertext: Uint8Array; secret_nonce: Uint8Array; key_version: number }[]>`SELECT secret_ciphertext, secret_nonce, key_version FROM admin_mfa_enrollments WHERE user_id = ${a.id}::uuid`;
    const g = gardes[0]!;
    const garde = openSecret(CLES(), a.id, g.key_version, Buffer.from(g.secret_ciphertext), Buffer.from(g.secret_nonce));
    expect(secrets.filter((s) => s.equals(garde as Buffer))).toHaveLength(1);
  });
});

describe("confirm — le premier code valide inscrit : facteur, dix codes de secours, session avec sa preuve (MD-R, MD-1E, MD-14b, MD-S)", () => {
  it("200 : jeton + cookie + dix codes ; UN facteur (version 1), l'inscription en attente supprimée, le code d'inscription et le défi consommés, UNE ligne `mfa.enroll`", async () => {
    const p = await inscrireParLaVoie();
    expect(p.confirmation.user).toMatchObject({ id: p.id, role: "ADMIN" });
    expect(p.confirmation.backupCodes).toHaveLength(10);
    expect(new Set(p.confirmation.backupCodes).size).toBe(10);
    expect(p.raw).not.toBe("");
    expect(await etat(p.id)).toEqual({ facteurs: 1, inscriptions: 0, codesDeSecours: 10, codesVivants: 0, defisConsommes: 1, rafraichissements: 1, journal: 1 });
    const f = (await ctx.prisma.$queryRaw<{ version: number; failed_count: number; locked: boolean; paused: boolean; secret_ciphertext: Uint8Array; secret_nonce: Uint8Array; key_version: number }[]>`
      SELECT version, failed_count::int AS failed_count, locked_at IS NOT NULL AS locked, paused_until IS NOT NULL AS paused, secret_ciphertext, secret_nonce, key_version FROM admin_mfa_factors WHERE user_id = ${p.id}::uuid`)[0]!;
    expect(f).toMatchObject({ version: 1, failed_count: 0, locked: false, paused: false });
    // le facteur garde LE secret rendu à `start` (MD-4E), scellé pour ce compte
    expect(openSecret(CLES(), p.id, f.key_version, Buffer.from(f.secret_ciphertext), Buffer.from(f.secret_nonce))?.equals(p.secret)).toBe(true);
  });

  it("⛔ MD-R — le jeton porte la claim `{ v, at }` du facteur NEUF ; une route ADMIN s'ouvre ; la ligne de rafraîchissement porte une preuve ≥ la date d'inscription ; un renouvellement IMMÉDIAT est accepté", async () => {
    const p = await inscrireParLaVoie();
    const f = (await ctx.prisma.$queryRaw<{ version: number; at: number }[]>`SELECT version, (extract(epoch FROM enrolled_at) * 1000)::float8 AS at FROM admin_mfa_factors WHERE user_id = ${p.id}::uuid`)[0]!;
    const claim = claimDe(p.confirmation.accessToken).mfa as { v: number; at: number } | undefined;
    expect(claim, "le jeton de la session d'inscription porte la claim du facteur").toBeDefined();
    expect(claim?.v).toBe(f.version);
    expect(Math.abs((claim?.at ?? Number.NaN) - f.at)).toBeLessThan(1);
    expect((await adminOnly(p.confirmation.accessToken)).status).toBe(200);
    const preuve = (await ctx.prisma.$queryRaw<{ ok: boolean }[]>`SELECT (r.mfa_verified_at >= f.enrolled_at) AS ok FROM refresh_tokens r JOIN admin_mfa_factors f ON f.user_id = r.user_id WHERE r.user_id = ${p.id}::uuid`)[0]!;
    expect(preuve.ok).toBe(true);
    const r = await renouveler(p.raw);
    expect(r.status).toBe(200);
    expect((await adminOnly((r.body as { accessToken: string }).accessToken)).status).toBe(200);
  });

  it("⛔ MD-1E — le pas du code qui confirme est INSCRIT : le MÊME code refusé à `verify`, le code SUIVANT accepté", async () => {
    const p = await inscrireParLaVoie();
    const pas = (await ctx.prisma.$queryRaw<{ pas: number }[]>`SELECT last_used_step::float8 AS pas FROM admin_mfa_factors WHERE user_id = ${p.id}::uuid`)[0]!.pas;
    expect(pas).not.toBeNull();
    expect(Math.abs(pas - totpStep(await maintenantBase()))).toBeLessThanOrEqual(1);
    const defi = String(((await login(p.email)).body as { challengeToken?: unknown }).challengeToken);
    expect(contrat(await verifier(defi, totpAt(p.secret, pas)))).toBe(MFA_INVALID);
    const autre = String(((await login(p.email)).body as { challengeToken?: unknown }).challengeToken);
    expect((await verifier(autre, totpAt(p.secret, pas + 1))).status).toBe(200);
  });

  it("⛔ MD-14b — les dix codes ne sont en base que HACHÉS (liés au compte) ; aucune autre réponse ne les rend ; chacun vaut UNE fois à `verify`", async () => {
    const p = await inscrireParLaVoie();
    const lignes = await ctx.prisma.$queryRaw<{ code_hash: string; used_at: Date | null }[]>`SELECT code_hash, used_at FROM admin_mfa_backup_codes WHERE user_id = ${p.id}::uuid`;
    expect(lignes.map((l) => l.code_hash).sort()).toEqual(p.confirmation.backupCodes.map((c) => hashMfaCode(CLES().hashing, p.id, "BACKUP", c)).sort());
    expect(lignes.every((l) => l.used_at === null)).toBe(true);
    const base = JSON.stringify(await ctx.prisma.$queryRaw`SELECT * FROM admin_mfa_backup_codes`);
    for (const c of p.confirmation.backupCodes) expect(base.includes(c) || base.includes(c.replace(/-/gu, ""))).toBe(false);
    // aucune autre route ne les rend : le profil, le login suivant
    const me = await http().get("/api/v1/auth/me").set("Authorization", `Bearer ${p.confirmation.accessToken}`);
    const suivant = await login(p.email);
    for (const corps of [JSON.stringify(me.body), JSON.stringify(suivant.body)]) for (const c of p.confirmation.backupCodes) expect(corps.includes(c)).toBe(false);
    // un code de secours vaut UNE fois
    const code = p.confirmation.backupCodes[3] as string;
    expect((await verifier(String((suivant.body as { challengeToken?: unknown }).challengeToken), code)).status).toBe(200);
    const encore = String(((await login(p.email)).body as { challengeToken?: unknown }).challengeToken);
    expect(contrat(await verifier(encore, code))).toBe(MFA_INVALID);
  });

  it("⛔ MD-14b — `Cache-Control: no-store` sur la réponse de `confirm` (mesuré)", async () => {
    const p = await inscrireParLaVoie();
    expect(p.res.headers["cache-control"]).toBe("no-store");
    process.stdout.write(`MESURE cache-control confirm : ${String(p.res.headers["cache-control"])}\n`);
  });

  it("⛔ MD-S — d'ANCIENS codes de secours d'un compte sans facteur (base restaurée, SQL à la main) sont EFFACÉS : seuls les dix neufs valent", async () => {
    const a = await adminAvecDefiEnroll();
    const anciens = ["AAAAA-BBBBB", "CCCCC-DDDDD", "EEEEE-FFFFF"];
    for (const c of anciens) await ctx.prisma.$executeRaw`INSERT INTO admin_mfa_backup_codes (user_id, code_hash) VALUES (${a.id}::uuid, ${hashMfaCode(CLES().hashing, a.id, "BACKUP", c)})`;
    const secret = secretDe(await demarrer(a.challengeToken, a.code)).secret;
    const res = await confirmer(a.challengeToken, await codeDe(secret));
    expect(res.status).toBe(200);
    expect((await etat(a.id)).codesDeSecours).toBe(10);
    const defi = String(((await login(a.email)).body as { challengeToken?: unknown }).challengeToken);
    expect(contrat(await verifier(defi, anciens[0] as string))).toBe(MFA_INVALID);
  });
});

describe("confirm — refus : sans `start`, rejoué, mauvais code, finalité, autre défi (MD-9c, MD-9d, MD-9f, MD-11E)", () => {
  it("⛔ MD-9c — `confirm` SANS `start` : le même refus ; rien d'écrit ; le défi n'est pas consommé ; le code d'inscription reste vivant", async () => {
    const a = await adminAvecDefiEnroll();
    expect(contrat(await confirmer(a.challengeToken, "123456"))).toBe(MFA_INVALID);
    expect(await etat(a.id)).toEqual(RIEN_ECRIT(1));
    expect((await defiLigne(a.challengeToken)).consumed).toBe(false);
  });

  it("MD-11E — un code FAUX, mal formé ou d'un pas lointain : le même refus ; l'inscription en attente reste là ; le BON code passe ensuite", async () => {
    const a = await adminAvecDefiEnroll();
    const secret = secretDe(await demarrer(a.challengeToken, a.code)).secret;
    // ⚠ le budget du défi est de CINQ tentatives, `start` en a pris une : trois mauvais codes, puis le bon (la cinquième).
    for (const faux of [await codeDe(secret, 50), "12ab56", "abc"]) expect(contrat(await confirmer(a.challengeToken, faux)), faux.length.toString()).toBe(MFA_INVALID);
    expect((await etat(a.id)).facteurs).toBe(0);
    expect((await confirmer(a.challengeToken, await codeDe(secret))).status).toBe(200);
  });

  it("⛔ MD-9d — `confirm` REJOUÉ (même défi, même code) : le second refusé ; UN facteur, UN jeu de dix codes, UNE session, UNE ligne de journal", async () => {
    const p = await inscrireParLaVoie();
    const rejoue = await confirmer(p.challengeToken, await codeDe(p.secret));
    expect(contrat(rejoue)).toBe(MFA_INVALID);
    expect(refreshCookieOf(rejoue)).toBeUndefined();
    expect(await etat(p.id)).toEqual({ facteurs: 1, inscriptions: 0, codesDeSecours: 10, codesVivants: 0, defisConsommes: 1, rafraichissements: 1, journal: 1 });
  });

  it("⛔ MD-9d — un défi NEUF (désormais VERIFY) à `confirm` : refusé, quel que soit le code", async () => {
    const p = await inscrireParLaVoie();
    const defi = String(((await login(p.email)).body as { challengeToken?: unknown }).challengeToken);
    expect(contrat(await confirmer(defi, await codeDe(p.secret, 1)))).toBe(MFA_INVALID);
    expect((await etat(p.id)).facteurs).toBe(1);
  });

  it("⛔ MD-9f — UN AUTRE DÉFI du même compte (un second login) ne confirme PAS le secret en attente, même avec le BON code ; l'inscription légitime reste confirmable", async () => {
    const a = await adminAvecDefiEnroll();
    const secret = secretDe(await demarrer(a.challengeToken, a.code)).secret;
    const intrus = await nouveauDefi(a);
    const bonCode = await codeDe(secret);
    const refus = await confirmer(intrus, bonCode);
    expect(contrat(refus)).toBe(MFA_INVALID);
    expect(refreshCookieOf(refus)).toBeUndefined();
    expect(await etat(a.id)).toEqual({ ...RIEN_ECRIT(1), inscriptions: 1 });
    expect((await confirmer(a.challengeToken, bonCode)).status).toBe(200);
  });
});

describe("confirm — les courses (MD-9e)", () => {
  it("⛔ MD-9e — vingt `confirm` du MÊME défi et du MÊME code, en parallèle : EXACTEMENT une session, UN facteur, UN jeu de codes", async () => {
    const a = await adminAvecDefiEnroll();
    const secret = secretDe(await demarrer(a.challengeToken, a.code)).secret;
    const code = await codeDe(secret);
    const reponses = await Promise.all(Array.from({ length: 20 }, () => confirmer(a.challengeToken, code)));
    expect(reponses.filter((r) => r.status === 200)).toHaveLength(1);
    for (const r of reponses.filter((x) => x.status !== 200)) expect(contrat(r)).toBe(MFA_INVALID);
    expect(await etat(a.id)).toEqual({ facteurs: 1, inscriptions: 0, codesDeSecours: 10, codesVivants: 0, defisConsommes: 1, rafraichissements: 1, journal: 1 });
  });

  it("⛔ MD-9e — DEUX confirm du même défi qui arrivent ensemble sur le verrou du compte (entrelacement FORCÉ) : une session, l'autre refusée", async () => {
    const a = await adminAvecDefiEnroll();
    const secret = secretDe(await demarrer(a.challengeToken, a.code)).secret;
    const code = await codeDe(secret);
    const verrou = holdRow(ctx.prisma, "users", a.id);
    await verrou.ready;
    const deux = [confirmer(a.challengeToken, code), confirmer(a.challengeToken, code)];
    const fin = Promise.all(deux);
    await waitBlocked(ctx.prisma, 2);
    verrou.release();
    await verrou.done;
    const reponses = await fin;
    expect(reponses.filter((r) => r.status === 200)).toHaveLength(1);
    expect(await etat(a.id)).toEqual({ facteurs: 1, inscriptions: 0, codesDeSecours: 10, codesVivants: 0, defisConsommes: 1, rafraichissements: 1, journal: 1 });
  });

  it("⛔ MD-9e — DEUX DÉFIS du même compte, chacun a fait `start` : le dernier gagne ; les deux `confirm` partent ensemble, UN seul aboutit — celui du secret gardé", async () => {
    const a = await adminAvecDefiEnroll();
    const second = await nouveauDefi(a);
    const secretA = secretDe(await demarrer(a.challengeToken, a.code)).secret;
    const secretB = secretDe(await demarrer(second, a.code)).secret;
    const [rA, rB] = await Promise.all([confirmer(a.challengeToken, await codeDe(secretA)), confirmer(second, await codeDe(secretB))]);
    expect([rA.status, rB.status]).toEqual([401, 200]);
    expect(contrat(rA)).toBe(MFA_INVALID);
    expect((await etat(a.id)).facteurs).toBe(1);
    const f = (await ctx.prisma.$queryRaw<{ secret_ciphertext: Uint8Array; secret_nonce: Uint8Array; key_version: number }[]>`SELECT secret_ciphertext, secret_nonce, key_version FROM admin_mfa_factors WHERE user_id = ${a.id}::uuid`)[0]!;
    expect(openSecret(CLES(), a.id, f.key_version, Buffer.from(f.secret_ciphertext), Buffer.from(f.secret_nonce))?.equals(secretB)).toBe(true);
  });
});

describe("confirm — le compte entre `start` et `confirm` (MD-7)", () => {
  it("rétrogradé (CLIENT) ou suspendu : le même refus, AUCUN facteur, le code d'inscription et le défi intacts, aucune session", async () => {
    for (const changement of ["role", "statut"] as const) {
      const a = await adminAvecDefiEnroll();
      const secret = secretDe(await demarrer(a.challengeToken, a.code)).secret;
      if (changement === "role") await ctx.prisma.user.update({ where: { id: a.id }, data: { role: "CLIENT" } });
      else await ctx.prisma.user.update({ where: { id: a.id }, data: { status: "SUSPENDED" } });
      const res = await confirmer(a.challengeToken, await codeDe(secret));
      expect(contrat(res), changement).toBe(MFA_INVALID);
      expect(refreshCookieOf(res), changement).toBeUndefined();
      expect(await etat(a.id), changement).toEqual({ ...RIEN_ECRIT(1), inscriptions: 1 });
      expect((await defiLigne(a.challengeToken)).consumed, changement).toBe(false);
    }
  });

  it("⛔ MD-7 — la rétrogradation (ou la suspension) écrite NON validée pendant que `confirm` attend le verrou du compte : `confirm` relit SOUS le verrou, refus, rien d'écrit (entrelacement FORCÉ)", async () => {
    for (const ecriture of ["role", "statut"] as const) {
      const a = await adminAvecDefiEnroll();
      const secret = secretDe(await demarrer(a.challengeToken, a.code)).secret;
      const code = await codeDe(secret);
      const verrou = holdRow(ctx.prisma, "users", a.id, async (tx) => {
        if (ecriture === "role") await tx.$executeRaw`UPDATE users SET role = 'CLIENT' WHERE id = ${a.id}::uuid`;
        else await tx.$executeRaw`UPDATE users SET status = 'SUSPENDED' WHERE id = ${a.id}::uuid`;
      });
      await verrou.ready;
      const fin = confirmer(a.challengeToken, code).then((r) => r);
      await waitBlocked(ctx.prisma, 1);
      verrou.release();
      await verrou.done;
      const res = await fin;
      expect(contrat(res), ecriture).toBe(MFA_INVALID);
      expect(await etat(a.id), ecriture).toEqual({ ...RIEN_ECRIT(1), inscriptions: 1 });
    }
  });

  it("⛔ MD-9h — un facteur né ENTRE `start` et `confirm` : `confirm` refusé, le facteur existant n'est pas touché", async () => {
    const a = await adminAvecDefiEnroll();
    const secret = secretDe(await demarrer(a.challengeToken, a.code)).secret;
    await inscrireDirect(ctx, a.id, Buffer.alloc(20, 0x21));
    const avant = JSON.stringify(await ctx.prisma.$queryRaw`SELECT secret_ciphertext, secret_nonce, version, enrolled_at FROM admin_mfa_factors`);
    expect(contrat(await confirmer(a.challengeToken, await codeDe(secret)))).toBe(MFA_INVALID);
    expect(JSON.stringify(await ctx.prisma.$queryRaw`SELECT secret_ciphertext, secret_nonce, version, enrolled_at FROM admin_mfa_factors`)).toBe(avant);
    expect((await etat(a.id)).rafraichissements).toBe(0);
  });

  it("⛔ MD-9a — un code d'inscription devenu PÉRIMÉ entre `start` et `confirm` : refus, aucun facteur", async () => {
    // Ajouté APRÈS les rouges (D375, déclaré) : la découverte du harnais (A-15) a montré que l'échéance du code n'était mesurée qu'à `start`.
    const a = await adminAvecDefiEnroll();
    const secret = secretDe(await demarrer(a.challengeToken, a.code)).secret;
    await ctx.prisma.$executeRaw`UPDATE admin_mfa_enrollment_codes SET expires_at = now() - make_interval(secs => 60) WHERE user_id = ${a.id}::uuid`;
    expect(contrat(await confirmer(a.challengeToken, await codeDe(secret)))).toBe(MFA_INVALID);
    expect((await etat(a.id)).facteurs).toBe(0);
  });

  it("⛔ MD-9a — un code d'inscription qui n'est plus vivant au `confirm` (consommé ou effacé entre-temps) : refus, aucun facteur", async () => {
    const a = await adminAvecDefiEnroll();
    const secret = secretDe(await demarrer(a.challengeToken, a.code)).secret;
    await ctx.prisma.$executeRaw`UPDATE admin_mfa_enrollment_codes SET consumed_at = now() WHERE user_id = ${a.id}::uuid`;
    expect(contrat(await confirmer(a.challengeToken, await codeDe(secret)))).toBe(MFA_INVALID);
    expect((await etat(a.id)).facteurs).toBe(0);
  });
});

describe("l'atomicité de `confirm` : un journal qui échoue, ou un commit qui échoue, n'écrit RIEN (MD-15E, MD-A1)", () => {
  async function inscriptionEnAttente(): Promise<{ a: Defi; secret: Buffer }> {
    const a = await adminAvecDefiEnroll();
    const secret = secretDe(await demarrer(a.challengeToken, a.code)).secret;
    return { a, secret };
  }

  it("⛔ MD-15E — un déclencheur qui refuse la ligne `mfa.enroll` (immédiat PUIS différé) : 500, AUCUN facteur, AUCUN code de secours, AUCUNE session ; le code d'inscription et le défi intacts ; sans déclencheur, le MÊME appel passe", async () => {
    const { a, secret } = await inscriptionEnAttente();
    await ctx.prisma.$executeRawUnsafe("CREATE OR REPLACE FUNCTION mfa3_fail_audit() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'échec forcé (MFA-3)'; END; $$");
    await ctx.prisma.$executeRawUnsafe("CREATE TRIGGER mfa3_fail_audit BEFORE INSERT ON audit_logs FOR EACH ROW WHEN (NEW.action = 'mfa.enroll') EXECUTE FUNCTION mfa3_fail_audit()");
    const r1 = await confirmer(a.challengeToken, await codeDe(secret));
    expect(r1.status).toBe(500);
    await retirerDeclencheurs(ctx.prisma);
    expect(await etat(a.id)).toEqual({ ...RIEN_ECRIT(1), inscriptions: 1 });
    expect((await defiLigne(a.challengeToken)).consumed).toBe(false);

    await ctx.prisma.$executeRawUnsafe("CREATE OR REPLACE FUNCTION mfa3_fail_audit_deferred() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'échec forcé différé (MFA-3)'; END; $$");
    await ctx.prisma.$executeRawUnsafe(
      "CREATE CONSTRAINT TRIGGER mfa3_fail_audit_deferred AFTER INSERT ON audit_logs DEFERRABLE INITIALLY DEFERRED FOR EACH ROW WHEN (NEW.action = 'mfa.enroll') EXECUTE FUNCTION mfa3_fail_audit_deferred()"
    );
    const r2 = await confirmer(a.challengeToken, await codeDe(secret));
    expect(r2.status).toBe(500);
    await retirerDeclencheurs(ctx.prisma);
    expect(await etat(a.id)).toEqual({ ...RIEN_ECRIT(1), inscriptions: 1 });

    expect((await confirmer(a.challengeToken, await codeDe(secret))).status).toBe(200);
  });

  it("⛔ MD-A1 — un commit qui échoue à l'INSERTION de la ligne de rafraîchissement (déclencheur DIFFÉRÉ) annule AUSSI le facteur, les codes et la consommation : une écriture hors de la transaction y survivrait", async () => {
    const { a, secret } = await inscriptionEnAttente();
    await ctx.prisma.$executeRawUnsafe("CREATE OR REPLACE FUNCTION mfa3_fail_refresh_deferred() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'échec forcé différé de la session (MFA-3)'; END; $$");
    await ctx.prisma.$executeRawUnsafe(
      "CREATE CONSTRAINT TRIGGER mfa3_fail_refresh_deferred AFTER INSERT ON refresh_tokens DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION mfa3_fail_refresh_deferred()"
    );
    const r = await confirmer(a.challengeToken, await codeDe(secret));
    expect(r.status).toBe(500);
    await retirerDeclencheurs(ctx.prisma);
    expect(await etat(a.id)).toEqual({ ...RIEN_ECRIT(1), inscriptions: 1 });
    expect((await defiLigne(a.challengeToken)).consumed).toBe(false);
  });
});

describe("drapeau FERMÉ — les deux routes refusent, rien ne s'écrit, le login est celui d'aujourd'hui (MD-B2)", () => {
  it("avec un défi ENROLL et un code d'inscription semés à la main : le MÊME 401 pour `start` et `confirm`, aucune ligne écrite, le défi n'est même pas réservé", async () => {
    const a = await compte(ferme, "ADMIN");
    const code = await donnerCode(ferme, a.id);
    const jeton = "Q".repeat(43);
    await ferme.prisma.$executeRaw`INSERT INTO admin_mfa_challenges (user_id, token_hash, purpose, persistent, expires_at) VALUES (${a.id}::uuid, ${sha256(jeton)}, 'ENROLL'::"AdminMfaChallengePurpose", true, now() + interval '5 minutes')`;
    expect(contrat(await demarrer(jeton, code, ferme))).toBe(MFA_INVALID);
    expect(contrat(await confirmer(jeton, "123456", ferme))).toBe(MFA_INVALID);
    expect(await etat(a.id, ferme)).toEqual(RIEN_ECRIT(1));
    expect((await ferme.prisma.$queryRaw<{ attempts: number }[]>`SELECT attempts FROM admin_mfa_challenges WHERE token_hash = ${sha256(jeton)}`)[0]!.attempts).toBe(0);
  });

  it("le login d'un administrateur sans facteur, drapeau fermé : une SESSION (jeton et cookie), jamais un défi — inchangé", async () => {
    const a = await compte(ferme, "ADMIN");
    const res = await login(a.email, ferme);
    expect(res.status).toBe(200);
    expect((res.body as { accessToken?: unknown }).accessToken).toEqual(expect.any(String));
    expect((res.body as { mfaRequired?: unknown }).mfaRequired).toBeUndefined();
    expect(refreshCookieOf(res)).toBeDefined();
  });
});

describe("l'oracle : corps identiques à l'octet, aucune cause ne fuit (MD-11E, MD-14d)", () => {
  it("tous les refus de `start` et de `confirm` — causes différentes — rendent le MÊME corps ; un 400 de validation ne répète pas la valeur reçue", async () => {
    const a = await adminAvecDefiEnroll();
    const corps = new Set<string>();
    corps.add(contrat(await demarrer("Z".repeat(43), a.code)));
    corps.add(contrat(await demarrer(a.challengeToken, generateEnrollmentCode())));
    corps.add(contrat(await confirmer("Z".repeat(43), "123456")));
    corps.add(contrat(await confirmer(a.challengeToken, "123456")));
    expect([...corps]).toEqual([MFA_INVALID]);
    const valeur = "SECRETSECRETSECRETSECRETSECRETSECRET";
    const v = await demarrer(a.challengeToken, valeur);
    expect(v.status).toBe(400);
    expect(JSON.stringify(v.body).includes(valeur)).toBe(false);
    expect(JSON.stringify(v.body).includes(a.challengeToken)).toBe(false);
    expect((await demarrer(a.challengeToken, "")).status).toBe(400);
    expect((await confirmer(a.challengeToken, "")).status).toBe(400);
  });

  it("MD-14d — la ligne `mfa.enroll` ne porte que des booléens : ni adresse, ni code, ni secret, ni jeton, ni code de secours", async () => {
    const p = await inscrireParLaVoie();
    const lignes = await ctx.prisma.auditLog.findMany({ where: { action: "mfa.enroll" } });
    expect(lignes).toHaveLength(1);
    expect(lignes[0]).toMatchObject({ actorId: p.id, actorRole: "ADMIN", entityType: "user", entityId: p.id, before: {}, after: { enrolled: true } });
    const texte = JSON.stringify(lignes[0]);
    for (const interdit of [p.email, p.code, p.code.replace(/-/gu, ""), p.groupe, p.groupe.replace(/ /gu, ""), p.challengeToken, ...p.confirmation.backupCodes]) expect(texte.includes(interdit)).toBe(false);
  });

  it("MD-L — la route neuve a sa limite sur le MÊME levier de test (D128)", () => {
    expect(AUTH_THROTTLE).toHaveProperty("mfaEnroll");
    expect((AUTH_THROTTLE as unknown as { mfaEnroll: { limit: number } }).mfaEnroll.limit).toBe(Number(process.env.THROTTLE_MFA_ENROLL_LIMIT));
  });
});

describe("le journal RÉEL de l'application pendant une inscription complète (MD-14c)", () => {
  let journalise: ContexteJournalise;
  beforeAll(async () => {
    journalise = await creerApplicationJournalisee({ adminMfaEnforced: true });
  });
  afterAll(async () => {
    await journalise.app.close();
  });
  beforeEach(async () => {
    await truncateAll(journalise.prisma);
    journalise.vider();
  });

  it("⛔ ni le secret (Base32 groupé, compact, lien otpauth), ni un code TOTP, ni un code de secours, ni le code d'inscription, ni un jeton de défi, ni un cookie, ni un jeton d'accès, ni la clé ne sont dans la sortie de pino — calibré sur un bras positif", async () => {
    const a = await compte(journalise, "ADMIN");
    const code = await donnerCode(journalise, a.id);
    const defi = String(((await login(a.email, journalise)).body as { challengeToken?: unknown }).challengeToken);
    const d = await demarrer(defi, code, journalise);
    expect(d.status).toBe(200);
    const demarrage = d.body as Demarrage;
    const secret = base32Decode(demarrage.secret);
    const totp = await codeDe(secret, 0, journalise);
    const c = await confirmer(defi, totp, journalise);
    expect(c.status).toBe(200);
    const confirmation = c.body as Confirmation;
    const raw = refreshCookieOf(c)?.raw ?? "";
    const suivant = String(((await login(a.email, journalise)).body as { challengeToken?: unknown }).challengeToken);
    const secours = confirmation.backupCodes[0] as string;
    expect((await verifier(suivant, secours, journalise)).status).toBe(200);
    await journalise.attendreRequete("POST", "/api/v1/auth/mfa/enroll/start");
    await journalise.attendreRequete("POST", "/api/v1/auth/mfa/enroll/confirm");
    await journalise.attendreRequete("POST", "/api/v1/auth/mfa/verify");

    const sortie = journalise.sortie();
    // le bras POSITIF : l'instrument voit ce qui s'y trouve (les chemins des requêtes) et trouve une valeur qu'on y met
    expect(sortie.includes("/api/v1/auth/mfa/enroll/start")).toBe(true);
    expect(sortie.includes("/api/v1/auth/mfa/enroll/confirm")).toBe(true);
    expect(`${sortie}${demarrage.secret}`.includes(demarrage.secret)).toBe(true);
    const cherchees: Array<[string, string]> = [
      ["secret groupé", demarrage.secret],
      ["secret compact", demarrage.secret.replace(/ /gu, "")],
      ["lien otpauth", demarrage.otpauthUrl],
      ["scheme otpauth", "otpauth://"],
      ["code TOTP", totp],
      ["code d'inscription", code],
      ["code d'inscription compact", code.replace(/-/gu, "")],
      ["jeton de défi (inscription)", defi],
      ["jeton de défi (connexion suivante)", suivant],
      ["cookie de rafraîchissement", raw],
      ["jeton d'accès", confirmation.accessToken],
      ["clé de chiffrement", process.env.MFA_ENCRYPTION_KEY ?? "absente"],
      ...confirmation.backupCodes.map((x, i): [string, string] => [`code de secours ${i + 1}`, x])
    ];
    const trouvees = cherchees.filter(([, valeur]) => valeur !== "" && sortie.includes(valeur)).map(([nom]) => nom);
    expect(trouvees).toEqual([]);
    process.stdout.write(`MESURE journal réel : ${journalise.lignes().length} lignes parcourues ; ${cherchees.length} valeurs cherchées ; ${trouvees.length} trouvée(s) (attendu 0)\n`);
  });
});
