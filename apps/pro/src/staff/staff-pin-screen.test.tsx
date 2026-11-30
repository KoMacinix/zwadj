// Rang 62 (D360, L36-4b) — P4, P5 : LE CHOIX DU MEMBRE ET LE PIN, sur un poste RECONNU.
//
// ⛔ Ce qui est mesuré, en français d'abord : l'écran n'offre QUE les membres reconnus sur ce poste (DR5) ; le champ du PIN est un champ `password` numérique, sans `maxlength` (un collage long ne doit pas être rogné AVANT
// la règle), distinct du mot de passe ; l'envoi part UNE fois, à la dernière frappe, jamais deux (ME-10) ; les chiffres arabo-indiens sont convertis (S-301) ; le PIN tapé n'est NULLE PART après l'envoi — ni dans le
// DOM (React recopie la valeur d'un champ contrôlé dans l'attribut), ni dans l'adresse, l'historique, un stockage (R-4) ; trois PIN faux, puis le bon refusé du MÊME message (le verrou, que l'écran ne peut pas voir) ;
// l'aide « trois essais » est PERMANENTE et ne compte jamais (S-302) ; un refus, une limite de débit et une panne se lisent trois fois différemment (ME-6) ; le déblocage est une connexion par mot de passe qui rend un
// PIN neuf, montré UNE fois.
// ⛔ Les verdicts de présence s'écrivent par `queryBy…` + assertion native (D352) ; `getBy…` ne sert qu'à interagir.
import { act, cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { messages } from "@zwadj/i18n";
import { elementAttendu, elementPresent } from "../test-support/native-presence";
import { ApiError, FAKE_NEW_PIN, NetworkError, aMember, makeStaffServerDouble, type FakeMember } from "../test-support/staff-doubles";
import { APP_TESTID, renderStaffApp } from "../test-support/staff-harness";

const T = messages.fr.staff.ui;
const E = messages.fr.staff.errors;
const app = () => screen.queryByTestId(APP_TESTID);
const titre = () => screen.queryByText(T.pin.title);

afterEach(() => cleanup());

async function ouvre(options: { known?: "deux" | "un" } = {}) {
  const m1 = aMember({ hasPin: true, pin: "2468", accountName: "Karima caisse" });
  const m2 = aMember({ hasPin: true, pin: "1357", role: "EMPLOYEE", accountName: "Yacine salle" });
  const inconnue = aMember({ hasPin: true, accountName: "Zohra absente" });
  const staff = makeStaffServerDouble({ members: [m1, m2, inconnue], knownIds: options.known === "un" ? [m1.id] : [m1.id, m2.id] });
  const r = renderStaffApp({ staff });
  await elementAttendu(options.known === "un" ? () => screen.queryByLabelText(T.pin.label) : titre);
  return { m1, m2, inconnue, ...r };
}
const choisit = (m: FakeMember) => fireEvent.click(elementPresent(() => screen.queryByText(m.accountName)).closest("button") as HTMLButtonElement);
const champ = () => screen.getByLabelText(T.pin.label) as HTMLInputElement;
const tape = (valeur: string) => fireEvent.change(champ(), { target: { value: valeur } });
const alerte = () => document.querySelector("[role='alert']");

describe("P4 — le choix du membre : QUE les membres reconnus sur ce poste (DR5)", () => {
  it("un poste reconnu n'offre ni le formulaire du mot de passe ni un membre inconnu de ce poste : la liste, avec le nom et le rôle", async () => {
    const { m1, m2, inconnue } = await ouvre();
    expect(screen.queryByText(m1.accountName)).not.toBeNull();
    expect(screen.queryByText(m2.accountName)).not.toBeNull();
    expect(screen.queryByText(inconnue.accountName)).toBeNull();
    expect(screen.queryByText(T.pin.roleManager)).not.toBeNull();
    expect(screen.queryByText(T.pin.roleEmployee)).not.toBeNull();
    expect(screen.queryByLabelText(T.entry.accountName)).toBeNull();
    expect(screen.queryByLabelText(T.pin.label)).toBeNull();
    expect(app()).toBeNull();
  });
  it("⛔ la liste ne porte rien d'autre que le nom et le rôle : ni identifiant, ni PIN, ni mot de passe dans le document", async () => {
    const { m1, m2 } = await ouvre();
    const html = document.body.innerHTML;
    for (const secret of [m1.id, m2.id, m1.pin, m2.pin, m1.password, m2.password]) expect(html.includes(secret), secret).toBe(false);
  });
  it("un seul membre reconnu : il est choisi d'office, le champ est là, « Choisir un autre membre » n'est pas offert (S-326)", async () => {
    const { m1 } = await ouvre({ known: "un" });
    expect(screen.queryByLabelText(T.pin.label)).not.toBeNull();
    expect(screen.queryByText(T.pin.forMember.replace("{name}", m1.accountName))).not.toBeNull();
    expect(screen.queryByText(T.pin.chooseOther)).toBeNull();
  });
  it("deux membres reconnus : « Choisir un autre membre » ramène à la liste", async () => {
    const { m1 } = await ouvre();
    choisit(m1);
    await elementAttendu(() => screen.queryByLabelText(T.pin.label));
    fireEvent.click(elementPresent(() => screen.queryByText(T.pin.chooseOther)));
    await elementAttendu(titre);
    expect(screen.queryByLabelText(T.pin.label)).toBeNull();
  });
});

describe("ME-9, ME-8, ME-17 — le champ du PIN", () => {
  it("un champ `password` NUMÉRIQUE, sans saisie semi-automatique, de nom distinct, de gauche à droite, SANS `maxlength`, avec un libellé VISIBLE (D143)", async () => {
    const { m1 } = await ouvre();
    choisit(m1);
    const c = await elementAttendu(() => screen.queryByLabelText(T.pin.label) as HTMLInputElement | null);
    expect(c.type).toBe("password");
    expect(c.getAttribute("inputmode")).toBe("numeric");
    expect(c.getAttribute("autocomplete")).toBe("off");
    expect(c.getAttribute("name")).toBe("staff-pin");
    expect(c.getAttribute("dir")).toBe("ltr");
    expect(c.hasAttribute("maxlength")).toBe(false);
    expect(document.querySelector(`label[for="${c.id}"]`)).not.toBeNull();
  });
  it("le focus entre DANS le champ (ME-17), et le membre choisi est nommé", async () => {
    const { m1 } = await ouvre();
    choisit(m1);
    const c = await elementAttendu(() => screen.queryByLabelText(T.pin.label) as HTMLInputElement | null);
    expect(document.activeElement === c).toBe(true);
    expect(screen.queryByText(T.pin.forMember.replace("{name}", m1.accountName))).not.toBeNull();
  });
});

describe("S-301, ME-10 — l'envoi : à la dernière frappe, UNE seule fois", () => {
  it("avant la dernière frappe rien ne part ; à la dernière, K-23 reçoit le membre et le PIN, et l'application s'ouvre", async () => {
    const { m1, staff } = await ouvre();
    choisit(m1);
    for (const partiel of ["2", "24", "246"]) {
      tape(partiel);
      expect(staff.count("pinLogin")).toBe(0);
    }
    tape("2468");
    await elementAttendu(app);
    expect(staff.count("pinLogin")).toBe(1);
    expect(staff.calls.find((c) => c[0] === "pinLogin")?.[1]).toEqual({ memberId: m1.id, pin: "2468" });
    expect(screen.queryByLabelText(T.pin.label)).toBeNull();
  });
  it("⛔ des chiffres ARABO-INDIENS sont convertis AVANT l'envoi : K-23 reçoit « 2468 »", async () => {
    const { m1, staff } = await ouvre();
    choisit(m1);
    tape("٢٤٦٨");
    await elementAttendu(app);
    expect(staff.calls.find((c) => c[0] === "pinLogin")?.[1]).toEqual({ memberId: m1.id, pin: "2468" });
  });
  it("⛔ ME-10 : deux déclenchements dans le même tour, la réponse retenue : UN seul appel — c'est un essai sur trois qu'on ne perd pas", async () => {
    const { m1, staff } = await ouvre();
    choisit(m1);
    const c = champ();
    const release = staff.hold("pinLogin");
    act(() => {
      fireEvent.change(c, { target: { value: "2468" } });
      fireEvent.change(c, { target: { value: "2468" } });
      fireEvent.submit(c.closest("form") as HTMLFormElement);
    });
    await waitFor(() => expect(staff.count("pinLogin")).toBe(1));
    release();
    await elementAttendu(app);
    expect(staff.count("pinLogin")).toBe(1);
  });
  it("pendant l'envoi le champ est désactivé et dit qu'il vérifie ; il est de nouveau saisissable après un refus", async () => {
    const { m1, staff } = await ouvre();
    choisit(m1);
    const release = staff.hold("pinLogin");
    tape("9999");
    await waitFor(() => expect(staff.count("pinLogin")).toBe(1));
    expect(champ().disabled).toBe(true);
    expect(screen.queryByText(T.pin.checking)).not.toBeNull();
    release();
    await elementAttendu(alerte);
    expect(champ().disabled).toBe(false);
    expect(document.activeElement === champ()).toBe(true);
  });
});

describe("R-4 — le PIN tapé n'est nulle part après l'envoi", () => {
  it("⛔ PENDANT l'envoi (réponse retenue) : le champ est vide et le PIN n'est pas dans le document (React recopie la valeur d'un champ contrôlé dans l'attribut)", async () => {
    const { m1, staff } = await ouvre();
    choisit(m1);
    const release = staff.hold("pinLogin");
    tape("2468");
    await waitFor(() => expect(staff.count("pinLogin")).toBe(1));
    expect(champ().value).toBe("");
    expect(document.body.innerHTML.includes("2468")).toBe(false);
    release();
    await elementAttendu(app);
  });
  it("après un refus : le champ est vide, le PIN n'est pas dans le document", async () => {
    const { m1 } = await ouvre();
    choisit(m1);
    tape("0000");
    await elementAttendu(alerte);
    expect(champ().value).toBe("");
    expect(document.body.innerHTML.includes("0000")).toBe(false);
  });
  it("après un succès : ni le document, ni l'adresse, ni l'historique, ni un stockage ne portent le PIN", async () => {
    const { m1 } = await ouvre();
    choisit(m1);
    tape("2468");
    await elementAttendu(app);
    expect(document.body.innerHTML.includes("2468")).toBe(false);
    expect(window.location.href.includes("2468")).toBe(false);
    expect(JSON.stringify(window.history.state ?? null).includes("2468")).toBe(false);
    expect(JSON.stringify({ ...window.localStorage }).includes("2468")).toBe(false);
    expect(JSON.stringify({ ...window.sessionStorage }).includes("2468")).toBe(false);
  });
});

describe("P5, S-302 — trois PIN faux, l'aide permanente, le verrou, le déblocage par le mot de passe", () => {
  it("⛔ l'aide « trois essais au plus » est là AVANT toute saisie, après chaque refus, et ne compte jamais : le même texte à l'octet", async () => {
    const { m1 } = await ouvre();
    expect(screen.queryAllByText(T.pin.help).length).toBe(1);
    choisit(m1);
    await elementAttendu(() => screen.queryByLabelText(T.pin.label));
    expect(screen.queryAllByText(T.pin.help).length).toBe(1);
    const aides: string[] = [];
    for (const faux of ["0001", "0002", "0003"]) {
      tape(faux);
      await waitFor(() => expect(champ().disabled).toBe(false));
      expect(screen.queryAllByText(T.pin.help).length).toBe(1);
      aides.push(screen.getByText(T.pin.help).textContent ?? "");
    }
    expect(new Set(aides).size).toBe(1);
    expect(document.body.textContent?.match(/restant|reste\s+\d|\d\s+essai|\d\s+tentative/i) ?? null).toBeNull();
  });
  it("⛔ trois PIN faux, puis le BON : refusé du MÊME message, à l'octet — l'écran ne peut pas voir que le PIN est verrouillé", async () => {
    const { m1, staff } = await ouvre();
    choisit(m1);
    const messagesVus: string[] = [];
    for (const faux of ["0001", "0002", "0003", "2468"]) {
      tape(faux);
      await waitFor(() => expect(staff.count("pinLogin")).toBe(messagesVus.length + 1));
      await waitFor(() => expect(champ().disabled).toBe(false));
      messagesVus.push(elementPresent(alerte).textContent ?? "");
    }
    expect(new Set(messagesVus).size).toBe(1);
    expect(messagesVus[0]).toBe(T.pin.refused);
    expect(m1.pinLocked).toBe(true);
    expect(app()).toBeNull();
  });
  it("« Me connecter avec mon mot de passe » est TOUJOURS visible (la liste, le champ) et mène au formulaire du mot de passe, d'où l'on peut revenir au choix du membre", async () => {
    const { m1 } = await ouvre();
    expect(screen.queryByText(T.pin.usePassword)).not.toBeNull();
    choisit(m1);
    await elementAttendu(() => screen.queryByLabelText(T.pin.label));
    expect(screen.queryByText(T.pin.usePassword)).not.toBeNull();
    fireEvent.click(elementPresent(() => screen.queryByText(T.pin.usePassword)));
    await elementAttendu(() => screen.queryByLabelText(T.entry.accountName));
    expect(screen.queryByLabelText(T.pin.label)).toBeNull();
    // présence NATIVE (D352) : une requête de Testing Library qui lève n'est pas une morsure — relevé par la découverte, cible W-2, correction déclarée
    fireEvent.click(elementPresent(() => screen.queryByText(T.entry.backToPin)));
    await elementAttendu(titre);
  });
  it("⛔ le déblocage : le mot de passe rend un PIN NEUF, montré UNE fois (un seul bouton), puis l'application s'ouvre et le PIN neuf n'est plus nulle part", async () => {
    const { m1, staff } = await ouvre();
    choisit(m1);
    for (const faux of ["0001", "0002", "0003"]) {
      tape(faux);
      await waitFor(() => expect(staff.count("pinLogin")).toBe(["0001", "0002", "0003"].indexOf(faux) + 1));
      await waitFor(() => expect(champ().disabled).toBe(false));
    }
    fireEvent.click(elementPresent(() => screen.queryByText(T.pin.usePassword)));
    await elementAttendu(() => screen.queryByLabelText(T.entry.accountName));
    fireEvent.change(screen.getByLabelText(T.entry.accountName), { target: { value: m1.accountName } });
    fireEvent.change(screen.getByLabelText(T.entry.password), { target: { value: m1.password } });
    fireEvent.click(screen.getByRole("button", { name: T.entry.submit }));
    await elementAttendu(() => screen.queryByText(FAKE_NEW_PIN));
    expect(screen.queryAllByRole("button").map((b) => b.textContent)).toEqual([T.secret.ack]);
    expect(m1.pinLocked).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: T.secret.ack }));
    await elementAttendu(app);
    expect(document.body.innerHTML.includes(FAKE_NEW_PIN)).toBe(false);
  });
});

