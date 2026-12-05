// Intégration — rang 71 (D369, L36-3c, (A), ME-15) : LA DÉCONNEXION DU COMPTE DE LA SALLE FERME LA SESSION DU MEMBRE QUE CE NAVIGATEUR PRÉSENTE, sur PostgreSQL réel. CHEMIN D'IDENTITÉ : méthode RENFORCÉE.
//
// ⛔ CE QUE CE FICHIER MESURE (modes de défaillance MD-A1 à MD-A16 de `docs/preuves/D369/modes-de-defaillance.md`) — « un test d'intégration côté serveur, non écrit » (cadrage D358, ME-15) :
//   · la session VIVANTE présentée par `zwadj_ss` se termine `LOGOUT`, son cookie est effacé aux attributs de la pose, UNE ligne `staff.logout` l'accompagne (l'acteur : le compte de la salle, LU EN BASE ; le membre) ;
//   · le chemin de ME-15 : K-16 jamais appelé, le compte se déconnecte puis se reconnecte sur le MÊME navigateur — le jeton du membre ne sert plus, même rejoué ;
//   · rien ne change pour un compte sans couche (aucun `Set-Cookie` du cookie du membre) ; une session déjà morte, ou déjà terminée, n'est pas réécrite ; la session d'un AUTRE poste reste ;
//   · un échec FORCÉ (la fin refusée, le journal refusé) : la déconnexion échoue (500), et le navigateur sort quand même (les deux cookies effacés, le jeton de rafraîchissement révoqué) — S-394 ;
//   · deux déconnexions au même instant : UNE fin, UNE ligne (entrelacement FORCÉ par un verrou tenu hors du service, jamais un délai).
// ⚠ Les verdicts passent par `expect` de vitest (assertions natives), jamais par `.expect(<statut>)` de supertest (D305, D352).
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { STAFF_LIMITS } from "@zwadj/types";
import { createTestApp, registerUser, truncateAll, type TestContext } from "./helpers";
import { waitBlocked } from "./row-lock";
import {
  Jar,
  MOT_DE_PASSE_PRO,
  appeler,
  atteindrePlafond,
  codeDe,
  connecter,
  creerPro,
  lignesAudit,
  lireCookies,
  membreActif,
  proActive,
  rendreInactive,
  sessionParJeton,
  sha256,
  type ProFixture
} from "./staff-helpers";

let ctx: TestContext;
beforeAll(async () => {
  ctx = await createTestApp();
});
afterAll(async () => {
  await retirerLesDeclencheurs();
  await ctx.app.close();
});
afterEach(async () => {
  await retirerLesDeclencheurs();
});

async function retirerLesDeclencheurs(): Promise<void> {
  await ctx.prisma.$executeRawUnsafe("DROP TRIGGER IF EXISTS d369_echec_fin ON pro_staff_sessions");
  await ctx.prisma.$executeRawUnsafe("DROP FUNCTION IF EXISTS d369_echec_fin()");
  await ctx.prisma.$executeRawUnsafe("DROP TRIGGER IF EXISTS d369_echec_journal ON audit_logs");
  await ctx.prisma.$executeRawUnsafe("DROP FUNCTION IF EXISTS d369_echec_journal()");
}

const DECONNEXION = "/api/v1/auth/logout";

/** Le compte de la salle se (re)connecte par la VRAIE route, dans le pot du navigateur : le pot reçoit `zwadj_rt` (chemin `/api/v1/auth`). Rend le jeton d'accès neuf. */
async function connecterLeCompte(pro: { email: string }, jar: Jar, motDePasse = MOT_DE_PASSE_PRO): Promise<string> {
  const res = await appeler(ctx, undefined, jar, "post", "/api/v1/auth/login", { email: pro.email, password: motDePasse });
  expect(res.status, `connexion du compte : ${JSON.stringify(res.body)}`).toBe(200);
  return (res.body as { accessToken: string }).accessToken;
}

/** Le `Set-Cookie` d'un cookie dans la réponse, ou `undefined`. */
const cookieDe = (res: Parameters<typeof lireCookies>[0], nom: string) => lireCookies(res).find((c) => c.name === nom);

