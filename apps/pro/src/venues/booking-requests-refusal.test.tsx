// Rang 69 (D367, LD-13) — UN GESTE REFUSÉ SUR UNE DEMANDE GARDE SON MESSAGE À L'ÉCRAN.
//
// Le défaut (D362, mesuré à la trace par D366) : « Accepter » refusé posait le message, la liste se relisait, et la relecture RÉUSSIE l'effaçait — le pro voyait seulement la demande rester « En attente ».
// La règle (consigne du rang 69, R-3) : le message tient à la DEMANDE (pas un bandeau global) ; il s'efface au geste suivant sur elle, ou quand elle quitte la liste ; le refus de capacité de D362 garde son comportement.
//
// ⛔ Aucune assertion avant que la RELECTURE soit appliquée (LA-16) : le message du défaut vit une fraction de seconde ; une attente sur le seul appel le verrait encore.
// ⛔ Chaque lecture rend un tableau NEUF (`lectures`), comme le réseau : le MÊME objet rendu deux fois ne referait pas tourner les effets de la section — mesuré à la découverte du harnais (D367) : « la relecture efface les messages »
// ne faisait alors rougir que trois tests.
// ⛔ Verdicts NATIFS (`queryBy…` / `querySelector` + `expect`) : une erreur de requête de Testing Library n'est pas une morsure (D352). Les textes viennent des catalogues, jamais recopiés.
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import i18next from "i18next";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { BookingsProClient } from "@zwadj/api-client";
import { messages } from "@zwadj/i18n";
import type { ProBookingDTO } from "@zwadj/types";
import { AppProviders } from "../App";
import { initI18n } from "../i18n";
import { ApiError, NetworkError } from "../lib/auth-client";
import { laisserPasser, makeAuthDouble, makeBookingsProDouble, makeVenueClientDouble } from "../test-support/client-doubles";
import { elementAttendu, elementPresent } from "../test-support/native-presence";
import { refusDeCapacite, TEXTE_REFUS } from "../test-support/staff-capability-harness";
import { BookingRequestsSection, type RequestScope } from "./booking-requests-section";

initI18n();

const V = messages.fr.venue.ui.requests;
const ERREURS = messages.fr.booking.errors;

const amina: ProBookingDTO = {
  id: "b1",
  venueId: "v1",
  venueSlug: "salle-el-ryad",
  venueNameFr: "Salle El Ryad",
  venueNameAr: "قاعة الرياض",
  status: "PENDING",
  paymentMethod: "CASH",
  eventDate: "2027-08-15",
  startsAt: "2027-08-15T19:00:00.000Z",
  endsAt: "2027-08-16T01:00:00.000Z",
  slotNameFr: "Soirée",
  slotNameAr: "سهرة",
  guests: 250,
  basePriceCents: 20_000_000,
  servicesTotalCents: 0,
  totalCents: 20_000_000,
  depositCents: 6_000_000,
  services: [],
  clientMessage: null,
  declineReason: null,
  cancellationReason: null,
  expiresAt: null,
  paymentDueAt: null,
  createdAt: "2026-08-02T10:00:00.000Z",
  contactFirstName: "Amina",
  contactLastName: "Bensalem",
  contactPhone: "+213550000001",
  contactEmail: "amina@example.dz",
  conflictIds: []
};
const karim: ProBookingDTO = { ...amina, id: "b2", contactFirstName: "Karim", contactLastName: "Haddad", contactPhone: "+213550000002", contactEmail: "karim@example.dz", eventDate: "2027-09-02" };

const periodeBloquee = () => new ApiError(409, "BOOKING_BLOCKED_PERIOD", "booking.errors.blockedPeriod");
const creneauPris = () => new ApiError(409, "BOOKING_SLOT_TAKEN", "booking.errors.slotTaken");
const statutChange = () => new ApiError(409, "BOOKING_STATUS_CONFLICT", "booking.errors.statusConflict");

afterEach(async () => {
  cleanup();
  if (i18next.language !== "fr") await act(async () => void (await i18next.changeLanguage("fr")));
});

