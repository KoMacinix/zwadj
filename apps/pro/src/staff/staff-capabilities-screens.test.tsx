// Rang 64 (D362, L36-4d) — CE QUE CHACUN VOIT (R-3, Q2 (a), S-341, S-342). L'application ENTIÈRE : les vraies routes, la vraie garde, le vrai fournisseur du personnel, un faux serveur honnête.
//
// ⛔ Un EMPLOYÉ ne voit ni « Ma salle », ni « Ajouter une salle », ni « Paramètres » — ni grisés ni avec un refus : ABSENTS. L'adresse tapée d'un écran fermé montre un refus SANS monter la page (aucun appel de
// cette page). Un MANAGER voit tout ; la couche ÉTEINTE, l'application d'hier. Sous le verrou, le rôle retenu est celui du dernier membre identifié : rien ne change sous le voile.
// ⛔ Les verdicts s'écrivent en assertion native (D352) ; les libellés viennent des catalogues.
import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { messages } from "@zwadj/i18n";
import { laisserPasser } from "../test-support/client-doubles";
import { elementAttendu, elementPresent } from "../test-support/native-presence";
import { SALLE, liensDe, monterApplication, type Montage } from "../test-support/staff-capability-harness";
import { aMember } from "../test-support/staff-doubles";

const NAV = messages.fr.venue.ui.nav;
const PANNEAU = messages.fr.venue.ui.aside;
const MENU = messages.fr.account.ui.menu;
const S = messages.fr.staff.ui;
/** Les textes du refus d'écran. ⚠ Absents du catalogue AVANT le code : la sentinelle fait rougir par assertion, jamais par `TypeError`. */
const REFUS = (messages.fr.staff.ui as unknown as { denied?: { title: string; body: string; back: string } }).denied ?? { title: "(titre absent)", body: "(phrase absente)", back: "(retour absent)" };

afterEach(() => cleanup());

const enTete = () => screen.queryByRole("navigation", { name: NAV.label });
async function ouvre(options: Parameters<typeof monterApplication>[0] = {}) {
  const m = monterApplication(options);
  await elementAttendu(() => enTete() ?? screen.queryByRole("heading", { name: REFUS.title }));
  await laisserPasser(60);
  return m;
}
async function entreesDuMenu(): Promise<(string | null)[]> {
  fireEvent.click(elementPresent(() => screen.queryByRole("button", { name: MENU.trigger })));
  await elementAttendu(() => screen.queryByRole("menu"));
  return screen.queryAllByRole("menuitem").map((e) => e.textContent);
}
const refuse = () => screen.queryByRole("heading", { name: REFUS.title });

const NAV_EMPLOYE = [NAV.dashboard, NAV.requests, NAV.calendar, NAV.bookings];
const NAV_TOUT = [NAV.dashboard, NAV.myVenue, NAV.requests, NAV.calendar, NAV.bookings];
const PANNEAU_TOUT = [NAV.myVenue, NAV.requests, NAV.calendar, NAV.bookings];

describe("⛔ R-3, Q2 (a) — l'EMPLOYÉ : ce qu'il ne peut pas utiliser n'est PAS rendu", () => {
  it("la navigation : quatre entrées, sans « Ma salle »", async () => {
    await ouvre();
    expect(liensDe(NAV.label)).toEqual(NAV_EMPLOYE);
  });
  it("le panneau du tableau de bord : sans « Ma salle »", async () => {
    await ouvre();
    expect(liensDe(PANNEAU.navLabel)).toEqual([NAV.requests, NAV.calendar, NAV.bookings]);
  });
  it("le menu du compte : ni « Ajouter une salle » ni « Paramètres » ; ses trois sorties", async () => {
    await ouvre();
    expect(await entreesDuMenu()).toEqual([S.menu.changePassword, S.menu.lock, S.menu.leave]);
  });
  it("sans aucune salle, le tableau de bord le dit SANS proposer d'en créer une", async () => {
    await ouvre({ salles: [] });
    await elementAttendu(() => screen.queryByText(messages.fr.venue.ui.scope.none));
    expect(screen.queryByRole("link", { name: messages.fr.venue.ui.scope.create })).toBeNull();
  });
  it.each(["/", "/demandes", "/calendrier", "/reservations"])("il OUVRE %s : aucun refus d'écran", async (route) => {
    await ouvre({ route });
    expect(refuse()).toBeNull();
    expect(enTete()).not.toBeNull();
  });
});

describe("⛔ S-341 — l'adresse d'un écran fermé : un refus, la page NON montée, un retour au tableau de bord", () => {
  const FERMES: [string, (m: Montage) => unknown, unknown][] = [
    ["/salles", () => screen.queryByRole("heading", { level: 1, name: NAV.myVenue }), null],
    ["/salles/nouvelle", () => screen.queryByRole("heading", { name: messages.fr.venue.ui.form.createTitle }), null],
    ["/salles/v1", (m) => (m.venues.getMine as unknown as { mock: { calls: unknown[] } }).mock.calls.length, 0],
    ["/compte", (m) => m.chemins().filter((c) => c.startsWith("/me/")), []]
  ];
  it.each(FERMES)("%s", async (route, temoin, attendu) => {
    const m = await ouvre({ route });
    expect(refuse()).not.toBeNull();
    expect(screen.queryByText(REFUS.body)).not.toBeNull();
    expect(screen.queryByRole("link", { name: REFUS.back })?.getAttribute("href")).toBe("/");
    expect(temoin(m)).toEqual(attendu);
  });
});