/** Un cookie EFFACÉ aux attributs de la pose : valeur vide, échéance passée, même chemin, `SameSite=Strict`, `HttpOnly`. */
function exigeEffacement(res: Parameters<typeof lireCookies>[0], nom: string, chemin: string, sameSite: string): void {
  const c = cookieDe(res, nom);
  expect(c === undefined ? `${nom} absent de la réponse` : c.value, `${nom} : la réponse l'efface`).toBe("");
  expect(c!.attributs.get("path"), `${nom} : même chemin que la pose`).toBe(chemin);
  expect((c!.attributs.get("samesite") ?? "").toLowerCase(), `${nom} : même SameSite que la pose`).toBe(sameSite);
  expect(c!.attributs.has("httponly"), `${nom} : HttpOnly`).toBe(true);
  expect(new Date(c!.attributs.get("expires") ?? "").getTime() < Date.now(), `${nom} : échéance passée`).toBe(true);
}

/** Le jeton de rafraîchissement d'un pot est-il révoqué en base ? */
async function jetonRevoque(jar: Jar): Promise<boolean> {
  const brut = jar.get("zwadj_rt")?.value;
  expect(brut, "le pot porte un jeton de rafraîchissement").toBeDefined();
  const ligne = await ctx.prisma.refreshToken.findUniqueOrThrow({ where: { tokenHash: sha256(brut!) } });
  return ligne.revokedAt !== null;
}

/** Un PRO dont la couche est allumée, son Manager identifié sur CE navigateur, et le compte connecté dans le MÊME pot (`zwadj_rt`, `zwadj_ss`, `zwadj_dv_*`). */
async function posteActive(): Promise<{ pro: ProFixture; jar: Jar; membreId: string; jeton: string; sessionId: string }> {
  await truncateAll(ctx.prisma);
  const { pro, jar, membreId } = await proActive(ctx);
  await connecterLeCompte(pro, jar);
  const jeton = jar.session();
  expect(jeton, "précondition : le pot porte la session du Manager").toBeDefined();
  const session = await sessionParJeton(ctx.prisma, jeton!);
  expect(session.ended_at, "précondition : la session du Manager est ouverte").toBeNull();
  return { pro, jar, membreId, jeton: jeton!, sessionId: session.id };
}

describe("⛔ (A) ME-15 — la déconnexion du COMPTE ferme la session du membre que ce navigateur présente, et efface son cookie", () => {
  it("⛔ MD-A3, MD-A8 — la session VIVANTE du Manager : terminée `LOGOUT` ; UNE ligne `staff.logout` (acteur : le compte de la salle, LU EN BASE ; le membre ; `{ memberId }`) ; `zwadj_ss` effacé aux attributs de la pose ; le jeton de rafraîchissement révoqué", async () => {
    const p = await posteActive();
    const navigateur = p.jar.copie();
    const res = await appeler(ctx, undefined, navigateur, "post", DECONNEXION);
    expect(res.status, JSON.stringify(res.body)).toBe(200);
    expect(res.body).toEqual({ status: "ok" });
    expect((await sessionParJeton(ctx.prisma, p.jeton)).end_reason, "la session du Manager est terminée par la déconnexion").toBe("LOGOUT");
    expect(await lignesAudit(ctx.prisma, "staff.logout")).toEqual([
      { action: "staff.logout", actor_id: p.pro.userId, actor_role: "PRO", actor_member_id: p.membreId, entity_type: "staff_session", entity_id: p.sessionId, after: { memberId: p.membreId }, before: null }
    ]);
    exigeEffacement(res, "zwadj_ss", "/api/v1", "strict");
    exigeEffacement(res, "zwadj_rt", "/api/v1/auth", "lax");
    expect(navigateur.session(), "le navigateur n'a plus le cookie du membre").toBeUndefined();
    expect(await jetonRevoque(p.jar), "le jeton de rafraîchissement est révoqué (D11)").toBe(true);
  });

  it("⛔ MD-A3, MD-A13, MD-A15 — LE CHEMIN DE ME-15 : K-16 JAMAIS appelé ; le compte se déconnecte puis se RECONNECTE sur le MÊME navigateur : aucun membre n'est identifié — et le jeton du membre, même REJOUÉ, ne sert plus (K-17 : aucun membre ; une route du personnel : 401 `STAFF_SESSION_REQUIRED`)", async () => {
    const p = await posteActive();
    expect((await appeler(ctx, p.pro.token, p.jar, "get", "/api/v1/pro/staff/members")).status, "précondition : la session du Manager sert").toBe(200);
    expect((await appeler(ctx, undefined, p.jar, "post", DECONNEXION)).status).toBe(200);
    const acces = await connecterLeCompte(p.pro, p.jar);
    const etat = await appeler(ctx, acces, p.jar, "get", "/api/v1/pro/staff/session");
    expect(etat.status).toBe(200);
    expect((etat.body as { member: unknown }).member, "le compte reconnecté n'agit au nom de personne").toBeNull();
    // un navigateur qui aurait GARDÉ le cookie (une réponse perdue) : la fin est EN BASE, le jeton ne rouvre rien
    p.jar.poser("zwadj_ss", p.jeton, "/api/v1");
    const rejoue = await appeler(ctx, acces, p.jar, "get", "/api/v1/pro/staff/session");
    expect((rejoue.body as { member: unknown }).member, "le jeton rejoué n'identifie personne").toBeNull();
    const route = await appeler(ctx, acces, p.jar, "get", "/api/v1/pro/staff/members");
    expect(route.status).toBe(401);
    expect(codeDe(route)).toBe("STAFF_SESSION_REQUIRED");
  });

  it("⛔ MD-A12 — D11 : la session du MÊME membre sur un AUTRE poste n'est PAS fermée", async () => {
    const p = await posteActive();
    const autrePoste = new Jar();
    expect((await connecter(ctx, p.pro, autrePoste)).status, "le Manager s'identifie aussi sur un autre poste").toBe(200);
    expect((await appeler(ctx, undefined, p.jar, "post", DECONNEXION)).status).toBe(200);
    expect((await sessionParJeton(ctx.prisma, autrePoste.session()!)).ended_at, "la session de l'autre poste est ouverte").toBeNull();
    expect((await appeler(ctx, p.pro.token, autrePoste, "get", "/api/v1/pro/staff/members")).status, "et elle sert").toBe(200);
    expect((await sessionParJeton(ctx.prisma, p.jeton)).end_reason, "seule la session présentée est terminée").toBe("LOGOUT");
  });
});

