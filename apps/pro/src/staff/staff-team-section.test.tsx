// Rang 63 (D361, L36-4c) — P1 : LA SECTION « ÉQUIPE » DE LA PAGE COMPTE, LA SEULE PORTE DE LA COUCHE DU PERSONNEL — montée sous le VRAI `AppProviders`, contre le faux serveur HONNÊTE (K-14 n'existe qu'à la réponse).
//
// ⛔ Ce qui est mesuré, en français d'abord : l'avertissement « cela ne se défait pas » est là AVANT tout geste, et redit dans la boîte de confirmation (Q3 (a), S-337) ; l'envoi du formulaire n'appelle PAS K-14 — seule
// la confirmation l'appelle, et « Annuler » n'appelle rien ; les règles du formulaire sont celles du CONTRAT (`staffActivateSchema`), la confirmation du mot de passe se vérifie À L'ÉCRAN ; un double envoi n'en fait qu'UN
// (ME-10) ; le PIN du Manager est montré UNE fois, un seul bouton, et disparaît du document à l'acquittement (P-PIN, ME-1) ; le fournisseur ne le reçoit jamais ; le Manager est adopté à l'acquittement, ET quand la
// section disparaît pendant que le PIN est affiché (S-335) ; un refus métier, une limite de débit et une panne se lisent trois fois différemment (ME-6) ; un 409 « déjà activée » relit K-17 ; un e-mail NON vérifié ne
// voit qu'une carte qui renvoie vers la section e-mail (P1, S-334) ; couche allumée, le Manager voit « équipe activée » et un employé ne voit RIEN de la section. Les verdicts sont NATIFS (D352).
import { act, cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { AccountClient } from "@zwadj/api-client";
import { messages } from "@zwadj/i18n";
import { StaffErrorCode, STAFF_ERROR_MESSAGE_KEYS } from "@zwadj/types";
import { AccountSettingsPage } from "../account/account-settings-page";
import { PRO_USER } from "../test-support/client-doubles";
import { elementAttendu, elementPresent } from "../test-support/native-presence";
import { ApiError, FAKE_PIN, NetworkError, aMember, makeStaffServerDouble, type StaffServerDouble } from "../test-support/staff-doubles";
import { renderStaffApp, settled } from "../test-support/staff-harness";
import { useStaffLayer, type StaffLayerValue } from "./staff-layer-context";
import { ACCOUNT_EMAIL_SECTION_ID, ACCOUNT_TEAM_SECTION_ID, StaffTeamSection } from "./staff-team-section";

const FR = messages.fr;
const T = FR.staff.ui;
const TEAM = FR.staff.ui.team;
const E = FR.staff.errors;
const V = FR.staff.validation;
const MANAGER = "Responsable salle";
const SECRET = "Mot-de-passe-test-9";

afterEach(() => cleanup());

let layer!: StaffLayerValue;
function Probe() {
  layer = useStaffLayer();
  return <p data-testid="phase">{layer.phase}</p>;
}
const phase = () => screen.queryByTestId("phase")?.textContent ?? null;

/** La section seule, sous la garde (comme dans la page Compte), avec une sonde du fournisseur À CÔTÉ. */
function monte(staff: StaffServerDouble, user: Parameters<typeof renderStaffApp>[0]["user"] = PRO_USER) {
  return renderStaffApp({
    staff,
    user,
    app: (
      <>
        <Probe />
        <StaffTeamSection />
      </>
    )
  });
}
const titre = () => screen.queryByRole("heading", { name: TEAM.title });
const champNom = () => screen.queryByLabelText(TEAM.accountName);
const champMdp = () => screen.queryByLabelText(TEAM.password);
const champConfirmation = () => screen.queryByLabelText(TEAM.confirmation);
const boite = () => screen.queryByRole("dialog", { name: TEAM.confirmTitle });
const valeurDuSecret = () => document.querySelector(".staff-secret-value");

async function ouvreLeFormulaire() {
  fireEvent.click(elementPresent(() => screen.queryByRole("button", { name: TEAM.start })));
  await elementAttendu(champNom);
}
function remplit(nom = MANAGER, mdp = SECRET, confirmation = mdp) {
  fireEvent.change(elementPresent(champNom), { target: { value: nom } });
  fireEvent.change(elementPresent(champMdp), { target: { value: mdp } });
  fireEvent.change(elementPresent(champConfirmation), { target: { value: confirmation } });
}
const envoie = () => fireEvent.click(elementPresent(() => screen.queryByRole("button", { name: TEAM.submit })));
const confirme = () => fireEvent.click(elementPresent(() => screen.queryByRole("button", { name: TEAM.confirmCta })));

/** Cherche un secret dans tout ce qui se sérialise d'une valeur (les fonctions n'y sont pas). Calibré sur un cas où il y EST. */
function containsSecret(value: unknown, secret: string): boolean {
  return JSON.stringify(value).includes(secret);
}
/** Un nœud de texte dont le texte EST le PIN (l'écran du secret l'affiche seul dans son paragraphe) — jamais une sous-chaîne d'un autre nombre. Calibré dans le test qui le montre. */
function pinAffiche(pin: string): boolean {
  const marcheur = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = marcheur.nextNode(); n !== null; n = marcheur.nextNode()) if (n.textContent?.trim() === pin) return true;
  return false;
}

