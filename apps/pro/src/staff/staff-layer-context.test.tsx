// Rang 61 (D359, L36-4a) — LE FOURNISSEUR DE L'ÉTAT DE LA COUCHE DU PERSONNEL, monté sous le VRAI `AppProviders`, contre le faux serveur HONNÊTE.
//
// ⛔ Ce qui est mesuré, en français d'abord : la couche éteinte est l'application d'hier (ME-7) ; une PANNE de K-17 n'est JAMAIS lue « éteinte » (S-295, R-5) ; une réponse plus ancienne n'écrase pas une plus récente
// (ME-12) ; le secret rendu par la connexion n'entre JAMAIS dans le fournisseur (ME-1) ; un refus de session (401 `STAFF_SESSION_REQUIRED`) met dehors sans jamais s'afficher comme une panne (ME-6, ME-13) ;
// « Quitter ce poste » appelle K-16 AVANT la déconnexion du compte (ME-15). Les verdicts sont natifs.
import { act, cleanup, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { StaffErrorCode } from "@zwadj/types";
import { useAuth } from "../auth/auth-context";
import { PRO_USER } from "../test-support/client-doubles";
import { ApiError, FAKE_PIN, NetworkError, aMember, makeStaffServerDouble } from "../test-support/staff-doubles";
import { renderStaffApp, settled } from "../test-support/staff-harness";
import { useStaffLayer, type StaffLayerValue } from "./staff-layer-context";

let layer!: StaffLayerValue;
let auth!: ReturnType<typeof useAuth>;
function Probe() {
  layer = useStaffLayer();
  auth = useAuth();
  return <p data-testid="phase">{layer.phase}</p>;
}
const phase = () => screen.queryByTestId("phase")?.textContent ?? null;
const refus = () => new ApiError(401, StaffErrorCode.STAFF_SESSION_REQUIRED, "staff.errors.sessionRequired");

afterEach(() => cleanup());

/** Cherche un secret DANS tout ce qui se sérialise d'une valeur (les fonctions n'y sont pas). Calibré sur un cas où le secret y EST. */
function containsSecret(value: unknown, secret: string): boolean {
  return JSON.stringify(value).includes(secret);
}

describe("la couche éteinte : l'application d'hier (ME-7)", () => {
  it("K-17 est lu UNE fois, l'état est « éteint » et AUCUNE autre méthode du personnel n'est appelée", async () => {
    const staff = makeStaffServerDouble({ enabled: false });
    renderStaffApp({ staff, app: <Probe />, gated: false });
    await waitFor(() => expect(phase()).toBe("off"));
    await settled(staff);
    expect(staff.count("session")).toBe(1);
    expect(staff.calls.map((c) => c[0])).toEqual(["session"]);
  });
  it("il ne lit RIEN avant qu'un PRO soit connecté : personne, ou un ADMIN, n'appelle K-17 (famille D115)", async () => {
    const anonymous = makeStaffServerDouble();
    renderStaffApp({ staff: anonymous, app: <Probe />, gated: false, user: null });
    await waitFor(() => expect(phase()).toBe("idle"));
    await new Promise<void>((resolve) => setTimeout(resolve, 30));
    expect(anonymous.count("session")).toBe(0);
    cleanup();
    const admin = makeStaffServerDouble();
    renderStaffApp({ staff: admin, app: <Probe />, gated: false, user: { ...PRO_USER, role: "ADMIN" } as never });
    await waitFor(() => expect(phase()).toBe("idle"));
    await new Promise<void>((resolve) => setTimeout(resolve, 30));
    expect(admin.count("session")).toBe(0);
  });
});

describe("⛔ une PANNE de K-17 n'est jamais lue « couche éteinte » (S-295, R-5)", () => {
  it("l'état est « inconnu », pas « éteint » ; la garde reste fermée ; « réessayer » relit", async () => {
    const staff = makeStaffServerDouble({ enabled: false });
    staff.failNext("session", new NetworkError());
    renderStaffApp({ staff, app: <Probe />, gated: false });
    await waitFor(() => expect(phase()).toBe("unknown"));
    expect(layer.gateOpen).toBe(false);
    act(() => layer.retry());
    await waitFor(() => expect(phase()).toBe("off"));
    expect(staff.count("session")).toBe(2);
  });
  it("une réponse MAL FORMÉE (un faux client qui rend `undefined`) est une panne, jamais une couche éteinte (D120, D133)", async () => {
    const staff = makeStaffServerDouble();
    (staff.client as { session: () => Promise<unknown> }).session = async () => undefined;
    renderStaffApp({ staff, app: <Probe />, gated: false });
    await waitFor(() => expect(phase()).toBe("unknown"));
  });
  it("un 5xx de K-17 est une panne aussi, et un 401 `UNAUTHENTICATED` (impossible : K-17 ne refuse jamais) de même", async () => {
    for (const e of [new ApiError(500, "INTERNAL", undefined), new ApiError(401, "UNAUTHENTICATED", undefined)]) {
      const staff = makeStaffServerDouble({ enabled: false });
      staff.failNext("session", e);
      renderStaffApp({ staff, app: <Probe />, gated: false });
      await waitFor(() => expect(phase()).toBe("unknown"));
      cleanup();
    }
  });
});

describe("ME-12 — une réponse plus ancienne ne l'emporte jamais sur une plus récente", () => {
  it("la première lecture de K-17, retenue, revient APRÈS la connexion : elle est jetée, le membre reste adopté", async () => {
    const m = aMember();
    const staff = makeStaffServerDouble({ members: [m] });
    const release = staff.hold("session");
    renderStaffApp({ staff, app: <Probe />, gated: false });
    await waitFor(() => expect(staff.count("session")).toBe(1));
    let resultat!: Awaited<ReturnType<StaffLayerValue["login"]>>;
    await act(async () => {
      resultat = await layer.login({ accountName: m.accountName, password: m.password });
    });
    await act(async () => layer.adopt(resultat.member));
    await waitFor(() => expect(phase()).toBe("active"));
    // la vieille réponse (« aucun membre ») arrive maintenant
    await act(async () => {
      release();
      await new Promise<void>((resolve) => setTimeout(resolve, 20));
    });
    expect(phase()).toBe("active");
    expect(layer.member?.id).toBe(m.id);
  });
});

describe("ME-1 — le secret rendu par la connexion n'entre JAMAIS dans le fournisseur", () => {
  it("la connexion rend le PIN à l'APPELANT et ne change aucun état ; l'adoption suit l'acquittement", async () => {
    const m = aMember();
    const staff = makeStaffServerDouble({ members: [m] });
    renderStaffApp({ staff, app: <Probe />, gated: false });
    await waitFor(() => expect(phase()).toBe("entry"));
    let resultat!: Awaited<ReturnType<StaffLayerValue["login"]>>;
    await act(async () => {
      resultat = await layer.login({ accountName: m.accountName, password: m.password });
    });
    expect(resultat.pin).toBe(FAKE_PIN);
    // aucun changement d'état tant que l'écran n'a pas acquitté : la garde ne démonte pas l'écran du secret
    expect(phase()).toBe("entry");
    expect(layer.gateOpen).toBe(false);
    await act(async () => layer.adopt(resultat.member));
    await waitFor(() => expect(phase()).toBe("active"));
  });
  it("⛔ rien de ce que le fournisseur expose, ni rien du document, ne contient le PIN — AVANT comme APRÈS l'adoption (le test est CALIBRÉ : il le voit quand il y est)", async () => {
    const m = aMember();
    const staff = makeStaffServerDouble({ members: [m] });
    renderStaffApp({ staff, app: <Probe />, gated: false });
    await waitFor(() => expect(phase()).toBe("entry"));
    // calibration : le détecteur répond « vrai » quand le secret y est, « faux » quand il n'y est pas
    expect(containsSecret({ pin: FAKE_PIN }, FAKE_PIN)).toBe(true);
    expect(containsSecret({ pin: "autre" }, FAKE_PIN)).toBe(false);
    let resultat!: Awaited<ReturnType<StaffLayerValue["login"]>>;
    await act(async () => {
      resultat = await layer.login({ accountName: m.accountName, password: m.password });
    });
    expect(containsSecret(layer, FAKE_PIN)).toBe(false);
    expect(document.body.textContent?.includes(FAKE_PIN)).toBe(false);
    await act(async () => layer.adopt(resultat.member));
    await waitFor(() => expect(phase()).toBe("active"));
    expect(containsSecret(layer, FAKE_PIN)).toBe(false);
    expect(document.body.textContent?.includes(FAKE_PIN)).toBe(false);
  });
  it("une lecture de K-17 qui arrive pendant que le secret est à l'écran ne rouvre PAS la garde (LA-19)", async () => {
    const m = aMember();
    const staff = makeStaffServerDouble({ members: [m] });
    renderStaffApp({ staff, app: <Probe />, gated: false, auth: { authedRequest: vi.fn().mockRejectedValue(refus()) } });
    await waitFor(() => expect(phase()).toBe("entry"));
    await act(async () => {
      await layer.login({ accountName: m.accountName, password: m.password });
    });
    // un refus passager de session déclenche une relecture, qui voit le membre (la session vient de s'ouvrir)
    await act(async () => {
      await auth.api.authedRequest("/pro/venues").catch(() => undefined);
      await new Promise<void>((resolve) => setTimeout(resolve, 20));
    });
    expect(staff.count("session")).toBe(2);
    expect(layer.gateOpen).toBe(false);
    expect(layer.member).toBeNull();
  });
});

describe("ME-6, ME-13 — le refus 401 `STAFF_SESSION_REQUIRED` met dehors, il ne s'affiche jamais comme une panne", () => {
  async function monteActif() {
    const m = aMember();
    const staff = makeStaffServerDouble({ members: [m], knownIds: [m.id], sessionMemberId: m.id });
    const r = renderStaffApp({ staff, app: <Probe />, gated: false, auth: { authedRequest: vi.fn().mockRejectedValue(refus()) } });
    await waitFor(() => expect(phase()).toBe("active"));
    return { m, ...r };
  }
  it("la session a expiré : un appel refusé passe l'état à « entrée » (jamais « inconnu ») et K-17 est relu UNE fois de plus", async () => {
    const { staff } = await monteActif();
    const avant = staff.count("session");
    staff.actElsewhere((s) => (s.sessionMemberId = null));
    await act(async () => {
      await auth.api.authedRequest("/pro/venues").catch(() => undefined);
    });
    await waitFor(() => expect(phase()).toBe("entry"));
    await new Promise<void>((resolve) => setTimeout(resolve, 20));
    expect(phase()).toBe("entry");
    expect(staff.count("session")).toBe(avant + 1);
    expect(layer.entryKind).toBe("pin");
  });
  it("un 401 passager (la session vit encore) : on retrouve l'application, sans rien démonter de plus", async () => {
    await monteActif();
    await act(async () => {
      await auth.api.authedRequest("/pro/venues").catch(() => undefined);
    });
    await waitFor(() => expect(phase()).toBe("active"));
  });
  it("la couche allumée depuis un autre poste pendant une session « éteinte » : l'état passe à « entrée », pas à « éteint » ni « inconnu » (ME-13)", async () => {
    const staff = makeStaffServerDouble({ enabled: false });
    renderStaffApp({ staff, app: <Probe />, gated: false, auth: { authedRequest: vi.fn().mockRejectedValue(refus()) } });
    await waitFor(() => expect(phase()).toBe("off"));
    staff.actElsewhere((s) => (s.enabled = true));
    await act(async () => {
      await auth.api.authedRequest("/pro/venues").catch(() => undefined);
    });
    await waitFor(() => expect(phase()).toBe("entry"));
    expect(layer.entryKind).toBe("password");
  });
  it("jamais une boucle : un refus qui arrive PENDANT une lecture n'en déclenche pas une autre", async () => {
    const staff = makeStaffServerDouble({ enabled: false });
    const release = staff.hold("session");
    renderStaffApp({ staff, app: <Probe />, gated: false, auth: { authedRequest: vi.fn().mockRejectedValue(refus()) } });
    await waitFor(() => expect(staff.count("session")).toBe(1));
    await act(async () => {
      await auth.api.authedRequest("/pro/venues").catch(() => undefined);
    });
    expect(staff.count("session")).toBe(1);
    await act(async () => {
      release();
      await new Promise<void>((resolve) => setTimeout(resolve, 20));
    });
  });
});

describe("« Verrouiller » et « Quitter ce poste » (P8, ME-15, S-303)", () => {
  it("« Verrouiller » appelle K-16, passe à « entrée » et le membre ne revient pas tout seul", async () => {
    const m = aMember();
    const staff = makeStaffServerDouble({ members: [m], knownIds: [m.id], sessionMemberId: m.id });
    renderStaffApp({ staff, app: <Probe />, gated: false });
    await waitFor(() => expect(phase()).toBe("active"));
    await act(async () => layer.lock());
    await waitFor(() => expect(phase()).toBe("entry"));
    expect(staff.count("logout")).toBe(1);
    await new Promise<void>((resolve) => setTimeout(resolve, 20));
    expect(phase()).toBe("entry");
  });
  it("⛔ même si K-16 ÉCHOUE, l'application est verrouillée : une lecture qui voit encore la session ne la rouvre pas", async () => {
    const m = aMember();
    const staff = makeStaffServerDouble({ members: [m], knownIds: [m.id], sessionMemberId: m.id });
    renderStaffApp({ staff, app: <Probe />, gated: false });
    await waitFor(() => expect(phase()).toBe("active"));
    staff.failNext("logout", new NetworkError());
    let erreurDuVerrou: unknown = null;
    await act(async () => {
      try {
        await layer.lock();
      } catch (e) {
        erreurDuVerrou = e;
      }
      await new Promise<void>((resolve) => setTimeout(resolve, 20));
    });
    // l'échec de K-16 n'est PAS remonté à l'appelant : le verrou local tient, ce n'est pas une erreur du geste
    expect(erreurDuVerrou).toBeNull();
    expect(staff.sessionMemberId).toBe(m.id);
    expect(phase()).toBe("entry");
    expect(layer.gateOpen).toBe(false);
  });
  it("⛔ « Quitter ce poste » : K-16 d'ABORD, la déconnexion du compte ENSUITE (ME-15)", async () => {
    const m = aMember();
    const staff = makeStaffServerDouble({ members: [m], knownIds: [m.id], sessionMemberId: m.id });
    const ordre: string[] = [];
    renderStaffApp({
      staff,
      app: <Probe />,
      gated: false,
      auth: {
        logout: vi.fn(async () => {
          ordre.push(staff.count("logout") === 1 ? "K-16 puis compte" : "compte AVANT K-16");
          return { status: "ok" as const };
        })
      }
    });
    await waitFor(() => expect(phase()).toBe("active"));
    await act(async () => layer.leave());
    expect(ordre).toEqual(["K-16 puis compte"]);
  });
  it("un K-16 en échec est IGNORÉ : la déconnexion du compte a lieu quand même", async () => {
    const m = aMember();
    const staff = makeStaffServerDouble({ members: [m], knownIds: [m.id], sessionMemberId: m.id });
    const r = renderStaffApp({ staff, app: <Probe />, gated: false });
    await waitFor(() => expect(phase()).toBe("active"));
    staff.failNext("logout", new NetworkError());
    await act(async () => layer.leave());
    expect(r.auth.logout).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(phase()).toBe("idle"));
  });
});

