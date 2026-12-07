import { ForbiddenException, UnauthorizedException, type ExecutionContext } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { describe, expect, it, vi } from "vitest";
import type { AdminAccountReader, AdminAccountRow } from "./admin-access";
import { Roles } from "./auth.decorators";
import type { AuthenticatedUser } from "./auth.types";
import { RolesGuard } from "./roles.guard";

// Sondes décorées avec le VRAI @Roles — Reflector réel, comme en prod.
class NoRolesProbe {
  handler(): void {}
}
class AdminOnlyProbe {
  @Roles("ADMIN")
  handler(): void {}
}
class AdminOrProProbe {
  @Roles("ADMIN", "PRO")
  handler(): void {}
}
@Roles("ADMIN")
class ClassLevelProbe {
  handler(): void {}
}
@Roles("ADMIN")
class MethodOverridesClassProbe {
  @Roles("PRO")
  handler(): void {}
}
class ProOnlyProbe {
  @Roles("PRO")
  handler(): void {}
}

interface FakeRequest {
  user?: AuthenticatedUser;
}

function contextFor(probe: { new (): { handler(): void } }, request: FakeRequest): ExecutionContext {
  return {
    getHandler: () => probe.prototype.handler,
    getClass: () => probe,
    switchToHttp: () => ({ getRequest: () => request })
  } as unknown as ExecutionContext;
}

/** Un lecteur qui rend ce qu'on lui dit et COMPTE ses appels. `satisfies` : le double suit le port. */
function readerReturning(row: AdminAccountRow | null): { reader: AdminAccountReader; read: ReturnType<typeof vi.fn> } {
  const read = vi.fn(async (_userId: string): Promise<AdminAccountRow | null> => row);
  const reader = { read } satisfies AdminAccountReader;
  return { reader, read };
}

const ADMIN_ACTIF: AdminAccountRow = { role: "ADMIN", status: "ACTIVE" };

/** Ce que le garde a décidé, qu'il réponde en SYNCHRONE ou en ASYNCHRONE : une erreur levée est un REFUS rendu en valeur, pour que chaque verdict se lise par une assertion (D304 : jamais par le `TypeError` de `.rejects` sur un booléen). */
type Decision = { admis: boolean } | { refus: unknown };
async function jouer(guard: RolesGuard, context: ExecutionContext): Promise<Decision> {
  try {
    return { admis: (await guard.canActivate(context)) === true };
  } catch (erreur) {
    return { refus: erreur };
  }
}
const refusDe = (d: Decision): unknown => ("refus" in d ? d.refus : undefined);
const corpsDe = (d: Decision): unknown => {
  const r = refusDe(d);
  return r instanceof ForbiddenException || r instanceof UnauthorizedException ? r.getResponse() : undefined;
};
const FORBIDDEN = { code: "FORBIDDEN", message: "auth.errors.forbidden" };
const UNAUTHENTICATED = { code: "UNAUTHENTICATED", message: "auth.errors.unauthenticated" };