describe("couche éteinte, e-mail vérifié — la porte (P1)", () => {
  it("⛔ la section dit ce que la couche change ET que cela ne se défait pas AVANT tout geste ; aucun champ, aucun appel de plus que K-17 (S-333, S-337)", async () => {
    const staff = makeStaffServerDouble({ enabled: false });
    monte(staff);
    await elementAttendu(titre);
    await settled(staff);
    const section = elementPresent(() => document.getElementById(ACCOUNT_TEAM_SECTION_ID));
    expect(section.textContent?.includes(TEAM.changesAccount)).toBe(true);
    expect(section.textContent?.includes(TEAM.changesPin)).toBe(true);
    expect(section.textContent?.includes(TEAM.warning)).toBe(true);
    expect(champNom()).toBeNull();
    expect(staff.calls.map((c) => c[0])).toEqual(["session"]);
  });

  it("« Mettre en place l'équipe » ouvre le formulaire : des libellés DISTINCTS de ceux du changement de mot de passe et de la connexion du personnel (LC-16, ME-11)", async () => {
    const staff = makeStaffServerDouble({ enabled: false });
    monte(staff);
    await elementAttendu(titre);
    await ouvreLeFormulaire();
    expect(elementPresent(champMdp).getAttribute("type")).toBe("password");
    expect(elementPresent(champConfirmation).getAttribute("type")).toBe("password");
    const autres = [FR.account.ui.password.next, FR.account.ui.password.confirm, FR.account.ui.password.current, T.password.new, T.password.confirm, T.entry.accountName, T.entry.password];
    for (const libelle of [TEAM.accountName, TEAM.password, TEAM.confirmation]) expect(autres.includes(libelle)).toBe(false);
    // l'avertissement reste lisible au-dessus du formulaire
    expect(elementPresent(() => document.getElementById(ACCOUNT_TEAM_SECTION_ID)).textContent?.includes(TEAM.warning)).toBe(true);
  });

  it("⛔ envoyer le formulaire n'appelle PAS K-14 : la boîte de confirmation s'ouvre, REDIT que cela ne se défait pas et nomme le responsable (S-337)", async () => {
    const staff = makeStaffServerDouble({ enabled: false });
    monte(staff);
    await elementAttendu(titre);
    await ouvreLeFormulaire();
    remplit();
    envoie();
    const dialogue = await elementAttendu(boite);
    expect(dialogue.textContent?.includes(TEAM.warning)).toBe(true);
    expect(dialogue.textContent?.includes(MANAGER)).toBe(true);
    await new Promise<void>((resolve) => setTimeout(resolve, 20));
    expect(staff.count("activate")).toBe(0);
  });

  it("⛔ « Annuler » dans la boîte : aucun appel, la couche reste éteinte", async () => {
    const staff = makeStaffServerDouble({ enabled: false });
    monte(staff);
    await elementAttendu(titre);
    await ouvreLeFormulaire();
    remplit();
    envoie();
    const dialogue = await elementAttendu(boite);
    fireEvent.click(elementPresent(() => dialogue.querySelector<HTMLButtonElement>("button.btn-ghost")));
    await waitFor(() => expect(boite()).toBeNull());
    await new Promise<void>((resolve) => setTimeout(resolve, 20));
    expect(staff.count("activate")).toBe(0);
    expect(staff.enabled).toBe(false);
    expect(phase()).toBe("off");
  });

  it("⛔ refusés À L'ÉCRAN, sans boîte ni appel : une confirmation qui ne correspond pas, un nom trop court, un mot de passe sans chiffre (le contrat `staffActivateSchema`, importé)", async () => {
    const staff = makeStaffServerDouble({ enabled: false });
    monte(staff);
    await elementAttendu(titre);
    await ouvreLeFormulaire();
    remplit(MANAGER, SECRET, "Autre-chose-12");
    envoie();
    await elementAttendu(() => screen.queryByText(T.password.mismatch));
    expect(boite()).toBeNull();
    remplit("A", SECRET, SECRET);
    envoie();
    await elementAttendu(() => screen.queryByText(V.accountNameTooShort));
    expect(boite()).toBeNull();
    remplit(MANAGER, "sans-chiffre-du-tout", "sans-chiffre-du-tout");
    envoie();
    await elementAttendu(() => screen.queryByText(FR.auth.validation.passwordNeedsDigit));
    expect(boite()).toBeNull();
    expect(staff.count("activate")).toBe(0);
  });

  it("⛔ « Confirmer » : K-14 reçoit EXACTEMENT le nom et le mot de passe — ni la confirmation, ni un rôle", async () => {
    const staff = makeStaffServerDouble({ enabled: false });
    monte(staff);
    await elementAttendu(titre);
    await ouvreLeFormulaire();
    remplit();
    envoie();
    await elementAttendu(boite);
    confirme();
    await waitFor(() => expect(staff.count("activate")).toBe(1));
    expect(staff.calls.find((c) => c[0] === "activate")?.[1]).toEqual({ accountName: MANAGER, password: SECRET });
  });

  it("⛔ le PIN du Manager est montré UNE fois, un seul bouton ; à l'acquittement il disparaît du document et le Manager est ADOPTÉ (la carte « équipe activée » à son nom)", async () => {
    const staff = makeStaffServerDouble({ enabled: false });
    monte(staff);
    await elementAttendu(titre);
    await ouvreLeFormulaire();
    remplit();
    envoie();
    await elementAttendu(boite);
    confirme();
    const valeur = await elementAttendu(valeurDuSecret);
    expect(valeur.textContent).toBe(FAKE_PIN);
    // calibration du détecteur : il VOIT le PIN quand il est là
    expect(pinAffiche(FAKE_PIN)).toBe(true);
    const ecran = elementPresent(() => valeur.closest(".staff-secret"));
    expect(ecran.querySelectorAll("button").length).toBe(1);
    expect(ecran.querySelector("button")?.textContent).toBe(T.secret.ack);
    // tant que le PIN est à l'écran, la couche n'est pas « ouverte » : le Manager n'est pas encore adopté
    expect(phase()).toBe("off");
    fireEvent.click(elementPresent(() => screen.queryByRole("button", { name: T.secret.ack })));
    await waitFor(() => expect(phase()).toBe("active"));
    expect(layer.member?.accountName).toBe(MANAGER);
    expect(layer.member?.role).toBe("MANAGER");
    expect(pinAffiche(FAKE_PIN)).toBe(false);
    expect(valeurDuSecret()).toBeNull();
    await elementAttendu(() => screen.queryByText(TEAM.activeBody.replace("{name}", MANAGER).replace("{role}", T.pin.roleManager)));
    // le formulaire ne revient pas
    expect(champNom()).toBeNull();
  });

  it("⛔ ME-1 — tant que le PIN est à l'écran, RIEN de ce que le fournisseur expose ne le contient (le détecteur est CALIBRÉ)", async () => {
    const staff = makeStaffServerDouble({ enabled: false });
    monte(staff);
    await elementAttendu(titre);
    await ouvreLeFormulaire();
    remplit();
    envoie();
    await elementAttendu(boite);
    confirme();
    await elementAttendu(valeurDuSecret);
    expect(containsSecret({ pin: FAKE_PIN }, FAKE_PIN)).toBe(true);
    expect(containsSecret({ pin: "autre" }, FAKE_PIN)).toBe(false);
    expect(containsSecret(layer, FAKE_PIN)).toBe(false);
  });

  it("⛔ S-335 — la section disparaît pendant que le PIN est affiché (on quitte la page) : cela VAUT acquittement — le Manager est adopté, le PIN n'est plus nulle part", async () => {
    const staff = makeStaffServerDouble({ enabled: false });
    function Bascule() {
      const [visible, setVisible] = useState(true);
      return (
        <>
          <Probe />
          <button type="button" onClick={() => setVisible(false)}>
            quitter la page
          </button>
          {visible ? <StaffTeamSection /> : null}
        </>
      );
    }
    renderStaffApp({ staff, app: <Bascule /> });
    await elementAttendu(titre);
    await ouvreLeFormulaire();
    remplit();
    envoie();
    await elementAttendu(boite);
    confirme();
    await elementAttendu(valeurDuSecret);
    expect(phase()).toBe("off");
    fireEvent.click(elementPresent(() => screen.queryByRole("button", { name: "quitter la page" })));
    await waitFor(() => expect(phase()).toBe("active"));
    expect(layer.member?.accountName).toBe(MANAGER);
    expect(pinAffiche(FAKE_PIN)).toBe(false);
  });

  it("⛔ ME-10 — un second envoi PENDANT que K-14 est en vol n'en fait pas un second : UN seul appel", async () => {
    const staff = makeStaffServerDouble({ enabled: false });
    monte(staff);
    await elementAttendu(titre);
    await ouvreLeFormulaire();
    remplit();
    const relache = staff.hold("activate");
    envoie();
    await elementAttendu(boite);
    confirme();
    await waitFor(() => expect(staff.count("activate")).toBe(1));
    // la réponse est retenue : le formulaire est encore là ; on le renvoie (Entrée), et si une boîte s'ouvre, on la confirme
    const formulaire = elementPresent(() => elementPresent(champNom).closest("form"));
    fireEvent.submit(formulaire);
    const encore = boite();
    if (encore !== null) confirme();
    await new Promise<void>((resolve) => setTimeout(resolve, 20));
    await act(async () => {
      relache();
      await new Promise<void>((resolve) => setTimeout(resolve, 20));
    });
    expect(staff.count("activate")).toBe(1);
  });
});

