// Tests du client API auth (logique pure, fetch injecté). Le point critique :
// le SINGLE-FLIGHT du refresh — l'API traite un refresh concurrent du même
// token comme une réutilisation (D10), le front DOIT donc sérialiser.
import { describe, expect, it, vi } from "vitest";
import type { LoginOutcome } from "@zwadj/types";
import { ApiError, MfaRequiredError, NetworkError, createAuthClient, requireSession, type AuthClient } from "./auth-client";

const BASE = "http://api.test";

type Route = (init: RequestInit | undefined, url: string) => { status: number; body: unknown } | Promise<{ status: number; body: unknown }>;

function makeFetch(routes: Record<string, Route>) {
  const calls: { url: string; init?: RequestInit }[] = [];
  const impl = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    calls.push({ url, init });
    const path = url.replace(`${BASE}/api/v1`, "");
    const route = routes[`${init?.method ?? "GET"} ${path}`];
    if (!route) throw new Error(`Route non simulée : ${init?.method ?? "GET"} ${path}`);
    const { status, body } = await route(init, url);
    return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
  });
  return { impl: impl as unknown as typeof fetch, calls };
}

// A10 : les 4 champs D42 (phone, hasPassword, hasGoogle, proProfile.phone2)
// font partie du contrat AuthUserDTO — ce mock manuel doit les porter.
const USER = { id: "u1", email: "aya@example.dz", role: "CLIENT", locale: "fr", emailVerified: false, firstName: "Aya", lastName: null, phone: null, hasPassword: true, hasGoogle: false, proProfile: null };
const businessError = (code: string, key: string) => ({ statusCode: 401, message: { code, message: key }, path: "/x", timestamp: "t" });

describe("createAuthClient — enveloppe d'erreur", () => {
  it("erreur métier : ApiError { status, code, messageKey }", async () => {
    const { impl } = makeFetch({
      "POST /auth/login": () => ({ status: 401, body: businessError("INVALID_CREDENTIALS", "auth.errors.invalidCredentials") })
    });
    const client = createAuthClient(BASE, impl);

    const err = await client.login({ email: "a@b.dz", password: "x" }).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect((err as ApiError).status).toBe(401);
    expect((err as ApiError).code).toBe("INVALID_CREDENTIALS");
    expect((err as ApiError).messageKey).toBe("auth.errors.invalidCredentials");
  });

  it("erreur de validation : issues [{path, message}] exposées", async () => {
    const { impl } = makeFetch({
      "POST /auth/register": () => ({
        status: 400,
        body: { statusCode: 400, message: { issues: [{ path: "email", message: "auth.validation.emailInvalid" }] } }
      })
    });
    const client = createAuthClient(BASE, impl);

    const err = (await client.register({ role: "CLIENT", email: "x", password: "y", locale: "fr" } as never).catch((e: unknown) => e)) as ApiError;
    expect(err.issues).toEqual([{ path: "email", message: "auth.validation.emailInvalid" }]);
  });

  it("429 sans code : normalisé en RATE_LIMITED ; API injoignable : NetworkError", async () => {
    const { impl } = makeFetch({ "POST /auth/login": () => ({ status: 429, body: { statusCode: 429, message: "Too many" } }) });
    const client = createAuthClient(BASE, impl);
    const err = (await client.login({ email: "a@b.dz", password: "x" }).catch((e: unknown) => e)) as ApiError;
    expect(err.code).toBe("RATE_LIMITED");

    const offline = createAuthClient(BASE, vi.fn().mockRejectedValue(new TypeError("fetch failed")) as unknown as typeof fetch);
    await expect(offline.login({ email: "a@b.dz", password: "x" })).rejects.toBeInstanceOf(NetworkError);
  });
});

