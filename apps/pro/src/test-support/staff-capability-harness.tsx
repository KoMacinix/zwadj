// Rang 64 (D362, L36-4d) — LE MONTAGE COMMUN des tests des capacités à l'écran : l'application ENTIÈRE (`AppProviders` + `AppRoutes`, donc les vraies routes, la vraie garde, le vrai fournisseur du personnel),
// un faux serveur du personnel HONNÊTE (`staff-doubles.ts`) et des doubles des clients du domaine dont on COMPTE les appels. Un test qui monterait une section seule ne mesurerait ni la garde des routes ni la
// navigation.
// ⚠ L'horloge n'est PAS gelée ici : un test qui choisit une date la gèle lui-même (`AGENTS.md`), ou emploie les jours de `joursDuParcours`.
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { expect, vi } from "vitest";
import type { BookingsProClient, ProClientsClient, QuotesClient, ServicesClient, VenueProClient, VenuePublicationClient } from "@zwadj/api-client";
import { ApiError } from "@zwadj/api-client";
import { messages } from "@zwadj/i18n";
import { StaffErrorCode, STAFF_ERROR_MESSAGE_KEYS, type ProBookingDTO, type ProVisitBookingDTO, type StaffRole, type VenueProDTO } from "@zwadj/types";
import { AppProviders, AppRoutes } from "../App";
import { initI18n } from "../i18n";
import type { AuthClient } from "../lib/auth-client";
import {
  PRO_USER,
  makeAuthDouble,
  makeBookingsProDouble,
  makeProClientsDouble,
  makeQuotesDouble,
  makeReferentialsDouble,
  makeServicesDouble,
  makeVenueClientDouble
} from "./client-doubles";
import { elementAttendu, elementPresent } from "./native-presence";
import { aMember, makeStaffServerDouble, type StaffServerDouble } from "./staff-doubles";

/** Le refus de capacité EXACT que le serveur rend (S-242 : un seul code, un seul message). */
export const refusDeCapacite = () => new ApiError(403, StaffErrorCode.STAFF_CAPABILITY_DENIED, STAFF_ERROR_MESSAGE_KEYS.STAFF_CAPABILITY_DENIED);
/** Une PANNE : un 500 sans code de métier. */
export const panne = () => new ApiError(500, "INTERNAL_ERROR", undefined);
/** Le texte du refus, tel que le catalogue le dit (jamais recopié). */
export const TEXTE_REFUS = messages.fr.staff.errors.capabilityDenied;

export const SALLE_ID = "v1";
export const SLOT_ID = "s1";

export const SALLE = (over: Partial<VenueProDTO> = {}): VenueProDTO =>
  ({
    id: SALLE_ID,
    slug: "salle-v1",
    cityId: "11111111-1111-4111-8111-111111111111",
    nameFr: "Salle El Ryad",
    nameAr: "قاعة الرياض",
    taglineFr: null,
    taglineAr: null,
    descriptionFr: null,
    descriptionAr: null,
    districtFr: null,
    districtAr: null,
    address: null,
    lat: null,
    lng: null,
    capacityMax: 400,
    basePriceCents: 15_000_000,
    bookingMode: "MULTI_SLOT",
    depositRateBps: 3000,
    depositAmountCents: null,
    status: "ACTIVE",
    publicationStatus: "DRAFT",
    amenityIds: [],
    styleIds: [],
    ceremonyType: null,
    photos: [],
    slotTemplates: [{ id: SLOT_ID, nameFr: "Soirée", nameAr: "سهرة", startMinutes: 1200, endMinutes: 1560, isActive: true, basePriceCents: 15_000_000, pricingRules: [] }],
    matterportModelId: null,
    ...over
  }) as unknown as VenueProDTO;

export const demande = (over: Partial<ProBookingDTO> = {}): ProBookingDTO =>
  ({
    id: "b1",
    venueId: SALLE_ID,
    status: "PENDING",
    eventDate: "2027-08-15",
    slotNameFr: "Soirée",
    slotNameAr: "سهرة",
    guests: 200,
    totalCents: 20_000_000,
    depositCents: 6_000_000,
    clientMessage: null,
    contactFirstName: "Amina",
    contactLastName: "Bensalem",
    contactPhone: "+213550000001",
    contactEmail: null,
    conflictIds: [],
    ...over
  }) as unknown as ProBookingDTO;

export const visite = (over: Partial<ProVisitBookingDTO> = {}): ProVisitBookingDTO =>
  ({
    id: "vis1",
    date: "2027-08-02",
    startMinutes: 600,
    scheduledAt: "2027-08-02T09:00:00.000Z",
    status: "CONFIRMED",
    clientFirstName: "Karim",
    clientLastName: "Visiteur",
    clientEmail: "karim@example.dz",
    contactPhone: "+213550000004",
    cancelledAt: null,
    createdAt: "2027-07-01T10:00:00.000Z",
    ...over
  }) as ProVisitBookingDTO;