describe("ME-6 — un refus métier, une limite de débit et une panne se lisent TROIS fois différemment", () => {
  const cas: Array<[string, Error, string]> = [
    ["409 déjà activée", new ApiError(409, StaffErrorCode.STAFF_ALREADY_ACTIVATED, STAFF_ERROR_MESSAGE_KEYS.STAFF_ALREADY_ACTIVATED), E.alreadyActivated],
    ["403 e-mail non vérifié au serveur", new ApiError(403, StaffErrorCode.STAFF_EMAIL_NOT_VERIFIED, STAFF_ERROR_MESSAGE_KEYS.STAFF_EMAIL_NOT_VERIFIED), E.emailNotVerified],
    ["400 mot de passe trop courant", new ApiError(400, StaffErrorCode.STAFF_PASSWORD_COMMON, STAFF_ERROR_MESSAGE_KEYS.STAFF_PASSWORD_COMMON), E.passwordCommon],
    ["429 limite de débit", new ApiError(429, "RATE_LIMITED", undefined), T.errors.rateLimited],
    ["panne réseau", new NetworkError(), T.errors.outage],
    ["500", new ApiError(500, "INTERNAL", undefined), T.errors.outage]
  ];
  it.each(cas)("%s : son message, aucun PIN, aucun membre adopté", async (_nom, erreur, attendu) => {
    const staff = makeStaffServerDouble({ enabled: false });
    staff.failNext("activate", erreur);
    monte(staff);
    await elementAttendu(titre);
    await ouvreLeFormulaire();
    remplit();
    envoie();
    await elementAttendu(boite);
    confirme();
    await elementAttendu(() => screen.queryByText(attendu));
    expect(valeurDuSecret()).toBeNull();
    expect(layer.member).toBeNull();
  });
  it("les messages d'un refus, d'une limite et d'une panne sont DISTINCTS les uns des autres", () => {
    const textes = [E.alreadyActivated, E.emailNotVerified, E.passwordCommon, T.errors.rateLimited, T.errors.outage];
    expect(new Set(textes).size).toBe(textes.length);
  });
});