/** La liste telle que le RÉSEAU la rend : un tableau NEUF à chaque lecture ; la dernière de la suite se répète. */
function lectures(...suite: ProBookingDTO[][]) {
  let lues = 0;
  return vi.fn(async () => structuredClone(suite[Math.min(lues++, suite.length - 1)] as ProBookingDTO[]));
}

function monter(overrides: Partial<BookingsProClient>, show: RequestScope = "all") {
  const client = makeBookingsProDouble(overrides);
  render(
    <MemoryRouter>
      <AppProviders client={makeAuthDouble()} venues={makeVenueClientDouble()} bookingsPro={client}>
        <BookingRequestsSection venueId="v1" show={show} />
      </AppProviders>
    </MemoryRouter>
  );
  return client;
}

const ligneOuNull = (prenom: string): HTMLElement | null => screen.queryAllByRole("listitem").find((li) => li.textContent?.includes(prenom)) ?? null;
const ligne = (prenom: string): HTMLElement => elementPresent(() => ligneOuNull(prenom), `la ligne de ${prenom} n'est pas à l'écran`);
/** Les messages annoncés DANS la ligne d'une demande. */
const messagesDe = (prenom: string): string[] => [...ligne(prenom).querySelectorAll('[role="alert"]')].map((e) => e.textContent ?? "");
const toutesLesAlertes = (): string[] => screen.queryAllByRole("alert").map((e) => e.textContent ?? "");

async function arrivee(prenom = "Amina"): Promise<void> {
  await elementAttendu(() => ligneOuNull(prenom));
  await laisserPasser();
}

function cliquer(prenom: string, nom: string): void {
  fireEvent.click(elementPresent(() => within(ligne(prenom)).queryByRole("button", { name: nom }), `le bouton « ${nom} » de ${prenom}`));
}

/** Clique, puis attend que la RELECTURE qui suit le geste soit APPLIQUÉE à l'écran (LA-16) : l'appel, puis sa réponse retombée dans `act`. */
async function geste(client: BookingsProClient, prenom: string, nom: string): Promise<void> {
  const avant = vi.mocked(client.listForVenue).mock.calls.length;
  cliquer(prenom, nom);
  await waitFor(() => expect(vi.mocked(client.listForVenue).mock.calls.length).toBeGreaterThan(avant));
  await laisserPasser(60);
}

