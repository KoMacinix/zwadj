// Intégration MFA-5 (D377, rang 79) — LE CODE DE LA MFA AVANT L'APPROBATION IRRÉVERSIBLE D'UNE SUPPRESSION DE COMPTE, jouée sur PostgreSQL RÉEL.
// Le drapeau est levé par l'OPTION DE TEST (`createTestApp({ adminMfaEnforced: true })`) ; `ferme` est l'application au drapeau FERMÉ (le défaut).
// Les modes : `docs/preuves/D377/modes-de-defaillance.md` (S5-1 à S5-16). Chaque test crée SON administrateur (un pas TOTP ne sert qu'une fois par facteur, MD-18).
// ⛔ Aucun code, aucun jeton, aucune clé n'est imprimé par ce fichier : les mesures n'impriment que des COMPTES, des STATUTS et des EN-TÊTES.
// ⚠ Contre `ae25ba0` la route ne connaît pas `mfaCode` : « sans code » ET « code faux » ANONYMISENT le compte (200) — c'est le rouge de R-2. Les bras de contrôle (drapeau fermé, un code juste) sont verts.
// ⛔ Les verdicts s'écrivent par `expect` de vitest (D305) : un `.expect(<statut>)` de supertest lève une `Error`, pas une `AssertionError`.
import { createHash } from "node:crypto";
import request, { type Response } from "supertest";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { AdminAuditAction, type DeletionRequestDTO } from "@zwadj/types";
import { hashMfaCode } from "../../src/mfa/mfa-codes";
import { deriveMfaKeys, parseMfaMasterKey, sealSecret } from "../../src/mfa/mfa-vault";
import { totpAt, totpStep } from "../../src/mfa/totp";
import type { PrismaService } from "../../src/prisma/prisma.service";
import { creerApplicationJournalisee, type ContexteJournalise } from "./log-capture";
import { createTestApp, loginAs, registerUser, truncateAll, verifyLastRegistered, type TestContext } from "./helpers";
import { holdRow, waitBlocked } from "./row-lock";

let ctx: TestContext; // drapeau LEVÉ
let ferme: TestContext; // drapeau FERMÉ (le défaut)
const CLES = () => deriveMfaKeys(parseMfaMasterKey(process.env.MFA_ENCRYPTION_KEY ?? ""));
const MOT_DE_PASSE = "Motdepasse1";
const NOT_PENDING = "DELETION_REQUEST_NOT_PENDING";
const sha256 = (v: string) => createHash("sha256").update(v).digest("hex");

const DECLENCHEURS = ["mfa5_fail_stepup", "mfa5_fail_stepup_deferred"] as const;
async function retirerDeclencheurs(prisma: PrismaService): Promise<void> {
  await prisma.$executeRawUnsafe("DROP TRIGGER IF EXISTS mfa5_fail_stepup ON audit_logs");
  await prisma.$executeRawUnsafe("DROP TRIGGER IF EXISTS mfa5_fail_stepup_deferred ON audit_logs");
  for (const f of DECLENCHEURS) await prisma.$executeRawUnsafe(`DROP FUNCTION IF EXISTS ${f}()`);
}

