// SONDE D369 (R-4) — PIÈCE, jamais promue en test : CE QUE DEVIENT L'ÉCRAN DU PIN D'UN MEMBRE (P-PIN) QUAND LA SESSION SE TERMINE AILLEURS. La consigne : « MESURE aussi, sans rien changer, … et rapporte-le ». Copiée le
// temps d'une mesure dans `apps/pro/src/staff/`, jouée sur l'arbre du CODE du lot, puis RETIRÉE (l'arbre revérifié propre). Patron : la sonde LA-6 de D368.
// Quatre écrans montrent un PIN : (i) après K-15 (la connexion par mot de passe, à l'entrée) ; (ii) après K-14 (l'activation, dans la section « Équipe ») ; (iii) au changement OBLIGATOIRE du mot de passe (K-18) ;
// (iv) dans la boîte « Changer mon mot de passe » du menu (K-18, le changement volontaire). Pour chacun : le PIN est affiché (calibration), puis la session se termine AILLEURS et la fenêtre reprend le focus, puis un
// délai ; la sonde imprime si le PIN est ENCORE dans le document, l'écran que montre le portillon, et sa phase quand elle est lisible. Elle n'affirme rien : elle RAPPORTE.
// ⚠ Défaut d'instrument du PREMIER jeu (D298 — réparé, rejoué entièrement) : la phase était lue par un composant de l'APPLICATION, que le portillon ne monte pas à l'entrée ni au changement obligatoire — le cas (i)
// tombait en `TypeError`, le cas (iii) imprimait la phase du cas PRÉCÉDENT. Désormais la variable est remise à zéro à chaque cas, une phase non lue le DIT, et l'écran visible est rapporté à côté.
import { act, cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it } from "vitest";
import { messages } from "@zwadj/i18n";
import { ProHeader } from "../shell/pro-header";
import { FAKE_NEW_PIN, FAKE_PIN, aMember, makeStaffServerDouble, type StaffServerDouble } from "../test-support/staff-doubles";
import { renderStaffApp, settled } from "../test-support/staff-harness";
import { useStaffLayer, type StaffLayerValue } from "./staff-layer-context";
import { StaffTeamSection } from "./staff-team-section";

const FR = messages.fr;
const T = FR.staff.ui;
afterEach(() => cleanup());

let layer!: StaffLayerValue;
function Sonde() {
  layer = useStaffLayer();
  return null;
}
const pinAffiche = (pin: string) => Array.from(document.querySelectorAll(".staff-secret-value")).some((n) => n.textContent === pin);
const dansLeDocument = (pin: string) => document.documentElement.textContent?.includes(pin) === true;

async function laSessionFinitAilleurs(staff: StaffServerDouble) {
  staff.actElsewhere((s) => (s.sessionMemberId = null));
  act(() => void fireEvent(window, new Event("focus")));
  await act(async () => {
    await new Promise<void>((resolve) => setTimeout(resolve, 150));
  });
}
function ecranVisible(): string {
  const vus = [
    screen.queryByLabelText(T.entry.accountName) !== null ? "connexion du membre par mot de passe" : null,
    screen.queryByLabelText(T.pin.label) !== null ? "saisie du PIN" : null,
    screen.queryByRole("dialog", { name: T.pin.lockedTitle }) !== null ? "écran verrouillé" : null,
    screen.queryByLabelText(T.password.current) !== null ? "changement de mot de passe" : null
  ].filter((x) => x !== null);
  return vus.length > 0 ? vus.join(", ") : "aucun écran du portillon";
}
function rapporte(cas: string, pin: string) {
  const phase = (layer as StaffLayerValue | undefined)?.phase ?? "(non lue : l'application n'est pas montée)";
  console.info(`SONDE P-PIN ${cas} : PIN encore AFFICHÉ (écran du secret) : ${pinAffiche(pin)} ; PIN encore dans le document : ${dansLeDocument(pin)} ; écran du portillon : ${ecranVisible()} ; phase : ${phase}`);
}
beforeEach(() => {
  layer = undefined as unknown as StaffLayerValue;
});

it("sonde P-PIN (i) — après K-15, à l'entrée", async () => {
  const m = aMember({ accountName: "Sonde caisse", role: "EMPLOYEE", password: "Sonde-mdp-1", hasPin: false });
  const staff = makeStaffServerDouble({ members: [m], knownIds: [], sessionMemberId: null });
  renderStaffApp({ staff, app: <Sonde /> });
  await waitFor(() => expect(screen.queryByLabelText(T.entry.accountName)).not.toBeNull());
  fireEvent.change(screen.getByLabelText(T.entry.accountName), { target: { value: m.accountName } });
  fireEvent.change(screen.getByLabelText(T.entry.password), { target: { value: m.password } });
  fireEvent.click(screen.getByRole("button", { name: T.entry.submit }));
  await waitFor(() => expect(pinAffiche(FAKE_PIN)).toBe(true));
  await laSessionFinitAilleurs(staff);
  rapporte("(i) après K-15", FAKE_PIN);
});