describe("createAuthClient — session & refresh", () => {
  it("googleAuth (Lot 9) : POST du body { idToken, locale } tel quel, token stocké comme login()", async () => {
    const { impl, calls } = makeFetch({
      "POST /auth/google": () => ({ status: 200, body: { accessToken: "jwt-g", user: USER } }),
      "GET /auth/me": () => ({ status: 200, body: USER })
    });
    const client = createAuthClient(BASE, impl);

    await client.googleAuth({ idToken: "gis-id-token", locale: "ar" });
    // Le body porte la locale COURANTE du front (arbitrage Lot 8 — le défaut
    // `fr` côté API n'est qu'un filet) et l'ID token intact.
    expect(JSON.parse(String(calls[0]?.init?.body))).toEqual({ idToken: "gis-id-token", locale: "ar" });
    expect(client.getAccessToken()).toBe("jwt-g");

    await client.me();
    const me = calls.find((c) => c.url.endsWith("/auth/me"));
    expect((me?.init?.headers as Record<string, string>).Authorization).toBe("Bearer jwt-g");
  });

  it("login stocke l'access token en mémoire ; /me part avec le Bearer et credentials include", async () => {
    const { impl, calls } = makeFetch({
      "POST /auth/login": () => ({ status: 200, body: { accessToken: "jwt-1", user: USER } }),
      "GET /auth/me": () => ({ status: 200, body: USER })
    });
    const client = createAuthClient(BASE, impl);
    await client.login({ email: "aya@example.dz", password: "Motdepasse1" });
    await client.me();

    const meCall = calls.find((c) => c.url.endsWith("/auth/me"))!;
    expect((meCall.init?.headers as Record<string, string>).Authorization).toBe("Bearer jwt-1");
    expect(meCall.init?.credentials).toBe("include");
    expect(client.getAccessToken()).toBe("jwt-1");
  });

  it("401 UNAUTHENTICATED sur /me : UN refresh puis UN rejeu — et pas de boucle si le refresh échoue", async () => {
    let meAttempts = 0;
    const { impl, calls } = makeFetch({
      "GET /auth/me": () => {
        meAttempts += 1;
        return meAttempts === 1
          ? { status: 401, body: businessError("UNAUTHENTICATED", "auth.errors.unauthenticated") }
          : { status: 200, body: USER };
      },
      "POST /auth/refresh": () => ({ status: 200, body: { accessToken: "jwt-2", user: USER } })
    });
    const client = createAuthClient(BASE, impl);
    const me = await client.me();

    expect(me.email).toBe("aya@example.dz");
    expect(meAttempts).toBe(2); // un seul rejeu
    expect(calls.filter((c) => c.url.endsWith("/auth/refresh"))).toHaveLength(1);
    expect(client.getAccessToken()).toBe("jwt-2");

    // Refresh KO → l'erreur d'origine remonte, pas de nouvelle tentative
    const failing = makeFetch({
      "GET /auth/me": () => ({ status: 401, body: businessError("UNAUTHENTICATED", "auth.errors.unauthenticated") }),
      "POST /auth/refresh": () => ({ status: 401, body: businessError("UNAUTHENTICATED", "auth.errors.unauthenticated") })
    });
    const anon = createAuthClient(BASE, failing.impl);
    await expect(anon.me()).rejects.toBeInstanceOf(ApiError);
    expect(failing.calls.filter((c) => c.url.endsWith("/auth/me"))).toHaveLength(1); // pas de rejeu sans nouveau token
  });

  it("⛔ Rang 79 (D377, MFA-5, LA-4, U5-5) — un 401 `MFA_INVALID` sur une route authentifiée n'est NI rafraîchi NI REJOUÉ : UN seul appel part, l'erreur remonte telle quelle (un rejeu compterait une tentative de plus sur le facteur)", async () => {
    let approbations = 0;
    const { impl, calls } = makeFetch({
      "POST /auth/login": () => ({ status: 200, body: { accessToken: "jwt-1", user: USER } }),
      "POST /admin/deletion-requests/x/approve": () => {
        approbations += 1;
        return { status: 401, body: businessError("MFA_INVALID", "auth.errors.mfaInvalid") };
      },
      "POST /auth/refresh": () => ({ status: 200, body: { accessToken: "jwt-2", user: USER } })
    });
    const client = createAuthClient(BASE, impl);
    await client.login({ email: "aya@example.dz", password: "Motdepasse1" });
    const err = (await client.authedRequest("/admin/deletion-requests/x/approve", { method: "POST", body: { mfaCode: "123456" } }).catch((e: unknown) => e)) as ApiError;
    expect(err).toBeInstanceOf(ApiError);
    expect(err.status).toBe(401);
    expect(err.code).toBe("MFA_INVALID");
    expect(approbations).toBe(1);
    expect(calls.filter((c) => c.url.endsWith("/auth/refresh"))).toHaveLength(0);
    expect(client.getAccessToken()).toBe("jwt-1");
  });

  it("SINGLE-FLIGHT : trois requêtes expirées en parallèle = UN SEUL POST /auth/refresh", async () => {
    const meAttemptsByToken: Record<string, number> = {};
    let refreshCount = 0;
    const { impl, calls } = makeFetch({
      "GET /auth/me": (init) => {
        const auth = (init?.headers as Record<string, string>).Authorization ?? "none";
        meAttemptsByToken[auth] = (meAttemptsByToken[auth] ?? 0) + 1;
        return auth === "Bearer jwt-neuf" ? { status: 200, body: USER } : { status: 401, body: businessError("UNAUTHENTICATED", "k") };
      },
      "POST /auth/refresh": async () => {
        refreshCount += 1;
        await new Promise((r) => setTimeout(r, 20)); // laisse les trois 401 arriver AVANT la résolution
        return { status: 200, body: { accessToken: "jwt-neuf", user: USER } };
      }
    });
    const client = createAuthClient(BASE, impl);

    const results = await Promise.all([client.me(), client.me(), client.me()]);
    expect(results).toHaveLength(3);
    expect(refreshCount).toBe(1); // le mutex a fusionné les trois refresh
    expect(calls.filter((c) => c.url.endsWith("/auth/refresh"))).toHaveLength(1);
  });

  // ── D115 — LE TROU QUI A LAISSÉ PASSER LE DOUBLE REFRESH AU DÉMARRAGE ──────
  //
  // Le test ci-dessus prouvait le single-flight du chemin « rejeu après 401 ».
  // Il était vert, et il l'est resté pendant que `bootstrap()` appelait `raw()`
  // en direct, hors mutex. Une porte qui couvre UN des deux chemins d'une même
  // primitive ne couvre pas la primitive.
  //
  // Ce que coûtait le défaut : `StrictMode` monte l'effet de bootstrap deux
  // fois ; l'API voit deux rotations concurrentes du même cookie, tranche en
  // faveur de la réutilisation (D10) et appelle `revokeAllSessions` — toutes
  // les sessions de l'utilisateur, sur tous ses appareils.

  it("D115 — deux bootstrap() concurrents (double montage StrictMode) = UN SEUL POST /auth/refresh", async () => {
    let refreshCount = 0;
    const { impl, calls } = makeFetch({
      "POST /auth/refresh": async () => {
        refreshCount += 1;
        await new Promise((r) => setTimeout(r, 20)); // laisse le second montage arriver AVANT la résolution
        return { status: 200, body: { accessToken: "jwt-boot", user: USER } };
      }
    });
    const client = createAuthClient(BASE, impl);

    const [a, b] = await Promise.all([client.bootstrap(), client.bootstrap()]);

    expect(refreshCount).toBe(1);
    expect(calls.filter((c) => c.url.endsWith("/auth/refresh"))).toHaveLength(1);
    // Les DEUX appelants reçoivent la session : fusionner ne doit pas en servir
    // un et laisser l'autre à `null` — sinon un des deux montages se croit
    // anonyme et affiche l'écran de connexion à un utilisateur connecté.
    expect(a?.email).toBe("aya@example.dz");
    expect(b?.email).toBe("aya@example.dz");
    expect(client.getAccessToken()).toBe("jwt-boot");
  });

  it("D115 — bootstrap() et un rejeu 401 concurrents partagent LE MÊME refresh", async () => {
    // Le cas réel : l'app boote pendant qu'un appel authentifié parti d'un
    // écran déjà monté se prend un 401. Deux chemins, un seul cookie.
    let refreshCount = 0;
    const { impl } = makeFetch({
      "GET /auth/me": (init) => {
        const auth = (init?.headers as Record<string, string>).Authorization ?? "none";
        return auth === "Bearer jwt-neuf" ? { status: 200, body: USER } : { status: 401, body: businessError("UNAUTHENTICATED", "k") };
      },
      "POST /auth/refresh": async () => {
        refreshCount += 1;
        await new Promise((r) => setTimeout(r, 20));
        return { status: 200, body: { accessToken: "jwt-neuf", user: USER } };
      }
    });
    const client = createAuthClient(BASE, impl);

    const [booted, me] = await Promise.all([client.bootstrap(), client.me()]);

    expect(refreshCount).toBe(1);
    expect(booted?.email).toBe("aya@example.dz");
    expect(me.email).toBe("aya@example.dz");
  });

  it("D115 — le mutex se REND : deux bootstrap SÉQUENTIELS refont bien un refresh chacun", async () => {
    // Garde-fou du correctif lui-même. `refreshInFlight` est remis à `null` au
    // règlement ; s'il restait accroché, une session expirée plus tard ne se
    // renouvellerait jamais et l'app se figerait sur un token mort.
    let refreshCount = 0;
    const { impl } = makeFetch({
      "POST /auth/refresh": () => {
        refreshCount += 1;
        return { status: 200, body: { accessToken: `jwt-${refreshCount}`, user: USER } };
      }
    });
    const client = createAuthClient(BASE, impl);

    await client.bootstrap();
    await client.bootstrap();

    expect(refreshCount).toBe(2);
    expect(client.getAccessToken()).toBe("jwt-2");
  });

  it("D115 — un bootstrap qui ÉCHOUE ne colle pas le mutex : le login suivant repart proprement", async () => {
    let refreshCount = 0;
    const { impl } = makeFetch({
      "POST /auth/refresh": () => {
        refreshCount += 1;
        return { status: 401, body: businessError("UNAUTHENTICATED", "k") };
      },
      "POST /auth/login": () => ({ status: 200, body: { accessToken: "jwt-apres-login", user: USER } })
    });
    const client = createAuthClient(BASE, impl);

    await expect(Promise.all([client.bootstrap(), client.bootstrap()])).resolves.toEqual([null, null]);
    expect(refreshCount).toBe(1); // l'échec aussi se fusionne
    expect(client.getAccessToken()).toBeNull();

    await client.login({ email: "aya@example.dz", password: "Motdepasse1" });
    expect(client.getAccessToken()).toBe("jwt-apres-login");
  });

  it("bootstrap : cookie valide → user + token ; sinon null sans lever", async () => {
    const ok = makeFetch({ "POST /auth/refresh": () => ({ status: 200, body: { accessToken: "jwt-boot", user: USER } }) });
    const restored = await createAuthClient(BASE, ok.impl).bootstrap();
    expect(restored?.email).toBe("aya@example.dz");

    const ko = makeFetch({ "POST /auth/refresh": () => ({ status: 401, body: businessError("UNAUTHENTICATED", "k") }) });
    await expect(createAuthClient(BASE, ko.impl).bootstrap()).resolves.toBeNull();
  });

  it("logout : vide le token local MÊME si l'API est injoignable (état cohérent)", async () => {
    const { impl } = makeFetch({
      "POST /auth/login": () => ({ status: 200, body: { accessToken: "jwt-1", user: USER } }),
      "POST /auth/logout": () => {
        throw new Error("réseau coupé");
      }
    });
    const client = createAuthClient(BASE, impl);
    await client.login({ email: "aya@example.dz", password: "Motdepasse1" });

    await expect(client.logout()).resolves.toEqual({ status: "ok" });
    expect(client.getAccessToken()).toBeNull();
  });
});