describe("⛔ Rang 69 (D367, LD-13) — le message d'un geste refusé reste près de la demande", () => {
  it("R-1 « Accepter » refusé (période bloquée) : le message reste près de la demande APRÈS la relecture", async () => {
    const client = monter({ listForVenue: lectures([amina]), accept: vi.fn().mockRejectedValue(periodeBloquee()) });
    await arrivee();
    await geste(client, "Amina", V.accept);
    expect(messagesDe("Amina")).toEqual([ERREURS.blockedPeriod]);
  });

  it("R-2 « Accepter » refusé (créneau déjà pris) : le message reste après la relecture", async () => {
    const client = monter({ listForVenue: lectures([amina]), accept: vi.fn().mockRejectedValue(creneauPris()) });
    await arrivee();
    await geste(client, "Amina", V.accept);
    expect(messagesDe("Amina")).toEqual([ERREURS.slotTaken]);
  });

  it("R-3 « Refuser » refusé : le message reste après la relecture", async () => {
    const client = monter({ listForVenue: lectures([amina]), decline: vi.fn().mockRejectedValue(statutChange()) });
    await arrivee();
    await geste(client, "Amina", V.decline);
    expect(messagesDe("Amina")).toEqual([ERREURS.statusConflict]);
  });

  it("R-4 « Annuler » refusé sur une date verrouillée : le message reste après la relecture", async () => {
    const client = monter({ listForVenue: lectures([{ ...amina, status: "ACCEPTED" }]), cancel: vi.fn().mockRejectedValue(statutChange()) });
    await arrivee();
    await geste(client, "Amina", V.cancel);
    expect(messagesDe("Amina")).toEqual([ERREURS.statusConflict]);
  });

  it("R-5 le message est ANNONCÉ (role=alert), UNE fois, dans la ligne de la demande — pas dans un bandeau de la section", async () => {
    const client = monter({ listForVenue: lectures([amina, karim]), accept: vi.fn().mockRejectedValue(periodeBloquee()) });
    await arrivee();
    await geste(client, "Amina", V.accept);
    expect(toutesLesAlertes()).toEqual([ERREURS.blockedPeriod]);
    expect(messagesDe("Amina")).toEqual([ERREURS.blockedPeriod]);
    expect(messagesDe("Karim")).toEqual([]);
  });

  it("R-6 un échec qui n'est pas un refus métier (réseau coupé) reste lui aussi près de la demande après la relecture", async () => {
    const client = monter({ listForVenue: lectures([amina]), accept: vi.fn().mockRejectedValue(new NetworkError()) });
    await arrivee();
    await geste(client, "Amina", V.accept);
    expect(messagesDe("Amina")).toEqual([messages.fr.auth.ui.genericError]);
  });

  it("R-7 le geste suivant sur la demande efface son message AU CLIC, avant la réponse du serveur", async () => {
    const accept = vi.fn().mockRejectedValueOnce(periodeBloquee()).mockReturnValue(new Promise<never>(() => {}));
    const client = monter({ listForVenue: lectures([amina]), accept });
    await arrivee();
    await geste(client, "Amina", V.accept);
    expect(messagesDe("Amina")).toEqual([ERREURS.blockedPeriod]);
    cliquer("Amina", V.accept);
    expect(accept).toHaveBeenCalledTimes(2);
    expect(messagesDe("Amina")).toEqual([]);
  });

  it("R-8 un geste RÉUSSI ensuite : le message part, et la relecture ne le ramène pas", async () => {
    const accept = vi.fn().mockRejectedValueOnce(periodeBloquee()).mockResolvedValue(amina);
    const client = monter({ listForVenue: lectures([amina]), accept });
    await arrivee();
    await geste(client, "Amina", V.accept);
    expect(messagesDe("Amina")).toEqual([ERREURS.blockedPeriod]);
    await geste(client, "Amina", V.accept);
    expect(toutesLesAlertes()).toEqual([]);
  });

  it("R-9 un geste sur une AUTRE demande laisse le message de la première", async () => {
    const client = monter({ listForVenue: lectures([amina, karim]), accept: vi.fn().mockRejectedValue(periodeBloquee()), decline: vi.fn().mockResolvedValue(karim) });
    await arrivee();
    await geste(client, "Amina", V.accept);
    await geste(client, "Karim", V.decline);
    expect(messagesDe("Amina")).toEqual([ERREURS.blockedPeriod]);
    expect(messagesDe("Karim")).toEqual([]);
  });

  it("R-10 deux demandes refusées gardent chacune LEUR message", async () => {
    const client = monter({ listForVenue: lectures([amina, karim]), accept: vi.fn().mockRejectedValueOnce(periodeBloquee()).mockRejectedValueOnce(creneauPris()) });
    await arrivee();
    await geste(client, "Amina", V.accept);
    await geste(client, "Karim", V.accept);
    expect(messagesDe("Amina")).toEqual([ERREURS.blockedPeriod]);
    expect(messagesDe("Karim")).toEqual([ERREURS.slotTaken]);
  });

  it("R-11 une demande qui QUITTE la liste emporte son message : revenue à une relecture suivante, elle revient sans", async () => {
    const listForVenue = lectures([amina, karim], [amina, karim], [karim], [amina, karim]);
    const client = monter({ listForVenue, accept: vi.fn().mockRejectedValue(periodeBloquee()), decline: vi.fn().mockResolvedValue(karim) });
    await arrivee();
    await geste(client, "Amina", V.accept);
    expect(messagesDe("Amina")).toEqual([ERREURS.blockedPeriod]);
    await geste(client, "Karim", V.decline);
    expect(ligneOuNull("Amina")).toBeNull();
    await geste(client, "Karim", V.decline);
    expect(messagesDe("Amina")).toEqual([]);
    expect(toutesLesAlertes()).toEqual([]);
  });

  it("R-15 sur « Demandes » : une demande partie vers « Réservations » (acceptée ailleurs), puis revenue (annulée), revient sans le message d'avant", async () => {
    const listForVenue = lectures([amina, karim], [amina, karim], [{ ...amina, status: "ACCEPTED" }, karim], [{ ...amina, status: "CANCELLED" }, karim]);
    const client = monter({ listForVenue, accept: vi.fn().mockRejectedValue(statutChange()), decline: vi.fn().mockResolvedValue(karim) }, "open");
    await arrivee();
    await geste(client, "Amina", V.accept);
    expect(messagesDe("Amina")).toEqual([ERREURS.statusConflict]);
    await geste(client, "Karim", V.decline);
    expect(ligneOuNull("Amina")).toBeNull();
    await geste(client, "Karim", V.decline);
    expect(messagesDe("Amina")).toEqual([]);
    expect(toutesLesAlertes()).toEqual([]);
  });

  it("R-12 le message suit la LANGUE de l'écran : passé en arabe après le refus, il se lit en arabe", async () => {
    const client = monter({ listForVenue: lectures([amina]), accept: vi.fn().mockRejectedValue(periodeBloquee()) });
    await arrivee();
    await geste(client, "Amina", V.accept);
    await act(async () => void (await i18next.changeLanguage("ar")));
    await laisserPasser();
    expect(messagesDe("Amina")).toEqual([messages.ar.booking.errors.blockedPeriod]);
  });

  it("R-13 une ligne estompée (refusée ailleurs) qui porte un message n'est PAS estompée : le message se lit en pleine encre", async () => {
    const listForVenue = lectures([amina, { ...karim, status: "DECLINED" }], [{ ...amina, status: "DECLINED" }, { ...karim, status: "DECLINED" }]);
    const client = monter({ listForVenue, accept: vi.fn().mockRejectedValue(statutChange()) });
    await arrivee();
    expect(ligne("Karim").style.opacity).toBe("0.55");
    await geste(client, "Amina", V.accept);
    expect(messagesDe("Amina")).toEqual([ERREURS.statusConflict]);
    expect(ligne("Amina").style.opacity).toBe("1");
    expect(ligne("Karim").style.opacity).toBe("0.55");
  });

  it("R-14 une relecture qui ÉCHOUE n'écrase pas le refus : la panne de lecture dans le bandeau, le refus près de la demande", async () => {
    const listForVenue = vi.fn().mockResolvedValueOnce(structuredClone([amina])).mockRejectedValue(new NetworkError());
    const client = monter({ listForVenue, accept: vi.fn().mockRejectedValue(periodeBloquee()) });
    await arrivee();
    await geste(client, "Amina", V.accept);
    expect(messagesDe("Amina")).toEqual([ERREURS.blockedPeriod]);
    expect([...toutesLesAlertes()].sort()).toEqual([ERREURS.blockedPeriod, messages.fr.auth.ui.genericError].sort());
  });
});