describe("⛔ MD-A1, MD-A2 — sans session de membre à fermer, la déconnexion d'aujourd'hui", () => {
  it("⛔ MD-A1 — un compte CLIENT : 200, son jeton révoqué et son cookie effacé ; AUCUN `Set-Cookie` du cookie du membre ; aucune ligne de journal", async () => {
    await truncateAll(ctx.prisma);
    const client = { role: "CLIENT", email: "aya-d369@example.dz", password: "Motdepasse1", firstName: "Aya", lastName: "Boudiaf" };
    await registerUser(ctx, client);
    const jar = new Jar();
    await connecterLeCompte(client, jar, client.password);
    const res = await appeler(ctx, undefined, jar, "post", DECONNEXION);
    expect(res.status).toBe(200);
    expect(cookieDe(res, "zwadj_ss"), "aucun en-tête de plus pour un compte sans couche").toBeUndefined();
    exigeEffacement(res, "zwadj_rt", "/api/v1/auth", "lax");
    expect(await lignesAudit(ctx.prisma, "staff.logout")).toEqual([]);
  });

  it("⛔ MD-A1 — un PRO dont la couche est ÉTEINTE : 200, son jeton révoqué ; AUCUN `Set-Cookie` du cookie du membre ; aucune ligne de journal", async () => {
    await truncateAll(ctx.prisma);
    const pro = await creerPro(ctx);
    const jar = new Jar();
    await connecterLeCompte(pro, jar);
    const res = await appeler(ctx, undefined, jar.copie(), "post", DECONNEXION);
    expect(res.status).toBe(200);
    expect(cookieDe(res, "zwadj_ss")).toBeUndefined();
    expect(await jetonRevoque(jar)).toBe(true);
    expect(await lignesAudit(ctx.prisma, "staff.logout")).toEqual([]);
  });

  it("⛔ MD-A2 — la couche allumée, AUCUN cookie de membre présenté : aucune écriture (la session ouverte ailleurs reste), aucune ligne, aucun `Set-Cookie` du cookie du membre", async () => {
    const p = await posteActive();
    const sansMembre = p.jar.copie();
    sansMembre.retirer("zwadj_ss");
    const res = await appeler(ctx, undefined, sansMembre, "post", DECONNEXION);
    expect(res.status).toBe(200);
    expect(cookieDe(res, "zwadj_ss")).toBeUndefined();
    expect((await sessionParJeton(ctx.prisma, p.jeton)).ended_at, "la session du Manager n'a pas été présentée : elle reste").toBeNull();
    expect(await lignesAudit(ctx.prisma, "staff.logout")).toEqual([]);
  });

  it("⛔ MD-A2 — un cookie de membre MAL FORMÉ : aucune écriture, aucune ligne ; le cookie présenté est EFFACÉ", async () => {
    const p = await posteActive();
    const abime = p.jar.copie();
    abime.poser("zwadj_ss", "pas-un-jeton", "/api/v1");
    const res = await appeler(ctx, undefined, abime, "post", DECONNEXION);
    expect(res.status).toBe(200);
    exigeEffacement(res, "zwadj_ss", "/api/v1", "strict");
    expect((await sessionParJeton(ctx.prisma, p.jeton)).ended_at).toBeNull();
    expect(await lignesAudit(ctx.prisma, "staff.logout")).toEqual([]);
  });
});