// Rang 33 (D326) — la primitive authentifiée lit un FICHIER (le PDF d'un devis) : `responseType: "blob"`. Ce qui se mesure : le succès rend un Blob aux mêmes octets, une
// ERREUR reste du JSON (`ApiError` avec son code), et le rejeu après un 401 — le mutex n'est pas touché — GARDE le type de réponse : un rejeu qui retombait sur le JSON ferait
// parser un PDF comme du JSON et tomber le téléchargement, uniquement après une expiration de jeton.
describe("createAuthClient — réponse binaire (responseType: blob)", () => {
  const OCTETS = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x00, 0xff, 0x10]); // « %PDF-1.4 » puis des octets qui ne sont PAS du texte UTF-8
  const pdf = () => new Response(OCTETS, { status: 200, headers: { "Content-Type": "application/pdf" } });
  const octetsDe = async (blob: Blob) => new Uint8Array(await blob.arrayBuffer());

  it("un succès rend un Blob aux MÊMES octets ; la requête est un GET authentifié, sans corps ni Content-Type", async () => {
    const calls: { url: string; init?: RequestInit }[] = [];
    const impl = (async (input: RequestInfo | URL, init?: RequestInit) => {
      calls.push({ url: String(input), init });
      if (String(input).endsWith("/auth/login")) return new Response(JSON.stringify({ accessToken: "jwt-1", user: USER }), { status: 200 });
      return pdf();
    }) as unknown as typeof fetch;
    const client = createAuthClient(BASE, impl);
    await client.login({ email: "aya@example.dz", password: "Motdepasse1" });

    // Capté puis ASSERTÉ : sans `responseType`, la lecture JSON lève une SyntaxError — un plantage, pas une assertion (D304).
    const blob = (await client.authedRequest<Blob>("/quotes/q1/document?locale=ar", { responseType: "blob" }).catch((e: unknown) => e)) as Blob;
    expect(blob).toBeInstanceOf(Blob);
    expect(Array.from(await octetsDe(blob))).toEqual(Array.from(OCTETS));
    const appel = calls.at(-1)!;
    expect(appel.url).toBe(`${BASE}/api/v1/quotes/q1/document?locale=ar`);
    expect(appel.init?.method).toBe("GET");
    expect(appel.init?.body).toBeUndefined();
    expect(appel.init?.headers).toEqual({ Authorization: "Bearer jwt-1" });
  });

  it("une ERREUR reste du JSON : 409 QUOTE_VERSION_NOT_ACTIVE se lit en ApiError avec son code, même quand on attendait un fichier", async () => {
    const impl = (async () =>
      new Response(JSON.stringify({ statusCode: 409, message: { code: "QUOTE_VERSION_NOT_ACTIVE", message: "quote.errors.versionNotActive", latestVersion: 3 } }), {
        status: 409,
        headers: { "Content-Type": "application/json" }
      })) as unknown as typeof fetch;
    const err = await createAuthClient(BASE, impl).authedRequest<Blob>("/quotes/q1/document?locale=fr", { responseType: "blob" }).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect((err as ApiError).status).toBe(409);
    expect((err as ApiError).code).toBe("QUOTE_VERSION_NOT_ACTIVE");
  });

  it("le rejeu après 401 GARDE le type de réponse : UN refresh, UN rejeu, et le second succès est bien un Blob", async () => {
    let essais = 0;
    const calls: string[] = [];
    const impl = (async (input: RequestInfo | URL) => {
      const url = String(input);
      calls.push(url);
      if (url.endsWith("/auth/refresh")) return new Response(JSON.stringify({ accessToken: "jwt-2", user: USER }), { status: 200 });
      essais += 1;
      return essais === 1
        ? new Response(JSON.stringify(businessError("UNAUTHENTICATED", "auth.errors.unauthenticated")), { status: 401 })
        : pdf();
    }) as unknown as typeof fetch;
    const blob = (await createAuthClient(BASE, impl).authedRequest<Blob>("/quotes/q1/document?locale=fr", { responseType: "blob" }).catch((e: unknown) => e)) as Blob;
    expect(blob).toBeInstanceOf(Blob);
    expect(Array.from(await octetsDe(blob))).toEqual(Array.from(OCTETS));
    expect(essais).toBe(2);
    expect(calls.filter((u) => u.endsWith("/auth/refresh"))).toHaveLength(1);
  });

  it("sans `responseType`, rien ne change : la réponse JSON se parse toujours (aucun appelant existant n'est touché)", async () => {
    const impl = (async () => new Response(JSON.stringify({ ok: 1 }), { status: 200 })) as unknown as typeof fetch;
    await expect(createAuthClient(BASE, impl).authedRequest<{ ok: number }>("/x")).resolves.toEqual({ ok: 1 });
  });
});