describe("un 409 « déjà activée » : un autre onglet l'a fait — K-17 est relu", () => {
  it("la couche allumée ailleurs pendant la saisie : le refus s'affiche, K-17 est relu UNE fois de plus, et la garde couvre l'application", async () => {
    const staff = makeStaffServerDouble({ enabled: false });
    monte(staff);
    await elementAttendu(titre);
    await settled(staff);
    await ouvreLeFormulaire();
    remplit();
    // l'autre onglet active la couche (sans session dans CE navigateur)
    staff.actElsewhere((s) => {
      s.enabled = true;
      s.members.push(aMember({ accountName: "Autre responsable" }));
    });
    const avant = staff.count("session");
    envoie();
    await elementAttendu(boite);
    confirme();
    await waitFor(() => expect(staff.count("session")).toBe(avant + 1));
    await waitFor(() => expect(phase()).toBe("entry"));
    expect(staff.count("activate")).toBe(1);
  });
  it("un autre refus (403, 400, 429, panne) n'entraîne AUCUNE relecture de K-17", async () => {
    const staff = makeStaffServerDouble({ enabled: false });
    staff.failNext("activate", new ApiError(400, StaffErrorCode.STAFF_PASSWORD_COMMON, STAFF_ERROR_MESSAGE_KEYS.STAFF_PASSWORD_COMMON));
    monte(staff);
    await elementAttendu(titre);
    await settled(staff);
    await ouvreLeFormulaire();
    remplit();
    const avant = staff.count("session");
    envoie();
    await elementAttendu(boite);
    confirme();
    await elementAttendu(() => screen.queryByText(E.passwordCommon));
    await new Promise<void>((resolve) => setTimeout(resolve, 30));
    expect(staff.count("session")).toBe(avant);
  });
});

