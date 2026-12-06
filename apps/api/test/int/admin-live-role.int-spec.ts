/**
 * RANG 72 (D370), e3-c (D-9) — SUR LES ROUTES ADMIN, LE RÔLE ET LE STATUT DU COMPTE SONT RELUS EN BASE À CHAQUE APPEL.
 *
 * Avant ce lot, un administrateur rétrogradé, suspendu ou anonymisé GARDAIT ses droits jusqu'à l'expiration de son jeton d'accès (quinze minutes) :
 * le rôle était une claim, que `RolesGuard` croyait sans relire la base. Ici le jeton reste VALABLE (même signature, même expiration), seule la ligne
 * `users` change — et c'est elle qui décide.
 *
 * ⚠ LES ROUTES SONT DÉRIVÉES DU ROUTEUR, JAMAIS RECOPIÉES (LA-11, D119) : `collectRoutes` lit `@Roles` là où le garde le lit lui-même. Le plancher « au moins
 * huit routes ADMIN » est ce qui rend « 0 route parcourue » impossible à lire comme « tout est refusé ».
 * ⚠ FORME DES ROUGES (LA-10) : chaque cas commence par un appel de CONTRÔLE avec le MÊME jeton, qui PASSE ; puis la ligne change ; puis le MÊME jeton est refusé.
 * Le 403 n'est alors dû qu'au changement de la ligne — ni à un jeton expiré, ni à une route absente (mesure confondue, D209 n° 1).
 * ⚠ Les routes d'écriture : « ni 401 ni 403 » avant (le garde a laissé passer ; la validation ou le 404 métier viennent APRÈS les gardes, LA-12), « exactement 403 » après.
 * L'approbation d'une suppression de compte (irréversible) vise un identifiant INEXISTANT : elle n'approuve rien (LA-13).
 */
import { Controller, Get } from "@nestjs/common";
import { MetadataScanner, Reflector } from "@nestjs/core";
import { ModulesContainer } from "@nestjs/core/injector/modules-container";
import request from "supertest";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { CurrentUser, IS_PUBLIC_KEY, ROLES_KEY, Roles } from "../../src/auth/auth.decorators";
import type { AuthenticatedUser } from "../../src/auth/auth.types";
import { createTestApp, loginAs, registerUser, truncateAll, verifyLastRegistered, type TestContext } from "./helpers";

// ── Les sondes montées DANS l'app de test (jamais dans le produit) ─────────────────────────────────────────────────────────────────────────────
const probe = { handlerRuns: 0, gate: Promise.resolve() as Promise<void>, release: (): void => {}, entered: Promise.resolve() as Promise<void>, signalEntered: (): void => {} };

function armGate(): void {
  probe.gate = new Promise<void>((resolve) => {
    probe.release = resolve;
  });
  probe.entered = new Promise<void>((resolve) => {
    probe.signalEntered = resolve;
  });
}

@Controller("test-admin-live")
class AdminLiveProbeController {
  /** MD-5 : le garde a LU avant ; le handler attend un signal que le test ne donne qu'APRÈS avoir rétrogradé la ligne. */
  @Roles("ADMIN")
  @Get("waits")
  async waits(): Promise<{ ok: true }> {
    probe.handlerRuns += 1;
    probe.signalEntered();
    await probe.gate;
    return { ok: true };
  }

  @Roles("ADMIN")
  @Get("admin-only")
  adminOnly(): { ok: true } {
    probe.handlerRuns += 1;
    return { ok: true };
  }

