// Rang 61 (D359, L36-4a) — LA GARDE DU PORTILLON (`StaffGate`, posée dans `RequireProSession` pour un PRO seulement, S-294).
//
// ⛔ Ce qui est mesuré, en français d'abord : pendant le chargement AUCUN enfant n'est dans l'arbre (ME-16) ; couche éteinte l'application est RENDUE TELLE QUELLE, sans un seul élément de plus (R-1, ME-7) ;
// une panne de K-17 n'ouvre jamais la garde (S-295) ; un pro sans session de personnel ne voit aucun enfant ; un refus de session met l'application dehors SANS la démonter — masquée, inerte, sa saisie gardée
// (S-311, ME-3) — et le MÊME membre qui revient la retrouve, un AUTRE la trouve neuve (S-313, R-4).
// ⛔ Les verdicts de présence s'écrivent par `queryBy…` + assertion native (D352) ; `getBy…` ne sert qu'à interagir.
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { messages } from "@zwadj/i18n";
import { StaffErrorCode } from "@zwadj/types";
import { useAuth } from "../auth/auth-context";
import { elementAttendu, elementPresent } from "../test-support/native-presence";
import { ApiError, FAKE_PIN, NetworkError, aMember, makeStaffServerDouble } from "../test-support/staff-doubles";
import { APP_TESTID, renderStaffApp } from "../test-support/staff-harness";

const T = messages.fr.staff.ui;
const refus = () => new ApiError(401, StaffErrorCode.STAFF_SESSION_REQUIRED, "staff.errors.sessionRequired");

/** Une application de test : une saisie NON contrôlée (sa valeur vit dans le DOM, comme la saisie d'un écran réel) et un bouton qui fait un appel protégé. */
function App() {
  const { api } = useAuth();
  return (
    <div data-testid={APP_TESTID}>
      <input data-testid="saisie" defaultValue="" />
      <button type="button" data-testid="agir" onClick={() => void api.authedRequest("/pro/venues").catch(() => undefined)}>
        agir
      </button>
    </div>
  );
}
const app = () => screen.queryByTestId(APP_TESTID);
const saisie = () => screen.queryByTestId("saisie") as HTMLInputElement | null;
// Rang 62 (D360) : sur un poste RECONNU, l'écran d'identification est le choix du membre ou l'écran de verrouillage (lot b) — plus le seul formulaire du mot de passe (S-310 du lot a). La mesure ne change pas : un écran
// d'identification s'affiche, et rien de l'application.
const entree = () => screen.queryByText(T.entry.title) ?? screen.queryByText(T.pin.lockedTitle) ?? screen.queryByText(T.pin.title);

afterEach(() => cleanup());

/** Rang 62 (D360) : sur un poste reconnu, le formulaire du mot de passe est à UN clic (« Me connecter avec mon mot de passe ») ; ce test identifie par le mot de passe, comme au lot a. */
function versLeMotDePasse() {
  const lien = screen.queryByText(T.pin.usePassword);
  if (lien !== null) fireEvent.click(lien);
}
async function seConnecter(m: { accountName: string; password: string }) {
  versLeMotDePasse();
  fireEvent.change(screen.getByLabelText(T.entry.accountName), { target: { value: m.accountName } });
  fireEvent.change(screen.getByLabelText(T.entry.password), { target: { value: m.password } });
  fireEvent.click(screen.getByRole("button", { name: T.entry.submit }));
}

describe("ME-16 — le démarrage n'affiche aucun enfant avant la réponse de K-17", () => {
  it("avant la réponse : le loader de marque, aucun élément de l'application ; après : l'application", async () => {
    const staff = makeStaffServerDouble({ enabled: false });
    const release = staff.hold("session");
    const { container } = renderStaffApp({ staff, app: <App /> });
    await waitFor(() => expect(staff.count("session")).toBe(1));
    expect(app()).toBeNull();
    expect(container.querySelector("main[aria-busy='true']")).not.toBeNull();
    release();
    await elementAttendu(app);
    expect(container.querySelector("main[aria-busy='true']")).toBeNull();
  });
});

describe("R-1, ME-7 — couche éteinte : l'application d'hier, exactement", () => {
  it("le DOM rendu est celui de l'application SEULE : aucun élément de plus, aucun conteneur, aucun attribut", async () => {
    const staff = makeStaffServerDouble({ enabled: false });
    const { container } = renderStaffApp({ staff, app: <p data-testid={APP_TESTID}>Tableau de bord</p> });
    await elementAttendu(app);
    expect(container.innerHTML).toBe(`<p data-testid="${APP_TESTID}">Tableau de bord</p>`);
  });
});

describe("⛔ S-295 — une PANNE de K-17 n'ouvre jamais la garde", () => {
  it("aucun enfant, un message et « Réessayer » ; l'application ne se montre qu'une fois K-17 relu", async () => {
    const staff = makeStaffServerDouble({ enabled: false });
    staff.failNext("session", new NetworkError());
    renderStaffApp({ staff, app: <App /> });
    await elementAttendu(() => screen.queryByText(T.unknown.title));
    expect(app()).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: T.unknown.retry }));
    await elementAttendu(app);
    expect(screen.queryByText(T.unknown.title)).toBeNull();
  });
});