export interface Options {
  /** Le rôle du membre identifié ; `null` : couche ÉTEINTE. Défaut : un employé. */
  role?: StaffRole | null;
  route?: string;
  /** Les salles du pro. Défaut : une. */
  salles?: VenueProDTO[];
  venues?: Partial<VenueProClient>;
  bookings?: Partial<BookingsProClient>;
  quotes?: Partial<QuotesClient>;
  services?: Partial<ServicesClient>;
  clients?: Partial<ProClientsClient>;
  publication?: Partial<VenuePublicationClient>;
  auth?: Partial<AuthClient>;
}

export interface Montage {
  staff: StaffServerDouble;
  auth: AuthClient;
  venues: VenueProClient;
  bookings: BookingsProClient;
  quotes: QuotesClient;
  services: ServicesClient;
  clients: ProClientsClient;
  /** Les chemins appelés par la session d'authentification (`authedRequest`) — la page Compte s'en sert. */
  chemins: () => string[];
}

export function monterApplication(options: Options = {}): Montage & { unmount: () => void; container: HTMLElement } {
  initI18n();
  const role = options.role === undefined ? "EMPLOYEE" : options.role;
  const membre = role === null ? null : aMember({ role, hasPin: true, accountName: role === "MANAGER" ? "responsable test" : "employé test" });
  const staff =
    membre === null
      ? makeStaffServerDouble({ enabled: false })
      : makeStaffServerDouble({ members: [membre], knownIds: [membre.id], sessionMemberId: membre.id });
  const salles = options.salles ?? [SALLE()];
  const authedRequest = vi.fn(async (_path: string) => null) as unknown as AuthClient["authedRequest"];
  const auth = makeAuthDouble({ bootstrap: vi.fn().mockResolvedValue(PRO_USER), logout: vi.fn().mockResolvedValue({ status: "ok" }), authedRequest, ...options.auth });
  const venues = makeVenueClientDouble(salles[0] ?? null, { listMine: vi.fn().mockResolvedValue(salles), ...options.venues });
  const bookings = makeBookingsProDouble(options.bookings);
  const quotes = makeQuotesDouble(options.quotes);
  const services = makeServicesDouble(options.services);
  const clients = makeProClientsDouble(options.clients);
  const utils = render(
    <MemoryRouter initialEntries={[options.route ?? "/"]}>
      <AppProviders
        client={auth}
        staffClient={staff.client}
        venues={venues}
        referentials={makeReferentialsDouble()}
        bookingsPro={bookings}
        quotesClient={quotes}
        servicesClient={services}
        clientsClient={clients}
        publicationClient={{ getPublicationReview: vi.fn().mockResolvedValue({ publicationStatus: "DRAFT", rejection: null }), ...options.publication }}
      >
        <AppRoutes />
      </AppProviders>
    </MemoryRouter>
  );
  return {
    staff,
    auth,
    venues,
    bookings,
    quotes,
    services,
    clients,
    chemins: () => (authedRequest as unknown as ReturnType<typeof vi.fn>).mock.calls.map((c) => String(c[0])),
    unmount: utils.unmount,
    container: utils.container
  };
}

/** Les libellés des liens d'une navigation nommée, dans l'ordre. */
export function liensDe(nom: string): string[] {
  const nav = screen.queryByRole("navigation", { name: nom });
  return nav === null ? [] : Array.from(nav.querySelectorAll("a")).map((a) => (a.textContent ?? "").trim());
}

/** Le jour LIBRE du calendrier de test (le calendrier s'ouvre sur le mois de l'horloge : le test la GÈLE sur `MAINTENANT`). */
export const MAINTENANT = new Date("2026-08-10T09:00:00Z");
export const JOUR_LIBRE = "2026-08-15";

export function disponibilite() {
  return vi.fn().mockResolvedValue({
    venueId: SALLE_ID,
    slug: "salle-v1",
    bookingMode: "MULTI_SLOT",
    from: "2026-08-01",
    to: "2026-08-31",
    slots: SALLE().slotTemplates,
    days: [{ date: JOUR_LIBRE, slots: [{ slotTemplateId: SLOT_ID, status: "AVAILABLE", priceCents: 15_000_000 }] }]
  });
}

/** Du contact jusqu'à l'étape des PRESTATIONS (l'écran « Voir le devis »), comme un pro le fait au clavier. */
export async function parcourirJusquAuxPrestations(): Promise<void> {
  const W = messages.fr.venue.ui.walkin;
  const bouton = (nom: string) => () => screen.queryByRole("button", { name: nom });
  const champ = await elementAttendu(() => screen.queryByLabelText(W.phone));
  fireEvent.change(champ, { target: { value: "+213550000002" } });
  fireEvent.click(elementPresent(bouton(W.continue)));
  await elementAttendu(() => screen.queryByLabelText(W.nameLatin));
  fireEvent.change(screen.getByLabelText(W.nameLatin), { target: { value: "Amine Belkacem" } });
  fireEvent.change(screen.getByLabelText(W.guests), { target: { value: "200" } });
  fireEvent.click(elementPresent(bouton(W.continue)));
  const jour = await elementAttendu(() => screen.queryByRole("button", { name: /15/ }));
  await waitFor(() => expect((jour as HTMLButtonElement).disabled).toBe(false));
  fireEvent.click(jour);
  fireEvent.click(await elementAttendu(() => screen.queryByRole("button", { name: /Soirée/ })));
  await elementAttendu(bouton(W.seeQuote));
}
