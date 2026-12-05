// Rang 70 (D368, L36-4e) — P9 : LA GESTION DES MEMBRES, DANS LA SECTION « ÉQUIPE » DE LA PAGE COMPTE, SOUS LE VRAI `AppProviders`, CONTRE LE FAUX SERVEUR HONNÊTE (une écriture n'existe qu'à la réponse ; une lecture rend des objets NEUFS).
//
// ⛔ Ce qui est mesuré, en français d'abord : le Manager voit la liste (nom, rôle, état parmi QUATRE, dernière connexion au fuseau d'Alger) ; un employé ne voit rien et n'appelle rien ; créer rend le mot de passe
// temporaire UNE fois, avec son échéance et « Zwadj ne l'envoie à personne » ; la RÈGLE DU SECRET (R-2) : jamais dans ce que le fournisseur expose, ni l'adresse, ni l'historique, ni un stockage, ni un cookie, ni un
// attribut, ni un champ ; après « Je l'ai noté » OU démontage, NULLE PART ; réinitialiser et désactiver passent par une boîte ; le serveur est l'autorité (R-3) et la liste est relue après chaque geste ; un échec reste
// près de la ligne jusqu'au geste suivant sur elle (R-4, patron de D367) ; sur sa propre ligne ni réinitialiser ni désactiver (S-305) ; sous le verrou, la section reste, masquée, et ses boîtes se ferment.
// ⛔ Les verdicts de présence s'écrivent par `queryBy…` + assertion native (D352). ⚠ Les textes neufs sont lus avec un repli « texte absent » : avant le code, le rouge est une assertion, pas un plantage (patron de r64).
// ⛔ Les noms et mots de passe sont des constantes de TEST jetables, sans rapport avec une valeur réelle.
import { act, cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { messages } from "@zwadj/i18n";
import { STAFF_ERROR_MESSAGE_KEYS, StaffErrorCode, formatInstantDate } from "@zwadj/types";
import { elementAttendu, elementPresent } from "../test-support/native-presence";
import {
  ApiError,
  FAKE_TEMPORARIES,
  FAKE_TEMPORARY_EXPIRES_AT,
  NetworkError,
  aMember,
  makeStaffServerDouble,
  type FakeMember,
  type StaffServerDouble
} from "../test-support/staff-doubles";
import { renderStaffApp, settled } from "../test-support/staff-harness";
import { useStaffLayer, type StaffLayerValue } from "./staff-layer-context";
import { StaffTeamSection } from "./staff-team-section";

const FR = messages.fr;
const T = FR.staff.ui;
const TEAM = FR.staff.ui.team;
const E = FR.staff.errors;
const V = FR.staff.validation;

type Textes = Record<
  | "title" | "add" | "accountName" | "accountNameHint" | "role" | "roleHint" | "create" | "creating" | "you" | "lastLogin" | "neverLoggedIn"
  | "stateActive" | "stateMustChange" | "stateTemporaryExpired" | "stateDisabled" | "reset" | "disable" | "resetTitle" | "resetBody" | "resetCta"
  | "disableTitle" | "disableBody" | "disableCta" | "secretTitle" | "secretSend" | "secretExpiry",
  string
>;
const ABSENT = new Proxy({}, { get: (_cible, cle) => `(texte absent : ${String(cle)})` }) as Textes;
const M: Textes = (FR.staff.ui as unknown as { members?: Textes }).members ?? ABSENT;
const avec = (modele: string, valeurs: Record<string, string>) => Object.entries(valeurs).reduce((s, [cle, v]) => s.replace(`{${cle}}`, v), modele);
const date = (iso: string) => formatInstantDate(iso, "fr");

const MOI = "Amine responsable";
const CAISSE = "Karima caisse";
const NOUVEAU = "Yacine accueil";

afterEach(() => cleanup());

let layer!: StaffLayerValue;
function Probe() {
  layer = useStaffLayer();
  return <p data-testid="phase">{layer.phase}</p>;
}
const phase = () => screen.queryByTestId("phase")?.textContent ?? null;

interface Options {
  autres?: FakeMember[];
  moiRole?: "MANAGER" | "EMPLOYEE";
}

/** La salle de base : le Manager connecté sur ce poste, et une caisse (employée). La section est montée sous la garde, avec une sonde et un bouton qui la RETIRE (quitter la page). */
function monte(options: Options = {}) {
  const moi = aMember({ accountName: MOI, role: options.moiRole ?? "MANAGER", hasPin: true, pin: "2468", lastLoginAt: "2026-12-04T08:00:00.000Z" });
  const caisse = aMember({ accountName: CAISSE, role: "EMPLOYEE", hasPin: true, pin: "1357", lastLoginAt: "2026-12-03T23:30:00.000Z" });
  const staff = makeStaffServerDouble({ members: [moi, caisse, ...(options.autres ?? [])], knownIds: [moi.id, caisse.id], sessionMemberId: moi.id });
  function Page() {
    const [visible, setVisible] = useState(true);
    return (
      <>
        <Probe />
        <button type="button" onClick={() => setVisible((v) => !v)}>
          basculer la page
        </button>
        {visible ? <StaffTeamSection /> : null}
      </>
    );
  }
  const rendu = renderStaffApp({ staff, app: <Page /> });
  return { moi, caisse, ...rendu };
}

const lignes = () => screen.queryAllByRole("listitem");
const ligne = (nom: string) => lignes().find((li) => li.textContent?.includes(nom)) ?? null;
const ligneAttendue = (nom: string) => elementAttendu(() => ligne(nom), `la ligne de ${nom}`);
const bouton = (porteur: Element | null, nom: string) => (porteur === null ? null : within(porteur as HTMLElement).queryByRole("button", { name: nom }));
const clique = (porteur: Element | null, nom: string) => fireEvent.click(elementPresent(() => bouton(porteur, nom), `le bouton « ${nom} »`));
const texteDe = (el: Element | null) => el?.textContent ?? "";
const alerteDe = (nom: string) => {
  const li = ligne(nom);
  return li === null ? null : within(li).queryByRole("alert");
};
const ajouter = () => screen.queryByRole("button", { name: M.add });
const champNom = () => screen.queryByLabelText(M.accountName) as HTMLInputElement | null;
const radio = (nom: string) => screen.queryByRole("radio", { name: nom }) as HTMLInputElement | null;
const secret = () => document.querySelector(".staff-secret-value");
const boite = (titre: string) => screen.queryByRole("dialog", { name: titre });
const compte = (staff: StaffServerDouble) => staff.count("listMembers");
async function laisseRepondre() {
  await act(async () => {
    await new Promise<void>((resolve) => setTimeout(resolve, 25));
  });
}

async function ouvreLAjout(nom = NOUVEAU, role: string | null = T.pin.roleEmployee) {
  fireEvent.click(await elementAttendu(ajouter, "le bouton d'ajout"));
  await elementAttendu(champNom);
  fireEvent.change(elementPresent(champNom), { target: { value: nom } });
  if (role !== null) fireEvent.click(elementPresent(() => radio(role)));
}
const envoieLAjout = () => fireEvent.click(elementPresent(() => screen.queryByRole("button", { name: M.create })));

async function geste(nom: string, libelle: string, titre: string, confirmation: string) {
  await ligneAttendue(nom);
  clique(ligne(nom), libelle);
  const dialogue = await elementAttendu(() => boite(titre), `la boîte « ${titre} »`);
  fireEvent.click(elementPresent(() => within(dialogue).queryByRole("button", { name: confirmation })));
}
const reinitialise = (nom = CAISSE) => geste(nom, M.reset, avec(M.resetTitle, { name: nom }), M.resetCta);
const desactive = (nom = CAISSE) => geste(nom, M.disable, avec(M.disableTitle, { name: nom }), M.disableCta);

/** Partout où un lecteur de la page pourrait trouver le secret : texte, attribut, champ, adresse, historique, stockage, cookie. */
function partout(valeur: string): string[] {
  const ou: string[] = [];
  const marcheur = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_TEXT);
  for (let n = marcheur.nextNode(); n !== null; n = marcheur.nextNode()) if (n.textContent?.includes(valeur)) ou.push("texte");
  for (const el of Array.from(document.querySelectorAll("*"))) {
    for (const a of Array.from(el.attributes)) if (a.value.includes(valeur)) ou.push(`attribut ${a.name}`);
    if ((el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) && el.value.includes(valeur)) ou.push("champ");
  }
  if (window.location.href.includes(valeur)) ou.push("adresse");
  if (JSON.stringify(window.history.state ?? null).includes(valeur)) ou.push("historique");
  const stockage = (s: Storage) => Array.from({ length: s.length }, (_, i) => `${s.key(i)}=${s.getItem(s.key(i) ?? "")}`).join(";");
  if (stockage(window.localStorage).includes(valeur)) ou.push("localStorage");
  if (stockage(window.sessionStorage).includes(valeur)) ou.push("sessionStorage");
  if (document.cookie.includes(valeur)) ou.push("cookie");
  return ou;
}

