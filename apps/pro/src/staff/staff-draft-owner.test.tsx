// Rang 61 (D359, L36-4a) — R-4, LE BROUILLON DU PARCOURS « NOUVELLE RÉSERVATION » PORTE SON PROPRIÉTAIRE : (compte, dernier membre actif, époque).
//
// ⛔ Le défaut d'AUJOURD'HUI (backlog, entrée `[PRO][L36-4]`, D346) : la clé du brouillon est le COMPTE. Sur un poste partagé, le membre B qui prend la place de A trouvait le brouillon de A — un client que B n'a jamais vu.
// ⛔ Ce qui est mesuré À L'ÉCRAN, au moment du changement (D346 l'exige), pas sur le code seul : ce que le parcours VOIT à son PREMIER RENDU quand l'application est remontée pour B. Un effacement fait dans un `useEffect` du
// fournisseur arriverait APRÈS ce premier rendu : le propriétaire se juge donc À LA LECTURE (`lire`), et l'effet n'est que de l'hygiène — chacun a sa mesure.
// Contre-épreuves : le MÊME membre qui revient retrouve son brouillon (DR5) ; la couche éteinte garde le comportement d'hier.
import { act, cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { messages } from "@zwadj/i18n";
import { StaffErrorCode } from "@zwadj/types";
import { useAuth } from "../auth/auth-context";
import { useWalkinDraft, type WalkinDraftStore } from "../dashboard/walkin-draft-context";
import type { WalkinDraft } from "../dashboard/walkin-draft";
import { elementAttendu } from "../test-support/native-presence";
import { ApiError, aMember, makeStaffServerDouble } from "../test-support/staff-doubles";
import { renderStaffApp } from "../test-support/staff-harness";
import { useStaffLayer, type StaffLayerValue } from "./staff-layer-context";

const T = messages.fr.staff.ui;
const SALLE = "salle-1";
const brouillon = (marque: string): WalkinDraft => ({ venueId: SALLE, step: "contact", guests: marque }) as unknown as WalkinDraft;
const refus = () => new ApiError(401, StaffErrorCode.STAFF_SESSION_REQUIRED, "staff.errors.sessionRequired");

let draft!: WalkinDraftStore;
let layer!: StaffLayerValue;
let auth!: ReturnType<typeof useAuth>;

/** Ce que le parcours VOIT à son premier rendu (comme `walkin-journey.tsx` : `useState(() => brouillons.lire(venue.id))`). */
function Parcours() {
  const d = useWalkinDraft();
  const [vu] = useState<WalkinDraft | null>(() => d.lire(SALLE));
  return <p data-testid="vu">{vu === null ? "rien" : vu.guests}</p>;
}
function App() {
  draft = useWalkinDraft();
  layer = useStaffLayer();
  auth = useAuth();
  return (
    <div data-testid="application-protegee">
      <Parcours />
      <button type="button" data-testid="agir" onClick={() => void auth.api.authedRequest("/pro/venues").catch(() => undefined)}>
        agir
      </button>
    </div>
  );
}
const vu = () => screen.queryByTestId("vu")?.textContent ?? null;
// Rang 62 (D360) : sur un poste RECONNU, l'écran d'identification est le choix du membre ou l'écran de verrouillage (lot b) — plus le seul formulaire du mot de passe (S-310 du lot a). La mesure ne change pas : un écran
// d'identification s'affiche, et rien de l'application.
const entree = () => screen.queryByText(T.entry.title) ?? screen.queryByText(T.pin.lockedTitle) ?? screen.queryByText(T.pin.title);

afterEach(() => cleanup());

async function monteActif(gated = true) {
  const a = aMember({ hasPin: true });
  const b = aMember({ hasPin: true, role: "EMPLOYEE" });
  const staff = makeStaffServerDouble({ members: [a, b], knownIds: [a.id], sessionMemberId: a.id });
  renderStaffApp({ staff, app: <App />, gated, auth: { authedRequest: vi.fn().mockRejectedValue(refus()) } });
  await elementAttendu(() => screen.queryByTestId("application-protegee"));
  return { a, b, staff };
}
async function expire(staff: ReturnType<typeof makeStaffServerDouble>) {
  staff.actElsewhere((s) => (s.sessionMemberId = null));
  fireEvent.click(screen.getByTestId("agir"));
  await elementAttendu(entree);
}
/** Rang 62 (D360) : sur un poste reconnu, le formulaire du mot de passe est à UN clic (« Me connecter avec mon mot de passe ») ; ce test identifie par le mot de passe, comme au lot a. */
function versLeMotDePasse() {
  const lien = screen.queryByText(T.pin.usePassword);
  if (lien !== null) fireEvent.click(lien);
}
async function identifie(m: { accountName: string; password: string }) {
  versLeMotDePasse();
  fireEvent.change(screen.getByLabelText(T.entry.accountName), { target: { value: m.accountName } });
  fireEvent.change(screen.getByLabelText(T.entry.password), { target: { value: m.password } });
  fireEvent.click(screen.getByRole("button", { name: T.entry.submit }));
  await waitFor(() => expect(entree()).toBeNull());
}

describe("⛔ R-4 — un AUTRE membre ne retrouve pas le brouillon du précédent", () => {
  it("A écrit un brouillon, la session expire, B s'identifie : le parcours remonté pour B ne voit RIEN à son premier rendu", async () => {
    const { b, staff } = await monteActif();
    act(() => draft.ecrire(brouillon("brouillon-de-A")));
    expect(draft.lire(SALLE)?.guests).toBe("brouillon-de-A");
    await expire(staff);
    await identifie(b);
    expect(vu()).toBe("rien");
    expect(draft.lire(SALLE)).toBeNull();
  });
  it("contre-épreuve : le MÊME membre qui s'identifie de nouveau retrouve son brouillon (DR5)", async () => {
    const { a, staff } = await monteActif();
    act(() => draft.ecrire(brouillon("brouillon-de-A")));
    await expire(staff);
    expect(draft.lire(SALLE)?.guests).toBe("brouillon-de-A");
    await identifie(a);
    expect(draft.lire(SALLE)?.guests).toBe("brouillon-de-A");
  });
  it("le brouillon écrit PAR B appartient à B : A, qui revient ensuite, ne le trouve pas", async () => {
    const { a, b, staff } = await monteActif();
    await expire(staff);
    await identifie(b);
    act(() => draft.ecrire(brouillon("brouillon-de-B")));
    staff.actElsewhere((s) => (s.sessionMemberId = null));
    fireEvent.click(screen.getByTestId("agir"));
    await elementAttendu(entree);
    await identifie(a);
    expect(draft.lire(SALLE)).toBeNull();
  });
});

describe("S-313 — « Verrouiller » est un geste voulu : il efface le brouillon, même pour le même membre", () => {
  it("après « Verrouiller » puis la reconnexion du MÊME membre, le brouillon n'est plus là", async () => {
    const { a } = await monteActif();
    act(() => draft.ecrire(brouillon("brouillon-de-A")));
    await act(async () => layer.lock());
    await elementAttendu(entree);
    await identifie(a);
    expect(draft.lire(SALLE)).toBeNull();
    expect(vu()).toBe("rien");
  });
  it("« Quitter ce poste » l'efface aussi (le compte commun se déconnecte)", async () => {
    // non gardé : l'application reste montée après la déconnexion du compte (la garde la renverrait vers la connexion), donc `draft` et `layer` sont relus à chaque rendu
    await monteActif(false);
    act(() => draft.ecrire(brouillon("brouillon-de-A")));
    await act(async () => layer.leave());
    await waitFor(() => expect(layer.phase).toBe("idle"));
    expect(draft.lire(SALLE)).toBeNull();
  });
});

describe("couche éteinte : le comportement d'hier", () => {
  it("le brouillon survit à tout, comme avant ; le compte qui change l'efface toujours (D345)", async () => {
    const staff = makeStaffServerDouble({ enabled: false });
    renderStaffApp({ staff, app: <App />, gated: false });
    await elementAttendu(() => screen.queryByTestId("application-protegee"));
    act(() => draft.ecrire(brouillon("brouillon-sans-couche")));
    expect(draft.lire(SALLE)?.guests).toBe("brouillon-sans-couche");
    await act(async () => auth.logout());
    expect(draft.lire(SALLE)).toBeNull();
  });
});