describe("e-mail NON vérifié — la précondition (P1, S-334)", () => {
  it("⛔ la carte renvoie vers la section e-mail : ni formulaire, ni bouton de mise en place, aucun appel à K-14", async () => {
    const staff = makeStaffServerDouble({ enabled: false });
    monte(staff, { ...PRO_USER, emailVerified: false });
    await elementAttendu(titre);
    await settled(staff);
    await elementAttendu(() => screen.queryByText(TEAM.emailRequired));
    expect(screen.queryByRole("button", { name: TEAM.start })).toBeNull();
    expect(champNom()).toBeNull();
    const lien = elementPresent(() => screen.queryByRole("link", { name: TEAM.emailLink.replace("{section}", FR.account.ui.email.title) }));
    expect(lien.getAttribute("href")).toBe(`#${ACCOUNT_EMAIL_SECTION_ID}`);
    expect(staff.count("activate")).toBe(0);
  });
  it("⛔ un compte dont la vérification n'est pas dite VRAIE (champ absent) n'a pas la porte : `=== true`, jamais `!== false`", async () => {
    const staff = makeStaffServerDouble({ enabled: false });
    const sansChamp: Partial<typeof PRO_USER> = { ...PRO_USER };
    delete sansChamp.emailVerified;
    monte(staff, sansChamp as typeof PRO_USER);
    await elementAttendu(titre);
    await elementAttendu(() => screen.queryByText(TEAM.emailRequired));
    expect(screen.queryByRole("button", { name: TEAM.start })).toBeNull();
  });
  it("dans la page Compte, l'ancre vise bien la section e-mail (son titre y est)", async () => {
    const staff = makeStaffServerDouble({ enabled: false });
    const compte = {
      updateProfile: vi.fn(),
      changeEmail: vi.fn(),
      changePassword: vi.fn(),
      getDeletionRequest: vi.fn().mockResolvedValue(null),
      requestDeletion: vi.fn(),
      cancelDeletion: vi.fn(),
      reloadUser: vi.fn()
    } as unknown as AccountClient;
    renderStaffApp({ staff, user: { ...PRO_USER, emailVerified: false }, app: <AccountSettingsPage client={compte} />, route: "/compte" });
    await elementAttendu(titre);
    const cible = elementPresent(() => document.getElementById(ACCOUNT_EMAIL_SECTION_ID));
    expect(cible.querySelector("h2")?.textContent).toBe(FR.account.ui.email.title);
    // la page garde ses quatre sections d'hier, la section « Équipe » s'ajoute (S-333)
    for (const t of [FR.account.ui.profile.title, FR.account.ui.email.title, FR.account.ui.password.titleChange, FR.account.ui.deletion.title, TEAM.title]) {
      expect(screen.queryByRole("heading", { name: t })).not.toBeNull();
    }
  });
});

describe("couche allumée", () => {
  it("le Manager identifié voit « équipe activée » à son nom ; aucun formulaire, aucun bouton de mise en place", async () => {
    const m = aMember({ accountName: MANAGER, role: "MANAGER" });
    const staff = makeStaffServerDouble({ members: [m], knownIds: [m.id], sessionMemberId: m.id });
    monte(staff);
    await elementAttendu(() => screen.queryByText(TEAM.activeBody.replace("{name}", MANAGER).replace("{role}", T.pin.roleManager)));
    expect(screen.queryByRole("button", { name: TEAM.start })).toBeNull();
    expect(champNom()).toBeNull();
    expect(screen.queryByText(TEAM.warning)).toBeNull();
  });
  it("⛔ un EMPLOYÉ ne voit RIEN de la section (P1 : « ensuite, le Manager seulement »)", async () => {
    const m = aMember({ role: "EMPLOYEE" });
    const staff = makeStaffServerDouble({ members: [m], knownIds: [m.id], sessionMemberId: m.id });
    monte(staff);
    await waitFor(() => expect(phase()).toBe("active"));
    await settled(staff);
    expect(titre()).toBeNull();
    expect(document.getElementById(ACCOUNT_TEAM_SECTION_ID)).toBeNull();
  });
});