/** La session du serveur s'arrête (inactivité) puis l'onglet revient : la lecture silencieuse de K-17 ne rend plus personne — l'écran se verrouille. */
async function verrouillePar(staff: StaffServerDouble) {
  await settled(staff);
  staff.actElsewhere((s) => (s.sessionMemberId = null));
  act(() => void fireEvent(window, new Event("focus")));
  await waitFor(() => expect(phase()).toBe("entry"));
  await elementAttendu(() => screen.queryByRole("dialog", { name: T.pin.lockedTitle }));
}
async function deverrouille(m: FakeMember) {
  await act(async () => {
    await layer.pinLogin({ memberId: m.id, pin: m.pin });
  });
}
const horsApplication = (): string => {
  const copie = document.body.cloneNode(true) as HTMLElement;
  copie.querySelectorAll(".staff-app").forEach((n) => n.remove());
  return copie.innerHTML;
};

describe("R-5 — la liste des membres (K-19)", () => {
  it("L-1 ⛔ les QUATRE états, chacun avec son nom et son rôle : actif, mot de passe à changer, temporaire expiré, désactivé", async () => {
    monte({
      autres: [
        aMember({ accountName: "Nadia neuve", role: "EMPLOYEE", mustChangePassword: true }),
        aMember({ accountName: "Rachid expiré", role: "EMPLOYEE", mustChangePassword: true, passwordExpired: true }),
        aMember({ accountName: "Samir parti", role: "MANAGER", status: "DISABLED" })
      ]
    });
    await ligneAttendue("Samir parti");
    const attendus: Array<[string, string, string]> = [
      [MOI, T.pin.roleManager, M.stateActive],
      ["Nadia neuve", T.pin.roleEmployee, M.stateMustChange],
      ["Rachid expiré", T.pin.roleEmployee, M.stateTemporaryExpired],
      ["Samir parti", T.pin.roleManager, M.stateDisabled]
    ];
    for (const [nom, role, etat] of attendus) {
      expect(texteDe(ligne(nom)).includes(role), `${nom} : rôle`).toBe(true);
      expect(texteDe(ligne(nom)).includes(etat), `${nom} : état`).toBe(true);
    }
    expect(new Set([M.stateActive, M.stateMustChange, M.stateTemporaryExpired, M.stateDisabled]).size).toBe(4);
  });

  it("L-2 ⛔ la dernière connexion est une date au FUSEAU D'ALGER ; un membre jamais connecté le dit", async () => {
    // calibration : cet instant est le 3 à Londres et déjà le 4 à Alger
    expect(date("2026-12-03T23:30:00.000Z")).not.toBe(date("2026-12-03T12:00:00.000Z"));
    monte({ autres: [aMember({ accountName: "Nadia neuve", role: "EMPLOYEE", mustChangePassword: true, lastLoginAt: null })] });
    await ligneAttendue("Nadia neuve");
    expect(texteDe(ligne(CAISSE)).includes(avec(M.lastLogin, { date: date("2026-12-03T23:30:00.000Z") }))).toBe(true);
    expect(texteDe(ligne("Nadia neuve")).includes(M.neverLoggedIn)).toBe(true);
  });

  it("L-3 ⛔ sur MA ligne : « Changer mon mot de passe », ni « Réinitialiser » ni « Désactiver » (S-305) ; les autres ont les deux ; une ligne désactivée n'en a aucun", async () => {
    monte({ autres: [aMember({ accountName: "Samir parti", role: "EMPLOYEE", status: "DISABLED" })] });
    await ligneAttendue("Samir parti");
    expect(texteDe(ligne(MOI)).includes(M.you)).toBe(true);
    expect(bouton(ligne(MOI), T.menu.changePassword)).not.toBeNull();
    expect(bouton(ligne(MOI), M.reset)).toBeNull();
    expect(bouton(ligne(MOI), M.disable)).toBeNull();
    expect(bouton(ligne(CAISSE), M.reset)).not.toBeNull();
    expect(bouton(ligne(CAISSE), M.disable)).not.toBeNull();
    expect(bouton(ligne(CAISSE), T.menu.changePassword)).toBeNull();
    expect(bouton(ligne("Samir parti"), M.reset)).toBeNull();
    expect(bouton(ligne("Samir parti"), M.disable)).toBeNull();
    expect(texteDe(ligne(CAISSE)).includes(M.you)).toBe(false);
  });

  it("L-4 un EMPLOYÉ ne voit rien de la section et n'appelle aucune route des membres", async () => {
    const { staff } = monte({ moiRole: "EMPLOYEE" });
    await waitFor(() => expect(phase()).toBe("active"));
    await settled(staff);
    expect(screen.queryByRole("heading", { name: TEAM.title })).toBeNull();
    expect(compte(staff)).toBe(0);
  });

  it("L-5 couche éteinte : aucune route des membres n'est appelée", async () => {
    const staff = makeStaffServerDouble({ enabled: false });
    renderStaffApp({ staff, app: <StaffTeamSection /> });
    await settled(staff);
    expect(compte(staff)).toBe(0);
  });

  it("L-6 ⛔ une PANNE de lecture : son message et « Réessayer », qui relit", async () => {
    const staff0 = new NetworkError();
    const { staff } = monte();
    staff.failNext("listMembers", staff0);
    await elementAttendu(() => screen.queryByText(T.errors.outage));
    expect(ligne(CAISSE)).toBeNull();
    fireEvent.click(elementPresent(() => screen.queryByRole("button", { name: T.unknown.retry })));
    await ligneAttendue(CAISSE);
    expect(screen.queryByText(T.errors.outage)).toBeNull();
  });

  it("L-7 ⛔ un 403 de CAPACITÉ à la lecture se lit comme un refus, sans « Réessayer »", async () => {
    const { staff } = monte();
    staff.failNext("listMembers", new ApiError(403, StaffErrorCode.STAFF_CAPABILITY_DENIED, STAFF_ERROR_MESSAGE_KEYS.STAFF_CAPABILITY_DENIED));
    await elementAttendu(() => screen.queryByText(E.capabilityDenied));
    expect(screen.queryByRole("button", { name: T.unknown.retry })).toBeNull();
    expect(screen.queryByText(T.errors.outage)).toBeNull();
  });

  it("L-8 ⛔ une liste MAL FORMÉE est une panne (D120) : jamais « undefined » à l'écran", async () => {
    const { staff } = monte();
    staff.answerListWith({ members: [{ id: "x", accountName: 42 }] });
    await elementAttendu(() => screen.queryByText(T.errors.outage));
    expect(document.body.textContent?.includes("undefined")).toBe(false);
    expect(lignes().length).toBe(0);
  });
});