describe("un changement de compte repart de zéro (LA-23)", () => {
  it("après la déconnexion du compte, l'état est « inactif » et K-17 n'est pas relu", async () => {
    const m = aMember();
    const staff = makeStaffServerDouble({ members: [m], knownIds: [m.id], sessionMemberId: m.id });
    renderStaffApp({ staff, app: <Probe />, gated: false });
    await waitFor(() => expect(phase()).toBe("active"));
    await act(async () => auth.logout());
    await waitFor(() => expect(phase()).toBe("idle"));
    expect(staff.count("session")).toBe(1);
  });
});

describe("un client qui rend directement la valeur (le défaut de test, S-309)", () => {
  it("la couche éteinte s'ouvre : « éteint », sans promesse ni autre appel", async () => {
    const staff = makeStaffServerDouble({ enabled: false });
    (staff.client as { session: () => unknown }).session = () => ({ enabled: false, member: null, knownMembers: [] });
    renderStaffApp({ staff, app: <Probe />, gated: false });
    await waitFor(() => expect(phase()).toBe("off"));
    expect(staff.calls.length).toBe(0);
  });
  it("une valeur directe MAL FORMÉE est une panne, jamais une couche éteinte", async () => {
    const staff = makeStaffServerDouble({ enabled: false });
    (staff.client as { session: () => unknown }).session = () => ({ enabled: "oui" });
    renderStaffApp({ staff, app: <Probe />, gated: false });
    await waitFor(() => expect(phase()).toBe("unknown"));
  });
});