describe("Rang 69 (D367) — ce qui ne change pas", () => {
  it("G-1 le refus de CAPACITÉ (D362) garde son comportement : le bandeau de la section, après la relecture, rien dans la ligne", async () => {
    const client = monter({ listForVenue: lectures([amina]), accept: vi.fn().mockRejectedValue(refusDeCapacite()) });
    await arrivee();
    await geste(client, "Amina", V.accept);
    expect(toutesLesAlertes()).toEqual([TEXTE_REFUS]);
    expect(messagesDe("Amina")).toEqual([]);
  });

  it("G-2 le refus de capacité s'efface au geste suivant, comme avant", async () => {
    const accept = vi.fn().mockRejectedValueOnce(refusDeCapacite()).mockResolvedValue(amina);
    const client = monter({ listForVenue: lectures([amina]), accept });
    await arrivee();
    await geste(client, "Amina", V.accept);
    expect(toutesLesAlertes()).toEqual([TEXTE_REFUS]);
    await geste(client, "Amina", V.accept);
    expect(toutesLesAlertes()).toEqual([]);
  });

  it("G-3 un geste réussi ne laisse aucun message", async () => {
    const client = monter({ listForVenue: lectures([amina]), accept: vi.fn().mockResolvedValue(amina) });
    await arrivee();
    expect(toutesLesAlertes()).toEqual([]);
    await geste(client, "Amina", V.accept);
    expect(toutesLesAlertes()).toEqual([]);
  });
});