describe("couche allumée, aucune session : un pro n'atteint rien de l'application", () => {
  it("l'écran « Profil du personnel » s'affiche, AUCUN enfant n'est monté (ni caché)", async () => {
    const staff = makeStaffServerDouble({ members: [aMember()] });
    renderStaffApp({ staff, app: <App /> });
    await elementAttendu(entree);
    expect(app()).toBeNull();
    expect(saisie()).toBeNull();
  });
  it("une session de personnel restaurée (page rechargée) ouvre l'application", async () => {
    const m = aMember();
    const staff = makeStaffServerDouble({ members: [m], knownIds: [m.id], sessionMemberId: m.id });
    renderStaffApp({ staff, app: <App /> });
    await elementAttendu(app);
    expect(entree()).toBeNull();
  });
  it("un membre dont le mot de passe est à changer atteint l'écran de changement, jamais l'application", async () => {
    const m = aMember({ mustChangePassword: true });
    const staff = makeStaffServerDouble({ members: [m], knownIds: [m.id], sessionMemberId: m.id });
    renderStaffApp({ staff, app: <App /> });
    await elementAttendu(() => screen.queryByText(T.password.title));
    expect(app()).toBeNull();
  });
});

describe("S-311, ME-3 — un refus de session met l'application dehors SANS la démonter", () => {
  async function monteActif() {
    const a = aMember();
    const staff = makeStaffServerDouble({ members: [a], knownIds: [a.id], sessionMemberId: a.id });
    const r = renderStaffApp({ staff, app: <App />, auth: { authedRequest: vi.fn().mockRejectedValue(refus()) } });
    await elementAttendu(app);
    return { a, ...r };
  }
  /** Le refus : la session expire côté serveur, puis un appel protégé part. */
  async function expire(staff: ReturnType<typeof makeStaffServerDouble>) {
    staff.actElsewhere((s) => (s.sessionMemberId = null));
    fireEvent.click(screen.getByTestId("agir"));
    await elementAttendu(entree);
  }
  it("l'application reste dans l'arbre mais n'est NI visible NI exposée : conteneur masqué (display: none) et inerte", async () => {
    const { staff } = await monteActif();
    const wrapper = elementPresent(app).parentElement as HTMLElement;
    expect(getComputedStyle(wrapper).display).not.toBe("none");
    expect(wrapper.hasAttribute("inert")).toBe(false);
    await expire(staff);
    const masque = elementPresent(app).parentElement as HTMLElement;
    expect(getComputedStyle(masque).display).toBe("none");
    expect(masque.hasAttribute("inert")).toBe(true);
    expect(masque.hasAttribute("hidden")).toBe(true);
  });
  it("la saisie reste en mémoire dans le DOM masqué, et AUCUN texte de l'application n'est copié dans l'écran d'identification", async () => {
    const { staff } = await monteActif();
    const champ = elementPresent(saisie);
    fireEvent.change(champ, { target: { value: "Nadia B. 0555123456 — 1 500 000 DA" } });
    await expire(staff);
    expect(elementPresent(saisie)).toBe(champ);
    expect(champ.value).toBe("Nadia B. 0555123456 — 1 500 000 DA");
    const ecran = elementPresent(entree).closest("main") as HTMLElement;
    expect(ecran.textContent?.includes("Nadia")).toBe(false);
    expect(ecran.textContent?.includes("0555123456")).toBe(false);
    expect(ecran.contains(champ)).toBe(false);
  });
  it("⛔ le MÊME membre qui s'identifie de nouveau retrouve SA saisie : le même nœud, la même valeur (DR5)", async () => {
    const { a, staff } = await monteActif();
    const champ = elementPresent(saisie);
    fireEvent.change(champ, { target: { value: "reprise" } });
    await expire(staff);
    await seConnecter(a);
    await elementAttendu(() => screen.queryByText(T.secret.pinTitle));
    fireEvent.click(screen.getByRole("button", { name: T.secret.ack }));
    await waitFor(() => expect(entree()).toBeNull());
    expect(getComputedStyle(elementPresent(app).parentElement as HTMLElement).display).not.toBe("none");
    expect(elementPresent(saisie)).toBe(champ);
    expect(champ.value).toBe("reprise");
  });
  it("⛔ UN AUTRE membre qui s'identifie trouve l'application NEUVE : la saisie du précédent a disparu (S-299, R-4)", async () => {
    const { staff } = await monteActif();
    const b = aMember({ role: "EMPLOYEE", hasPin: true });
    staff.members.push(b);
    const champ = elementPresent(saisie);
    fireEvent.change(champ, { target: { value: "saisie du premier membre" } });
    await expire(staff);
    await seConnecter(b);
    await waitFor(() => expect(entree()).toBeNull());
    expect(elementPresent(saisie)).not.toBe(champ);
    expect(elementPresent(saisie).value).toBe("");
  });
});

describe("ME-13 — la couche allumée depuis un autre poste pendant une session", () => {
  it("couche éteinte au départ : l'application s'affiche ; après l'allumage ailleurs, le prochain appel refusé met dehors — « Profil du personnel », rien d'une panne", async () => {
    const staff = makeStaffServerDouble({ enabled: false, members: [aMember()] });
    renderStaffApp({ staff, app: <App />, auth: { authedRequest: vi.fn().mockRejectedValue(refus()) } });
    await elementAttendu(app);
    staff.actElsewhere((s) => (s.enabled = true));
    fireEvent.click(screen.getByTestId("agir"));
    await elementAttendu(entree);
    expect(screen.queryByText(T.unknown.title)).toBeNull();
    expect(screen.queryByText(messages.fr.staff.ui.errors.outage)).toBeNull();
  });
});

describe("P2 → P-PIN → l'application", () => {
  it("le PIN est montré, l'application ne s'ouvre qu'APRÈS « Je l'ai noté »", async () => {
    const m = aMember();
    const staff = makeStaffServerDouble({ members: [m] });
    renderStaffApp({ staff, app: <App /> });
    await elementAttendu(entree);
    await seConnecter(m);
    await elementAttendu(() => screen.queryByText(FAKE_PIN));
    expect(app()).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: T.secret.ack }));
    await elementAttendu(app);
    expect(screen.queryByText(FAKE_PIN)).toBeNull();
  });
});
