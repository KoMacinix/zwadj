// Rang 61 (D359, L36-4a) — P3 : LE CHANGEMENT DE MOT DE PASSE, obligatoire (écran de la garde) et volontaire (boîte de dialogue du menu).
//
// ⛔ Ce qui est mesuré, en français d'abord : tant que le mot de passe est à changer, RIEN d'autre n'est accessible (l'application n'est pas montée) ; la confirmation est vérifiée à l'écran ; les refus du serveur (mot de passe
// actuel faux, réutilisé, trop courant) s'affichent comme des REFUS, jamais comme une panne (ME-6) ; le PIN neuf, quand le serveur en rend un, passe par l'écran du secret ; le changement volontaire ne coûte rien de plus (S-305).
import { act, cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { messages } from "@zwadj/i18n";
import { elementAttendu } from "../test-support/native-presence";
import { ApiError, FAKE_NEW_PIN, NetworkError, aMember, makeStaffServerDouble } from "../test-support/staff-doubles";
import { APP_TESTID, renderStaffApp } from "../test-support/staff-harness";
import { StaffPasswordDialog } from "./staff-password-dialog";

const T = messages.fr.staff.ui;
const E = messages.fr.staff.errors;
const AV = messages.fr.auth.validation;
const NOUVEAU = "Nouveau-mot-de-passe-9";
const app = () => screen.queryByTestId(APP_TESTID);
const ecran = () => screen.queryByText(T.password.title);

afterEach(() => cleanup());

async function ouvreObligatoire(over: Parameters<typeof aMember>[0] = {}) {
  const m = aMember({ mustChangePassword: true, ...over });
  const staff = makeStaffServerDouble({ members: [m], knownIds: [m.id], sessionMemberId: m.id });
  const r = renderStaffApp({ staff });
  await elementAttendu(ecran);
  return { m, ...r };
}
const saisit = (actuel: string, nouveau: string, confirmation: string) => {
  fireEvent.change(screen.getByLabelText(T.password.current), { target: { value: actuel } });
  fireEvent.change(screen.getByLabelText(T.password.new), { target: { value: nouveau } });
  fireEvent.change(screen.getByLabelText(T.password.confirm), { target: { value: confirmation } });
};
const envoie = () => fireEvent.click(screen.getByRole("button", { name: T.password.submit }));

describe("le changement OBLIGATOIRE", () => {
  it("l'application n'est PAS montée tant que le mot de passe n'est pas changé ; « Quitter ce poste » reste offert", async () => {
    await ouvreObligatoire();
    expect(app()).toBeNull();
    expect(screen.queryByRole("button", { name: T.entry.leave })).not.toBeNull();
    expect(screen.queryByText(T.password.mandatoryIntro)).not.toBeNull();
  });
  it("champs natifs : `required`, `autocomplete` « current-password » puis « new-password » (D32)", async () => {
    await ouvreObligatoire();
    const [actuel, nouveau, confirmation] = [T.password.current, T.password.new, T.password.confirm].map((l) => screen.getByLabelText(l) as HTMLInputElement);
    expect([actuel!.required, nouveau!.required, confirmation!.required]).toEqual([true, true, true]);
    expect([actuel!.getAttribute("autocomplete"), nouveau!.getAttribute("autocomplete"), confirmation!.getAttribute("autocomplete")]).toEqual(["current-password", "new-password", "new-password"]);
  });
  it("la confirmation qui ne correspond pas est refusée à l'écran, SANS appel du serveur", async () => {
    const { m, staff } = await ouvreObligatoire();
    saisit(m.password, NOUVEAU, `${NOUVEAU}x`);
    envoie();
    await elementAttendu(() => screen.queryByText(T.password.mismatch));
    expect(staff.count("changePassword")).toBe(0);
  });
  it("un nouveau mot de passe qui ne suit pas la politique est refusé à l'écran avec le message du catalogue", async () => {
    const { m, staff } = await ouvreObligatoire();
    saisit(m.password, "court", "court");
    envoie();
    await elementAttendu(() => screen.queryByText(AV.passwordTooShort));
    expect(staff.count("changePassword")).toBe(0);
  });
  it("⛔ le mot de passe actuel faux, un mot de passe identique à l'ancien : des REFUS avec leur message, jamais « indisponible »", async () => {
    const { m } = await ouvreObligatoire();
    saisit("faux-faux-1", NOUVEAU, NOUVEAU);
    envoie();
    await elementAttendu(() => screen.queryByText(E.currentPasswordInvalid));
    expect(screen.queryByText(T.errors.outage)).toBeNull();
    saisit(m.password, m.password, m.password);
    envoie();
    await elementAttendu(() => screen.queryByText(E.passwordReused));
    expect(screen.queryByText(T.errors.outage)).toBeNull();
  });
  it("une panne et une limite de débit se lisent à part (ME-6)", async () => {
    const { m, staff } = await ouvreObligatoire();
    staff.failNext("changePassword", new NetworkError());
    saisit(m.password, NOUVEAU, NOUVEAU);
    envoie();
    await elementAttendu(() => screen.queryByText(T.errors.outage));
    staff.failNext("changePassword", new ApiError(429, "RATE_LIMITED", undefined));
    envoie();
    await elementAttendu(() => screen.queryByText(T.errors.rateLimited));
  });
  it("réussi, avec un PIN déjà valable : l'application s'ouvre tout de suite", async () => {
    const { m, staff } = await ouvreObligatoire({ hasPin: true });
    saisit(m.password, NOUVEAU, NOUVEAU);
    envoie();
    await elementAttendu(app);
    expect(staff.count("changePassword")).toBe(1);
    expect(screen.queryByText(T.secret.pinTitle)).toBeNull();
  });
  it("réussi, le serveur rend un PIN neuf : l'écran du secret d'abord, l'application APRÈS « Je l'ai noté » ; le PIN disparaît", async () => {
    const { m } = await ouvreObligatoire({ hasPin: false });
    saisit(m.password, NOUVEAU, NOUVEAU);
    envoie();
    await elementAttendu(() => screen.queryByText(FAKE_NEW_PIN));
    expect(app()).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: T.secret.ack }));
    await elementAttendu(app);
    expect(document.body.innerHTML.includes(FAKE_NEW_PIN)).toBe(false);
  });
  it("un double envoi ne part qu'UNE fois (le mot de passe actuel n'est pas consommé deux fois)", async () => {
    const { m, staff } = await ouvreObligatoire({ hasPin: true });
    const release = staff.hold("changePassword");
    saisit(m.password, NOUVEAU, NOUVEAU);
    const bouton = screen.getByRole("button", { name: T.password.submit });
    fireEvent.click(bouton);
    fireEvent.click(bouton);
    // un `submit` direct contourne le bouton désactivé (Entrée dans un champ, un script) : le formulaire n'envoie qu'UNE requête à la fois
    fireEvent.submit(document.querySelector("form") as HTMLFormElement);
    await waitFor(() => expect(staff.count("changePassword")).toBe(1));
    await act(async () => release());
    await elementAttendu(app);
    expect(staff.count("changePassword")).toBe(1);
  });
});

