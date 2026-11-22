// Rang 61 (D359, L36-4a) — LA LISTE DES SALLES N'EST PAS LUE EN VAIN AU-DESSUS DU PORTILLON (LA-14, S-312).
//
// ⛔ Le défaut que la lecture adverse a trouvé, et que le cadrage n'écrit pas : `ProVenuesProvider` est monté par `AppProviders`, AU-DESSUS des routes, donc au-dessus du portillon. Dès qu'un PRO est connecté il lit sa liste
// de salles. Couche allumée et sans session de personnel, cette lecture est REFUSÉE (401 `STAFF_SESSION_REQUIRED`) — et, avant ce lot, rien ne la relisait après la connexion du personnel : le pro s'identifiait, voyait l'application
// et une liste « indisponible ». Aucune porte ne le voyait tant que la couche n'était pas allumée (M06) ; il se serait vu au lot c.
// ⛔ La réparation : la lecture de la liste est RETENTÉE quand le portillon s'ouvre et que la liste est en erreur — et SEULEMENT alors : couche éteinte, la lecture a lieu UNE fois, comme aujourd'hui (ME-7).
import { act, cleanup, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { VenueProDTO } from "@zwadj/types";
import { useProVenues } from "../shell/pro-venues-context";
import { makeVenueClientDouble } from "../test-support/client-doubles";
import { elementAttendu } from "../test-support/native-presence";
import { aMember, makeStaffServerDouble, type StaffServerDouble } from "../test-support/staff-doubles";
import { renderStaffApp } from "../test-support/staff-harness";
import { useStaffLayer, type StaffLayerValue } from "./staff-layer-context";

const SALLE = { id: "v1", slug: "salle-1", nameFr: "Salle El Ryad", nameAr: "قاعة الرياض" } as unknown as VenueProDTO;

let layer!: StaffLayerValue;
function Probe() {
  layer = useStaffLayer();
  const v = useProVenues();
  return <p data-testid="liste">{v.state.kind}</p>;
}
const etat = () => screen.queryByTestId("liste")?.textContent ?? null;

afterEach(() => cleanup());

/** Une liste de salles qui répond COMME LE SERVEUR : refusée tant qu'une couche allumée n'a pas de session de personnel. */
function listeProtegee(staff: StaffServerDouble) {
  return makeVenueClientDouble(SALLE, { listMine: vi.fn(() => staff.guardedCall([SALLE])) });
}

describe("couche éteinte : la liste est lue UNE fois, comme aujourd'hui (ME-7)", () => {
  it("un seul appel de `listMine`, et la liste est prête", async () => {
    const staff = makeStaffServerDouble({ enabled: false });
    const venues = listeProtegee(staff);
    renderStaffApp({ staff, venues, app: <Probe />, gated: false });
    await waitFor(() => expect(etat()).toBe("ready"));
    await new Promise<void>((resolve) => setTimeout(resolve, 30));
    expect(venues.listMine).toHaveBeenCalledTimes(1);
  });
});

describe("couche allumée, session de personnel déjà ouverte (page rechargée) : une seule lecture", () => {
  it("la lecture réussit du premier coup ; l'ouverture du portillon n'en ajoute aucune", async () => {
    const m = aMember();
    const staff = makeStaffServerDouble({ members: [m], knownIds: [m.id], sessionMemberId: m.id });
    const venues = listeProtegee(staff);
    renderStaffApp({ staff, venues, app: <Probe />, gated: false });
    await waitFor(() => expect(etat()).toBe("ready"));
    await waitFor(() => expect(layer.gateOpen).toBe(true));
    await new Promise<void>((resolve) => setTimeout(resolve, 30));
    expect(venues.listMine).toHaveBeenCalledTimes(1);
  });
});

describe("⛔ LA-14 — couche allumée, aucune session : la lecture refusée est RETENTÉE à l'ouverture du portillon", () => {
  it("la liste passe par « erreur » (le refus), puis, le membre adopté, par « prête » — l'application ne montre pas « indisponible »", async () => {
    const m = aMember({ hasPin: true });
    const staff = makeStaffServerDouble({ members: [m] });
    const venues = listeProtegee(staff);
    renderStaffApp({ staff, venues, app: <Probe />, gated: false });
    await waitFor(() => expect(etat()).toBe("error"));
    expect(venues.listMine).toHaveBeenCalledTimes(1);
    let resultat!: Awaited<ReturnType<StaffLayerValue["login"]>>;
    await act(async () => {
      resultat = await layer.login({ accountName: m.accountName, password: m.password });
    });
    // tant que l'écran n'a pas acquitté, la garde est fermée : aucune relecture
    expect(venues.listMine).toHaveBeenCalledTimes(1);
    await act(async () => layer.adopt(resultat.member));
    await waitFor(() => expect(etat()).toBe("ready"));
    expect(venues.listMine).toHaveBeenCalledTimes(2);
    await elementAttendu(() => screen.queryByTestId("liste"));
  });
});

describe("le verrouillage : une liste connue n'est pas relue en vain", () => {
  it("verrouillée puis ouverte de nouveau par le MÊME membre, la liste prête n'est pas relue", async () => {
    const m = aMember({ hasPin: true });
    const staff = makeStaffServerDouble({ members: [m], knownIds: [m.id], sessionMemberId: m.id });
    const venues = listeProtegee(staff);
    renderStaffApp({ staff, venues, app: <Probe />, gated: false });
    await waitFor(() => expect(etat()).toBe("ready"));
    await waitFor(() => expect(layer.gateOpen).toBe(true));
    await act(async () => layer.lock());
    await waitFor(() => expect(layer.gateOpen).toBe(false));
    let resultat!: Awaited<ReturnType<StaffLayerValue["login"]>>;
    await act(async () => {
      resultat = await layer.login({ accountName: m.accountName, password: m.password });
    });
    await act(async () => layer.adopt(resultat.member));
    await waitFor(() => expect(layer.gateOpen).toBe(true));
    await new Promise<void>((resolve) => setTimeout(resolve, 30));
    expect(etat()).toBe("ready");
    expect(venues.listMine).toHaveBeenCalledTimes(1);
  });
});
