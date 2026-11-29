// Rang 61 (D359, L36-4a) — P8 : LE MENU DE COMPTE ET SES DEUX SORTIES (« Verrouiller », « Quitter ce poste »), et « Changer mon mot de passe » (S-303, S-305).
//
// ⛔ Couche éteinte, le menu est CELUI D'AUJOURD'HUI — mesuré par l'égalité des entrées avec ce que les catalogues disent (LA-25), pas par une liste recopiée. Couche active, « Se déconnecter » devient « Quitter ce poste »
// (K-16 d'abord, puis la déconnexion du compte), et deux entrées s'ajoutent. Les verdicts sont natifs.
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { messages } from "@zwadj/i18n";
import { ProHeader } from "../shell/pro-header";
import { elementAttendu } from "../test-support/native-presence";
import { aMember, makeStaffServerDouble } from "../test-support/staff-doubles";
import { renderStaffApp } from "../test-support/staff-harness";

const T = messages.fr.staff.ui;
const declencheur = () => screen.getByRole("button", { name: messages.fr.account.ui.menu.trigger });
const entrees = () => screen.queryAllByRole("menuitem").map((e) => e.textContent);
// Rang 62 (D360) : sur un poste RECONNU, l'écran d'identification est le choix du membre ou l'écran de verrouillage (lot b) — plus le seul formulaire du mot de passe (S-310 du lot a). La mesure ne change pas : un écran
// d'identification s'affiche, et rien de l'application.
const entree = () => screen.queryByText(T.entry.title) ?? screen.queryByText(T.pin.lockedTitle) ?? screen.queryByText(T.pin.title);

afterEach(() => cleanup());

async function ouvreMenu(staff: ReturnType<typeof makeStaffServerDouble>) {
  const r = renderStaffApp({ staff, app: <ProHeader /> });
  await elementAttendu(() => screen.queryByRole("button", { name: messages.fr.account.ui.menu.trigger }));
  fireEvent.click(declencheur());
  await elementAttendu(() => screen.queryByRole("menu"));
  return r;
}
const actif = () => {
  const m = aMember({ hasPin: true });
  return makeStaffServerDouble({ members: [m], knownIds: [m.id], sessionMemberId: m.id });
};

describe("couche éteinte : le menu d'aujourd'hui, à l'identique", () => {
  it("trois entrées, dans l'ordre : « Ajouter une salle », « Paramètres », « Se déconnecter » — dérivées des catalogues", async () => {
    await ouvreMenu(makeStaffServerDouble({ enabled: false }));
    expect(entrees()).toEqual([messages.fr.venue.ui.list.new, messages.fr.account.ui.menu.settings, messages.fr.auth.ui.header.logout]);
  });
  it("« Se déconnecter » déconnecte le compte et n'appelle JAMAIS le personnel (K-16 n'a pas de session à fermer)", async () => {
    const staff = makeStaffServerDouble({ enabled: false });
    const { auth } = await ouvreMenu(staff);
    fireEvent.click(screen.getByRole("menuitem", { name: messages.fr.auth.ui.header.logout }));
    await waitFor(() => expect(auth.logout).toHaveBeenCalledTimes(1));
    expect(staff.count("logout")).toBe(0);
  });
});

describe("couche active : deux sorties et un changement de mot de passe", () => {
  it("cinq entrées : les trois d'hier, « Changer mon mot de passe », « Verrouiller », « Quitter ce poste » — SANS « Se déconnecter »", async () => {
    await ouvreMenu(actif());
    expect(entrees()).toEqual([messages.fr.venue.ui.list.new, messages.fr.account.ui.menu.settings, T.menu.changePassword, T.menu.lock, T.menu.leave]);
    expect(entrees().includes(messages.fr.auth.ui.header.logout)).toBe(false);
  });
  it("« Verrouiller » : K-16 est appelé, l'écran d'identification s'affiche, le compte commun reste connecté", async () => {
    const staff = actif();
    const { auth } = await ouvreMenu(staff);
    fireEvent.click(screen.getByRole("menuitem", { name: T.menu.lock }));
    await elementAttendu(entree);
    expect(staff.count("logout")).toBe(1);
    expect(auth.logout).toHaveBeenCalledTimes(0);
  });
  it("« Quitter ce poste » : K-16 PUIS la déconnexion du compte (ME-15)", async () => {
    const staff = actif();
    const { auth } = await ouvreMenu(staff);
    fireEvent.click(screen.getByRole("menuitem", { name: T.menu.leave }));
    await waitFor(() => expect(auth.logout).toHaveBeenCalledTimes(1));
    expect(staff.count("logout")).toBe(1);
  });
  it("« Changer mon mot de passe » ouvre la boîte de dialogue du changement volontaire", async () => {
    await ouvreMenu(actif());
    fireEvent.click(screen.getByRole("menuitem", { name: T.menu.changePassword }));
    await elementAttendu(() => document.querySelector("[role='dialog']"));
    expect(screen.queryByText(T.password.voluntaryIntro)).not.toBeNull();
  });
});