describe("le changement VOLONTAIRE (la boîte de dialogue du menu)", () => {
  async function ouvreDialogue() {
    const m = aMember({ hasPin: true });
    const staff = makeStaffServerDouble({ members: [m], knownIds: [m.id], sessionMemberId: m.id });
    let ferme = 0;
    renderStaffApp({ staff, app: <StaffPasswordDialog open onClose={() => (ferme += 1)} /> });
    await elementAttendu(ecran);
    return { m, staff, fermetures: () => ferme };
  }
  it("c'est une boîte de dialogue modale, nommée, avec les mêmes champs", async () => {
    await ouvreDialogue();
    const boite = document.querySelector("[role='dialog']");
    expect(boite).not.toBeNull();
    expect(boite?.getAttribute("aria-modal")).toBe("true");
    expect(boite?.getAttribute("aria-labelledby")).not.toBeNull();
    expect(screen.queryByText(T.password.voluntaryIntro)).not.toBeNull();
    expect(screen.queryByLabelText(T.password.current)).not.toBeNull();
  });
  it("réussi : le message de succès, puis « Fermer » ; le mot de passe a changé côté serveur", async () => {
    const { m, staff, fermetures } = await ouvreDialogue();
    saisit(m.password, NOUVEAU, NOUVEAU);
    envoie();
    await elementAttendu(() => screen.queryByText(T.password.done));
    expect(staff.members[0]?.password).toBe(NOUVEAU);
    fireEvent.click(screen.getByRole("button", { name: T.password.close }));
    expect(fermetures()).toBe(1);
  });
  it("« Annuler » ferme sans rien envoyer", async () => {
    const { staff, fermetures } = await ouvreDialogue();
    fireEvent.click(screen.getByRole("button", { name: T.password.cancel }));
    expect(fermetures()).toBe(1);
    expect(staff.count("changePassword")).toBe(0);
  });
});