describe("R-5 — ajouter un membre (K-20)", () => {
  it("C-1 le formulaire n'apparaît qu'au clic ; AUCUN rôle n'est présélectionné ; `required` natif ; sans rôle ou avec un nom trop court : refusé à l'écran, aucun appel", async () => {
    const { staff } = monte();
    await ligneAttendue(CAISSE);
    expect(champNom()).toBeNull();
    await ouvreLAjout(NOUVEAU, null);
    expect(elementPresent(champNom).required).toBe(true);
    const radios = [radio(T.pin.roleManager), radio(T.pin.roleEmployee)];
    for (const r of radios) {
      expect(r).not.toBeNull();
      expect(r?.checked).toBe(false);
      expect(r?.required).toBe(true);
    }
    envoieLAjout();
    await elementAttendu(() => screen.queryByText(V.roleRequired));
    fireEvent.click(elementPresent(() => radio(T.pin.roleEmployee)));
    fireEvent.change(elementPresent(champNom), { target: { value: "A" } });
    envoieLAjout();
    await elementAttendu(() => screen.queryByText(V.accountNameTooShort));
    await laisseRepondre();
    expect(staff.count("createMember")).toBe(0);
  });

  it("C-2 ⛔ créer : K-20 reçoit EXACTEMENT le nom et le rôle ; le temporaire est montré UNE fois, un seul bouton, avec « Zwadj ne l'envoie à personne » et son échéance au fuseau d'Alger", async () => {
    // calibration : l'échéance du double est le 10 à Londres et le 11 à Alger
    expect(date(FAKE_TEMPORARY_EXPIRES_AT)).not.toBe(date("2026-12-10T12:00:00.000Z"));
    const { staff } = monte();
    await ligneAttendue(CAISSE);
    await ouvreLAjout();
    envoieLAjout();
    const valeur = await elementAttendu(secret);
    expect(staff.calls.find((c) => c[0] === "createMember")?.[1]).toEqual({ accountName: NOUVEAU, role: "EMPLOYEE" });
    expect(valeur.textContent).toBe(FAKE_TEMPORARIES[0]);
    expect(valeur.getAttribute("dir")).toBe("ltr");
    const ecran = elementPresent(() => valeur.closest(".staff-secret"));
    expect(ecran.querySelectorAll("button").length).toBe(1);
    expect(ecran.querySelector("button")?.textContent).toBe(T.secret.ack);
    expect(ecran.textContent?.includes(avec(M.secretTitle, { name: NOUVEAU }))).toBe(true);
    expect(ecran.textContent?.includes(T.secret.pinNotice)).toBe(true);
    expect(ecran.textContent?.includes(M.secretSend)).toBe(true);
    expect(ecran.textContent?.includes(avec(M.secretExpiry, { date: date(FAKE_TEMPORARY_EXPIRES_AT) }))).toBe(true);
    expect(champNom()).toBeNull();
  });

  it("C-3 ⛔ après « Je l'ai noté », le temporaire n'est NULLE PART ; la liste relue montre le nouveau membre « mot de passe à changer »", async () => {
    monte();
    await ligneAttendue(CAISSE);
    await ouvreLAjout();
    envoieLAjout();
    await elementAttendu(secret);
    fireEvent.click(elementPresent(() => screen.queryByRole("button", { name: T.secret.ack })));
    await ligneAttendue(NOUVEAU);
    expect(texteDe(ligne(NOUVEAU)).includes(M.stateMustChange)).toBe(true);
    expect(secret()).toBeNull();
    expect(partout(FAKE_TEMPORARIES[0]!)).toEqual([]);
  });

  it("C-4 ⛔ la page quittée PENDANT que le temporaire est affiché : il n'est NULLE PART, et rien ne le fait revenir", async () => {
    const { staff } = monte();
    await ligneAttendue(CAISSE);
    await ouvreLAjout();
    envoieLAjout();
    await elementAttendu(secret);
    fireEvent.click(elementPresent(() => screen.queryByRole("button", { name: "basculer la page" })));
    expect(secret()).toBeNull();
    expect(partout(FAKE_TEMPORARIES[0]!)).toEqual([]);
    fireEvent.click(elementPresent(() => screen.queryByRole("button", { name: "basculer la page" })));
    await ligneAttendue(NOUVEAU);
    await settled(staff);
    expect(secret()).toBeNull();
    expect(partout(FAKE_TEMPORARIES[0]!)).toEqual([]);
  });

  it("C-5 ⛔ R-2 : tant qu'il est affiché, le temporaire n'est qu'un TEXTE — jamais dans ce que le fournisseur expose, ni l'adresse, l'historique, un stockage, un cookie, un attribut ou un champ (détecteurs CALIBRÉS)", async () => {
    // calibration : le détecteur voit chaque cachette
    const temoin = document.createElement("input");
    temoin.setAttribute("data-temoin", "CALIBRE-1");
    temoin.value = "CALIBRE-2";
    document.body.appendChild(temoin);
    window.localStorage.setItem("temoin", "CALIBRE-3");
    window.history.replaceState({ t: "CALIBRE-4" }, "");
    expect(partout("CALIBRE-1")).toEqual(["attribut data-temoin"]);
    expect(partout("CALIBRE-2")).toEqual(["champ"]);
    expect(partout("CALIBRE-3")).toEqual(["localStorage"]);
    expect(partout("CALIBRE-4")).toEqual(["historique"]);
    temoin.remove();
    window.localStorage.removeItem("temoin");
    window.history.replaceState(null, "");

    monte();
    await ligneAttendue(CAISSE);
    await ouvreLAjout();
    envoieLAjout();
    await elementAttendu(secret);
    await laisseRepondre();
    expect(JSON.stringify({ t: FAKE_TEMPORARIES[0] }).includes(FAKE_TEMPORARIES[0]!)).toBe(true);
    expect(JSON.stringify(layer).includes(FAKE_TEMPORARIES[0]!)).toBe(false);
    expect(partout(FAKE_TEMPORARIES[0]!)).toEqual(["texte"]);
  });

  it("C-6 ⛔ nom déjà pris (409, un membre désactivé compris) : le message dans le formulaire, aucun secret, la liste relue", async () => {
    const { staff } = monte({ autres: [aMember({ accountName: NOUVEAU, role: "EMPLOYEE", status: "DISABLED" })] });
    await ligneAttendue(NOUVEAU);
    await ouvreLAjout();
    const avant = compte(staff);
    envoieLAjout();
    await elementAttendu(() => screen.queryByText(E.accountNameTaken));
    expect(secret()).toBeNull();
    expect(champNom()).not.toBeNull();
    await waitFor(() => expect(compte(staff)).toBeGreaterThan(avant));
  });

  it("C-7 ⛔ un second envoi PENDANT que K-20 est en vol n'en fait pas un second", async () => {
    const { staff } = monte();
    await ligneAttendue(CAISSE);
    await ouvreLAjout();
    const relache = staff.hold("createMember");
    envoieLAjout();
    await waitFor(() => expect(staff.count("createMember")).toBe(1));
    fireEvent.submit(elementPresent(() => elementPresent(champNom).closest("form")));
    await laisseRepondre();
    await act(async () => {
      relache();
      await new Promise<void>((resolve) => setTimeout(resolve, 25));
    });
    expect(staff.count("createMember")).toBe(1);
  });

  it("C-8 ⛔ une réponse SANS mot de passe temporaire est une panne : aucun écran du secret vide", async () => {
    const { staff } = monte();
    await ligneAttendue(CAISSE);
    staff.answerCreateWith({ member: { id: "x" } });
    await ouvreLAjout();
    envoieLAjout();
    await elementAttendu(() => screen.queryByText(T.errors.outage));
    expect(secret()).toBeNull();
  });

  it("C-9 ⛔ un 403 de capacité à la création se lit comme un refus, dans le bandeau de la section", async () => {
    const { staff } = monte();
    await ligneAttendue(CAISSE);
    staff.failNext("createMember", new ApiError(403, StaffErrorCode.STAFF_CAPABILITY_DENIED, STAFF_ERROR_MESSAGE_KEYS.STAFF_CAPABILITY_DENIED));
    await ouvreLAjout();
    envoieLAjout();
    const refus = await elementAttendu(() => screen.queryByText(E.capabilityDenied));
    expect(refus.closest("form")).toBeNull();
    expect(secret()).toBeNull();
    expect(screen.queryByText(T.errors.outage)).toBeNull();
  });
});

