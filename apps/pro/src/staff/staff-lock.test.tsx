// Rang 62 (D360, L36-4b) — P6, P7 : L'ÉCRAN DE VERROUILLAGE, L'INTERROGATION DE K-17 ET CE QUI SURVIT OU DISPARAÎT QUAND QUELQU'UN DÉVERROUILLE.
//
// ⛔ Ce qui est mesuré, en français d'abord : pendant le verrou l'application est INVISIBLE, INERTE et exposée à PERSONNE, et rien de ce qu'elle montrait n'est copié dans l'écran de verrouillage (ME-3, S-298) ; le MÊME
// membre qui déverrouille retrouve sa saisie et son brouillon, un AUTRE les trouve vides (S-299, DR5) ; un onglet qui voit un autre membre sur ce poste se couvre ET efface (ME-4) ; l'interrogation de K-17 part toutes les
// 30 secondes onglet visible et au retour de focus, et RIEN ne part couche éteinte (R-1, S-323) ; une lecture silencieuse qui échoue ne met personne dehors (S-322) ; une réponse plus ancienne que la dernière
// opération est JETÉE (ME-12) ; le focus revient là d'où l'on venait (ME-17).
// ⚠ Seules `setInterval` et `clearInterval` sont simulées : le faux serveur et l'attente de Testing Library vivent sur le vrai `setTimeout`.
// ⛔ Les verdicts de présence s'écrivent par `queryBy…` + assertion native (D352) ; `getBy…` ne sert qu'à interagir.
import { act, cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { messages } from "@zwadj/i18n";
import { useAuth } from "../auth/auth-context";
import { useWalkinDraft, type WalkinDraftStore } from "../dashboard/walkin-draft-context";
import type { WalkinDraft } from "../dashboard/walkin-draft";
import { elementAttendu, elementPresent } from "../test-support/native-presence";
import { NetworkError, aMember, makeStaffServerDouble, type StaffServerDouble } from "../test-support/staff-doubles";
import { APP_TESTID, renderStaffApp } from "../test-support/staff-harness";
import { useStaffLayer, type StaffLayerValue } from "./staff-layer-context";

const T = messages.fr.staff.ui;
const SALLE = "salle-1";
const SAISIE = "Dupont-Secret";
const brouillon = (marque: string): WalkinDraft => ({ venueId: SALLE, step: "contact", guests: marque }) as unknown as WalkinDraft;
const NOM_CHAMP = "Nom du client";

let draft!: WalkinDraftStore;
let layer!: StaffLayerValue;

/** Une application de test : une saisie CONTRÔLÉE (sa valeur vit dans l'état de l'application, comme un formulaire réel) et ce que le parcours VOIT du brouillon à son premier rendu. */
function App() {
  draft = useWalkinDraft();
  layer = useStaffLayer();
  const { api } = useAuth();
  const [valeur, setValeur] = useState("");
  const [vu] = useState<WalkinDraft | null>(() => draft.lire(SALLE));
  return (
    <div data-testid={APP_TESTID}>
      <label>
        {NOM_CHAMP}
        <input data-testid="saisie" value={valeur} onChange={(e) => setValeur(e.target.value)} />
      </label>
      <p data-testid="vu">{vu === null ? "rien" : vu.guests}</p>
      <button type="button" data-testid="agir" onClick={() => void api.authedRequest("/pro/venues").catch(() => undefined)}>
        agir
      </button>
    </div>
  );
}
const app = () => screen.queryByTestId(APP_TESTID);
const saisie = () => screen.getByTestId("saisie") as HTMLInputElement;
const saisieAccessible = () => screen.queryByRole("textbox", { name: NOM_CHAMP });
const boite = () => screen.queryByRole("dialog", { name: T.pin.lockedTitle });
const champPin = () => screen.queryByLabelText(T.pin.label) as HTMLInputElement | null;
const tape = (valeur: string) => fireEvent.change(elementPresent(champPin), { target: { value: valeur } });
const vu = () => screen.queryByTestId("vu")?.textContent ?? null;
/** Le retour sur l'onglet : le focus de la fenêtre. */
const retourFocus = () => act(() => void fireEvent(window, new Event("focus")));

let visibilite: "visible" | "hidden" = "visible";
beforeEach(() => {
  visibilite = "visible";
  Object.defineProperty(document, "visibilityState", { configurable: true, get: () => visibilite });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  delete (document as unknown as { visibilityState?: unknown }).visibilityState;
});

/**
 * ⛔ D374 — SYNCHRONISATION, rien d'autre : `elementAttendu(…)` rend la main sur la MUTATION DU DOM d'un commit, pas sur ses EFFETS PASSIFS (la minuterie d'interrogation, les écouteurs `focus`, `visibilitychange` et `focusin`). Un test
 * qui agit tout de suite agit alors, de temps en temps, sur une garde qui n'écoute pas encore. MESURÉ : à la sortie de `monteActif`, ni la minuterie ni l'écouteur `focusin` n'étaient posés dans 11 montages sur 1 000, et dans aucun
 * des 1 000 avec ce vidage (`docs/preuves/D374/staff-lock/`). Ce vidage ne change aucune valeur attendue : il attend l'ÉVÉNEMENT « les effets ont tourné » au lieu de parier sur l'ordre des tours de la boucle.
 */
const viderLesEffets = () => act(async () => {});
async function monteActif(over: { enabled?: boolean; mustChange?: boolean } = {}) {
  const a = aMember({ hasPin: true, pin: "2468", accountName: "Karima caisse", mustChangePassword: over.mustChange ?? false });
  const b = aMember({ hasPin: true, pin: "1357", role: "EMPLOYEE", accountName: "Yacine salle" });
  const staff = makeStaffServerDouble({ enabled: over.enabled ?? true, members: [a, b], knownIds: [a.id, b.id], sessionMemberId: over.enabled === false ? null : a.id });
  const rendu = renderStaffApp({ staff, app: <App /> });
  await elementAttendu(over.enabled === false || over.mustChange ? () => screen.queryByTestId(APP_TESTID) ?? screen.queryByText(T.password.title) : app);
  await viderLesEffets();
  return { a, b, ...rendu };
}
/** La session du serveur s'arrête (dix minutes sans appel, ou le plafond) puis l'onglet revient : la lecture de K-17 ne rend plus personne. */
async function verrouillePar(staff: StaffServerDouble) {
  staff.actElsewhere((s) => (s.sessionMemberId = null));
  retourFocus();
  await elementAttendu(boite);
  await viderLesEffets();
}
const sansApplication = (): string => {
  const copie = document.body.cloneNode(true) as HTMLElement;
  copie.querySelectorAll(".staff-app").forEach((n) => n.remove());
  return copie.innerHTML;
};
async function laisseRepondre() {
  await act(async () => {
    await new Promise<void>((resolve) => setTimeout(resolve, 25));
  });
}

describe("⛔ ME-3, S-298 — pendant le verrou l'application est invisible, inerte, exposée à personne, et rien n'en est copié", () => {
  it("le conteneur est masqué (`display: none` ET `hidden`) et inerte ; la saisie en cours reste dans son nœud, masquée ; elle n'est dans l'arbre d'accessibilité de personne", async () => {
    const { staff } = await monteActif();
    fireEvent.change(saisie(), { target: { value: SAISIE } });
    elementPresent(saisieAccessible, "avant le verrou, la saisie est dans l'arbre d'accessibilité (sinon la mesure qui suit ne mesurerait rien)");
    await verrouillePar(staff);
    const conteneur = elementPresent(() => document.querySelector(".staff-app")) as HTMLElement;
    expect(conteneur.style.display).toBe("none");
    expect(conteneur.hasAttribute("hidden")).toBe(true);
    expect(conteneur.hasAttribute("inert")).toBe(true);
    expect(saisieAccessible()).toBeNull();
    expect(saisie().value).toBe(SAISIE);
  });
  it("⛔ l'écran de verrouillage ne porte RIEN de l'application : ni la saisie, ni le libellé du champ, ni le brouillon, ni son texte", async () => {
    const { staff } = await monteActif();
    fireEvent.change(saisie(), { target: { value: SAISIE } });
    act(() => draft.ecrire(brouillon("brouillon-de-A")));
    await verrouillePar(staff);
    const reste = sansApplication();
    for (const interdit of [SAISIE, NOM_CHAMP, "brouillon-de-A", "agir"]) expect(reste.includes(interdit), interdit).toBe(false);
    expect(elementPresent(boite).textContent?.includes(SAISIE)).toBe(false);
  });
  it("l'écran de verrouillage est une BOÎTE MODALE nommée, qui dit QUI était connecté — et rien d'autre (ME-17)", async () => {
    const { staff, a } = await monteActif();
    await verrouillePar(staff);
    const dialogue = elementPresent(boite);
    expect(dialogue.getAttribute("aria-modal")).toBe("true");
    expect(screen.queryByText(T.pin.lockedBy.replace("{name}", a.accountName))).not.toBeNull();
  });
  it("le focus entre dans le champ du PIN : le membre qui était connecté est choisi d'office (S-326)", async () => {
    const { staff } = await monteActif();
    await verrouillePar(staff);
    await elementAttendu(champPin);
    expect(document.activeElement === champPin()).toBe(true);
  });
});

describe("⛔ S-299, DR5 — le MÊME membre qui déverrouille retrouve tout ; un AUTRE trouve tout vide", () => {
  it("le même membre : sa saisie est là, son brouillon aussi, et le focus revient à l'élément d'où l'on venait (ME-17)", async () => {
    const { staff } = await monteActif();
    saisie().focus();
    fireEvent.change(saisie(), { target: { value: SAISIE } });
    act(() => draft.ecrire(brouillon("brouillon-de-A")));
    await verrouillePar(staff);
    await elementAttendu(champPin);
    tape("2468");
    await elementAttendu(saisieAccessible);
    expect(saisie().value).toBe(SAISIE);
    expect(draft.lire(SALLE)?.guests).toBe("brouillon-de-A");
    // le focus est rendu par un EFFET de la garde, qui peut passer un tour après l'apparition de la saisie : on l'ATTEND, on ne le lit pas à l'instant (intermittence relevée par la campagne, correction déclarée)
    await waitFor(() => expect(document.activeElement === saisie()).toBe(true));
  });
  it("un AUTRE membre : sa saisie est VIDE et le brouillon n'est PAS celui de A — le parcours remonté pour B ne voit rien à son premier rendu", async () => {
    const { staff, b } = await monteActif();
    fireEvent.change(saisie(), { target: { value: SAISIE } });
    act(() => draft.ecrire(brouillon("brouillon-de-A")));
    await verrouillePar(staff);
    await elementAttendu(champPin);
    fireEvent.click(elementPresent(() => screen.queryByText(T.pin.chooseOther)));
    // verrouillé, le titre reste « Écran verrouillé » : on attend la LISTE (le champ du PIN disparaît), pas un autre titre
    await waitFor(() => expect(champPin()).toBeNull());
    fireEvent.click(elementPresent(() => screen.queryByText(b.accountName)).closest("button") as HTMLButtonElement);
    await elementAttendu(champPin);
    tape("1357");
    await elementAttendu(saisieAccessible);
    expect(saisie().value).toBe("");
    expect(vu()).toBe("rien");
    expect(draft.lire(SALLE)).toBeNull();
    expect(layer.member?.id).toBe(b.id);
  });
});

describe("⛔ ME-4 — un onglet qui voit un AUTRE membre sur ce poste se couvre ET efface", () => {
  it("le serveur a maintenant la session de B : le retour de focus couvre l'onglet, il N'ADOPTE PAS B ; A qui revient par son PIN trouve une saisie et un brouillon VIDES", async () => {
    const { staff, a, b } = await monteActif();
    fireEvent.change(saisie(), { target: { value: SAISIE } });
    act(() => draft.ecrire(brouillon("brouillon-de-A")));
    staff.actElsewhere((s) => (s.sessionMemberId = b.id));
    retourFocus();
    await elementAttendu(boite);
    expect(layer.member).toBeNull();
    expect(saisieAccessible()).toBeNull();
    await elementAttendu(champPin);
    tape("2468");
    await elementAttendu(saisieAccessible);
    expect(layer.member?.id).toBe(a.id);
    expect(saisie().value).toBe("");
    expect(vu()).toBe("rien");
    expect(draft.lire(SALLE)).toBeNull();
  });
});

describe("S-297, S-323 — l'interrogation de K-17 : toutes les 30 secondes, onglet visible, au retour de focus — et jamais couche éteinte", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
  });
  const avance = async (ms: number) => {
    act(() => {
      vi.advanceTimersByTime(ms);
    });
    await laisseRepondre();
  };

  it("⛔ rien avant 30 secondes, une lecture à 30 secondes, une de plus à 60 — et la période est LA constante, pas un chiffre recopié", async () => {
    const { staff } = await monteActif();
    const base = staff.count("session");
    await avance(29_999);
    expect(staff.count("session")).toBe(base);
    await avance(1);
    expect(staff.count("session")).toBe(base + 1);
    await avance(30_000);
    expect(staff.count("session")).toBe(base + 2);
  });
  it("onglet MASQUÉ : aucune lecture ; au retour de visibilité : une lecture", async () => {
    const { staff } = await monteActif();
    const base = staff.count("session");
    visibilite = "hidden";
    await avance(90_000);
    expect(staff.count("session")).toBe(base);
    visibilite = "visible";
    act(() => void document.dispatchEvent(new Event("visibilitychange")));
    await laisseRepondre();
    expect(staff.count("session")).toBe(base + 1);
  });
  it("le retour de focus de la fenêtre : une lecture", async () => {
    const { staff } = await monteActif();
    const base = staff.count("session");
    retourFocus();
    await laisseRepondre();
    expect(staff.count("session")).toBe(base + 1);
  });
  it("⛔ le retour de visibilité ET le retour de focus arrivent ENSEMBLE : UNE seule lecture (jamais deux requêtes pour un même retour sur l'onglet)", async () => {
    const { staff } = await monteActif();
    const base = staff.count("session");
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
      window.dispatchEvent(new Event("focus"));
    });
    await laisseRepondre();
    expect(staff.count("session")).toBe(base + 1);
  });
  it("⛔ la session a expiré sans qu'aucun appel de l'application ne le dise : la lecture périodique COUVRE l'écran toute seule", async () => {
    const { staff } = await monteActif();
    staff.actElsewhere((s) => (s.sessionMemberId = null));
    expect(boite()).toBeNull();
    await avance(30_000);
    await elementAttendu(boite);
    expect(saisieAccessible()).toBeNull();
  });
  it("⛔ R-1, S-323 : COUCHE ÉTEINTE — aucune minuterie armée, aucune lecture de plus, ni à 30 s, ni à dix minutes, ni au retour de focus", async () => {
    const { staff } = await monteActif({ enabled: false });
    const base = staff.count("session");
    expect(base).toBe(1);
    expect(vi.getTimerCount()).toBe(0);
    await avance(600_000);
    retourFocus();
    act(() => void document.dispatchEvent(new Event("visibilitychange")));
    await laisseRepondre();
    expect(staff.count("session")).toBe(base);
  });
  it("une minuterie par membre identifié : armée quand il est actif, désarmée quand l'écran est couvert", async () => {
    const { staff } = await monteActif();
    expect(vi.getTimerCount()).toBe(1);
    await verrouillePar(staff);
    expect(vi.getTimerCount()).toBe(0);
  });
  it("⛔ S-322 : une lecture SILENCIEUSE qui échoue (réseau, réponse mal formée) ne met PERSONNE dehors — l'application reste là", async () => {
    const { staff } = await monteActif();
    const base = staff.count("session");
    staff.failNext("session", new NetworkError());
    await avance(30_000);
    // la lecture qui échoue a BIEN eu lieu (sans cette ligne, une lecture sautée laissait le test vert À VIDE — relevé par la découverte de `neutralize-r62.py`, cible F-8, correction déclarée)
    expect(staff.count("session")).toBe(base + 1);
    expect(saisieAccessible()).not.toBeNull();
    expect(screen.queryByText(T.unknown.title)).toBeNull();
    expect(boite()).toBeNull();
    let luesMalFormees = 0;
    (staff.client as { session: () => unknown }).session = async () => {
      luesMalFormees += 1;
      return { pasUnEtat: true };
    };
    await avance(30_000);
    expect(luesMalFormees).toBe(1);
    expect(saisieAccessible()).not.toBeNull();
    expect(screen.queryByText(T.unknown.title)).toBeNull();
  });
  it("⛔ ME-12 : une lecture silencieuse plus ANCIENNE que la dernière opération est jetée — le changement de mot de passe adopté ne se voit pas repris par un état d'avant", async () => {
    const { staff, a } = await monteActif({ mustChange: true });
    await elementAttendu(() => screen.queryByText(T.password.title));
    const release = staff.hold("session");
    retourFocus();
    await waitFor(() => expect(staff.count("session")).toBe(2));
    await laisseRepondre(); // la lecture retenue a PRIS sa porte avant que la suivante ne parte (sinon deux lectures se tiendraient à la même)
    fireEvent.change(screen.getByLabelText(T.password.current, { exact: true }), { target: { value: a.password } });
    fireEvent.change(screen.getByLabelText(T.password.new, { exact: true }), { target: { value: "Nouveau-mdp-tres-long-91" } });
    fireEvent.change(screen.getByLabelText(T.password.confirm, { exact: true }), { target: { value: "Nouveau-mdp-tres-long-91" } });
    fireEvent.click(screen.getByRole("button", { name: T.password.submit }));
    await elementAttendu(app);
    release();
    await laisseRepondre();
    expect(app()).not.toBeNull();
    expect(screen.queryByText(T.password.title)).toBeNull();
    expect(layer.phase).toBe("active");
  });
});

describe("« Verrouiller » — le geste voulu mène au même écran, le même membre y est choisi d'office", () => {
  it("après « Verrouiller », l'écran de verrouillage nomme le membre qui l'a demandé", async () => {
    const { a } = await monteActif();
    await act(async () => layer.lock());
    await elementAttendu(boite);
    expect(screen.queryByText(T.pin.lockedBy.replace("{name}", a.accountName))).not.toBeNull();
    expect(app()).not.toBeNull();
    expect(saisieAccessible()).toBeNull();
  });
});

describe("une garde posée, pas un rouge — la couche éteinte reste l'application d'hier", () => {
  it("aucun élément de l'écran du personnel, aucun conteneur : l'application seule", async () => {
    const { container } = await monteActif({ enabled: false });
    expect(container.querySelector(".staff-app")).toBeNull();
    expect(boite()).toBeNull();
    expect(screen.queryByText(T.pin.title)).toBeNull();
  });
});