// ── Rang 76 (D374, MFA-2) — le login devient une UNION : une session, ou le DÉFI d'un administrateur (MD-20) ─────────────────────────────────
/** Égalité de types portée par `tsc` (pas par vitest) : le retour de `login` EST l'union du contrat. */
type Identiques<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
const _loginRendLUnion: Identiques<Awaited<ReturnType<AuthClient["login"]>>, LoginOutcome> = true;
void _loginRendLUnion;

const DEFI = { mfaRequired: true, purpose: "VERIFY", challengeToken: "C".repeat(43) };

describe("createAuthClient — le défi d'un administrateur (MD-20)", () => {
  it("un DÉFI au login : le client le rend tel quel et ne garde AUCUN jeton — /me part sans Bearer", async () => {
    const { impl, calls } = makeFetch({
      "POST /auth/login": () => ({ status: 200, body: DEFI }),
      "GET /auth/me": () => ({ status: 401, body: businessError("UNAUTHENTICATED", "auth.errors.unauthenticated") }),
      "POST /auth/refresh": () => ({ status: 401, body: businessError("UNAUTHENTICATED", "auth.errors.unauthenticated") })
    });
    const client = createAuthClient(BASE, impl);
    expect(await client.login({ email: "a@b.dz", password: "x" })).toEqual(DEFI);
    expect(client.getAccessToken()).toBeNull();
    await client.me().catch(() => undefined);
    const me = calls.find((c) => c.url.endsWith("/auth/me"));
    expect(new Headers(me?.init?.headers).get("Authorization")).toBeNull();
  });

  it("verifyMfa : POST /auth/mfa/verify { challengeToken, code } ; la session rendue est gardée comme au login", async () => {
    const corps: unknown[] = [];
    const { impl, calls } = makeFetch({
      "POST /auth/mfa/verify": (init) => {
        corps.push(JSON.parse(String(init?.body)));
        return { status: 200, body: { accessToken: "jwt-verifie", user: { ...USER, role: "ADMIN" } } };
      },
      "GET /auth/me": () => ({ status: 200, body: USER })
    });
    const client = createAuthClient(BASE, impl);
    const session = await client.verifyMfa({ challengeToken: "C".repeat(43), code: "123456" });
    expect(session.accessToken).toBe("jwt-verifie");
    expect(corps).toEqual([{ challengeToken: "C".repeat(43), code: "123456" }]);
    expect(client.getAccessToken()).toBe("jwt-verifie");
    await client.me();
    const me = calls.find((c) => c.url.endsWith("/auth/me"));
    expect(new Headers(me?.init?.headers).get("Authorization")).toBe("Bearer jwt-verifie");
    expect(calls.find((c) => c.url.endsWith("/auth/mfa/verify"))?.init?.credentials).toBe("include");
  });

  it("verifyMfa refusé : ApiError MFA_INVALID, et aucun jeton gardé", async () => {
    const { impl } = makeFetch({ "POST /auth/mfa/verify": () => ({ status: 401, body: businessError("MFA_INVALID", "auth.errors.mfaInvalid") }) });
    const client = createAuthClient(BASE, impl);
    const err = await client.verifyMfa({ challengeToken: "C".repeat(43), code: "000000" }).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect((err as ApiError).code).toBe("MFA_INVALID");
    expect(client.getAccessToken()).toBeNull();
  });

  it("requireSession : une session passe telle quelle ; un défi LÈVE MfaRequiredError (un consommateur qui ne sait pas le traiter n'ouvre rien)", () => {
    const session = { accessToken: "jwt", user: USER } as never;
    expect(requireSession(session)).toBe(session);
    const leve = (() => {
      try {
        requireSession(DEFI as never);
        return null;
      } catch (e) {
        return e;
      }
    })();
    expect(leve).toBeInstanceOf(MfaRequiredError);
  });
});