beforeAll(async () => {
  ctx = await createTestApp({ adminMfaEnforced: true });
  ferme = await createTestApp();
  await ctx.app.listen(0);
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

const http = (c: TestContext = ctx) => request(c.app.getHttpServer());
const authH = (token: string) => ({ Authorization: `Bearer ${token}` });
const dormir = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

let n = 0;
/** Un compte inscrit par la VRAIE route (argon2), vérifié, porté au rôle voulu en base. */
async function compte(c: TestContext, role: "ADMIN" | "CLIENT"): Promise<{ id: string; email: string }> {
  n += 1;
  const email = `mfa5-${role.toLowerCase()}-${n}@example.dz`;
  await registerUser(c, { role: "CLIENT", email, password: MOT_DE_PASSE, firstName: "Adm", lastName: "In" });
  await verifyLastRegistered(c);
  if (role === "ADMIN") await c.prisma.user.update({ where: { email }, data: { role: "ADMIN" } });
  const u = await c.prisma.user.findUniqueOrThrow({ where: { email }, select: { id: true } });
  return { id: u.id, email };
}

async function inscrireFacteur(c: TestContext, userId: string, secret: Buffer): Promise<void> {
  const s = sealSecret(CLES(), userId, secret);
  await c.prisma.$executeRaw`
    INSERT INTO admin_mfa_factors (user_id, secret_ciphertext, secret_nonce, key_version, version)
    VALUES (${userId}::uuid, ${s.ciphertext}, ${s.nonce}, ${s.keyVersion}, 1)`;
}

async function donnerCodeDeSecours(c: TestContext, userId: string, code: string): Promise<void> {
  await c.prisma.$executeRaw`INSERT INTO admin_mfa_backup_codes (user_id, code_hash) VALUES (${userId}::uuid, ${hashMfaCode(CLES().hashing, userId, "BACKUP", code)})`;
}

const maintenantBase = async (c: TestContext) => Number((await c.prisma.$queryRaw<{ ms: number }[]>`SELECT (extract(epoch FROM now()) * 1000)::float8 AS ms`)[0]!.ms);
/** Le code TOTP du pas COURANT de la base (+ `decalage` pas) pour un secret donné. */
const codeDe = async (secret: Buffer, decalage: number, c: TestContext = ctx) => totpAt(secret, totpStep(await maintenantBase(c)) + decalage);

interface Admin {
  id: string;
  email: string;
  secret: Buffer;
  token: string;
}
let graine = 0x30;
/** Un administrateur AVEC facteur, connecté par les vraies routes (le défi `VERIFY`, le code du pas COURANT : le jeton porte la claim). Le pas courant est employé ; le pas SUIVANT reste disponible. */
async function adminConnecte(c: TestContext = ctx): Promise<Admin> {
  const a = await compte(c, "ADMIN");
  graine += 1;
  const secret = Buffer.alloc(20, graine);
  await inscrireFacteur(c, a.id, secret);
  const defi = await http(c).post("/api/v1/auth/login").send({ email: a.email, password: MOT_DE_PASSE });
  expect(defi.status).toBe(200);
  const challengeToken = String((defi.body as { challengeToken?: unknown }).challengeToken);
  const v = await http(c).post("/api/v1/auth/mfa/verify").send({ challengeToken, code: await codeDe(secret, 0, c) });
  expect(v.status).toBe(200);
  return { ...a, secret, token: (v.body as { accessToken: string }).accessToken };
}

interface Demande {
  requestId: string;
  userId: string;
  email: string;
}
/** Un CLIENT, connecté (une session vivante), qui dépose une demande de suppression. */
async function demande(c: TestContext = ctx): Promise<Demande> {
  const client = await compte(c, "CLIENT");
  const tok = await loginAs(c, client.email, MOT_DE_PASSE);
  const created = await http(c).post("/api/v1/me/deletion-request").set(authH(tok)).send({});
  expect(created.status).toBe(201);
  c.emails.length = 0;
  return { requestId: (created.body as DeletionRequestDTO).id, userId: client.id, email: client.email };
}

const approuver = (token: string, requestId: string, corps: Record<string, unknown> = {}, c: TestContext = ctx) =>
  http(c).post(`/api/v1/admin/deletion-requests/${requestId}/approve`).set(authH(token)).send(corps);
const rejeter = (token: string, requestId: string, corps: Record<string, unknown>, c: TestContext = ctx) =>
  http(c).post(`/api/v1/admin/deletion-requests/${requestId}/reject`).set(authH(token)).send(corps);

/** Le contrat d'un refus, sans `path` ni `timestamp` (qui varient par appel). */
const contrat = (res: Response): string => JSON.stringify({ status: res.status, statusCode: (res.body as { statusCode?: unknown }).statusCode, message: (res.body as { message?: unknown }).message });
const MFA_INVALID = JSON.stringify({ status: 401, statusCode: 401, message: { code: "MFA_INVALID", message: "auth.errors.mfaInvalid" } });

interface Etat {
  demande: string;
  compte: string;
  emailIntact: boolean;
  sessionsVivantes: number;
  approbations: number;
  stepups: number;
  emailsDeDecision: number;
}
async function etat(d: Demande, c: TestContext = ctx): Promise<Etat> {
  const req = await c.prisma.accountDeletionRequest.findUniqueOrThrow({ where: { id: d.requestId } });
  const user = await c.prisma.user.findUniqueOrThrow({ where: { id: d.userId } });
  return {
    demande: req.status,
    compte: user.status,
    emailIntact: user.email === d.email,
    sessionsVivantes: await c.prisma.refreshToken.count({ where: { userId: d.userId, revokedAt: null } }),
    approbations: await c.prisma.auditLog.count({ where: { action: AdminAuditAction.DELETION_APPROVE, entityId: d.requestId } }),
    stepups: await c.prisma.auditLog.count({ where: { action: "mfa.stepup", entityId: d.requestId } }),
    emailsDeDecision: c.emails.filter((m) => m.to === d.email).length
  };
}
/** L'état d'une demande INTACTE : en attente, compte actif, sessions vivantes, aucune trace, aucun e-mail. */
const INTACT: Etat = { demande: "PENDING", compte: "ACTIVE", emailIntact: true, sessionsVivantes: 1, approbations: 0, stepups: 0, emailsDeDecision: 0 };

interface Facteur {
  failed_count: number;
  last_used_step: bigint | null;
  paused: boolean;
  locked: boolean;
}
async function facteur(adminId: string, c: TestContext = ctx): Promise<Facteur | undefined> {
  const l = await c.prisma.$queryRaw<Facteur[]>`
    SELECT failed_count, last_used_step, (paused_until IS NOT NULL AND paused_until > now()) AS paused, locked_at IS NOT NULL AS locked
    FROM admin_mfa_factors WHERE user_id = ${adminId}::uuid`;
  return l[0];
}
const journalMfa = (adminId: string, action: string, c: TestContext = ctx) => c.prisma.auditLog.count({ where: { action, entityId: adminId } });
/** Un code à six chiffres qui n'est valide à AUCUN des trois pas de la fenêtre. */
async function codeFaux(secret: Buffer, c: TestContext = ctx): Promise<string> {
  const valides = new Set([await codeDe(secret, -1, c), await codeDe(secret, 0, c), await codeDe(secret, 1, c)]);
  for (let i = 0; ; i += 1) {
    const candidat = String(111111 + i * 7).padStart(6, "0");
    if (!valides.has(candidat)) return candidat;
  }
}

describe("S5-1 / R-3 — sans code, drapeau levé : un refus, et RIEN n'est écrit (la session volée sans téléphone)", () => {
  it("⛔ une session ouverte et AUCUN code : 401 MFA_INVALID ; la demande reste en attente, le compte ACTIF avec son e-mail et ses sessions, aucune ligne, aucun e-mail", async () => {
    const a = await adminConnecte();
    const d = await demande();
    expect(await etat(d)).toEqual(INTACT);
    const res = await approuver(a.token, d.requestId, {});
    expect(contrat(res), JSON.stringify(res.body)).toBe(MFA_INVALID);
    expect(await etat(d)).toEqual(INTACT);
  });

  it("une note de décision SANS code est refusée de même ; un code absent n'est PAS une tentative : le compteur du facteur n'a pas bougé, aucune ligne `mfa.verify_failed`", async () => {
    const a = await adminConnecte();
    const d = await demande();
    const avant = await facteur(a.id);
    expect(contrat(await approuver(a.token, d.requestId, { decisionNote: "Vérifié avec la personne" }))).toBe(MFA_INVALID);
    expect(contrat(await approuver(a.token, d.requestId, {}))).toBe(MFA_INVALID);
    expect(await facteur(a.id)).toEqual(avant);
    expect(await journalMfa(a.id, "mfa.verify_failed")).toBe(0);
    expect(await etat(d)).toEqual(INTACT);
  });

  it("le bras de contrôle : un code JUSTE (le pas suivant) approuve — 200, le compte est ANONYMISÉ, UNE ligne d'approbation, UNE ligne `mfa.stepup`, un e-mail", async () => {
    const a = await adminConnecte();
    const d = await demande();
    const res = await approuver(a.token, d.requestId, { mfaCode: await codeDe(a.secret, 1) });
    expect(res.status, JSON.stringify(res.body)).toBe(200);
    expect(await etat(d)).toEqual({ demande: "APPROVED", compte: "ANONYMIZED", emailIntact: false, sessionsVivantes: 0, approbations: 1, stepups: 1, emailsDeDecision: 1 });
  });
});

describe("S5-2 — un code faux n'approuve pas", () => {
  it("401 MFA_INVALID ; rien d'écrit dans l'approbation ; le compteur du facteur gagne UN et la ligne `mfa.verify_failed` est écrite", async () => {
    const a = await adminConnecte();
    const d = await demande();
    const res = await approuver(a.token, d.requestId, { mfaCode: await codeFaux(a.secret) });
    expect(contrat(res), JSON.stringify(res.body)).toBe(MFA_INVALID);
    expect(await etat(d)).toEqual(INTACT);
    expect((await facteur(a.id))?.failed_count).toBe(1);
    expect(await journalMfa(a.id, "mfa.verify_failed")).toBe(1);
  });
});

describe("S5-3 — un code rejoué", () => {
  it("le code du pas qui vient d'ouvrir la session (S-467) est refusé ; celui d'un pas strictement postérieur passe ; puis il ne sert pas deux fois", async () => {
    const a = await adminConnecte();
    const d1 = await demande();
    const d2 = await demande();
    // le pas COURANT a servi à ouvrir la session (`adminConnecte`)
    expect(contrat(await approuver(a.token, d1.requestId, { mfaCode: await codeDe(a.secret, 0) }))).toBe(MFA_INVALID);
    expect(await etat(d1)).toEqual(INTACT);
    const suivant = await codeDe(a.secret, 1);
    expect((await approuver(a.token, d1.requestId, { mfaCode: suivant })).status).toBe(200);
    // le même code, sur une AUTRE demande : refusé
    expect(contrat(await approuver(a.token, d2.requestId, { mfaCode: suivant }))).toBe(MFA_INVALID);
    expect(await etat(d2)).toEqual(INTACT);
  });
});

describe("S5-4 — le code d'un autre compte", () => {
  it("le code VALIDE d'un administrateur B, présenté avec le jeton de A : 401 ; le pas de B n'a pas bougé ; la vérification porte sur l'ADMIN du jeton, pas sur celui d'un autre", async () => {
    const a = await adminConnecte();
    const b = await adminConnecte();
    const d = await demande();
    const avantB = await facteur(b.id);
    const res = await approuver(a.token, d.requestId, { mfaCode: await codeDe(b.secret, 1) });
    expect(contrat(res), JSON.stringify(res.body)).toBe(MFA_INVALID);
    expect(await etat(d)).toEqual(INTACT);
    expect(await facteur(b.id)).toEqual(avantB);
    expect((await facteur(a.id))?.failed_count).toBe(1);
  });
});

describe("S5-5 — un code de secours est accepté et consommé UNE fois", () => {
  it("accepté (200, `mfa.backup_used`), refusé la seconde fois, un code inconnu refusé", async () => {
    const a = await adminConnecte();
    await donnerCodeDeSecours(ctx, a.id, "AAAAA-BBBBB");
    const d1 = await demande();
    const d2 = await demande();
    expect((await approuver(a.token, d1.requestId, { mfaCode: "AAAAA-BBBBB" })).status).toBe(200);
    expect(await journalMfa(a.id, "mfa.backup_used")).toBe(1);
    const consomme = await ctx.prisma.$queryRaw<{ n: number }[]>`SELECT count(*)::int AS n FROM admin_mfa_backup_codes WHERE user_id = ${a.id}::uuid AND used_at IS NOT NULL`;
    expect(consomme[0]?.n).toBe(1);
    expect(contrat(await approuver(a.token, d2.requestId, { mfaCode: "AAAAA-BBBBB" }))).toBe(MFA_INVALID);
    expect(contrat(await approuver(a.token, d2.requestId, { mfaCode: "ZZZZZ-ZZZZZ" }))).toBe(MFA_INVALID);
    expect(await etat(d2)).toEqual(INTACT);
  });
});

describe("S5-6 — un facteur en pause ou verrouillé refuse même le BON code", () => {
  it("cinq codes faux posent la pause : le bon code est refusé, rien d'écrit ; la pause se lit à la base", async () => {
    const a = await adminConnecte();
    const d = await demande();
    for (let i = 0; i < 5; i += 1) expect(contrat(await approuver(a.token, d.requestId, { mfaCode: await codeFaux(a.secret) }))).toBe(MFA_INVALID);
    expect((await facteur(a.id))?.paused).toBe(true);
    expect(contrat(await approuver(a.token, d.requestId, { mfaCode: await codeDe(a.secret, 1) }))).toBe(MFA_INVALID);
    expect(await etat(d)).toEqual(INTACT);
  });

  it("un facteur VERROUILLÉ refuse le bon code", async () => {
    const a = await adminConnecte();
    const d = await demande();
    await ctx.prisma.$executeRaw`UPDATE admin_mfa_factors SET locked_at = now() WHERE user_id = ${a.id}::uuid`;
    expect(contrat(await approuver(a.token, d.requestId, { mfaCode: await codeDe(a.secret, 1) }))).toBe(MFA_INVALID);
    expect(await etat(d)).toEqual(INTACT);
  });
});

describe("S5-7 — le facteur remis à zéro, ou réinscrit, entre la connexion et l'approbation", () => {
  it("le jeton porte la claim de l'ANCIEN facteur : 403 (la garde de D374) AVANT toute vérification, rien d'écrit ; une session rouverte avec le NOUVEAU facteur approuve", async () => {
    const a = await adminConnecte();
    const d = await demande();
    await ctx.prisma.$executeRaw`DELETE FROM admin_mfa_factors WHERE user_id = ${a.id}::uuid`;
    const sansFacteur = await approuver(a.token, d.requestId, { mfaCode: await codeDe(a.secret, 1) });
    expect(sansFacteur.status, JSON.stringify(sansFacteur.body)).toBe(403);
    expect(await etat(d)).toEqual(INTACT);

    await dormir(15);
    const nouveau = Buffer.alloc(20, 0x77);
    await inscrireFacteur(ctx, a.id, nouveau);
    const reinscrit = await approuver(a.token, d.requestId, { mfaCode: await codeDe(nouveau, 0) });
    expect(reinscrit.status, JSON.stringify(reinscrit.body)).toBe(403);
    expect(await etat(d)).toEqual(INTACT);

    const defi = await http().post("/api/v1/auth/login").send({ email: a.email, password: MOT_DE_PASSE });
    const v = await http().post("/api/v1/auth/mfa/verify").send({ challengeToken: String((defi.body as { challengeToken?: unknown }).challengeToken), code: await codeDe(nouveau, 0) });
    expect(v.status).toBe(200);
    const ok = await approuver((v.body as { accessToken: string }).accessToken, d.requestId, { mfaCode: await codeDe(nouveau, 1) });
    expect(ok.status, JSON.stringify(ok.body)).toBe(200);
  });
});

describe("S5-8 — deux approbations CONCURRENTES de la même demande, deux codes valides", () => {
  it("entrelacement forcé : UNE gagne (200), l'autre est refusée (400 NOT_PENDING) ; UNE anonymisation, UNE ligne d'approbation, UNE ligne `mfa.stepup`, un e-mail ; le code du PERDANT est consommé (écrit, S5-9)", async () => {
    const a = await adminConnecte();
    await donnerCodeDeSecours(ctx, a.id, "CCCCC-DDDDD");
    const d = await demande();
    const pas = totpStep(await maintenantBase(ctx)) + 1;
    const verrou = holdRow(ctx.prisma, "account_deletion_requests", d.requestId);
    await verrou.ready;
    const ra = approuver(a.token, d.requestId, { mfaCode: totpAt(a.secret, pas) }).then((r) => r);
    const rb = approuver(a.token, d.requestId, { mfaCode: "CCCCC-DDDDD" }).then((r) => r);
    try {
      await waitBlocked(ctx.prisma, 2);
    } finally {
      verrou.release();
    }
    await verrou.done;
    const [x, y] = await Promise.all([ra, rb]);
    expect([x.status, y.status].sort(), `${JSON.stringify(x.body)} / ${JSON.stringify(y.body)}`).toEqual([200, 400]);
    const perdante = x.status === 400 ? x : y;
    expect((perdante.body as { message: { code: string } }).message.code).toBe(NOT_PENDING);
    expect(await etat(d)).toEqual({ demande: "APPROVED", compte: "ANONYMIZED", emailIntact: false, sessionsVivantes: 0, approbations: 1, stepups: 1, emailsDeDecision: 1 });
    // les DEUX codes ont été consommés : la vérification précède la transaction
    expect(Number((await facteur(a.id))?.last_used_step)).toBe(pas);
    expect(await journalMfa(a.id, "mfa.backup_used")).toBe(1);
  });
});

describe("S5-9 — un code valide, une demande déjà décidée : aucune anonymisation, le code est CONSOMMÉ, aucune ligne `mfa.stepup`", () => {
  it.each(["APPROVED", "REJECTED", "CANCELLED"] as const)("demande %s : 400 NOT_PENDING, le compte reste tel qu'il est, le pas est inscrit", async (statut) => {
    const a = await adminConnecte();
    const d = await demande();
    await ctx.prisma.$executeRaw`UPDATE account_deletion_requests SET status = ${statut}::"AccountDeletionStatus" WHERE id = ${d.requestId}::uuid`;
    const avant = await etat(d);
    const pas = totpStep(await maintenantBase(ctx)) + 1;
    const res = await approuver(a.token, d.requestId, { mfaCode: totpAt(a.secret, pas) });
    expect(res.status, JSON.stringify(res.body)).toBe(400);
    expect((res.body as { message: { code: string } }).message.code).toBe(NOT_PENDING);
    expect(await etat(d)).toEqual({ ...avant, demande: statut });
    expect((await etat(d)).stepups).toBe(0);
    expect(Number((await facteur(a.id))?.last_used_step)).toBe(pas);
  });
});

describe("S5-10 — un administrateur rétrogradé entre la vérification et l'approbation (D370) : la FENÊTRE est MESURÉE", () => {
  it("⚠ FENÊTRE OUVERTE (mesurée, D370 : pas de lot) — rétrogradé APRÈS la garde, avant la transaction, l'approbation se TERMINE ; rétrogradé AVANT la garde, 403", async () => {
    const a = await adminConnecte();
    const d = await demande();
    // le bras de contrôle : la rétrogradation COMMITÉE avant la requête est refusée par la garde (D370)
    const b = await adminConnecte();
    const d2 = await demande();
    await ctx.prisma.user.update({ where: { id: b.id }, data: { role: "CLIENT" } });
    expect((await approuver(b.token, d2.requestId, { mfaCode: await codeDe(b.secret, 1) })).status).toBe(403);
    expect(await etat(d2)).toEqual(INTACT);

    // l'entrelacement forcé : le verrou de la ligne du facteur est tenu hors du service, avec la rétrogradation écrite et NON validée
    let relacher!: () => void;
    const porte = new Promise<void>((resolve) => {
      relacher = resolve;
    });
    let pret!: () => void;
    const tenu = new Promise<void>((resolve) => {
      pret = resolve;
    });
    const verrou = ctx.prisma.$transaction(
      async (tx) => {
        await tx.$queryRaw`SELECT 1 FROM admin_mfa_factors WHERE user_id = ${a.id}::uuid FOR UPDATE`;
        await tx.$executeRaw`UPDATE users SET role = 'CLIENT' WHERE id = ${a.id}::uuid`;
        pret();
        await porte;
      },
      { timeout: 60_000, maxWait: 10_000 }
    );
    await tenu;
    const requete = approuver(a.token, d.requestId, { mfaCode: await codeDe(a.secret, 1) }).then((r) => r);
    try {
      await waitBlocked(ctx.prisma, 1);
    } finally {
      relacher();
    }
    await verrou;
    const res = await requete;
    const apres = await etat(d);
    process.stdout.write(`MESURE fenêtre de la rétrogradation : statut ${res.status} ; demande ${apres.demande} ; compte ${apres.compte} ; lignes d'approbation ${apres.approbations}\n`);
    expect(res.status, JSON.stringify(res.body)).toBe(200);
    expect(apres).toEqual({ demande: "APPROVED", compte: "ANONYMIZED", emailIntact: false, sessionsVivantes: 0, approbations: 1, stepups: 1, emailsDeDecision: 1 });
  });
});

describe("S5-11 — drapeau FERMÉ : l'approbation est identique à aujourd'hui", () => {
  it("sans code : 200, le compte est anonymisé, AUCUNE ligne `mfa.stepup`", async () => {
    const admin = await compte(ferme, "ADMIN");
    const tok = await loginAs(ferme, admin.email, MOT_DE_PASSE);
    const d = await demande(ferme);
    const res = await approuver(tok, d.requestId, {}, ferme);
    expect(res.status, JSON.stringify(res.body)).toBe(200);
    expect(await etat(d, ferme)).toEqual({ demande: "APPROVED", compte: "ANONYMIZED", emailIntact: false, sessionsVivantes: 0, approbations: 1, stepups: 0, emailsDeDecision: 1 });
  });

  it("un code FOURNI est IGNORÉ : aucune réservation, aucun compteur, aucune ligne `mfa.verify_failed`, aucune ligne `mfa.stepup`", async () => {
    const admin = await compte(ferme, "ADMIN");
    const secret = Buffer.alloc(20, 0x5a);
    await inscrireFacteur(ferme, admin.id, secret);
    const tok = await loginAs(ferme, admin.email, MOT_DE_PASSE);
    const d = await demande(ferme);
    const avant = await facteur(admin.id, ferme);
    const res = await approuver(tok, d.requestId, { mfaCode: await codeFaux(secret, ferme) }, ferme);
    expect(res.status, JSON.stringify(res.body)).toBe(200);
    expect(await facteur(admin.id, ferme)).toEqual(avant);
    expect(await journalMfa(admin.id, "mfa.verify_failed", ferme)).toBe(0);
    expect((await etat(d, ferme)).stepups).toBe(0);
  });
});

describe("S5-12 — aucune trace du code (journal réel, réponses, lignes d'audit)", () => {
  let journalise: ContexteJournalise;
  beforeAll(async () => {
    journalise = await creerApplicationJournalisee({ adminMfaEnforced: true });
  });
  afterAll(async () => {
    await journalise.app.close();
  });

  it("⛔ ni le code TOTP, ni le code de secours, ni leur haché, ni un code de mauvais type ne sont dans la sortie réelle de l'application, dans une réponse d'erreur ou une ligne `audit_logs`", async () => {
    await truncateAll(journalise.prisma);
    journalise.vider();
    const a = await adminConnecte(journalise);
    await donnerCodeDeSecours(journalise, a.id, "EEEEE-FFFFF");
    const d1 = await demande(journalise);
    const d2 = await demande(journalise);
    const d3 = await demande(journalise);
    const totp = await codeDe(a.secret, 1, journalise);
    const faux = await codeFaux(a.secret, journalise);
    const reponses: Response[] = [];
    reponses.push(await approuver(a.token, d1.requestId, { mfaCode: faux }, journalise)); // refusé (401)
    reponses.push(await approuver(a.token, d1.requestId, { mfaCode: totp }, journalise)); // approuvé (200)
    reponses.push(await approuver(a.token, d2.requestId, { mfaCode: "EEEEE-FFFFF" }, journalise)); // approuvé par un code de secours (200)
    reponses.push(await approuver(a.token, d3.requestId, { mfaCode: 123456 }, journalise)); // mauvais type (400)
    reponses.push(await approuver(a.token, d3.requestId, { mfaCode: "x".repeat(40) }, journalise)); // trop long (400)
    expect(reponses.map((r) => r.status)).toEqual([401, 200, 200, 400, 400]);
    await journalise.attendreRequete("POST", `/api/v1/admin/deletion-requests/${d3.requestId}/approve`);

    const sortie = journalise.sortie();
    // le bras POSITIF : l'instrument voit ce qui s'y trouve (les chemins) et trouve une valeur qu'on y met
    expect(sortie.includes(`/api/v1/admin/deletion-requests/${d1.requestId}/approve`)).toBe(true);
    expect(`${sortie}${totp}`.includes(totp)).toBe(true);
    const hacheSecours = hashMfaCode(CLES().hashing, a.id, "BACKUP", "EEEEE-FFFFF");
    const lignesAudit = JSON.stringify(await journalise.prisma.auditLog.findMany({ where: { OR: [{ entityId: d1.requestId }, { entityId: d2.requestId }, { entityId: a.id }] } }));
    const corpsDesReponses = JSON.stringify(reponses.map((r) => r.body));
    const cherchees: Array<[string, string]> = [
      ["code TOTP", totp],
      ["code faux", faux],
      ["code de secours", "EEEEE-FFFFF"],
      ["code de secours compact", "EEEEEFFFFF"],
      ["haché du code de secours", hacheSecours],
      ["clé de chiffrement", process.env.MFA_ENCRYPTION_KEY ?? "absente"],
      ["jeton d'accès", a.token]
    ];
    for (const [nom, valeur] of cherchees) {
      expect(sortie.includes(valeur), `${nom} dans le journal réel`).toBe(false);
      expect(corpsDesReponses.includes(valeur), `${nom} dans un corps de réponse`).toBe(false);
      expect(lignesAudit.includes(valeur), `${nom} dans une ligne d'audit`).toBe(false);
    }
    expect(corpsDesReponses.includes("123456"), "le code de mauvais type revient dans un corps de réponse").toBe(false);
    // la ligne `mfa.stepup` ne porte que `{ verified: true }`
    const ligne = await journalise.prisma.auditLog.findFirstOrThrow({ where: { action: "mfa.stepup", entityId: d1.requestId } });
    expect(ligne.before).toEqual({});
    expect(ligne.after).toEqual({ verified: true });
    expect(ligne.actorId).toBe(a.id);
    process.stdout.write(`MESURE journal réel : ${journalise.lignes().length} lignes parcourues ; ${cherchees.length} valeurs cherchées dans 3 sorties ; 0 trouvée (attendu 0)\n`);
  });
});

describe("S5-13 — `mfa.stepup` s'écrit DANS la transaction d'approbation", () => {
  it("un déclencheur d'insertion refuse la ligne `mfa.stepup` : l'approbation ENTIÈRE est annulée (500, compte non anonymisé, demande en attente, aucune ligne d'approbation)", async () => {
    const a = await adminConnecte();
    const d = await demande();
    await ctx.prisma.$executeRawUnsafe(`CREATE FUNCTION mfa5_fail_stepup() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.action = 'mfa.stepup' THEN RAISE EXCEPTION 'panne forcee (D377, S5-13)'; END IF; RETURN NEW; END $$`);
    await ctx.prisma.$executeRawUnsafe(`CREATE TRIGGER mfa5_fail_stepup BEFORE INSERT ON audit_logs FOR EACH ROW EXECUTE FUNCTION mfa5_fail_stepup()`);
    const res = await approuver(a.token, d.requestId, { mfaCode: await codeDe(a.secret, 1) });
    expect(res.status).toBe(500);
    expect(await etat(d)).toEqual(INTACT);
  });

  it("un déclencheur DIFFÉRÉ (refus au COMMIT) : même résultat — une ligne écrite hors de la transaction y survivrait", async () => {
    const a = await adminConnecte();
    const d = await demande();
    await ctx.prisma.$executeRawUnsafe(`CREATE FUNCTION mfa5_fail_stepup_deferred() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.action = 'mfa.stepup' THEN RAISE EXCEPTION 'panne forcee au commit (D377, S5-13)'; END IF; RETURN NULL; END $$`);
    await ctx.prisma.$executeRawUnsafe(`CREATE CONSTRAINT TRIGGER mfa5_fail_stepup_deferred AFTER INSERT ON audit_logs DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION mfa5_fail_stepup_deferred()`);
    const res = await approuver(a.token, d.requestId, { mfaCode: await codeDe(a.secret, 1) });
    expect(res.status).toBe(500);
    expect(await etat(d)).toEqual(INTACT);
  });
});

describe("S5-14 — un refus de code et un refus d'approbation ne se confondent pas", () => {
  it("le 401 de l'approbation a le MÊME corps que celui de `/auth/mfa/verify` ; le 400 d'une demande décidée garde le sien ; aucun code d'erreur neuf", async () => {
    const a = await adminConnecte();
    const d = await demande();
    const refusApprobation = await approuver(a.token, d.requestId, {});
    const refusVerify = await http().post("/api/v1/auth/mfa/verify").send({ challengeToken: "a".repeat(43), code: "000000" });
    expect(contrat(refusApprobation)).toBe(contrat(refusVerify));
    expect(contrat(refusApprobation)).toBe(MFA_INVALID);
    expect(JSON.stringify((refusApprobation.body as { message: unknown }).message)).toBe(JSON.stringify({ code: "MFA_INVALID", message: "auth.errors.mfaInvalid" }));
  });
});

describe("S5-15 — le rejet et la liste ne demandent AUCUN code", () => {
  it("rejeter sans code : 200 ; une clé `mfaCode` au corps d'un rejet : 400 (schéma strict) ; la liste lit sans code", async () => {
    const a = await adminConnecte();
    const d = await demande();
    const liste = await http().get("/api/v1/admin/deletion-requests").set(authH(a.token));
    expect(liste.status).toBe(200);
    const inconnue = await rejeter(a.token, d.requestId, { decisionNote: "Commissions en cours.", mfaCode: "123456" });
    expect(inconnue.status).toBe(400);
    expect(await etat(d)).toEqual(INTACT);
    const res = await rejeter(a.token, d.requestId, { decisionNote: "Commissions en cours." });
    expect(res.status, JSON.stringify(res.body)).toBe(200);
    expect((await etat(d)).demande).toBe("REJECTED");
  });

  it("le corps d'`approve` : une clé inconnue est refusée (400) ; un code de mauvais type, trop long ou vide aussi — rien n'est écrit, aucune tentative comptée", async () => {
    const a = await adminConnecte();
    const d = await demande();
    const avant = await facteur(a.id);
    for (const corps of [{ nimporte: "quoi" }, { mfaCode: 123456 }, { mfaCode: "x".repeat(40) }, { mfaCode: "" }]) {
      const res = await approuver(a.token, d.requestId, corps);
      expect(res.status, JSON.stringify(corps)).toBe(400);
    }
    expect(await facteur(a.id)).toEqual(avant);
    expect(await etat(d)).toEqual(INTACT);
  });
});

describe("S5-16 — un administrateur qui approuve SA PROPRE demande (mesuré)", () => {
  it("le code est vérifié avant, l'effacement du facteur et l'anonymisation ont lieu dans la transaction, la ligne `mfa.stepup` est écrite ; rien ne reste incohérent", async () => {
    const a = await adminConnecte();
    const created = await http().post("/api/v1/me/deletion-request").set(authH(a.token)).send({});
    expect(created.status, JSON.stringify(created.body)).toBe(201);
    const requestId = (created.body as DeletionRequestDTO).id;
    const res = await approuver(a.token, requestId, { mfaCode: await codeDe(a.secret, 1) });
    const user = await ctx.prisma.user.findUniqueOrThrow({ where: { id: a.id } });
    const restant = await ctx.prisma.$queryRaw<{ n: number }[]>`SELECT count(*)::int AS n FROM admin_mfa_factors WHERE user_id = ${a.id}::uuid`;
    const stepups = await ctx.prisma.auditLog.count({ where: { action: "mfa.stepup", entityId: requestId } });
    process.stdout.write(`MESURE auto-approbation : statut ${res.status} ; compte ${user.status} ; facteurs restants ${restant[0]?.n} ; lignes mfa.stepup ${stepups}\n`);
    expect(res.status, JSON.stringify(res.body)).toBe(200);
    expect(user.status).toBe("ANONYMIZED");
    expect(restant[0]?.n).toBe(0);
    expect(stepups).toBe(1);
    expect(sha256(a.email)).not.toBe(sha256(user.email));
  });
});