describe("⛔ MD-A9, MD-A10, MD-A16 — une session déjà morte ou déjà terminée n'est PAS réécrite (un journal qui ment, D358 1 d)", () => {
  it("⛔ MD-A9 — INACTIVE au-delà de la limite (que personne n'a encore touchée) : `ended_at` reste nul, aucune ligne ; son cookie est effacé", async () => {
    const p = await posteActive();
    await rendreInactive(ctx.prisma, p.sessionId, STAFF_LIMITS.IDLE_TIMEOUT_MINUTES * 60 + 60);
    const res = await appeler(ctx, undefined, p.jar, "post", DECONNEXION);
    expect(res.status).toBe(200);
    expect((await sessionParJeton(ctx.prisma, p.jeton)).ended_at, "la déconnexion ne réécrit pas une session morte d'inactivité").toBeNull();
    expect(await lignesAudit(ctx.prisma, "staff.logout")).toEqual([]);
    exigeEffacement(res, "zwadj_ss", "/api/v1", "strict");
  });

  it("⛔ MD-A9 — au PLAFOND : `ended_at` reste nul, aucune ligne ; son cookie est effacé", async () => {
    const p = await posteActive();
    await atteindrePlafond(ctx.prisma, p.sessionId);
    const res = await appeler(ctx, undefined, p.jar, "post", DECONNEXION);
    expect(res.status).toBe(200);
    expect((await sessionParJeton(ctx.prisma, p.jeton)).ended_at).toBeNull();
    expect(await lignesAudit(ctx.prisma, "staff.logout")).toEqual([]);
    exigeEffacement(res, "zwadj_ss", "/api/v1", "strict");
  });

  it("⛔ MD-A10, MD-A17 — « Quitter ce poste » : K-16 PUIS la déconnexion : la fin de K-16 reste (sa date ne bouge pas), UNE seule ligne `staff.logout` — même si le navigateur représentait le cookie", async () => {
    const p = await posteActive();
    expect((await appeler(ctx, p.pro.token, p.jar, "post", "/api/v1/pro/staff/logout")).status, "K-16").toBe(200);
    const apresK16 = await sessionParJeton(ctx.prisma, p.jeton);
    expect(apresK16.end_reason).toBe("LOGOUT");
    p.jar.poser("zwadj_ss", p.jeton, "/api/v1");
    expect((await appeler(ctx, undefined, p.jar, "post", DECONNEXION)).status).toBe(200);
    const apres = await sessionParJeton(ctx.prisma, p.jeton);
    expect(apres.ended_at?.toISOString(), "la date de fin est celle de K-16").toBe(apresK16.ended_at?.toISOString());
    expect(await lignesAudit(ctx.prisma, "staff.logout"), "deux fins ne font pas deux lignes").toHaveLength(1);
  });

  it("⛔ MD-A10, MD-A16 — un membre DÉSACTIVÉ entre-temps : la fin `DISABLED` de K-22 reste, aucune ligne `staff.logout`", async () => {
    const p = await posteActive();
    const employe = await membreActif(ctx, p.pro, p.jar, "Karima");
    await connecterLeCompte(p.pro, employe.jar);
    const jetonEmploye = employe.jar.session()!;
    expect((await appeler(ctx, p.pro.token, p.jar, "post", `/api/v1/pro/staff/members/${employe.id}/disable`)).status, "K-22").toBe(200);
    expect((await sessionParJeton(ctx.prisma, jetonEmploye)).end_reason).toBe("DISABLED");
    expect((await appeler(ctx, undefined, employe.jar, "post", DECONNEXION)).status).toBe(200);
    expect((await sessionParJeton(ctx.prisma, jetonEmploye)).end_reason, "la raison de K-22 n'est pas écrasée").toBe("DISABLED");
    expect(await lignesAudit(ctx.prisma, "staff.logout")).toEqual([]);
  });
});