it("sonde P-PIN (ii) — après K-14, dans la section « Équipe »", async () => {
  const staff = makeStaffServerDouble({ enabled: false, members: [], knownIds: [], sessionMemberId: null });
  renderStaffApp({ staff, app: <><Sonde /><StaffTeamSection /></> });
  fireEvent.click(await screen.findByRole("button", { name: T.team.start }));
  fireEvent.change(screen.getByLabelText(T.team.accountName), { target: { value: "Sonde responsable" } });
  const champs = screen.getAllByLabelText(new RegExp(T.team.password.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  fireEvent.change(champs[0]!, { target: { value: "Sonde-mdp-Responsable-2" } });
  fireEvent.change(screen.getByLabelText(T.team.confirmation), { target: { value: "Sonde-mdp-Responsable-2" } });
  fireEvent.click(screen.getByRole("button", { name: T.team.submit }));
  const boite = await screen.findByRole("dialog");
  fireEvent.click(within(boite).getByRole("button", { name: T.team.confirmCta }));
  await waitFor(() => expect(pinAffiche(FAKE_PIN)).toBe(true));
  await laSessionFinitAilleurs(staff);
  rapporte("(ii) après K-14", FAKE_PIN);
});

it("sonde P-PIN (iii) — au changement OBLIGATOIRE du mot de passe (K-18 rend un PIN : celui du membre n'est plus valable)", async () => {
  const m = aMember({ accountName: "Sonde nouveau", role: "EMPLOYEE", password: "Sonde-temp-3", hasPin: true, mustChangePassword: true });
  const staff = makeStaffServerDouble({ members: [m], knownIds: [m.id], sessionMemberId: m.id });
  renderStaffApp({ staff, app: <Sonde /> });
  await waitFor(() => expect(screen.queryByLabelText(T.password.current)).not.toBeNull());
  await settled(staff);
  staff.actElsewhere(() => (m.hasPin = false)); // le PIN du membre a expiré pendant la session : K-18 en rendra un neuf
  fireEvent.change(screen.getByLabelText(T.password.current), { target: { value: m.password } });
  fireEvent.change(screen.getByLabelText(T.password.new), { target: { value: "Sonde-neuf-3" } });
  fireEvent.change(screen.getByLabelText(T.password.confirm), { target: { value: "Sonde-neuf-3" } });
  fireEvent.click(screen.getByRole("button", { name: T.password.submit }));
  await waitFor(() => expect(pinAffiche(FAKE_NEW_PIN)).toBe(true));
  await laSessionFinitAilleurs(staff);
  rapporte("(iii) au changement obligatoire", FAKE_NEW_PIN);
});

it("sonde P-PIN (iv) — dans la boîte « Changer mon mot de passe » du menu (K-18 volontaire, le PIN du membre n'était plus valable)", async () => {
  const m = aMember({ accountName: "Sonde responsable 4", role: "MANAGER", password: "Sonde-mdp-4", hasPin: false });
  const staff = makeStaffServerDouble({ members: [m], knownIds: [m.id], sessionMemberId: m.id });
  renderStaffApp({ staff, app: <><Sonde /><ProHeader /></> });
  fireEvent.click(await screen.findByRole("button", { name: FR.account.ui.menu.trigger }));
  fireEvent.click(screen.getByRole("menuitem", { name: T.menu.changePassword }));
  const boite = await screen.findByRole("dialog", { name: T.password.title });
  fireEvent.change(within(boite).getByLabelText(T.password.current), { target: { value: m.password } });
  fireEvent.change(within(boite).getByLabelText(T.password.new), { target: { value: "Sonde-neuf-4" } });
  fireEvent.change(within(boite).getByLabelText(T.password.confirm), { target: { value: "Sonde-neuf-4" } });
  fireEvent.click(within(boite).getByRole("button", { name: T.password.submit }));
  await waitFor(() => expect(pinAffiche(FAKE_NEW_PIN)).toBe(true));
  await laSessionFinitAilleurs(staff);
  rapporte("(iv) dans la boîte du menu", FAKE_NEW_PIN);
});
