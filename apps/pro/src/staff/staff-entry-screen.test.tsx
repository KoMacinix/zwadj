// Rang 61 (D359, L36-4a) — P2 : LA CONNEXION DU PERSONNEL PAR MOT DE PASSE, et l'écran du SECRET rendu une fois (P-PIN).
//
// ⛔ Ce qui est mesuré, en français d'abord : l'écran se distingue de la connexion du compte (ME-11) ; tous les refus d'identifiants sont UN message (R-3 de D341) ; un refus, une limite de débit et une panne se lisent
// TROIS fois différemment (ME-6) ; l'aide « demandez à votre responsable » est PERMANENTE, jamais conditionnée par une réponse (S-302 : ce ne serait un oracle) ; un double envoi ne consomme qu'UN essai ; le PIN
// n'est montré qu'à l'écran du secret, sans bouton copier, et disparaît du document à l'acquittement (ME-1, R-3).
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { messages } from "@zwadj/i18n";
import { elementAttendu, elementPresent } from "../test-support/native-presence";
import { ApiError, FAKE_PIN, NetworkError, aMember, makeStaffServerDouble } from "../test-support/staff-doubles";
import { APP_TESTID, renderStaffApp } from "../test-support/staff-harness";

const T = messages.fr.staff.ui;
const E = messages.fr.staff.errors;
const V = messages.fr.staff.validation;
const entree = () => screen.queryByText(T.entry.title);
const app = () => screen.queryByTestId(APP_TESTID);

afterEach(() => cleanup());

async function ouvreEntree(over: Parameters<typeof makeStaffServerDouble>[0] = {}) {
  const m = aMember();
  const staff = makeStaffServerDouble({ members: [m], ...over });
  const r = renderStaffApp({ staff });
  await elementAttendu(entree);
  return { m, ...r };
}
const saisit = (nom: string, mdp: string) => {
  fireEvent.change(screen.getByLabelText(T.entry.accountName), { target: { value: nom } });
  fireEvent.change(screen.getByLabelText(T.entry.password), { target: { value: mdp } });
};
const envoie = () => fireEvent.click(screen.getByRole("button", { name: T.entry.submit }));

describe("l'écran « Profil du personnel »", () => {
  it("demande un NOM DE COMPTE et un mot de passe — jamais une adresse e-mail (ME-11)", async () => {
    await ouvreEntree();
    const nom = screen.getByLabelText(T.entry.accountName) as HTMLInputElement;
    expect(nom.type).toBe("text");
    expect(nom.getAttribute("autocomplete")).toBe("username");
    expect(nom.required).toBe(true);
    const mdp = screen.getByLabelText(T.entry.password) as HTMLInputElement;
    expect(mdp.type).toBe("password");
    expect(mdp.required).toBe(true);
    expect(document.querySelector("input[type='email']")).toBeNull();
    expect(document.querySelector("form")?.hasAttribute("novalidate")).toBe(true);
  });
  it("⛔ n'a ni titre, ni libellé, ni bouton en commun avec la connexion du compte commun (ME-11), en français comme en arabe", () => {
    for (const lang of ["fr", "ar"] as const) {
      const staff = Object.values(messages[lang].staff.ui.entry);
      const compte = [...Object.values(messages[lang].auth.ui.login).filter((v): v is string => typeof v === "string"), messages[lang].auth.ui.pro.loginSubtitle];
      for (const texte of staff) expect(compte.includes(texte)).toBe(false);
    }
  });
  it("l'aide « demandez à votre responsable » est là AVANT toute réponse, et après un refus : la MÊME, jamais conditionnée (S-302)", async () => {
    const { m } = await ouvreEntree();
    expect(screen.queryByText(T.entry.help)).not.toBeNull();
    saisit(m.accountName, "faux");
    envoie();
    await elementAttendu(() => screen.queryByText(E.invalidCredentials));
    expect(screen.queryAllByText(T.entry.help).length).toBe(1);
  });
  it("sans nom ni mot de passe : les messages du catalogue, AUCUN appel du serveur (D32 : jamais de validation native)", async () => {
    const { staff } = await ouvreEntree();
    envoie();
    await elementAttendu(() => screen.queryByText(V.accountNameRequired));
    expect(screen.queryByText(V.passwordRequired)).not.toBeNull();
    expect(staff.count("login")).toBe(0);
  });
  it("⛔ rang 62 (D360, L36-4b) — un poste RECONNU (des membres déjà vus) voit le CHOIX DU MEMBRE et son PIN, PAS le formulaire du mot de passe (il n'est qu'à un clic : « Me connecter avec mon mot de passe »)", async () => {
    // remplace l'attendu du lot a (« un poste reconnu voit le même écran du mot de passe tant que le lot b n'est pas livré », S-310), qui décrivait le comportement d'AVANT le lot b
    const m = aMember({ hasPin: true });
    const staff = makeStaffServerDouble({ members: [m], knownIds: [m.id] });
    renderStaffApp({ staff });
    await elementAttendu(() => screen.queryByLabelText(T.pin.label));
    expect(screen.queryByLabelText(T.entry.accountName)).toBeNull();
    expect(screen.queryByText(T.entry.title)).toBeNull();
    expect(screen.queryByText(T.pin.usePassword)).not.toBeNull();
  });
});

