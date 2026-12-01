// Rang 64 (D362, L36-4d, R-2, R-3) — « CHANGER D'AVIS = CHANGER UNE LIGNE » : quand la table des droits refuse une écriture, le geste DISPARAÎT de l'écran — ni grisé, ni suivi d'un refus.
//
// ⛔ La table du serveur d'aujourd'hui donne à l'employé tout ce que ses écrans écrivent : ce qu'elle refuserait DEMAIN ne se mesure qu'en la remplaçant ICI, dans ce seul fichier (`peut` espionné, la vraie fonction
// rendue ensuite). Chaque cas a ses DEUX bras (la vraie table : le geste est là ; la table qui refuse : il n'y est plus) — sans le premier, un détecteur qui ne verrait jamais le geste serait vert.
// ⛔ Les gestes couverts sont ceux dont la capacité n'est PAS déjà exigée par l'écran qui les porte (les autres sont gardés par la garde d'écran) : voir le relevé `docs/preuves/D362/releve-ecritures.md`.
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { messages } from "@zwadj/i18n";
import { peut, type QuoteDTO, type StaffCapability, type StaffAct } from "@zwadj/types";
import { laisserPasser } from "../test-support/client-doubles";
import { elementAttendu, elementPresent } from "../test-support/native-presence";
import { JOUR_LIBRE, MAINTENANT, SALLE, SALLE_ID, SLOT_ID, demande, disponibilite, monterApplication, parcourirJusquAuxPrestations, visite } from "../test-support/staff-capability-harness";

vi.mock("@zwadj/types", async (importOriginal) => {
  const reel = await importOriginal<typeof import("@zwadj/types")>();
  return { ...reel, peut: vi.fn(reel.peut) };
});

const V = messages.fr.venue.ui;
const W = V.walkin;
const REFUS = (messages.fr.staff.ui as unknown as { denied?: { title: string; back: string } }).denied ?? { title: "(titre absent)", back: "(retour absent)" };

let vraiPeut: typeof peut;
beforeAll(async () => {
  vraiPeut = (await vi.importActual<typeof import("@zwadj/types")>("@zwadj/types")).peut;
});
afterEach(() => {
  cleanup();
  vi.mocked(peut).mockImplementation(vraiPeut);
});
/** La table refuse désormais UN acte sur UNE capacité, à tout le monde ; tout le reste est la vraie table. */
const refuser = (capacite: StaffCapability, acte: StaffAct = "write") =>
  vi.mocked(peut).mockImplementation((role, cap, a = "write") => (cap === capacite && a === acte ? false : vraiPeut(role, cap, a)));

const bouton = (nom: string) => screen.queryByRole("button", { name: nom });

describe("calibration : le remplacement de la table change bien le verdict", () => {
  it("la vraie table autorise l'employé sur les demandes ; la table refusée le refuse", () => {
    expect(peut("EMPLOYEE", "demandes", "write")).toBe(true);
    refuser("demandes");
    expect(peut("EMPLOYEE", "demandes", "write")).toBe(false);
    expect(peut("EMPLOYEE", "demandes", "read")).toBe(true);
  });
});

describe.each([
  ["la vraie table", false],
  ["la table refuse d'ÉCRIRE les demandes", true]
])("« Demandes » et « Réservations » — %s", (_nom, refuse) => {
  const monte = (route: string) => {
    if (refuse) refuser("demandes");
    return monterApplication({
      route,
      bookings: {
        listForVenue: vi.fn().mockResolvedValue([demande(), demande({ id: "b2", status: "ACCEPTED", contactLastName: "Verrouillee" })])
      },
      venues: { listVisitBookings: vi.fn().mockResolvedValue([visite()]) }
    });
  };
  it("« Accepter », « Refuser » et « Annuler le rendez-vous »", async () => {
    monte("/demandes");
    await elementAttendu(() => screen.queryByText(/Bensalem/));
    await elementAttendu(() => screen.queryByText(/Visiteur/));
    await laisserPasser();
    expect(bouton(V.requests.accept) !== null).toBe(!refuse);
    expect(bouton(V.requests.decline) !== null).toBe(!refuse);
    expect(bouton(V.visits.cancel) !== null).toBe(!refuse);
  });
  it("« Annuler » sur une date verrouillée", async () => {
    monte("/reservations");
    await elementAttendu(() => screen.queryByText(/Verrouillee/));
    await laisserPasser();
    expect(bouton(V.requests.cancel) !== null).toBe(!refuse);
  });
});

describe.each([
  ["la vraie table", false],
  ["la table refuse d'ÉCRIRE les clients", true]
])("le contact du parcours — %s", (_nom, refuse) => {
  it("« Continuer » (la recherche de la fiche)", async () => {
    if (refuse) refuser("clients");
    monterApplication({ route: "/" });
    await elementAttendu(() => screen.queryByRole("button", { name: W.noContactButton }));
    await laisserPasser();
    expect(bouton(W.continue) !== null).toBe(!refuse);
    // le brouillon sans coordonnées n'écrit aucune fiche : il reste offert
    expect(bouton(W.noContactButton)).not.toBeNull();
  });
});