// ── Rang 62 (D360, L36-4b) — la connexion par PIN du fournisseur ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

describe("rang 62 — `pinLogin` : K-23, le membre est adopté, aucun PIN n'entre dans le fournisseur (ME-1, R-4)", () => {
  it("un PIN juste : K-23 reçoit le membre et le PIN, le membre est ADOPTÉ (phase « actif »), la réponse est le MEMBRE — jamais un PIN", async () => {
    const m = aMember({ hasPin: true, pin: "2468" });
    const staff = makeStaffServerDouble({ members: [m], knownIds: [m.id] });
    renderStaffApp({ staff, app: <Probe />, gated: false });
    await waitFor(() => expect(phase()).toBe("entry"));
    expect(layer.entryKind).toBe("pin");
    let membre!: Awaited<ReturnType<StaffLayerValue["pinLogin"]>>;
    await act(async () => {
      membre = await layer.pinLogin({ memberId: m.id, pin: "2468" });
    });
    expect(membre.id).toBe(m.id);
    expect(staff.calls.find((c) => c[0] === "pinLogin")?.[1]).toEqual({ memberId: m.id, pin: "2468" });
    await waitFor(() => expect(phase()).toBe("active"));
    expect(layer.member?.id).toBe(m.id);
    expect(containsSecret(membre, "2468")).toBe(false);
    expect(containsSecret({ member: layer.member, known: layer.knownMembers, owner: layer.draftOwner, phase: layer.phase }, "2468")).toBe(false);
  });
  it("un PIN refusé : l'erreur est RELANCÉE à l'appelant, aucun membre n'est adopté, la phase ne bouge pas", async () => {
    const m = aMember({ hasPin: true, pin: "2468" });
    const staff = makeStaffServerDouble({ members: [m], knownIds: [m.id] });
    renderStaffApp({ staff, app: <Probe />, gated: false });
    await waitFor(() => expect(phase()).toBe("entry"));
    let erreur: unknown = null;
    await act(async () => {
      erreur = await layer.pinLogin({ memberId: m.id, pin: "0000" }).catch((e: unknown) => e);
    });
    expect((erreur as { status?: number } | null)?.status).toBe(401);
    expect(phase()).toBe("entry");
    expect(layer.member).toBeNull();
  });
  it("⛔ une réponse sans membre (proxy, faux client) est une ERREUR, jamais une ouverture", async () => {
    const m = aMember({ hasPin: true });
    const staff = makeStaffServerDouble({ members: [m], knownIds: [m.id] });
    (staff.client as unknown as { pinLogin: () => unknown }).pinLogin = async () => ({});
    renderStaffApp({ staff, app: <Probe />, gated: false });
    await waitFor(() => expect(phase()).toBe("entry"));
    let erreur: unknown = null;
    await act(async () => {
      erreur = await layer.pinLogin({ memberId: m.id, pin: "2468" }).catch((e: unknown) => e);
    });
    expect(erreur instanceof Error).toBe(true);
    expect(phase()).toBe("entry");
    expect(layer.gateOpen).toBe(false);
  });
  it("`locked` et `lastMember` : verrouillé APRÈS avoir été actif, le membre qui l'était est nommé ; à froid, rien n'est verrouillé", async () => {
    const m = aMember({ hasPin: true });
    const staff = makeStaffServerDouble({ members: [m], knownIds: [m.id], sessionMemberId: m.id });
    renderStaffApp({ staff, app: <Probe />, gated: false });
    await waitFor(() => expect(phase()).toBe("active"));
    expect(layer.locked).toBe(false);
    await act(async () => layer.lock());
    await waitFor(() => expect(phase()).toBe("entry"));
    expect(layer.locked).toBe(true);
    expect(layer.lastMember?.id).toBe(m.id);
    cleanup();
    const froid = makeStaffServerDouble({ members: [m], knownIds: [m.id] });
    renderStaffApp({ staff: froid, app: <Probe />, gated: false });
    await waitFor(() => expect(phase()).toBe("entry"));
    expect(layer.locked).toBe(false);
  });
});