describe("le MANAGER voit tout (comme aujourd'hui) — garde posée", () => {
  it("la navigation, le panneau et le menu complets", async () => {
    await ouvre({ role: "MANAGER" });
    expect(liensDe(NAV.label)).toEqual(NAV_TOUT);
    expect(liensDe(PANNEAU.navLabel)).toEqual(PANNEAU_TOUT);
    expect(await entreesDuMenu()).toEqual([messages.fr.venue.ui.list.new, MENU.settings, S.menu.changePassword, S.menu.lock, S.menu.leave]);
  });
  it.each(["/", "/salles", "/salles/nouvelle", "/salles/v1", "/compte", "/demandes", "/calendrier", "/reservations"])("%s s'ouvre sans refus", async (route) => {
    await ouvre({ role: "MANAGER", route });
    expect(refuse()).toBeNull();
  });
  it("sans aucune salle, « Créer ma salle » est offert", async () => {
    await ouvre({ role: "MANAGER", salles: [] });
    await elementAttendu(() => screen.queryByRole("link", { name: messages.fr.venue.ui.scope.create }));
  });
});

describe("la couche ÉTEINTE : l'application d'hier — garde posée", () => {
  it("la navigation, le panneau et le menu d'hier (trois entrées)", async () => {
    await ouvre({ role: null });
    expect(liensDe(NAV.label)).toEqual(NAV_TOUT);
    expect(liensDe(PANNEAU.navLabel)).toEqual(PANNEAU_TOUT);
    expect(await entreesDuMenu()).toEqual([messages.fr.venue.ui.list.new, MENU.settings, messages.fr.auth.ui.header.logout]);
  });
  it.each(["/salles", "/salles/v1", "/compte"])("%s s'ouvre sans refus", async (route) => {
    await ouvre({ role: null, route });
    expect(refuse()).toBeNull();
  });
});

describe("⛔ S-342 — sous le VERROU, le rôle retenu est celui du dernier membre identifié", () => {
  const boite = () => screen.queryByRole("dialog", { name: S.pin.lockedTitle });
  const champPin = () => screen.queryByLabelText(S.pin.label);
  const retourFocus = () => act(() => void fireEvent(window, new Event("focus")));
  /** La session s'arrête côté serveur et l'onglet revient : la lecture de K-17 ne rend plus personne. */
  async function verrouille(m: Montage) {
    m.staff.actElsewhere((s) => void (s.sessionMemberId = null));
    await retourFocus();
    await elementAttendu(boite);
    await laisserPasser(30);
  }
  /** Les liens de la navigation du haut, y compris masquée et inerte sous le voile. */
  const liensCaches = () => Array.from(document.querySelectorAll("nav.pro-nav a")).map((a) => a.textContent);
  const tapePin = async (pin: string) => {
    fireEvent.change(elementPresent(champPin), { target: { value: pin } });
    await laisserPasser(60);
  };

  it("sous le voile, la navigation d'un employé reste sans « Ma salle »", async () => {
    const m = await ouvre();
    await verrouille(m);
    expect(liensCaches()).toEqual(NAV_EMPLOYE);
  });
  it("la saisie d'un Manager survit à son propre déverrouillage (la page n'a pas changé sous le voile)", async () => {
    const m = await ouvre({ role: "MANAGER", route: "/compte" });
    const champ = () => screen.queryByLabelText(messages.fr.account.ui.profile.businessName) as HTMLInputElement | null;
    await elementAttendu(champ);
    fireEvent.change(elementPresent(champ), { target: { value: "Nom en cours" } });
    await verrouille(m);
    await tapePin(m.staff.members[0]!.pin);
    expect(boite()).toBeNull();
    expect((elementPresent(champ) as HTMLInputElement).value).toBe("Nom en cours");
  });
  it("un AUTRE membre qui déverrouille donne SES entrées : l'employé puis le Manager voit « Ma salle »", async () => {
    const m = await ouvre();
    const chef = aMember({ role: "MANAGER", hasPin: true, pin: "8642", accountName: "Chef de salle" });
    m.staff.actElsewhere((s) => {
      s.members.push(chef);
      s.knownIds.push(chef.id);
    });
    await verrouille(m);
    fireEvent.click(elementPresent(() => screen.queryByText(S.pin.chooseOther)));
    await elementAttendu(() => screen.queryByText(chef.accountName));
    fireEvent.click(elementPresent(() => screen.queryByText(chef.accountName)).closest("button") as HTMLButtonElement);
    await elementAttendu(champPin);
    await tapePin(chef.pin);
    await elementAttendu(() => (boite() === null ? document.body : null));
    expect(liensDe(NAV.label)).toEqual(NAV_TOUT);
  });
});

describe("la salle de test est celle du montage (calibration du détecteur de liens)", () => {
  it("`liensDe` rend une liste VIDE pour une navigation qui n'existe pas", async () => {
    await ouvre({ salles: [SALLE()] });
    expect(liensDe("navigation inconnue")).toEqual([]);
  });
});