describe("ME-6 — un refus, une limite de débit et une panne se lisent trois fois différemment, et jamais comme la même chose", () => {
  async function lit(erreur: Error): Promise<string> {
    const { m1, staff } = await ouvre();
    staff.failNext("pinLogin", erreur);
    choisit(m1);
    tape("2468");
    return ((await elementAttendu(alerte)).textContent ?? "").trim();
  }
  it("PIN refusé : le message du PIN ; 429 : la limite de débit ; réseau coupé ou 5xx : la panne", async () => {
    const refus = await lit(new ApiError(401, "STAFF_INVALID_CREDENTIALS", E.invalidCredentials));
    cleanup();
    const limite = await lit(new ApiError(429, "RATE_LIMITED", undefined));
    cleanup();
    const reseau = await lit(new NetworkError());
    cleanup();
    const cinq = await lit(new ApiError(503, "UNKNOWN", undefined));
    expect(refus).toBe(T.pin.refused);
    expect(limite).toBe(T.errors.rateLimited);
    expect(reseau).toBe(T.errors.outage);
    expect(cinq).toBe(T.errors.outage);
    expect(new Set([refus, limite, reseau]).size).toBe(3);
  });
  it("une réponse de K-23 mal formée est une PANNE, jamais une ouverture", async () => {
    const { m1, staff } = await ouvre();
    (staff.client as unknown as { pinLogin: () => unknown }).pinLogin = async () => ({ pasUnMembre: true });
    choisit(m1);
    tape("2468");
    const texte = ((await elementAttendu(alerte)).textContent ?? "").trim();
    expect(texte).toBe(T.errors.outage);
    expect(app()).toBeNull();
  });
});

describe("« Quitter ce poste » reste offert sur l'écran du PIN (P8)", () => {
  it("K-16 est tenté, puis le compte commun est déconnecté", async () => {
    const { auth, staff } = await ouvre();
    fireEvent.click(elementPresent(() => screen.queryByText(T.entry.leave)));
    await waitFor(() => expect(auth.logout).toHaveBeenCalledTimes(1));
    expect(staff.count("logout")).toBe(1);
  });
});
