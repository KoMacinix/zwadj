// Rang 64 (D362, L36-4d, R-4 ; patron MD-ADM-15) — UN 403 DE CAPACITÉ QUI ARRIVE QUAND MÊME (garde serveur plus stricte que l'écran, ou table en retard) SE LIT COMME UN REFUS : jamais comme une panne, jamais
// comme une action faite. Un cas par endroit de l'application qui, avant ce lot, aurait lu le 403 comme une panne (ou l'aurait effacé) — la liste de la lecture adverse (LD-13).
//
// ⛔ CHAQUE endroit a ses DEUX bras : le refus montre le texte du REFUS et pas celui de la panne ; la panne (500) montre le texte de la PANNE et pas celui du refus — sans le second bras, un écran qui afficherait
// le refus sur tout serait vert. ⚠ Couche éteinte (le compte commun) : la règle vaut quel que soit le membre ; ce qui compte est le code que le serveur rend. Les textes viennent des catalogues.
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { messages } from "@zwadj/i18n";
import type { VenuePhotoDTO } from "@zwadj/types";
import { laisserPasser } from "../test-support/client-doubles";
import { elementAttendu, elementPresent } from "../test-support/native-presence";
import {
  MAINTENANT,
  SALLE,
  SALLE_ID,
  TEXTE_REFUS,
  demande,
  disponibilite,
  monterApplication,
  panne,
  parcourirJusquAuxPrestations,
  refusDeCapacite
} from "../test-support/staff-capability-harness";

const V = messages.fr.venue.ui;
const COURT = (messages.fr.staff.ui as unknown as { denied?: { short: string } }).denied?.short ?? "(texte court absent)";

beforeEach(() => {
  // jsdom n'implémente pas `scrollTo` (l'assistant l'appelle) : l'écrire en erreur de console ferait tomber le plafond.
  Object.defineProperty(window, "scrollTo", { value: vi.fn(), configurable: true, writable: true });
});
afterEach(() => cleanup());

const BRAS = [
  ["refus", refusDeCapacite],
  ["panne", panne]
] as const;
type Bras = (typeof BRAS)[number][0];

const present = (texte: string) => screen.queryByText(texte) !== null;
/** Le verdict des deux bras : refus ⇒ le refus et pas la panne ; panne ⇒ la panne et pas le refus. */
async function verdict(bras: Bras, textePanne: string, texteRefus: string = TEXTE_REFUS) {
  await elementAttendu(() => screen.queryByText(bras === "refus" ? texteRefus : textePanne));
  await laisserPasser();
  expect(present(texteRefus)).toBe(bras === "refus");
  expect(present(textePanne)).toBe(bras === "panne");
}
/** ⚠ On laisse retomber le travail déjà lancé DANS `act` avant de cliquer : la liste se RELIT à l'entrée de « Ma salle » (D331) et sa réponse, hors `act`, ferait tomber le plafond de console. */
const clic = async (nom: string) => {
  const trouve = () => screen.queryByRole("button", { name: nom });
  await elementAttendu(trouve);
  await laisserPasser();
  fireEvent.click(elementPresent(trouve));
  await laisserPasser();
};
/** La confirmation se clique DANS la boîte : « Supprimer » est aussi le nom d'un bouton de la page (une requête ambiguë lèverait, et ce ne serait pas une assertion). */
const confirmer = async (nom: string) => {
  const boite = await elementAttendu(() => screen.queryByRole("dialog"));
  fireEvent.click(await elementAttendu(() => within(boite).queryByRole("button", { name: nom })));
  await laisserPasser();
};