  /** MD-8 : deux rôles dont ADMIN. Rend le rôle que le handler voit. */
  @Roles("ADMIN", "PRO")
  @Get("admin-or-pro")
  adminOrPro(@CurrentUser() user: AuthenticatedUser | undefined): { role: string | undefined } {
    probe.handlerRuns += 1;
    return { role: user?.role };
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

// ── La dérivation des routes (le même principe que `rbac-all-routes.int-spec.ts`) ──────────────────────────────────────────────────────────────
interface RouteEntry {
  method: "get" | "post" | "patch" | "put" | "delete";
  path: string;
  roles: string[];
  isPublic: boolean;
}

function collectRoutes(app: TestContext["app"]): RouteEntry[] {
  const reflector = app.get(Reflector);
  const scanner = new MetadataScanner();
  const out: RouteEntry[] = [];
  for (const module of app.get(ModulesContainer).values()) {
    for (const wrapper of module.controllers.values()) {
      const instance = wrapper.instance as object | undefined;
      const metatype = wrapper.metatype as (new (...args: never[]) => unknown) | undefined;
      if (!instance || !metatype) continue;
      const basePath: string = Reflect.getMetadata("path", metatype) ?? "";
      const prototype = Object.getPrototypeOf(instance) as object;
      for (const name of scanner.getAllMethodNames(prototype)) {
        const handler = (prototype as Record<string, unknown>)[name] as ((...a: never[]) => unknown) | undefined;
        if (typeof handler !== "function") continue;
        const subPath: string | undefined = Reflect.getMetadata("path", handler);
        const methodIndex: number | undefined = Reflect.getMetadata("method", handler);
        if (subPath === undefined || methodIndex === undefined) continue;
        const roles = reflector.getAllAndOverride<string[] | undefined>(ROLES_KEY, [handler, metatype]) ?? [];
        const isPublic = reflector.getAllAndOverride<boolean | undefined>(IS_PUBLIC_KEY, [handler, metatype]) === true;
        const method = (["get", "post", "put", "delete", "patch"] as const)[methodIndex];
        if (!method) continue;
        const path = ["/api/v1", basePath, subPath].map((s) => s.replace(/^\/+|\/+$/g, "")).filter(Boolean).join("/");
        out.push({ method, path: `/${path}`, roles, isPublic });
      }
    }
  }
  return out;
}

const withIds = (path: string): string => path.replace(/:[A-Za-z]+/g, "00000000-0000-7000-8000-00000000000a");

/** Les routes de PRODUCTION qui exigent ADMIN : celles de la sonde sont écartées (elles sont sous `/test-admin-live`). */
const routesAdmin = (app: TestContext["app"]): RouteEntry[] => collectRoutes(app).filter((r) => r.roles.includes("ADMIN") && !r.path.startsWith("/api/v1/test-admin-live"));

// ── Les comptes ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const ADMIN = { role: "CLIENT", email: "admin-live@example.dz", password: "Motdepasse1", firstName: "Adm", lastName: "Live" };
const CLIENT = { role: "CLIENT", email: "client-live@example.dz", password: "Motdepasse1", firstName: "Aya", lastName: "B" };
const PRO = { role: "PRO", email: "pro-live@example.dz", password: "Motdepasse1", businessName: "Salles Live", phone: "+213550000019" };

let ctx: TestContext;

beforeAll(async () => {
  ctx = await createTestApp({ controllers: [AdminLiveProbeController] });
});
afterAll(async () => {
  await ctx.app.close();
});
beforeEach(async () => {
  await truncateAll(ctx.prisma);
  ctx.emails.length = 0;
  probe.handlerRuns = 0;
  armGate();
});
afterEach(() => {
  probe.release();
  vi.restoreAllMocks();
});

async function creerCompte(compte: typeof ADMIN | typeof CLIENT | typeof PRO, role: "ADMIN" | null): Promise<string> {
  await registerUser(ctx, compte);
  await verifyLastRegistered(ctx);
  if (role) await ctx.prisma.user.update({ where: { email: compte.email }, data: { role } });
  return loginAs(ctx, compte.email, compte.password);
}

const appeler = (r: { method: RouteEntry["method"]; path: string }, token: string) =>
  request(ctx.app.getHttpServer())[r.method](withIds(r.path)).set("Authorization", `Bearer ${token}`);

/** Le lecteur du compte, retrouvé par son NOM de jeton : avant le code il n'existe pas — le test le dit par une assertion, pas par une exception de collecte. */
function lecteurDuCompte(): { read: (userId: string) => Promise<unknown> } | null {
  try {
    return ctx.app.get<{ read: (userId: string) => Promise<unknown> }>("ADMIN_ACCOUNT_READER", { strict: false });
  } catch {
    return null;
  }
}

/** Ce qu'un refus de rôle d'AUJOURD'HUI dit, tel que le rend un CLIENT : le statut et le `message` (code + clé i18n), la référence à l'octet (LA-4). ⚠ Le corps complet porte aussi `path` et `timestamp`, qui varient par appel : ils ne font pas partie du contrat du refus. */
const contratDuRefus = (res: { status: number; body: { statusCode?: unknown; message?: unknown } }): string => JSON.stringify({ status: res.status, statusCode: res.body.statusCode, message: res.body.message });

async function corpsDuRefusDeRole(token: string): Promise<string> {
  const res = await request(ctx.app.getHttpServer()).get("/api/v1/test-admin-live/admin-only").set("Authorization", `Bearer ${token}`);
  expect(res.status).toBe(403);
  return contratDuRefus(res);
}

describe("D370 — garde-fous (le test ne prouve pas que tout est fermé parce que la liste est vide)", () => {
  it("la dérivation trouve au moins huit routes ADMIN de production, aucune publique", async () => {
    const admin = routesAdmin(ctx.app);
    expect(admin.length).toBeGreaterThanOrEqual(8);
    expect(admin.filter((r) => r.isPublic)).toEqual([]);
  });

  it("un ADMIN ACTIF passe sur CHAQUE route ADMIN (ni 401 ni 403) : la relecture ne ferme pas ce qui doit rester ouvert", async () => {
    const token = await creerCompte(ADMIN, "ADMIN");
    const fermees: string[] = [];
    for (const r of routesAdmin(ctx.app)) {
      const res = await appeler(r, token);
      if (res.status === 401 || res.status === 403) fermees.push(`${r.method.toUpperCase()} ${r.path} → ${res.status}`);
    }
    expect(fermees, `routes ADMIN fermées à un ADMIN actif :\n${fermees.join("\n")}`).toEqual([]);
  });
});

describe("D370 — MD-1 à MD-4, MD-12, MD-13 : le jeton reste valable, la ligne change, le MÊME jeton est refusé sur chaque route ADMIN", () => {
  const variantes: Array<{ titre: string; muter: () => Promise<void> }> = [
    { titre: "MD-1 rétrogradé CLIENT", muter: () => ctx.prisma.user.update({ where: { email: ADMIN.email }, data: { role: "CLIENT" } }).then(() => undefined) },
    { titre: "MD-1 rétrogradé PRO", muter: () => ctx.prisma.user.update({ where: { email: ADMIN.email }, data: { role: "PRO" } }).then(() => undefined) },
    { titre: "MD-2 suspendu", muter: () => ctx.prisma.user.update({ where: { email: ADMIN.email }, data: { status: "SUSPENDED" } }).then(() => undefined) },
    { titre: "MD-3 anonymisé", muter: () => ctx.prisma.user.update({ where: { email: ADMIN.email }, data: { status: "ANONYMIZED" } }).then(() => undefined) },
    {
      titre: "MD-4 / MD-13 ligne supprimée",
      muter: async () => {
        const u = await ctx.prisma.user.findUniqueOrThrow({ where: { email: ADMIN.email }, select: { id: true } });
        // Les jetons de session et de vérification tombent en CASCADE avec la ligne : la suppression est la vraie, pas un contournement.
        await ctx.prisma.$executeRaw`DELETE FROM users WHERE id = ${u.id}::uuid`;
      }
    }
  ];

  for (const v of variantes) {
    it(`${v.titre} : contrôle (le jeton passe) → la ligne change → 403 sur les huit routes, au corps IDENTIQUE à un refus de rôle`, async () => {
      const adminToken = await creerCompte(ADMIN, "ADMIN");
      const clientToken = await (async () => {
        await registerUser(ctx, CLIENT);
        await verifyLastRegistered(ctx);
        return loginAs(ctx, CLIENT.email, CLIENT.password);
      })();
      const referenceDuRefus = await corpsDuRefusDeRole(clientToken);
      const routes = routesAdmin(ctx.app);
      expect(routes.length).toBeGreaterThanOrEqual(8);

      // 1. CONTRÔLE : le MÊME jeton passe partout avant la mutation.
      const fermeesAvant: string[] = [];
      for (const r of routes) {
        const res = await appeler(r, adminToken);
        if (res.status === 401 || res.status === 403) fermeesAvant.push(`${r.method.toUpperCase()} ${r.path} → ${res.status}`);
      }
      expect(fermeesAvant, `le contrôle d'avant la mutation est déjà fermé : le test ne mesurerait rien\n${fermeesAvant.join("\n")}`).toEqual([]);

      // 2. LA LIGNE CHANGE, le jeton non.
      await v.muter();

      // 3. LE MÊME JETON est refusé, exactement 403, au corps du refus de rôle.
      const pasRefusees: string[] = [];
      const corpsDifferents: string[] = [];
      for (const r of routes) {
        const res = await appeler(r, adminToken);
        if (res.status !== 403) pasRefusees.push(`${r.method.toUpperCase()} ${r.path} → ${res.status}`);
        else if (contratDuRefus(res) !== referenceDuRefus) corpsDifferents.push(`${r.method.toUpperCase()} ${r.path} → ${contratDuRefus(res)}`);
      }
      expect(pasRefusees, `routes ADMIN encore ouvertes au jeton d'un compte « ${v.titre} » :\n${pasRefusees.join("\n")}`).toEqual([]);
      expect(corpsDifferents, `refus au corps différent d'un refus de rôle :\n${corpsDifferents.join("\n")}`).toEqual([]);
    });
  }

  it("MD-12 : aucune mémoire — le MÊME jeton, deux appels successifs, la ligne change ENTRE les deux : le second est refusé", async () => {
    const token = await creerCompte(ADMIN, "ADMIN");
    const route = { method: "get" as const, path: "/api/v1/test-admin-live/admin-only" };
    expect((await appeler(route, token)).status).toBe(200);
    await ctx.prisma.user.update({ where: { email: ADMIN.email }, data: { status: "SUSPENDED" } });
    expect((await appeler(route, token)).status).toBe(403);
    await ctx.prisma.user.update({ where: { email: ADMIN.email }, data: { status: "ACTIVE" } });
    expect((await appeler(route, token)).status).toBe(200);
  });
});

describe("D370 — MD-5 : rétrogradé PENDANT une action en cours (LIMITE ÉCRITE : l'action en cours se termine ; le geste SUIVANT est refusé)", () => {
  it("le garde lit avant ; la ligne est rétrogradée pendant que le handler attend ; l'action se termine en 200 ; l'appel suivant, même jeton, est 403", async () => {
    const token = await creerCompte(ADMIN, "ADMIN");
    const enCours = request(ctx.app.getHttpServer()).get("/api/v1/test-admin-live/waits").set("Authorization", `Bearer ${token}`).then((r) => r);
    await probe.entered; // le garde est PASSÉ : le handler est entré
    await ctx.prisma.user.update({ where: { email: ADMIN.email }, data: { role: "CLIENT" } });
    probe.release();
    const fin = await enCours;
    expect(fin.status).toBe(200);
    expect(probe.handlerRuns).toBe(1);
    const suivant = await request(ctx.app.getHttpServer()).get("/api/v1/test-admin-live/admin-only").set("Authorization", `Bearer ${token}`);
    expect(suivant.status).toBe(403);
    expect(probe.handlerRuns).toBe(1);
  });
});

describe("D370 — MD-6 : la base en panne REFUSE, elle n'admet jamais", () => {
  it("le lecteur lève : la réponse n'est pas un 2xx, et le handler n'est JAMAIS appelé", async () => {
    const token = await creerCompte(ADMIN, "ADMIN");
    const lecteur = lecteurDuCompte();
    expect(lecteur, "le lecteur du compte (jeton ADMIN_ACCOUNT_READER) n'existe pas").not.toBeNull();
    if (!lecteur) return;
    vi.spyOn(lecteur, "read").mockRejectedValue(new Error("connexion à la base perdue (test)"));
    const res = await request(ctx.app.getHttpServer()).get("/api/v1/test-admin-live/admin-only").set("Authorization", `Bearer ${token}`);
    expect(res.status).toBeGreaterThanOrEqual(400);
    expect(res.status).not.toBe(200);
    expect(probe.handlerRuns).toBe(0);
    // Et la panne levée, la route redevient ouverte à un ADMIN actif : le refus venait de la panne, pas d'un état collé.
    vi.restoreAllMocks();
    expect((await request(ctx.app.getHttpServer()).get("/api/v1/test-admin-live/admin-only").set("Authorization", `Bearer ${token}`)).status).toBe(200);
  });
});

describe("D370 — MD-7 : le premier admin — la base ne REHAUSSE jamais un droit que le jeton refuse", () => {
  it("un jeton émis AVANT la promotion (rôle CLIENT) reste refusé après elle ; un jeton émis APRÈS passe", async () => {
    const ancien = await creerCompte(ADMIN, null);
    const route = { method: "get" as const, path: "/api/v1/test-admin-live/admin-only" };
    expect((await appeler(route, ancien)).status).toBe(403);
    await ctx.prisma.user.update({ where: { email: ADMIN.email }, data: { role: "ADMIN" } });
    expect((await appeler(route, ancien)).status).toBe(403);
    const neuf = await loginAs(ctx, ADMIN.email, ADMIN.password);
    expect((await appeler(route, neuf)).status).toBe(200);
  });
});

describe("D370 — MD-8, MD-14 : deux rôles dont ADMIN — le handler voit le rôle LU, jamais celui du jeton", () => {
  it("un ADMIN actif : le handler voit ADMIN ; rétrogradé PRO : il passe COMME PRO (le handler voit PRO) ; rétrogradé CLIENT : 403", async () => {
    const token = await creerCompte(ADMIN, "ADMIN");
    const route = { method: "get" as const, path: "/api/v1/test-admin-live/admin-or-pro" };
    const actif = await appeler(route, token);
    expect(actif.status).toBe(200);
    expect(actif.body).toEqual({ role: "ADMIN" });
    await ctx.prisma.user.update({ where: { email: ADMIN.email }, data: { role: "PRO" } });
    const pro = await appeler(route, token);
    expect(pro.status).toBe(200);
    expect(pro.body).toEqual({ role: "PRO" });
    await ctx.prisma.user.update({ where: { email: ADMIN.email }, data: { role: "CLIENT" } });
    expect((await appeler(route, token)).status).toBe(403);
  });
});

describe("D370 — MD-9, MD-10 : une seule lecture par appel ADMIN, aucune autre part", () => {
  it("un appel ADMIN actif lit EXACTEMENT une fois ; un CLIENT sur une route ADMIN, un PRO sur une route PRO et une route sans @Roles ne lisent RIEN", async () => {
    const adminToken = await creerCompte(ADMIN, "ADMIN");
    await registerUser(ctx, CLIENT);
    await verifyLastRegistered(ctx);
    const clientToken = await loginAs(ctx, CLIENT.email, CLIENT.password);
    const proToken = await creerCompte(PRO, null);

    const lecteur = lecteurDuCompte();
    expect(lecteur, "le lecteur du compte (jeton ADMIN_ACCOUNT_READER) n'existe pas").not.toBeNull();
    if (!lecteur) return;
    const read = vi.spyOn(lecteur, "read");

    expect((await appeler({ method: "get", path: "/api/v1/test-admin-live/admin-only" }, adminToken)).status).toBe(200);
    expect(read).toHaveBeenCalledTimes(1);

    read.mockClear();
    expect((await appeler({ method: "get", path: "/api/v1/test-admin-live/admin-only" }, clientToken)).status).toBe(403);
    expect((await appeler({ method: "get", path: "/api/v1/test-admin-live/admin-only" }, proToken)).status).toBe(403);
    expect((await appeler({ method: "get", path: "/api/v1/test-admin-live/pro-only" }, proToken)).status).toBe(200);
    expect((await appeler({ method: "get", path: "/api/v1/test-admin-live/any" }, clientToken)).status).toBe(200);
    expect((await appeler({ method: "get", path: "/api/v1/test-admin-live/any" }, adminToken)).status).toBe(200);
    expect(read).toHaveBeenCalledTimes(0);
  });

  it("une route ADMIN de PRODUCTION, appelée par un ADMIN actif, lit aussi UNE fois (la lecture n'est pas propre à la sonde)", async () => {
    const token = await creerCompte(ADMIN, "ADMIN");
    const lecteur = lecteurDuCompte();
    expect(lecteur, "le lecteur du compte (jeton ADMIN_ACCOUNT_READER) n'existe pas").not.toBeNull();
    if (!lecteur) return;
    const read = vi.spyOn(lecteur, "read");
    const res = await request(ctx.app.getHttpServer()).get("/api/v1/admin/venues/pending-publication").set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(read).toHaveBeenCalledTimes(1);
  });
});