describe("R-5 — réinitialiser (K-21)", () => {
  it("I-1 ⛔ « Réinitialiser » ouvre une boîte qui nomme le membre et dit ce que cela fait ; « Annuler » n'appelle rien", async () => {
    const { staff } = monte();
    await ligneAttendue(CAISSE);
    clique(ligne(CAISSE), M.reset);
    const dialogue = await elementAttendu(() => boite(avec(M.resetTitle, { name: CAISSE })));
    expect(dialogue.textContent?.includes(M.resetBody)).toBe(true);
    clique(dialogue, TEAM.cancel);
    await laisseRepondre();
    expect(boite(avec(M.resetTitle, { name: CAISSE }))).toBeNull();
    expect(staff.count("resetMemberPassword")).toBe(0);
  });

  it("I-2 ⛔ confirmer : K-21 pour CE membre ; le nouveau temporaire une fois ; après « Je l'ai noté », nulle part ; la ligne relue « mot de passe à changer »", async () => {
    const { staff, caisse } = monte();
    await reinitialise();
    const valeur = await elementAttendu(secret);
    expect(staff.calls.find((c) => c[0] === "resetMemberPassword")?.[1]).toBe(caisse.id);
    expect(valeur.textContent).toBe(FAKE_TEMPORARIES[0]);
    expect(elementPresent(() => valeur.closest(".staff-secret")).textContent?.includes(avec(M.secretTitle, { name: CAISSE }))).toBe(true);
    fireEvent.click(elementPresent(() => screen.queryByRole("button", { name: T.secret.ack })));
    await ligneAttendue(CAISSE);
    await waitFor(() => expect(texteDe(ligne(CAISSE)).includes(M.stateMustChange)).toBe(true));
    expect(partout(FAKE_TEMPORARIES[0]!)).toEqual([]);
  });

  it("I-3 ⛔ un membre désactivé AILLEURS : 409, le message près de la ligne ; la liste relue le montre désactivé", async () => {
    const { staff, caisse } = monte();
    await ligneAttendue(CAISSE);
    staff.actElsewhere((s) => {
      const m = s.members.find((x) => x.id === caisse.id);
      if (m) m.status = "DISABLED";
    });
    await reinitialise();
    await waitFor(() => expect(alerteDe(CAISSE)?.textContent).toBe(E.memberDisabled));
    await waitFor(() => expect(texteDe(ligne(CAISSE)).includes(M.stateDisabled)).toBe(true));
    expect(alerteDe(CAISSE)?.textContent).toBe(E.memberDisabled);
    expect(secret()).toBeNull();
  });
});