describe("⛔ S-394 — un ÉCHEC FORCÉ : la déconnexion échoue (500), et le navigateur sort QUAND MÊME", () => {
  it("⛔ MD-A4 — la base REFUSE la fin de la session : 500 ; les DEUX cookies effacés ; le jeton de rafraîchissement révoqué quand même ; la session reste ouverte, aucune ligne", async () => {
    const p = await posteActive();
    await ctx.prisma.$executeRawUnsafe(
      "CREATE OR REPLACE FUNCTION d369_echec_fin() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'échec forcé de la fin (test rang 71)'; END; $$"
    );
    await ctx.prisma.$executeRawUnsafe(
      "CREATE TRIGGER d369_echec_fin BEFORE UPDATE ON pro_staff_sessions FOR EACH ROW WHEN (NEW.end_reason = 'LOGOUT') EXECUTE FUNCTION d369_echec_fin()"
    );
    const res = await appeler(ctx, undefined, p.jar.copie(), "post", DECONNEXION);
    expect(res.status, "la déconnexion dit qu'elle a échoué").toBe(500);
    exigeEffacement(res, "zwadj_ss", "/api/v1", "strict");
    exigeEffacement(res, "zwadj_rt", "/api/v1/auth", "lax");
    expect(await jetonRevoque(p.jar), "le jeton est révoqué malgré l'échec de la fin").toBe(true);
    expect((await sessionParJeton(ctx.prisma, p.jeton)).ended_at).toBeNull();
    expect(await lignesAudit(ctx.prisma, "staff.logout")).toEqual([]);
  });

  it("⛔ MD-A7 — le JOURNAL refuse la ligne : la fin est ANNULÉE avec elle (une transaction) ; 500 ; les deux cookies effacés ; le jeton révoqué", async () => {
    const p = await posteActive();
    await ctx.prisma.$executeRawUnsafe(
      "CREATE OR REPLACE FUNCTION d369_echec_journal() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'échec forcé du journal (test rang 71)'; END; $$"
    );
    await ctx.prisma.$executeRawUnsafe(
      "CREATE TRIGGER d369_echec_journal BEFORE INSERT ON audit_logs FOR EACH ROW WHEN (NEW.action = 'staff.logout') EXECUTE FUNCTION d369_echec_journal()"
    );
    const res = await appeler(ctx, undefined, p.jar.copie(), "post", DECONNEXION);
    expect(res.status).toBe(500);
    exigeEffacement(res, "zwadj_ss", "/api/v1", "strict");
    exigeEffacement(res, "zwadj_rt", "/api/v1/auth", "lax");
    expect(await jetonRevoque(p.jar)).toBe(true);
    expect((await sessionParJeton(ctx.prisma, p.jeton)).ended_at, "une fin sans trace n'existe pas : elle est annulée").toBeNull();
  });
});

describe("⛔ MD-A11 — deux déconnexions au même instant (deux onglets, le même pot)", () => {
  it("⛔ UNE fin, UNE ligne — entrelacement FORCÉ : la session est verrouillée hors du service, les deux déconnexions l'attendent, puis le verrou tombe", async () => {
    const p = await posteActive();
    let relacher!: () => void;
    const portail = new Promise<void>((resolve) => {
      relacher = resolve;
    });
    let signaler!: () => void;
    const tenu = new Promise<void>((resolve) => {
      signaler = resolve;
    });
    const verrou = ctx.prisma.$transaction(
      async (tx) => {
        await tx.$queryRaw`SELECT id FROM pro_staff_sessions WHERE id = ${p.sessionId}::uuid FOR UPDATE`;
        signaler();
        await portail;
      },
      { timeout: 60_000, maxWait: 10_000 }
    );
    await tenu;
    const a = appeler(ctx, undefined, p.jar.copie(), "post", DECONNEXION);
    const b = appeler(ctx, undefined, p.jar.copie(), "post", DECONNEXION);
    try {
      await waitBlocked(ctx.prisma, 2);
    } finally {
      relacher();
      await verrou;
    }
    const [ra, rb] = await Promise.all([a, b]);
    expect([ra.status, rb.status]).toEqual([200, 200]);
    expect(await lignesAudit(ctx.prisma, "staff.logout"), "deux déconnexions simultanées ne font pas deux lignes").toHaveLength(1);
    expect((await sessionParJeton(ctx.prisma, p.jeton)).end_reason).toBe("LOGOUT");
  });
});