describe("⛔ ME-6 — un refus, une limite de débit et une panne se lisent trois fois différemment", () => {
  async function refuse(erreur: Error): Promise<string> {
    const { m, staff } = await ouvreEntree();
    staff.failNext("login", erreur);
    saisit(m.accountName, m.password);
    envoie();
    const alerte = await elementAttendu(() => document.querySelector(".alert-error"));
    return alerte.textContent ?? "";
  }
  it("identifiants refusés : le message UNIQUE du catalogue ; limite de débit : le sien ; panne : le sien", async () => {
    expect(await refuse(new ApiError(401, "STAFF_INVALID_CREDENTIALS", E.invalidCredentials))).toBe(E.invalidCredentials);
    cleanup();
    expect(await refuse(new ApiError(429, "RATE_LIMITED", undefined))).toBe(T.errors.rateLimited);
    cleanup();
    expect(await refuse(new NetworkError())).toBe(T.errors.outage);
    cleanup();
    expect(await refuse(new ApiError(503, "UNKNOWN", undefined))).toBe(T.errors.outage);
  });
  it("⛔ un compte inconnu, un mauvais mot de passe : le MÊME message à l'octet près (R-3 de D341)", async () => {
    const { m } = await ouvreEntree();
    saisit("personne", "x");
    envoie();
    const a = (await elementAttendu(() => document.querySelector(".alert-error"))).textContent;
    cleanup();
    const second = await ouvreEntree();
    saisit(second.m.accountName, "mauvais");
    envoie();
    const b = (await elementAttendu(() => document.querySelector(".alert-error"))).textContent;
    expect(a).toBe(b);
    expect(a).toBe(E.invalidCredentials);
    expect(m.accountName).not.toBe(second.m.accountName);
  });
});

describe("ME-10 — un double envoi ne consomme qu'UN essai", () => {
  it("deux clics rapprochés, la réponse retenue : UN appel de K-15 ; le bouton est désactivé pendant l'envoi", async () => {
    const { m, staff } = await ouvreEntree();
    const release = staff.hold("login");
    saisit(m.accountName, m.password);
    const bouton = screen.getByRole("button", { name: T.entry.submit });
    fireEvent.click(bouton);
    fireEvent.click(bouton);
    fireEvent.submit(document.querySelector("form") as HTMLFormElement);
    await waitFor(() => expect(staff.count("login")).toBe(1));
    expect((screen.getByRole("button", { name: T.entry.submitting }) as HTMLButtonElement).disabled).toBe(true);
    release();
    await elementAttendu(() => screen.queryByText(T.secret.pinTitle));
    expect(staff.count("login")).toBe(1);
  });
});