describe("R-5 — désactiver (K-22)", () => {
  it("D-1 ⛔ la boîte dit que c'est DÉFINITIF et que le nom reste pris ; son bouton est celui d'une destruction ; « Annuler » n'appelle rien", async () => {
    const { staff } = monte();
    await ligneAttendue(CAISSE);
    clique(ligne(CAISSE), M.disable);
    const dialogue = await elementAttendu(() => boite(avec(M.disableTitle, { name: CAISSE })));
    expect(dialogue.textContent?.includes(M.disableBody)).toBe(true);
    expect(elementPresent(() => within(dialogue).queryByRole("button", { name: M.disableCta })).classList.contains("btn-danger")).toBe(true);
    clique(dialogue, TEAM.cancel);
    await laisseRepondre();
    expect(staff.count("disableMember")).toBe(0);
  });

  it("D-2 ⛔ confirmer : K-22 pour CE membre ; la ligne relue « désactivé », plus aucun geste", async () => {
    const { staff, caisse } = monte();
    await desactive();
    await waitFor(() => expect(texteDe(ligne(CAISSE)).includes(M.stateDisabled)).toBe(true));
    expect(staff.calls.find((c) => c[0] === "disableMember")?.[1]).toBe(caisse.id);
    expect(bouton(ligne(CAISSE), M.disable)).toBeNull();
    expect(bouton(ligne(CAISSE), M.reset)).toBeNull();
    expect(alerteDe(CAISSE)).toBeNull();
  });

  it("D-3 ⛔ « jamais zéro Manager » : le 409 du serveur s'écrit près de la ligne, avec son message", async () => {
    const second = aMember({ accountName: "Second responsable", role: "MANAGER" });
    const { staff } = monte({ autres: [second] });
    await ligneAttendue("Second responsable");
    staff.failNext("disableMember", new ApiError(409, StaffErrorCode.STAFF_LAST_MANAGER, STAFF_ERROR_MESSAGE_KEYS.STAFF_LAST_MANAGER));
    await desactive("Second responsable");
    await waitFor(() => expect(alerteDe("Second responsable")?.textContent).toBe(E.lastManager));
  });
});

