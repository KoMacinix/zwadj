// Rang 61 (D359, L36-4a) — L'INTERRUPTEUR UNIQUE DU 401 `STAFF_SESSION_REQUIRED` (S-296, D128 : UN endroit).
//
// ⛔ Un enveloppeur de `authedRequest` — celui sur lequel TOUS les clients du domaine se bâtissent — qui signale le refus de session du personnel et RELANCE l'erreur : aucun écran n'a à le savoir, c'est ce qui
// empêche « le refus lu comme une panne » d'être corrigé écran par écran (ME-6). ⛔ Il ne rejoue RIEN : aucune clé d'idempotence n'existe dans le dépôt, rejouer un POST doublerait une réservation.
// ⚠ LA FORME DES APPELS NE CHANGE PAS (LA-21) : `expect(auth.authedRequest).toHaveBeenCalledWith("/auth/me")` de `account-settings-page.test.tsx` doit rester vrai — l'enveloppeur transmet `...args` tel quel.
import { describe, expect, it, vi } from "vitest";
import { StaffErrorCode } from "@zwadj/types";
import { ApiError, NetworkError } from "../test-support/staff-doubles";
import { makeAuthDouble } from "../test-support/client-doubles";
import { isStaffSessionRefusal, observeStaffRefusals } from "./staff-refusal";

const refus = () => new ApiError(401, StaffErrorCode.STAFF_SESSION_REQUIRED, "staff.errors.sessionRequired");

describe("ce qui est un refus de session du personnel", () => {
  it("le 401 portant `STAFF_SESSION_REQUIRED`, et rien d'autre", () => {
    expect(isStaffSessionRefusal(refus())).toBe(true);
    expect(isStaffSessionRefusal(new ApiError(401, "UNAUTHENTICATED", undefined))).toBe(false);
    expect(isStaffSessionRefusal(new ApiError(401, StaffErrorCode.STAFF_INVALID_CREDENTIALS, undefined))).toBe(false);
    expect(isStaffSessionRefusal(new ApiError(403, StaffErrorCode.STAFF_SESSION_REQUIRED, undefined))).toBe(false);
    expect(isStaffSessionRefusal(new NetworkError())).toBe(false);
    expect(isStaffSessionRefusal(undefined)).toBe(false);
    expect(isStaffSessionRefusal({ status: 401, code: StaffErrorCode.STAFF_SESSION_REQUIRED })).toBe(false);
  });
});

describe("l'enveloppeur de `authedRequest`", () => {
  it("signale UNE fois un refus de session et RELANCE la MÊME erreur (jamais une autre, jamais avalée)", async () => {
    const erreur = refus();
    const auth = makeAuthDouble({ authedRequest: vi.fn().mockRejectedValue(erreur) });
    const onRefusal = vi.fn();
    const api = observeStaffRefusals(auth, onRefusal);
    await expect(api.authedRequest("/pro/venues")).rejects.toBe(erreur);
    expect(onRefusal).toHaveBeenCalledTimes(1);
  });
  it("ne signale RIEN pour les autres erreurs, et les relance telles quelles", async () => {
    for (const e of [new ApiError(401, "UNAUTHENTICATED", undefined), new ApiError(403, "STAFF_CAPABILITY_DENIED", undefined), new ApiError(500, "INTERNAL", undefined), new NetworkError(), new Error("x")]) {
      const onRefusal = vi.fn();
      const api = observeStaffRefusals(makeAuthDouble({ authedRequest: vi.fn().mockRejectedValue(e) }), onRefusal);
      await expect(api.authedRequest("/pro/venues")).rejects.toBe(e);
      expect(onRefusal).toHaveBeenCalledTimes(0);
    }
  });
  it("rend la réponse d'un appel réussi, sans rien signaler", async () => {
    const onRefusal = vi.fn();
    const api = observeStaffRefusals(makeAuthDouble({ authedRequest: vi.fn().mockResolvedValue({ ok: 1 }) }), onRefusal);
    await expect(api.authedRequest("/pro/venues")).resolves.toEqual({ ok: 1 });
    expect(onRefusal).toHaveBeenCalledTimes(0);
  });
  it("⛔ NE REJOUE PAS : un refus de session n'est tenté qu'UNE fois", async () => {
    const authedRequest = vi.fn().mockRejectedValue(refus());
    const api = observeStaffRefusals(makeAuthDouble({ authedRequest }), vi.fn());
    await api.authedRequest("/pro/bookings", { method: "POST", body: { a: 1 } }).catch(() => undefined);
    expect(authedRequest).toHaveBeenCalledTimes(1);
  });
  it("transmet les arguments TELS QUELS : un appel à un seul argument reste un appel à un seul argument (LA-21)", async () => {
    const authedRequest = vi.fn().mockResolvedValue(undefined);
    const api = observeStaffRefusals(makeAuthDouble({ authedRequest }), vi.fn());
    await api.authedRequest("/auth/me");
    expect(authedRequest.mock.calls[0]).toEqual(["/auth/me"]);
    await api.authedRequest("/pro/x", { method: "POST", body: { k: 1 } });
    expect(authedRequest.mock.calls[1]).toEqual(["/pro/x", { method: "POST", body: { k: 1 } }]);
  });
  it("garde TOUT le reste du client (bootstrap, login, logout, jeton…) : seule `authedRequest` est enveloppée", () => {
    const auth = makeAuthDouble();
    const api = observeStaffRefusals(auth, vi.fn());
    for (const cle of Object.keys(auth) as (keyof typeof auth)[]) {
      if (cle === "authedRequest") continue;
      expect(api[cle]).toBe(auth[cle]);
    }
    expect(api.authedRequest).not.toBe(auth.authedRequest);
  });
  it("lit `authedRequest` à l'APPEL (un double qu'un test réassigne après coup est vu)", async () => {
    const auth = makeAuthDouble({ authedRequest: vi.fn().mockResolvedValue(1) });
    const api = observeStaffRefusals(auth, vi.fn());
    auth.authedRequest = vi.fn().mockResolvedValue(2);
    await expect(api.authedRequest("/x")).resolves.toBe(2);
  });
});
