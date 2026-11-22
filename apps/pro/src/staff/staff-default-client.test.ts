// Rang 61 (D359, L36-4a) — LA FABRIQUE PAR DÉFAUT DU CLIENT DU PERSONNEL (S-309, LA-13, LA-20).
//
// ⛔ Trente fichiers de test montent `AppProviders` avec un faux `authedRequest` qui rend `undefined`. Sans une valeur par défaut de TEST « couche éteinte », K-17 y serait « en panne » et l'application ne s'afficherait
// plus. La valeur par défaut de test est posée par `test-setup.ts` (un `vi.mock` de CE module) ; **la valeur de PRODUCTION est le vrai client** — c'est ce que la moitié « importActual » mesure, et c'est ce que la
// garde de source garde : `test-setup.ts` ne remplace que cette fabrique, et rien d'autre.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { createDefaultStaffClient } from "./staff-default-client";

describe("la valeur par défaut de TEST : la couche est éteinte", () => {
  it("K-17 répond « éteinte », sans membre ni poste reconnu — et sans appeler le moindre réseau", async () => {
    const request = vi.fn();
    const client = createDefaultStaffClient(request);
    // la valeur par défaut de test rend la valeur DIRECTEMENT (le fournisseur la lit sans attendre) ; `await` sur une valeur ou une promesse rend la même chose
    expect(await client.session()).toEqual({ enabled: false, member: null, knownMembers: [] });
    expect(request).toHaveBeenCalledTimes(0);
  });
  it("toute autre méthode du client est interdite : une écriture du personnel n'a aucun sens couche éteinte", async () => {
    const client = createDefaultStaffClient(vi.fn());
    await expect(client.login({ accountName: "a", password: "b" })).rejects.toBeInstanceOf(Error);
    await expect(client.logout()).rejects.toBeInstanceOf(Error);
  });
});

describe("la valeur de PRODUCTION : le vrai client, bâti sur `authedRequest` (S-309)", () => {
  it("rend un client dont K-17 appelle la route RÉELLE du serveur", async () => {
    const reel = await vi.importActual<typeof import("./staff-default-client")>("./staff-default-client");
    const request = vi.fn().mockResolvedValue({ enabled: true, member: null, knownMembers: [] });
    const client = reel.createDefaultStaffClient(request);
    await expect(client.session()).resolves.toEqual({ enabled: true, member: null, knownMembers: [] });
    expect(request).toHaveBeenCalledTimes(1);
    expect(request.mock.calls[0]).toEqual(["/pro/staff/session"]);
  });
  it("et ses écritures partent aussi : se connecter, se déconnecter, changer son mot de passe", async () => {
    const reel = await vi.importActual<typeof import("./staff-default-client")>("./staff-default-client");
    const request = vi.fn().mockResolvedValue({});
    const client = reel.createDefaultStaffClient(request);
    await client.login({ accountName: "caisse", password: "x" });
    await client.logout();
    await client.changePassword({ currentPassword: "a", newPassword: "b" });
    expect(request.mock.calls.map((c) => `${(c[1] as { method?: string } | undefined)?.method ?? "GET"} ${c[0] as string}`)).toEqual([
      "POST /pro/staff/login",
      "POST /pro/staff/logout",
      "POST /pro/staff/password"
    ]);
  });
});

describe("garde de SOURCE : le remplacement de test ne remplace que cette fabrique", () => {
  const setup = readFileSync(resolve(__dirname, "../test-setup.ts"), "utf8");
  const sansCommentaires = setup.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  it("`test-setup.ts` mocke UN module du personnel, `./staff/staff-default-client`, et aucun autre", () => {
    const mocks = [...sansCommentaires.matchAll(/vi\.mock\(\s*"([^"]+)"/g)].map((m) => m[1]);
    expect(mocks).toEqual(["./staff/staff-default-client"]);
  });
  it("le module de production ne lit ni l'environnement ni le mode de test : une SEULE valeur, le vrai client", () => {
    const source = readFileSync(resolve(__dirname, "./staff-default-client.ts"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
    expect(source.includes("import.meta")).toBe(false);
    expect(source.includes("process.env")).toBe(false);
    expect(source.includes("NODE_ENV")).toBe(false);
    expect(source.includes("createStaffClient")).toBe(true);
  });
});