describe("R-4 — un échec reste PRÈS DE LA LIGNE jusqu'au geste suivant sur elle (patron de D367)", () => {
  const refus = () => new ApiError(409, StaffErrorCode.STAFF_MEMBER_DISABLED, STAFF_ERROR_MESSAGE_KEYS.STAFF_MEMBER_DISABLED);

  it("F-1 ⛔ il survit à la relecture ; ouvrir une boîte puis ANNULER le laisse ; le geste suivant CONFIRMÉ sur la ligne l'efface", async () => {
    const { staff } = monte();
    await ligneAttendue(CAISSE);
    staff.failNext("resetMemberPassword", refus());
    const avant = compte(staff);
    await reinitialise();
    await waitFor(() => expect(alerteDe(CAISSE)?.textContent).toBe(E.memberDisabled));
    await waitFor(() => expect(compte(staff)).toBeGreaterThan(avant));
    await laisseRepondre();
    expect(alerteDe(CAISSE)?.textContent).toBe(E.memberDisabled);
    clique(ligne(CAISSE), M.disable);
    clique(await elementAttendu(() => boite(avec(M.disableTitle, { name: CAISSE }))), TEAM.cancel);
    expect(alerteDe(CAISSE)?.textContent).toBe(E.memberDisabled);
    const relache = staff.hold("disableMember");
    await desactive();
    await waitFor(() => expect(staff.count("disableMember")).toBe(1));
    expect(alerteDe(CAISSE)).toBeNull();
    await act(async () => {
      relache();
      await new Promise<void>((resolve) => setTimeout(resolve, 25));
    });
  });

  it("F-2 ⛔ un geste sur une AUTRE ligne le laisse", async () => {
    const { staff } = monte({ autres: [aMember({ accountName: "Nadia neuve", role: "EMPLOYEE" })] });
    await ligneAttendue("Nadia neuve");
    staff.failNext("resetMemberPassword", refus());
    await reinitialise();
    await waitFor(() => expect(alerteDe(CAISSE)).not.toBeNull());
    await desactive("Nadia neuve");
    await waitFor(() => expect(texteDe(ligne("Nadia neuve")).includes(M.stateDisabled)).toBe(true));
    expect(alerteDe(CAISSE)?.textContent).toBe(E.memberDisabled);
  });

  const pannes: Array<[string, Error, string]> = [
    ["429", new ApiError(429, "RATE_LIMITED", undefined), T.errors.rateLimited],
    ["panne réseau", new NetworkError(), T.errors.outage],
    ["404 introuvable", new ApiError(404, StaffErrorCode.STAFF_MEMBER_NOT_FOUND, STAFF_ERROR_MESSAGE_KEYS.STAFF_MEMBER_NOT_FOUND), E.memberNotFound]
  ];
  it.each(pannes)("F-3 ⛔ %s : son message près de la ligne, et la liste relue", async (_nom, erreur, attendu) => {
    const { staff } = monte();
    await ligneAttendue(CAISSE);
    staff.failNext("disableMember", erreur);
    const avant = compte(staff);
    await desactive();
    await waitFor(() => expect(alerteDe(CAISSE)?.textContent).toBe(attendu));
    await waitFor(() => expect(compte(staff)).toBeGreaterThan(avant));
  });

  it("F-4 ⛔ un 403 de CAPACITÉ reste dans le bandeau de la section (D362, S-375), pas sous la ligne", async () => {
    const { staff } = monte();
    await ligneAttendue(CAISSE);
    staff.failNext("disableMember", new ApiError(403, StaffErrorCode.STAFF_CAPABILITY_DENIED, STAFF_ERROR_MESSAGE_KEYS.STAFF_CAPABILITY_DENIED));
    await desactive();
    await elementAttendu(() => screen.queryByText(E.capabilityDenied));
    expect(alerteDe(CAISSE)).toBeNull();
  });

  it("F-5 ⛔ la liste est relue après un geste RÉUSSI aussi", async () => {
    const { staff } = monte();
    await ligneAttendue(CAISSE);
    const avant = compte(staff);
    await desactive();
    await waitFor(() => expect(compte(staff)).toBeGreaterThan(avant));
  });

  it("F-6 ⛔ pendant qu'un geste est en vol, les gestes de SA ligne sont éteints : un seul appel", async () => {
    const { staff } = monte();
    await ligneAttendue(CAISSE);
    const relache = staff.hold("disableMember");
    await desactive();
    await waitFor(() => expect(staff.count("disableMember")).toBe(1));
    expect((bouton(ligne(CAISSE), M.disable) as HTMLButtonElement | null)?.disabled).toBe(true);
    expect((bouton(ligne(CAISSE), M.reset) as HTMLButtonElement | null)?.disabled).toBe(true);
    await act(async () => {
      relache();
      await new Promise<void>((resolve) => setTimeout(resolve, 25));
    });
    expect(staff.count("disableMember")).toBe(1);
  });
});