describe("les issues du devis — « Bloquer la date » écrit AUSSI les demandes", () => {
  const devis = {
    id: "q1",
    venueId: SALLE_ID,
    status: "DRAFT",
    isOfficial: true,
    version: 1,
    reference: "DEVIS-2026-0001-0001 v1",
    chainId: "c1",
    eventDate: JOUR_LIBRE,
    slotTemplateId: SLOT_ID,
    guests: 200,
    basePriceCents: 15_000_000,
    servicesTotalCents: 0,
    totalCents: 15_000_000,
    depositCents: 6_000_000,
    lines: [],
    bookingId: null,
    sentVia: null,
    clientRecordId: "fiche-1",
    clientNameAr: null,
    clientNameLatin: "Amine Belkacem"
  } as unknown as QuoteDTO;
  beforeAll(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(MAINTENANT);
  });
  afterAll(() => {
    vi.useRealTimers();
  });
  async function jusquAuDevis() {
    const m = monterApplication({
      route: "/",
      salles: [SALLE()],
      quotes: { create: vi.fn().mockResolvedValue(devis) },
      venues: { availability: disponibilite() }
    });
    await parcourirJusquAuxPrestations();
    fireEvent.click(elementPresent(() => bouton(W.seeQuote)));
    fireEvent.click(await elementAttendu(() => bouton(W.compute)));
    await elementAttendu(() => screen.queryByText(devis.reference));
    await laisserPasser();
    return m;
  }
  it("la vraie table : « Bloquer la date » et « Enregistrer sans bloquer »", async () => {
    await jusquAuDevis();
    expect(bouton(W.lockDate)).not.toBeNull();
    expect(bouton(W.standby)).not.toBeNull();
  });
  it("la table refuse d'écrire les demandes : « Bloquer la date » disparaît, « Enregistrer sans bloquer » reste", async () => {
    refuser("demandes");
    await jusquAuDevis();
    expect(bouton(W.lockDate)).toBeNull();
    expect(bouton(W.standby)).not.toBeNull();
  });
});

describe.each([
  ["la vraie table", null],
  ["la table refuse d'écrire les prix", "prix"],
  ["la table refuse d'écrire l'agenda", "agenda"],
  ["la table refuse d'écrire les prestations", "prestations"]
] as const)("l'assistant d'une salle (Manager) — %s", (_nom, capacite) => {
  const monte = (etape: number) => {
    if (capacite !== null) refuser(capacite);
    return monterApplication({ role: "MANAGER", route: `/salles/${SALLE_ID}?etape=${etape}` });
  };
  it("les tarifs d'un créneau (prix) et les blocages de dates (agenda), à l'étape 4", async () => {
    monte(4);
    await elementAttendu(() => screen.queryByRole("heading", { name: V.slots.section }));
    await laisserPasser(60);
    expect(bouton(V.rules.toggle) !== null).toBe(capacite !== "prix");
    // la section se reconnaît à sa PHRASE d'aide (son titre est aussi celui d'une étape de l'assistant)
    expect(screen.queryByText(V.blocks.hint) !== null).toBe(capacite !== "agenda");
  });
  it("les prestations, à l'étape 5", async () => {
    monte(5);
    await elementAttendu(() => screen.queryByRole("heading", { level: 1, name: V.form.editTitle }));
    await laisserPasser(60);
    expect(screen.queryByText(V.services.hint) !== null).toBe(capacite !== "prestations");
  });
});

describe.each([
  ["la vraie table", false],
  ["la table refuse de LIRE l'agenda", true]
])("le lien « Calendrier » — %s", (_nom, refuse) => {
  it("ni dans la navigation ni au pied de l'assistant", async () => {
    if (refuse) refuser("agenda", "read");
    monterApplication({ role: "MANAGER", route: `/salles/${SALLE_ID}` });
    await elementAttendu(() => screen.queryByRole("heading", { level: 1, name: V.form.editTitle }));
    await laisserPasser();
    const liens = Array.from(document.querySelectorAll('a[href="/calendrier"]'));
    expect(liens.length > 0).toBe(!refuse);
  });
});

describe("la table refuse d'écrire les devis : le tableau de bord est un écran fermé, sans boucle vers lui-même", () => {
  it("un refus, et AUCUN lien « retour au tableau de bord »", async () => {
    refuser("devis");
    monterApplication({ route: "/" });
    await elementAttendu(() => screen.queryByRole("heading", { name: REFUS.title }));
    expect(screen.queryByRole("link", { name: REFUS.back })).toBeNull();
  });
});