describe("RolesGuard (@Roles — RBAC, D6) — sans lecture de la base", () => {
  const client: AuthenticatedUser = { userId: "u1", role: "CLIENT" };
  const pro: AuthenticatedUser = { userId: "u2", role: "PRO" };

  it("sans métadonnée @Roles : passe, et NE LIT RIEN (cas nominal d'une route juste authentifiée, ex. /auth/me ; MD-10)", async () => {
    const { reader, read } = readerReturning(ADMIN_ACTIF);
    const guard = new RolesGuard(new Reflector(), reader, false);
    expect(await jouer(guard, contextFor(NoRolesProbe, { user: { ...client } }))).toEqual({ admis: true });
    expect(read).toHaveBeenCalledTimes(0);
  });

  it("route @Roles('PRO') : un PRO passe SANS lecture ; un CLIENT est refusé SANS lecture (MD-10)", async () => {
    const { reader, read } = readerReturning(ADMIN_ACTIF);
    const guard = new RolesGuard(new Reflector(), reader, false);
    expect(await jouer(guard, contextFor(ProOnlyProbe, { user: { ...pro } }))).toEqual({ admis: true });
    expect(corpsDe(await jouer(guard, contextFor(ProOnlyProbe, { user: { ...client } })))).toEqual(FORBIDDEN);
    expect(read).toHaveBeenCalledTimes(0);
  });

  it("rôle du JETON insuffisant sur une route ADMIN : 403 FORBIDDEN avec la clé i18n, et AUCUNE lecture (MD-9 : un client qui martèle ne coûte rien)", async () => {
    const { reader, read } = readerReturning(ADMIN_ACTIF);
    const guard = new RolesGuard(new Reflector(), reader, false);
    const decision = await jouer(guard, contextFor(AdminOnlyProbe, { user: { ...client } }));
    expect(refusDe(decision)).toBeInstanceOf(ForbiddenException);
    expect(corpsDe(decision)).toEqual(FORBIDDEN);
    expect(read).toHaveBeenCalledTimes(0);
  });

  it("liste de rôles : chacun des rôles listés passe (l'ADMIN après sa lecture), les autres non", async () => {
    const guard = new RolesGuard(new Reflector(), readerReturning(ADMIN_ACTIF).reader, false);
    expect(await jouer(guard, contextFor(AdminOrProProbe, { user: { ...pro } }))).toEqual({ admis: true });
    expect(await jouer(guard, contextFor(AdminOrProProbe, { user: { userId: "u3", role: "ADMIN" } }))).toEqual({ admis: true });
    expect(corpsDe(await jouer(guard, contextFor(AdminOrProProbe, { user: { ...client } })))).toEqual(FORBIDDEN);
  });

  it("@Roles au niveau CLASSE s'applique à toutes les méthodes", async () => {
    const guard = new RolesGuard(new Reflector(), readerReturning(ADMIN_ACTIF).reader, false);
    expect(corpsDe(await jouer(guard, contextFor(ClassLevelProbe, { user: { ...pro } })))).toEqual(FORBIDDEN);
    expect(await jouer(guard, contextFor(ClassLevelProbe, { user: { userId: "u3", role: "ADMIN" } }))).toEqual({ admis: true });
  });

  it("@Roles de MÉTHODE remplace celui de la classe (sémantique getAllAndOverride, verrouillée ici) : un ADMIN est refusé sur la méthode @Roles('PRO'), SANS lecture ; une liste ADMIN-ou-PRO refuse un CLIENT SANS lecture", async () => {
    const { reader, read } = readerReturning(ADMIN_ACTIF);
    const guard = new RolesGuard(new Reflector(), reader, false);
    expect(await jouer(guard, contextFor(MethodOverridesClassProbe, { user: { ...pro } }))).toEqual({ admis: true });
    expect(corpsDe(await jouer(guard, contextFor(MethodOverridesClassProbe, { user: { userId: "u3", role: "ADMIN" } })))).toEqual(FORBIDDEN);
    expect(corpsDe(await jouer(guard, contextFor(AdminOrProProbe, { user: { ...client } })))).toEqual(FORBIDDEN);
    expect(read).toHaveBeenCalledTimes(0);
  });

  it("pas d'identité sur une route @Roles : 401 UNAUTHENTICATED, pas 403 (défense en profondeur), et AUCUNE lecture", async () => {
    const { reader, read } = readerReturning(ADMIN_ACTIF);
    const guard = new RolesGuard(new Reflector(), reader, false);
    const decision = await jouer(guard, contextFor(AdminOnlyProbe, {}));
    expect(refusDe(decision)).toBeInstanceOf(UnauthorizedException);
    expect(corpsDe(decision)).toEqual(UNAUTHENTICATED);
    expect(read).toHaveBeenCalledTimes(0);
  });
});