describe("rang 63 (D361) — `activate` : K-14 rendu À L'APPELANT, aucun état changé, aucun secret reçu (ME-1)", () => {
  it("`activate` rend { membre, PIN } à l'appelant et ne change AUCUN état ; la couche ne s'ouvre qu'à l'adoption", async () => {
    const staff = makeStaffServerDouble({ enabled: false });
    renderStaffApp({ staff, app: <Probe />, gated: false });
    await waitFor(() => expect(phase()).toBe("off"));
    expect(typeof layer.activate).toBe("function");
    let resultat!: Awaited<ReturnType<StaffLayerValue["activate"]>>;
    await act(async () => {
      resultat = await layer.activate({ accountName: "Responsable", password: "Mot-de-passe-test-1" });
    });
    expect(resultat.pin).toBe(FAKE_PIN);
    expect(resultat.member.accountName).toBe("Responsable");
    // le serveur a allumé la couche ; l'écran, lui, n'a encore rien changé
    expect(staff.enabled).toBe(true);
    expect(phase()).toBe("off");
    expect(layer.member).toBeNull();
    expect(containsSecret(layer, FAKE_PIN)).toBe(false);
    await act(async () => layer.adopt(resultat.member));
    await waitFor(() => expect(phase()).toBe("active"));
    expect(layer.member?.id).toBe(resultat.member.id);
    expect(containsSecret(layer, FAKE_PIN)).toBe(false);
  });
  it("⛔ un 409 « déjà activée » : l'erreur est RELANCÉE à l'appelant ET K-17 est relu (une autre fenêtre l'a fait) — l'écran se couvre", async () => {
    const staff = makeStaffServerDouble({ enabled: false });
    renderStaffApp({ staff, app: <Probe />, gated: false });
    await waitFor(() => expect(phase()).toBe("off"));
    await settled(staff);
    expect(typeof layer.activate).toBe("function");
    staff.actElsewhere((s) => (s.enabled = true));
    const avant = staff.count("session");
    let erreur: unknown = null;
    await act(async () => {
      erreur = await layer
        .activate({ accountName: "Responsable", password: "Mot-de-passe-test-1" })
        .catch((e: unknown) => e);
    });
    expect((erreur as { code?: unknown } | null)?.code).toBe(StaffErrorCode.STAFF_ALREADY_ACTIVATED);
    await waitFor(() => expect(staff.count("session")).toBe(avant + 1));
    await waitFor(() => expect(phase()).toBe("entry"));
  });
  it("⛔ une lecture de K-17 qui arrive pendant que le PIN de l'activation est à l'écran ne rouvre PAS la garde (la retenue de LA-19, étendue à K-14)", async () => {
    const staff = makeStaffServerDouble({ enabled: false });
    renderStaffApp({ staff, app: <Probe />, gated: false, auth: { authedRequest: vi.fn().mockRejectedValue(refus()) } });
    await waitFor(() => expect(phase()).toBe("off"));
    expect(typeof layer.activate).toBe("function");
    await act(async () => {
      await layer.activate({ accountName: "Responsable", password: "Mot-de-passe-test-1" });
    });
    // un refus passager déclenche une relecture, qui VOIT le Manager (sa session vient de s'ouvrir) : tant que le PIN n'est pas acquitté, la garde reste fermée et personne n'est adopté
    const avant = staff.count("session");
    await act(async () => {
      await auth.api.authedRequest("/pro/venues").catch(() => undefined);
      await new Promise<void>((resolve) => setTimeout(resolve, 20));
    });
    expect(staff.count("session")).toBe(avant + 1);
    expect(layer.gateOpen).toBe(false);
    expect(layer.member).toBeNull();
  });
  it("un autre refus (403 e-mail non vérifié, panne) est relancé SANS relecture de K-17 ni changement d'état", async () => {
    for (const verifie of [false, true]) {
      const staff = makeStaffServerDouble({ enabled: false, emailVerified: verifie });
      if (verifie) staff.failNext("activate", new NetworkError());
      renderStaffApp({ staff, app: <Probe />, gated: false });
      await waitFor(() => expect(phase()).toBe("off"));
      await settled(staff);
      expect(typeof layer.activate).toBe("function");
      const avant = staff.count("session");
      let erreur: unknown = null;
      await act(async () => {
        erreur = await layer
          .activate({ accountName: "Responsable", password: "Mot-de-passe-test-1" })
          .catch((e: unknown) => e);
      });
      expect(erreur instanceof Error).toBe(true);
      await new Promise<void>((resolve) => setTimeout(resolve, 30));
      expect(staff.count("session")).toBe(avant);
      expect(phase()).toBe("off");
      cleanup();
    }
  });
});