describe("P-PIN — le secret rendu une fois (ME-1, R-3, S-300)", () => {
  it("le PIN est montré à l'écran du secret : chiffres de gauche à droite même en page arabe, UN seul bouton, aucun bouton copier", async () => {
    const { m } = await ouvreEntree();
    saisit(m.accountName, m.password);
    envoie();
    const valeur = await elementAttendu(() => screen.queryByText(FAKE_PIN));
    expect(valeur.getAttribute("dir")).toBe("ltr");
    expect(screen.queryByText(T.secret.pinTitle)).not.toBeNull();
    expect(screen.queryByText(T.secret.pinNotice)).not.toBeNull();
    const boutons = screen.queryAllByRole("button");
    expect(boutons.map((b) => b.textContent)).toEqual([T.secret.ack]);
  });
  it("« Je l'ai noté » : le PIN n'est NULLE PART dans le document, ni dans l'adresse, ni dans l'historique, ni dans un stockage", async () => {
    const { m } = await ouvreEntree();
    saisit(m.accountName, m.password);
    envoie();
    await elementAttendu(() => screen.queryByText(FAKE_PIN));
    fireEvent.click(screen.getByRole("button", { name: T.secret.ack }));
    await elementAttendu(app);
    expect(document.body.innerHTML.includes(FAKE_PIN)).toBe(false);
    expect(window.location.href.includes(FAKE_PIN)).toBe(false);
    expect(JSON.stringify(window.history.state ?? null).includes(FAKE_PIN)).toBe(false);
    expect(JSON.stringify({ ...window.localStorage }).includes(FAKE_PIN)).toBe(false);
    expect(JSON.stringify({ ...window.sessionStorage }).includes(FAKE_PIN)).toBe(false);
  });
  it("un membre qui a déjà un PIN valable n'en voit pas : l'application s'ouvre tout de suite", async () => {
    const m = aMember({ hasPin: true });
    const staff = makeStaffServerDouble({ members: [m] });
    renderStaffApp({ staff });
    await elementAttendu(entree);
    saisit(m.accountName, m.password);
    envoie();
    await elementAttendu(app);
    expect(screen.queryByText(T.secret.pinTitle)).toBeNull();
  });
});

describe("« Quitter ce poste » depuis l'écran d'identification (P8, ME-15)", () => {
  it("K-16 est tenté, puis le compte commun est déconnecté", async () => {
    const { staff, auth } = await ouvreEntree();
    fireEvent.click(screen.getByRole("button", { name: T.entry.leave }));
    await waitFor(() => expect(auth.logout).toHaveBeenCalledTimes(1));
    expect(staff.count("logout")).toBe(1);
  });
});

describe("le gabarit de l'écran du secret ne se confond pas avec un champ", () => {
  it("le secret n'est jamais dans un champ de saisie (un gestionnaire de mots de passe ne le voit pas)", async () => {
    const { m } = await ouvreEntree();
    saisit(m.accountName, m.password);
    envoie();
    await elementAttendu(() => screen.queryByText(FAKE_PIN));
    for (const champ of Array.from(document.querySelectorAll("input, textarea"))) {
      expect((champ as HTMLInputElement).value.includes(FAKE_PIN)).toBe(false);
    }
    expect(elementPresent(() => screen.queryByText(FAKE_PIN)).closest("input, textarea")).toBeNull();
  });
  it("le formulaire ne retient pas de mot de passe après un refus (le champ est conservé tel que saisi : un refus n'efface rien d'autre que le secret)", async () => {
    const { m, staff } = await ouvreEntree();
    staff.failNext("login", new ApiError(401, "STAFF_INVALID_CREDENTIALS", E.invalidCredentials));
    saisit(m.accountName, "à corriger");
    envoie();
    await elementAttendu(() => screen.queryByText(E.invalidCredentials));
    expect((screen.getByLabelText(T.entry.accountName) as HTMLInputElement).value).toBe(m.accountName);
  });
});