describe("createAuthClient — l'inscription d'un administrateur à la MFA (MD-20E, rang 77, D375)", () => {
  const SECRET = { secret: "ABCD EFGH IJKL MNOP QRST UVWX YZ23 4567", otpauthUrl: "otpauth://totp/Zwadj:a%40b.dz?secret=ABCDEFGHIJKLMNOPQRSTUVWXYZ234567&issuer=Zwadj" };

  it("enrollStart : POST /auth/mfa/enroll/start { challengeToken, enrollmentCode } avec les cookies ; la réponse est rendue TELLE QUELLE et AUCUN jeton n'est gardé ni effacé", async () => {
    const corps: unknown[] = [];
    const { impl, calls } = makeFetch({
      "POST /auth/login": () => ({ status: 200, body: { accessToken: "jwt-avant", user: USER } }),
      "POST /auth/mfa/enroll/start": (init) => {
        corps.push(JSON.parse(String(init?.body)));
        return { status: 200, body: SECRET };
      }
    });
    const client = createAuthClient(BASE, impl);
    await client.login({ email: "a@b.dz", password: "x" });
    expect(client.getAccessToken()).toBe("jwt-avant");
    const r = await client.enrollStart({ challengeToken: "C".repeat(43), enrollmentCode: "ABCD-EFGH-JKMN" });
    expect(r).toEqual(SECRET);
    expect(corps).toEqual([{ challengeToken: "C".repeat(43), enrollmentCode: "ABCD-EFGH-JKMN" }]);
    expect(client.getAccessToken()).toBe("jwt-avant");
    expect(calls.find((c) => c.url.endsWith("/auth/mfa/enroll/start"))?.init?.credentials).toBe("include");
  });

  it("enrollStart sur un défi (aucun jeton) : le client reste SANS jeton — un secret n'est pas une session", async () => {
    const { impl } = makeFetch({
      "POST /auth/login": () => ({ status: 200, body: DEFI }),
      "POST /auth/mfa/enroll/start": () => ({ status: 200, body: SECRET })
    });
    const client = createAuthClient(BASE, impl);
    await client.login({ email: "a@b.dz", password: "x" });
    await client.enrollStart({ challengeToken: "C".repeat(43), enrollmentCode: "ABCD-EFGH-JKMN" });
    expect(client.getAccessToken()).toBeNull();
  });

  it("enrollConfirm : POST /auth/mfa/enroll/confirm { challengeToken, code } ; la SESSION rendue est gardée comme au login, les dix codes de secours sont rendus à l'appelant", async () => {
    const corps: unknown[] = [];
    const codes = Array.from({ length: 10 }, (_, i) => `CODE${i}-ABCDE`);
    const { impl, calls } = makeFetch({
      "POST /auth/mfa/enroll/confirm": (init) => {
        corps.push(JSON.parse(String(init?.body)));
        return { status: 200, body: { accessToken: "jwt-inscrit", user: { ...USER, role: "ADMIN" }, backupCodes: codes } };
      },
      "GET /auth/me": () => ({ status: 200, body: USER })
    });
    const client = createAuthClient(BASE, impl);
    const session = await client.enrollConfirm({ challengeToken: "C".repeat(43), code: "123456" });
    expect(session.backupCodes).toEqual(codes);
    expect(corps).toEqual([{ challengeToken: "C".repeat(43), code: "123456" }]);
    expect(client.getAccessToken()).toBe("jwt-inscrit");
    await client.me();
    const me = calls.find((c) => c.url.endsWith("/auth/me"));
    expect(new Headers(me?.init?.headers).get("Authorization")).toBe("Bearer jwt-inscrit");
    expect(calls.find((c) => c.url.endsWith("/auth/mfa/enroll/confirm"))?.init?.credentials).toBe("include");
  });

  it("enrollConfirm refusé : ApiError MFA_INVALID, aucun jeton gardé ; enrollStart refusé : la même erreur", async () => {
    const refus = () => ({ status: 401, body: businessError("MFA_INVALID", "auth.errors.mfaInvalid") });
    const { impl } = makeFetch({ "POST /auth/mfa/enroll/confirm": refus, "POST /auth/mfa/enroll/start": refus });
    const client = createAuthClient(BASE, impl);
    for (const appel of [() => client.enrollConfirm({ challengeToken: "C".repeat(43), code: "000000" }), () => client.enrollStart({ challengeToken: "C".repeat(43), enrollmentCode: "XXXX" })]) {
      const err = await appel().catch((e: unknown) => e);
      expect(err).toBeInstanceOf(ApiError);
      expect((err as ApiError).code).toBe("MFA_INVALID");
    }
    expect(client.getAccessToken()).toBeNull();
  });
});