describe("RolesGuard — la relecture du compte sur une route qui exige ADMIN (D370, e3-c, D-9)", () => {
  const adminJeton: AuthenticatedUser = { userId: "u3", role: "ADMIN" };

  it("un ADMIN actif : passe, avec UNE seule lecture, de SON identifiant", async () => {
    const { reader, read } = readerReturning(ADMIN_ACTIF);
    const guard = new RolesGuard(new Reflector(), reader, false);
    expect(await jouer(guard, contextFor(AdminOnlyProbe, { user: { ...adminJeton } }))).toEqual({ admis: true });
    expect(read).toHaveBeenCalledTimes(1);
    expect(read).toHaveBeenCalledWith("u3");
  });

  it("la lecture vaut au niveau de la classe comme du handler ; un handler @Roles('PRO') qui surcharge la classe n'en fait pas une route ADMIN", async () => {
    const a = readerReturning(ADMIN_ACTIF);
    expect(await jouer(new RolesGuard(new Reflector(), a.reader, false), contextFor(ClassLevelProbe, { user: { ...adminJeton } }))).toEqual({ admis: true });
    expect(a.read).toHaveBeenCalledTimes(1);

    const b = readerReturning(ADMIN_ACTIF);
    const pro: AuthenticatedUser = { userId: "u2", role: "PRO" };
    expect(await jouer(new RolesGuard(new Reflector(), b.reader, false), contextFor(MethodOverridesClassProbe, { user: { ...pro } }))).toEqual({ admis: true });
    expect(b.read).toHaveBeenCalledTimes(0);
  });

  it.each([
    ["rétrogradé CLIENT (MD-1)", { role: "CLIENT", status: "ACTIVE" }],
    ["rétrogradé PRO (MD-1)", { role: "PRO", status: "ACTIVE" }],
    ["suspendu (MD-2)", { role: "ADMIN", status: "SUSPENDED" }],
    ["anonymisé (MD-3)", { role: "ADMIN", status: "ANONYMIZED" }],
    ["compte absent (MD-4)", null]
  ] as const)("%s : 403 FORBIDDEN, le MÊME corps que le refus de rôle d'aujourd'hui", async (_titre, row) => {
    const { reader } = readerReturning(row as AdminAccountRow | null);
    const guard = new RolesGuard(new Reflector(), reader, false);
    const decision = await jouer(guard, contextFor(AdminOnlyProbe, { user: { ...adminJeton } }));
    expect(refusDe(decision)).toBeInstanceOf(ForbiddenException);
    expect(corpsDe(decision)).toEqual(FORBIDDEN);
  });

  it("un refus ne laisse PAS le rôle lu sur la requête : le rôle du jeton y reste, rien n'est muté sur un refus", async () => {
    const { reader } = readerReturning({ role: "CLIENT", status: "ACTIVE" });
    const guard = new RolesGuard(new Reflector(), reader, false);
    const request: FakeRequest = { user: { ...adminJeton } };
    expect(corpsDe(await jouer(guard, contextFor(AdminOnlyProbe, request)))).toEqual(FORBIDDEN);
    expect(request.user?.role).toBe("ADMIN");
  });

  it("la base en panne (MD-6) : l'exception REMONTE telle quelle — la requête n'est jamais admise sur une panne", async () => {
    const read = vi.fn(async (_id: string): Promise<AdminAccountRow | null> => {
      throw new Error("connexion à la base perdue (test)");
    });
    const guard = new RolesGuard(new Reflector(), { read } satisfies AdminAccountReader, false);
    const decision = await jouer(guard, contextFor(AdminOnlyProbe, { user: { ...adminJeton } }));
    expect(decision).not.toEqual({ admis: true });
    expect((refusDe(decision) as Error | undefined)?.message).toBe("connexion à la base perdue (test)");
    expect(read).toHaveBeenCalledTimes(1);
  });

  it("deux rôles dont ADMIN (MD-8, MD-14) : un ADMIN rétrogradé PRO passe COMME PRO — la requête porte le rôle LU ; rétrogradé CLIENT : refusé", async () => {
    const lu = readerReturning({ role: "PRO", status: "ACTIVE" });
    const request: FakeRequest = { user: { ...adminJeton } };
    expect(await jouer(new RolesGuard(new Reflector(), lu.reader, false), contextFor(AdminOrProProbe, request))).toEqual({ admis: true });
    expect(request.user?.role).toBe("PRO");
    expect(lu.read).toHaveBeenCalledTimes(1);

    const client = readerReturning({ role: "CLIENT", status: "ACTIVE" });
    const decision = await jouer(new RolesGuard(new Reflector(), client.reader, false), contextFor(AdminOrProProbe, { user: { ...adminJeton } }));
    expect(corpsDe(decision)).toEqual(FORBIDDEN);
  });

  it("un PRO sur une route ADMIN-ou-PRO : la route exige ADMIN au sens de la règle, donc UNE lecture ; admis comme PRO", async () => {
    const { reader, read } = readerReturning({ role: "PRO", status: "ACTIVE" });
    const request: FakeRequest = { user: { userId: "u2", role: "PRO" } };
    expect(await jouer(new RolesGuard(new Reflector(), reader, false), contextFor(AdminOrProProbe, request))).toEqual({ admis: true });
    expect(read).toHaveBeenCalledTimes(1);
    expect(request.user?.role).toBe("PRO");
  });

  it("aucune mémoire entre deux appels (MD-12) : le second appel relit, et voit le changement", async () => {
    let row: AdminAccountRow | null = ADMIN_ACTIF;
    const read = vi.fn(async (_id: string): Promise<AdminAccountRow | null> => row);
    const guard = new RolesGuard(new Reflector(), { read } satisfies AdminAccountReader, false);
    expect(await jouer(guard, contextFor(AdminOnlyProbe, { user: { ...adminJeton } }))).toEqual({ admis: true });
    row = { role: "ADMIN", status: "SUSPENDED" };
    expect(corpsDe(await jouer(guard, contextFor(AdminOnlyProbe, { user: { ...adminJeton } })))).toEqual(FORBIDDEN);
    expect(read).toHaveBeenCalledTimes(2);
  });
});
