// Rang 71 (D369, L36-3c, (C) et (D)) — DEUX TROUS DU VERROU, SOUS LE VRAI `AppProviders`, CONTRE LE FAUX SERVEUR HONNÊTE (une écriture n'existe qu'à la réponse ; une lecture rend des objets NEUFS, D367).
//
// ⛔ Ce qui est mesuré, en français d'abord (MD-C1 à MD-C4, MD-D1 à MD-D8 de `docs/preuves/D369/modes-de-defaillance.md`) :
//   (C) la boîte « Changer mon mot de passe » du MENU n'est plus dans le document dès que l'application se couvre — par l'inactivité (K-17 ne rend plus personne), par un refus de session (401), par « Verrouiller » —, ne
//       revient pas au même membre, et le PIN qu'elle montrait (rendu par K-18) part avec elle (S-401) ;
//   (D) le mot de passe temporaire d'un membre n'est NULLE PART dans le document dès que l'application se couvre (ni texte, ni attribut, ni champ, ni adresse, ni historique, ni stockage, ni cookie — ni masqué) ; le MÊME
//       responsable qui revient lit qu'il n'a pas été noté et qu'il faut réinitialiser ; un AUTRE membre ne lit rien ; un temporaire NOTÉ ne laisse aucune phrase ; quitter la page ne change pas ; la phrase part au geste
//       suivant confirmé (S-402).
// ⛔ Les verdicts de présence s'écrivent par `queryBy…` + assertion native (D352). ⚠ Le texte neuf est lu avec un repli « texte absent » : avant le code, le rouge est une assertion, pas un plantage (patron de r64).
// ⚠ NON MESURÉ ICI (écrit) : qu'aucune IMAGE de la boîte ou du temporaire ne soit peinte entre le rendu verrouillé et l'effet qui ferme (MD-C5, MD-D10) — jsdom vide les effets passifs dans `act`, il ne peut pas voir
// l'intervalle ; la condition au rendu est une défense en profondeur.
// ⛔ Les noms, mots de passe et PIN sont des constantes de TEST jetables, sans rapport avec une valeur réelle.
import { act, cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { messages } from "@zwadj/i18n";
import { StaffErrorCode } from "@zwadj/types";
import { useAuth } from "../auth/auth-context";
import { ProHeader } from "../shell/pro-header";
import { elementAttendu, elementPresent } from "../test-support/native-presence";
import { ApiError, FAKE_NEW_PIN, FAKE_TEMPORARIES, aMember, makeStaffServerDouble, type FakeMember, type StaffServerDouble } from "../test-support/staff-doubles";
import { renderStaffApp, settled } from "../test-support/staff-harness";
import { useStaffLayer, type StaffLayerValue } from "./staff-layer-context";
import { StaffTeamSection } from "./staff-team-section";

const FR = messages.fr;
const T = FR.staff.ui;
const MENU = FR.account.ui.menu;
type Textes = Record<"add" | "accountName" | "create" | "reset" | "resetTitle" | "resetCta" | "secretLost", string>;
const ABSENT = new Proxy({}, { get: (_cible, cle) => `(texte absent : ${String(cle)})` }) as Textes;
const M_BRUT = (FR.staff.ui as unknown as { members?: Partial<Textes> }).members ?? {};
const M = new Proxy(M_BRUT, { get: (cible, cle) => (cible as Record<string, string | undefined>)[String(cle)] ?? ABSENT[cle as keyof Textes] }) as Textes;
const avec = (modele: string, valeurs: Record<string, string>) => Object.entries(valeurs).reduce((s, [cle, v]) => s.replace(`{${cle}}`, v), modele);

const MOI = "Amine responsable";
const AUTRE_RESPONSABLE = "Chafia responsable";
const CAISSE = "Karima caisse";
const NOUVEAU = "Yacine accueil";
const MOT_DE_PASSE = "Ancien-mot-de-passe-1";
const NOUVEAU_MOT_DE_PASSE = "Neuf-mot-de-passe-2";

afterEach(() => cleanup());

let layer!: StaffLayerValue;
function Sonde() {
  layer = useStaffLayer();
  return <p data-testid="phase">{layer.phase}</p>;
}
const phase = () => screen.queryByTestId("phase")?.textContent ?? null;
const refus = () => new ApiError(401, StaffErrorCode.STAFF_SESSION_REQUIRED, "staff.errors.sessionRequired");

/** Un bouton de l'application qui fait un appel PROTÉGÉ (le refus de session passe par l'interrupteur de `authedRequest`, S-296). */
function Agir() {
  const { api } = useAuth();
  return (
    <button type="button" data-testid="agir" onClick={() => void api.authedRequest("/pro/venues").catch(() => undefined)}>
      agir
    </button>
  );
}

const boiteDuMotDePasse = () => screen.queryByRole("dialog", { name: T.password.title });
const ecranVerrouille = () => screen.queryByRole("dialog", { name: T.pin.lockedTitle });
const secret = () => document.querySelector(".staff-secret-value");
const phrase = (nom = NOUVEAU) => screen.queryByText(avec(M.secretLost, { name: nom }));

/** Partout où un lecteur de la page pourrait trouver une valeur : texte, attribut, champ, adresse, historique, stockage, cookie (le patron de `staff-members-section.test.tsx`). */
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

/** L'inactivité : la session du serveur s'arrête, l'onglet revient, la lecture de K-17 ne rend plus personne — l'écran se verrouille. */
async function verrouilleParInactivite(staff: StaffServerDouble) {
  await settled(staff);
  staff.actElsewhere((s) => (s.sessionMemberId = null));
  act(() => void fireEvent(window, new Event("focus")));
  await waitFor(() => expect(phase()).toBe("entry"));
  await elementAttendu(ecranVerrouille);
}
/** Le refus : la session s'arrête ailleurs, puis un appel protégé de l'application rend 401. */
async function verrouilleParRefus(staff: StaffServerDouble) {
  await settled(staff);
  staff.actElsewhere((s) => (s.sessionMemberId = null));
  fireEvent.click(screen.getByTestId("agir"));
  await waitFor(() => expect(phase()).toBe("entry"));
  await elementAttendu(ecranVerrouille);
}
/** « Verrouiller » (P8) : K-16, puis l'application est remontée sous une époque neuve. */
async function verrouilleVolontairement() {
  await act(async () => {
    await layer.lock();
  });
  await waitFor(() => expect(phase()).toBe("entry"));
}
async function deverrouille(m: FakeMember) {
  await act(async () => {
    await layer.pinLogin({ memberId: m.id, pin: m.pin });
  });
  await waitFor(() => expect(phase()).toBe("active"));
}

// ── (C) — la boîte du MENU ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

/** L'en-tête de l'application, son menu, un appel protégé ; le responsable identifié sur ce poste. */
function monteLEnTete(over: Partial<FakeMember> = {}) {
  const moi = aMember({ accountName: MOI, role: "MANAGER", hasPin: true, pin: "2468", password: MOT_DE_PASSE, ...over });
  const staff = makeStaffServerDouble({ members: [moi], knownIds: [moi.id], sessionMemberId: moi.id });
  const rendu = renderStaffApp({
    staff,
    app: (
      <>
        <Sonde />
        <ProHeader />
        <Agir />
      </>
    ),
    auth: { authedRequest: vi.fn().mockRejectedValue(refus()) }
  });
  return { moi, ...rendu };
}
async function ouvreLaBoiteDuMenu() {
  fireEvent.click(await elementAttendu(() => screen.queryByRole("button", { name: MENU.trigger })));
  fireEvent.click(elementPresent(() => screen.queryByRole("menuitem", { name: T.menu.changePassword })));
  await elementAttendu(boiteDuMotDePasse);
}

describe("⛔ (C) — la boîte « Changer mon mot de passe » du MENU se ferme au verrou (S-387, LA-6 de D368)", () => {
  it("C-1 ⛔ MD-C1 — l'INACTIVITÉ (K-17 ne rend plus personne) : la boîte n'est plus dans le document, et le même membre qui revient ne la retrouve pas", async () => {
    const { staff, moi } = monteLEnTete();
    await ouvreLaBoiteDuMenu();
    await verrouilleParInactivite(staff);
    expect(boiteDuMotDePasse()).toBeNull();
    await deverrouille(moi);
    expect(boiteDuMotDePasse()).toBeNull();
  });

  it("C-2 ⛔ MD-C2 — le REFUS de session (401 d'un appel protégé) : la boîte n'est plus dans le document", async () => {
    const { staff } = monteLEnTete();
    await ouvreLaBoiteDuMenu();
    await verrouilleParRefus(staff);
    expect(boiteDuMotDePasse()).toBeNull();
  });

  it("C-3 MD-C3 — « Verrouiller » (l'époque avance, l'en-tête est remonté) : la boîte n'est pas dans le document", async () => {
    monteLEnTete();
    await ouvreLaBoiteDuMenu();
    await verrouilleVolontairement();
    expect(boiteDuMotDePasse()).toBeNull();
  });

  it("C-4 ⛔ MD-C4, S-401 — la boîte MONTRE un PIN rendu par K-18 (le membre n'en avait pas de valable) : au verrou, la boîte part et le PIN n'est NULLE PART", async () => {
    const { staff } = monteLEnTete({ hasPin: false });
    await ouvreLaBoiteDuMenu();
    const boite = elementPresent(boiteDuMotDePasse) as HTMLElement;
    fireEvent.change(within(boite).getByLabelText(T.password.current), { target: { value: MOT_DE_PASSE } });
    fireEvent.change(within(boite).getByLabelText(T.password.new), { target: { value: NOUVEAU_MOT_DE_PASSE } });
    fireEvent.change(within(boite).getByLabelText(T.password.confirm), { target: { value: NOUVEAU_MOT_DE_PASSE } });
    fireEvent.click(within(boite).getByRole("button", { name: T.password.submit }));
    await elementAttendu(() => (secret()?.textContent === FAKE_NEW_PIN ? secret() : null), "le PIN rendu par K-18, dans la boîte");
    await verrouilleParInactivite(staff);
    expect(boiteDuMotDePasse()).toBeNull();
    expect(partout(FAKE_NEW_PIN)).toEqual([]);
  });
});

// ── (D) — le mot de passe temporaire ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

/** La carte « Équipe » du responsable identifié, une caisse, et — au choix — un second responsable reconnu sur ce poste. Un bouton RETIRE la page (quitter la page). */
function monteLaCarte(options: { autreResponsable?: boolean } = {}) {
  const moi = aMember({ accountName: MOI, role: "MANAGER", hasPin: true, pin: "2468" });
  const caisse = aMember({ accountName: CAISSE, role: "EMPLOYEE", hasPin: true, pin: "1357" });
  const autre = aMember({ accountName: AUTRE_RESPONSABLE, role: "MANAGER", hasPin: true, pin: "9753" });
  const membres = options.autreResponsable === true ? [moi, caisse, autre] : [moi, caisse];
  const staff = makeStaffServerDouble({ members: membres, knownIds: membres.map((m) => m.id), sessionMemberId: moi.id });
  function Page() {
    const [visible, setVisible] = useState(true);
    return (
      <>
        <Sonde />
        <Agir />
        <button type="button" onClick={() => setVisible((v) => !v)}>
          basculer la page
        </button>
        {visible ? <StaffTeamSection /> : null}
      </>
    );
  }
  const rendu = renderStaffApp({ staff, app: <Page />, auth: { authedRequest: vi.fn().mockRejectedValue(refus()) } });
  return { moi, caisse, autre, ...rendu };
}

/** « Ajouter un membre » : le temporaire est À L'ÉCRAN (le premier du faux serveur). */
async function creeUnMembre() {
  fireEvent.click(await elementAttendu(() => screen.queryByRole("button", { name: M.add })));
  fireEvent.change(await elementAttendu(() => screen.queryByLabelText(M.accountName)), { target: { value: NOUVEAU } });
  fireEvent.click(elementPresent(() => screen.queryByRole("radio", { name: T.pin.roleEmployee })));
  fireEvent.click(elementPresent(() => screen.queryByRole("button", { name: M.create })));
  await elementAttendu(() => (secret()?.textContent === FAKE_TEMPORARIES[0] ? secret() : null), "le temporaire à l'écran");
}

describe("⛔ (D) — le mot de passe temporaire ne survit pas au verrou ; la carte le DIT au même responsable (S-402)", () => {
  it("D-1 ⛔ MD-D1, MD-D4 — l'INACTIVITÉ : pendant le verrou, le temporaire n'est NULLE PART (ni masqué) ; le MÊME responsable revient : la phrase « non noté, réinitialisez », jamais le temporaire", async () => {
    const { staff, moi } = monteLaCarte();
    await creeUnMembre();
    await verrouilleParInactivite(staff);
    expect(partout(FAKE_TEMPORARIES[0]!)).toEqual([]);
    await deverrouille(moi);
    await elementAttendu(() => phrase(), "la phrase « non noté »");
    expect(secret()).toBeNull();
    expect(partout(FAKE_TEMPORARIES[0]!)).toEqual([]);
  });

  it("D-2 ⛔ MD-D2 — « Verrouiller » : le temporaire n'est nulle part ; au retour du MÊME responsable, la phrase", async () => {
    const { moi } = monteLaCarte();
    await creeUnMembre();
    await verrouilleVolontairement();
    expect(partout(FAKE_TEMPORARIES[0]!)).toEqual([]);
    await deverrouille(moi);
    await elementAttendu(() => phrase(), "la phrase « non noté »");
    expect(secret()).toBeNull();
  });

  it("D-3 ⛔ MD-D3 — le REFUS de session (401) : le temporaire n'est nulle part ; au retour, la phrase", async () => {
    const { staff, moi } = monteLaCarte();
    await creeUnMembre();
    await verrouilleParRefus(staff);
    expect(partout(FAKE_TEMPORARIES[0]!)).toEqual([]);
    await deverrouille(moi);
    await elementAttendu(() => phrase(), "la phrase « non noté »");
  });

  it("D-4 ⛔ MD-D5 — un AUTRE responsable déverrouille : ni temporaire ni phrase ; et le premier qui revient ensuite ne la lit pas non plus", async () => {
    const { staff, moi, autre } = monteLaCarte({ autreResponsable: true });
    await creeUnMembre();
    await verrouilleParInactivite(staff);
    await deverrouille(autre);
    await settled(staff);
    expect(secret()).toBeNull();
    expect(phrase()).toBeNull();
    expect(partout(FAKE_TEMPORARIES[0]!)).toEqual([]);
    await verrouilleVolontairement();
    await deverrouille(moi);
    await settled(staff);
    expect(phrase()).toBeNull();
  });

  it("D-5 ⛔ MD-D6 — le temporaire NOTÉ (« Je l'ai noté ») avant le verrou : au retour, AUCUNE phrase", async () => {
    const { staff, moi } = monteLaCarte();
    await creeUnMembre();
    fireEvent.click(elementPresent(() => screen.queryByRole("button", { name: T.secret.ack })));
    await waitFor(() => expect(secret()).toBeNull());
    await verrouilleParInactivite(staff);
    await deverrouille(moi);
    await settled(staff);
    expect(phrase()).toBeNull();
  });

  it("D-6 MD-D7 — quitter la page pendant que le temporaire est affiché : rien ne change (le temporaire perdu, aucune phrase) — même si l'écran se verrouille PENDANT l'absence de la page, puis qu'on y revient", async () => {
    const { staff, moi } = monteLaCarte();
    await creeUnMembre();
    fireEvent.click(screen.getByRole("button", { name: "basculer la page" }));
    await waitFor(() => expect(secret()).toBeNull());
    await verrouilleParInactivite(staff);
    await deverrouille(moi);
    fireEvent.click(screen.getByRole("button", { name: "basculer la page" }));
    await settled(staff);
    await elementAttendu(() => screen.queryByRole("button", { name: M.add }), "la carte est revenue");
    expect(secret()).toBeNull();
    expect(phrase()).toBeNull();
  });

  it("D-7 ⛔ MD-D8 — la phrase part au geste suivant CONFIRMÉ de la carte (réinitialiser ce membre)", async () => {
    const { staff, moi } = monteLaCarte();
    await creeUnMembre();
    await verrouilleParInactivite(staff);
    await deverrouille(moi);
    await elementAttendu(() => phrase(), "la phrase « non noté »");
    const ligne = await elementAttendu(() => screen.queryAllByRole("listitem").find((li) => li.textContent?.includes(NOUVEAU)) ?? null, `la ligne de ${NOUVEAU}`);
    fireEvent.click(elementPresent(() => within(ligne as HTMLElement).queryByRole("button", { name: M.reset })));
    const boite = await elementAttendu(() => screen.queryByRole("dialog", { name: avec(M.resetTitle, { name: NOUVEAU }) }));
    fireEvent.click(elementPresent(() => within(boite as HTMLElement).queryByRole("button", { name: M.resetCta })));
    // ⚠ Corrigé après la découverte du harnais (D369) : pendant que l'écran du secret montre le NOUVEAU temporaire, la carte — et donc la phrase — n'est pas rendue ; lire l'absence de la phrase à cet instant ne
    // mesurait RIEN (mesure confondue, AGENTS.md, « six façons », 1 : les cibles D-5 et D-9 restaient vertes). La phrase se lit APRÈS l'acquittement, la carte de nouveau rendue.
    await elementAttendu(() => secret(), "le NOUVEAU temporaire, montré une fois");
    fireEvent.click(elementPresent(() => screen.queryByRole("button", { name: T.secret.ack })));
    await waitFor(() => expect(secret()).toBeNull());
    await elementAttendu(() => screen.queryByRole("button", { name: M.add }), "la carte des membres, de nouveau rendue");
    expect(phrase()).toBeNull();
  });
});