describe.each(BRAS)("« Ma salle » — %s", (bras, erreur) => {
  it("changer la disponibilité refusé : jamais « la mise à jour a échoué » pour un refus", async () => {
    monterApplication({ role: null, route: "/salles", venues: { update: vi.fn().mockRejectedValue(erreur()) } });
    const liste = () => screen.queryByLabelText(V.status.label);
    await elementAttendu(liste);
    await laisserPasser();
    fireEvent.change(elementPresent(liste), { target: { value: "HIDDEN" } });
    await laisserPasser();
    await verdict(bras, V.status.updateError);
  });
  it("supprimer depuis la liste", async () => {
    monterApplication({ role: null, route: "/salles", venues: { softDelete: vi.fn().mockRejectedValue(erreur()) } });
    await clic(V.list.delete);
    await confirmer(V.delete.confirm);
    await verdict(bras, V.delete.error);
  });
  it("la liste elle-même refusée à la lecture (la page)", async () => {
    monterApplication({ role: null, route: "/salles", venues: { listMine: vi.fn().mockRejectedValue(erreur()) } });
    await verdict(bras, V.list.loadError);
  });
  it("la liste refusée à la lecture (un écran global) : pas de « Réessayer » pour un refus", async () => {
    monterApplication({ role: null, route: "/demandes", venues: { listMine: vi.fn().mockRejectedValue(erreur()) } });
    await verdict(bras, V.scope.error);
    expect(screen.queryByRole("button", { name: V.scope.retry }) !== null).toBe(bras === "panne");
  });
  it("le refus de publication illisible sur la carte", async () => {
    monterApplication({ role: null, route: "/salles", publication: { getPublicationReview: vi.fn().mockRejectedValue(erreur()) } });
    await verdict(bras, messages.fr.publicationReview.loadError);
  });
});

const photo = (id: string): VenuePhotoDTO => ({ id, thumbUrl: `/m/${id}.webp`, url: `/m/${id}.webp`, altFr: null, altAr: null, sortOrder: 0 }) as unknown as VenuePhotoDTO;

describe.each(BRAS)("l'assistant d'une salle — %s", (bras, erreur) => {
  it("supprimer la salle", async () => {
    monterApplication({ role: null, route: `/salles/${SALLE_ID}`, venues: { softDelete: vi.fn().mockRejectedValue(erreur()) } });
    await clic(V.list.delete);
    await confirmer(V.delete.confirm);
    await verdict(bras, V.delete.error);
  });
  it("la lecture de la salle", async () => {
    monterApplication({ role: null, route: `/salles/${SALLE_ID}`, venues: { getMine: vi.fn().mockRejectedValue(erreur()) } });
    await verdict(bras, V.form.loadError);
  });
  it("l'ordre des photos", async () => {
    const salle = SALLE({ photos: [photo("p1"), photo("p2")] });
    monterApplication({ role: null, route: `/salles/${SALLE_ID}?etape=6`, salles: [salle], venues: { reorderPhotos: vi.fn().mockRejectedValue(erreur()) } });
    const premiere = () => screen.queryAllByRole("button", { name: V.photos.moveLater })[0] ?? null;
    await elementAttendu(premiere);
    await laisserPasser();
    fireEvent.click(elementPresent(premiere));
    await laisserPasser();
    await verdict(bras, V.photos.orderError);
  });
  it("le rafraîchissement de la galerie après une suppression", async () => {
    const salle = SALLE({ photos: [photo("p1"), photo("p2")] });
    const getMine = vi.fn().mockResolvedValueOnce(salle).mockRejectedValue(erreur());
    monterApplication({ role: null, route: `/salles/${SALLE_ID}?etape=6`, salles: [salle], venues: { getMine } });
    const premier = () => screen.queryAllByRole("button", { name: V.photos.delete })[0] ?? null;
    await elementAttendu(premier);
    await laisserPasser();
    fireEvent.click(elementPresent(premier));
    await confirmer(V.photos.deleteConfirm);
    await verdict(bras, V.photos.refreshError);
  });
  it("le refus de publication à l'étape « Publication »", async () => {
    monterApplication({ role: null, route: `/salles/${SALLE_ID}?etape=7`, publication: { getPublicationReview: vi.fn().mockRejectedValue(erreur()) } });
    await verdict(bras, messages.fr.publicationReview.loadError);
    expect(screen.queryByRole("button", { name: messages.fr.publicationReview.retry }) !== null).toBe(bras === "panne");
  });
});