describe("⛔ sous le verrou (S-298, LA-5, LA-6)", () => {
  // ⛔ Rang 71 (D369, (D)) — V-1 est MODIFIÉ (déclaré) : il affirmait S-386 (« le MÊME responsable retrouve le temporaire qu'il n'a pas noté ») ; la consigne du rang 71 REMPLACE S-386 par (D) — le temporaire ne survit
  // plus au verrou (`staff-lock-secrets.test.tsx`, D-1 à D-7). Ce qui reste de S-386, et que V-1 mesure désormais : la SAISIE du formulaire d'ajout, qui n'est pas un secret, revient au même responsable.
  it("V-1 ⛔ le MÊME responsable retrouve la saisie du formulaire d'ajout qu'il n'a pas envoyée (la part de S-386 qui reste, D369) ; pendant le verrou, masqué et inerte, absent de l'écran de verrouillage, aucune lecture des membres", async () => {
    const { staff, moi } = monte();
    await ligneAttendue(CAISSE);
    await ouvreLAjout();
    // le compte se prend AVANT le verrou : une lecture partie au moment même où l'écran se couvre doit se voir (D209, mesure confondue)
    await laisseRepondre();
    const avant = compte(staff);
    await verrouillePar(staff);
    const conteneur = elementPresent(() => document.querySelector(".staff-app")) as HTMLElement;
    expect(conteneur.hasAttribute("inert")).toBe(true);
    expect(conteneur.style.display).toBe("none");
    expect(conteneur.contains(elementPresent(champNom))).toBe(true);
    expect(horsApplication().includes(NOUVEAU)).toBe(false);
    await laisseRepondre();
    expect(compte(staff)).toBe(avant);
    await deverrouille(moi);
    await waitFor(() => expect(phase()).toBe("active"));
    expect(champNom()?.value).toBe(NOUVEAU);
    expect(staff.count("createMember")).toBe(0);
    await waitFor(() => expect(compte(staff)).toBeGreaterThan(avant));
  });

  it("V-2 ⛔ un AUTRE membre déverrouille : le temporaire n'est NULLE PART", async () => {
    const { staff, caisse } = monte();
    await ligneAttendue(CAISSE);
    await ouvreLAjout();
    envoieLAjout();
    await elementAttendu(secret);
    await verrouillePar(staff);
    await deverrouille(caisse);
    await waitFor(() => expect(phase()).toBe("active"));
    await settled(staff);
    expect(secret()).toBeNull();
    expect(partout(FAKE_TEMPORARIES[0]!)).toEqual([]);
  });

  it("V-3 ⛔ la boîte de confirmation ouverte se ferme au verrou et ne revient pas", async () => {
    const { staff, moi } = monte();
    await ligneAttendue(CAISSE);
    clique(ligne(CAISSE), M.disable);
    await elementAttendu(() => boite(avec(M.disableTitle, { name: CAISSE })));
    await verrouillePar(staff);
    expect(boite(avec(M.disableTitle, { name: CAISSE }))).toBeNull();
    await deverrouille(moi);
    await ligneAttendue(CAISSE);
    await laisseRepondre();
    expect(boite(avec(M.disableTitle, { name: CAISSE }))).toBeNull();
    expect(staff.count("disableMember")).toBe(0);
  });

  it("V-4 « Changer mon mot de passe » de ma ligne ouvre le changement ; au verrou la boîte se ferme", async () => {
    const { staff, moi } = monte();
    await ligneAttendue(MOI);
    clique(ligne(MOI), T.menu.changePassword);
    await elementAttendu(() => boite(T.password.title));
    await verrouillePar(staff);
    expect(boite(T.password.title)).toBeNull();
    await deverrouille(moi);
    await ligneAttendue(MOI);
    await laisseRepondre();
    expect(boite(T.password.title)).toBeNull();
  });
});