describe.each(BRAS)("le tableau de bord — %s", (bras, erreur) => {
  it("les deux compteurs du panneau", async () => {
    monterApplication({
      role: null,
      route: "/",
      venues: { listVisitBookings: vi.fn().mockRejectedValue(erreur()) },
      bookings: { listForVenue: vi.fn().mockRejectedValue(erreur()) }
    });
    await elementAttendu(() => screen.queryAllByText(bras === "refus" ? COURT : V.aside.countError)[1] ?? null);
    await laisserPasser();
    expect(screen.queryAllByText(COURT).length).toBe(bras === "refus" ? 2 : 0);
    expect(screen.queryAllByText(V.aside.countError).length).toBe(bras === "panne" ? 2 : 0);
  });
  it("la transformation des devis", async () => {
    monterApplication({ role: null, route: "/", quotes: { conversion: vi.fn().mockRejectedValue(erreur()) } });
    await verdict(bras, V.aside.quotesUnavailable);
  });
});

describe.each(BRAS)("le calendrier — %s", (bras, erreur) => {
  it("la lecture des disponibilités", async () => {
    monterApplication({ role: null, route: "/calendrier", venues: { availability: vi.fn().mockRejectedValue(erreur()) } });
    await verdict(bras, V.calendar.error);
  });
});

describe.each(BRAS)("le catalogue du parcours sur place — %s", (bras, erreur) => {
  beforeAll(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(MAINTENANT);
  });
  afterAll(() => {
    vi.useRealTimers();
  });
  it("les prestations refusées", async () => {
    monterApplication({ role: null, route: "/", venues: { availability: disponibilite() }, services: { listForVenue: vi.fn().mockRejectedValue(erreur()) } });
    await parcourirJusquAuxPrestations();
    await verdict(bras, V.walkin.servicesError);
  });
});

describe.each(BRAS)("la page Compte — %s", (bras, erreur) => {
  it("la lecture de la demande de suppression", async () => {
    const authedRequest = vi.fn(async (path: string) => {
      if (path === "/me/deletion-request") throw erreur();
      return null;
    });
    monterApplication({ role: null, route: "/compte", auth: { authedRequest: authedRequest as never } });
    await verdict(bras, messages.fr.account.ui.deletion.loadFailed);
  });
});

describe("une demande refusée RESTE lisible après la relecture de la liste", () => {
  it("le refus de capacité d'« Accepter » ne s'efface pas quand la liste se relit", async () => {
    const listForVenue = vi.fn().mockResolvedValue([demande()]);
    monterApplication({ role: null, route: "/demandes", bookings: { listForVenue, accept: vi.fn().mockRejectedValue(refusDeCapacite()) } });
    await clic(V.requests.accept);
    await waitFor(() => expect(listForVenue.mock.calls.length).toBeGreaterThanOrEqual(2));
    await laisserPasser(60);
    expect(present(TEXTE_REFUS)).toBe(true);
    // et rien ne se dit « fait » : la demande est toujours en attente, ses deux réponses toujours là
    expect(screen.queryByRole("button", { name: V.requests.accept })).not.toBeNull();
  });
  it("contrôle : une action ACCEPTÉE ne laisse aucun message de refus", async () => {
    const listForVenue = vi.fn().mockResolvedValue([demande()]);
    monterApplication({ role: null, route: "/demandes", bookings: { listForVenue, accept: vi.fn().mockResolvedValue(undefined) } });
    await clic(V.requests.accept);
    await waitFor(() => expect(listForVenue.mock.calls.length).toBeGreaterThanOrEqual(2));
    await laisserPasser(60);
    expect(present(TEXTE_REFUS)).toBe(false);
    elementPresent(() => screen.queryByRole("button", { name: V.requests.accept }));
  });
});
