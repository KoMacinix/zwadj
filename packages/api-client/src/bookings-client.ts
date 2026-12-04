// Demandes de réservation de salle — Lot E1b.
//
// Deux clients dans un seul fichier parce qu'ils servent UN seul sujet et un
// seul contrat. Les séparer obligerait à faire vivre deux fois les mêmes types
// et les mêmes chemins.
//
// Topologie identique au reste du dépôt, volontairement asymétrique — NE PAS
// « harmoniser » : le CLIENT écrit sur `/venues/:slug/bookings` et lit sur
// `/me/bookings` ; le PRO lit sur `/pro/venues/:id/bookings` et agit sur
// `/pro/bookings/:id/…`.
import type {
  BookingCancelInput,
  BookingCreateInput,
  BookingDTO,
  BookingDeclineInput,
  ProBookingDTO
} from "@zwadj/types";
import type { AuthedRequest } from "./venue-client";

export interface BookingsClient {
  /** Envoie une demande. Elle ne verrouille RIEN : c'est l'acceptation du pro
   *  qui prend la date.
   *
   *  409 `BOOKING_PRICE_CHANGED` si le tarif a bougé depuis l'affichage — le
   *  corps de l'erreur porte alors `totalCents` et `depositCents` réels, à
   *  réafficher plutôt qu'à faire rejouer à l'aveugle. */
  create(slug: string, input: BookingCreateInput): Promise<BookingDTO>;
  /** Mes demandes, la date la plus proche d'abord. Refusées et annulées
   *  INCLUSES et marquées. */
  listMine(): Promise<BookingDTO[]>;
  /** Motif obligatoire sur une demande déjà ACCEPTED (D83). */
  cancel(bookingId: string, input: BookingCancelInput): Promise<BookingDTO>;
}

export function createBookingsClient(request: AuthedRequest): BookingsClient {
  return {
    create: (slug, input) =>
      request<BookingDTO>(`/venues/${encodeURIComponent(slug)}/bookings`, { method: "POST", body: input }),
    listMine: () => request<BookingDTO[]>("/me/bookings"),
    cancel: (bookingId, input) =>
      request<BookingDTO>(`/bookings/${encodeURIComponent(bookingId)}`, { method: "DELETE", body: input })
  };
}

export interface BookingsProClient {
  /** Les demandes d'une de mes salles, `conflictIds` compris — calculés à la
   *  lecture, jamais persistés. */
  listForVenue(venueId: string): Promise<ProBookingDTO[]>;
  /** VERROUILLE la date. 409 `BOOKING_SLOT_TAKEN` (la base a refusé) ou
   *  `BOOKING_BLOCKED_PERIOD` (un blocage ferme l'heure demandée, telle que le
   *  calendrier la montre — D365, D366). */
  accept(bookingId: string): Promise<BookingDTO>;
  /** Motif facultatif (D83). */
  decline(bookingId: string, input: BookingDeclineInput): Promise<BookingDTO>;
  /** Annule une demande DÉJÀ ACCEPTÉE et libère la date. */
  cancel(bookingId: string, input: BookingCancelInput): Promise<BookingDTO>;
}

export function createBookingsProClient(request: AuthedRequest): BookingsProClient {
  // ⚠ Même correction que dans `quotes-client.ts`, et pour la même raison :
  // l'action en variable disparaissait dans le joker de
  // `contract-api-client.int-spec.ts`, qui déclarait alors `/pro/bookings/*/*`.
  // Ce client-ci n'a subi aucun renommage, mais il était aveuglé pareil — la
  // garde ne doit pas dépendre du fait qu'on ait eu de la chance.
  return {
    listForVenue: (venueId) => request<ProBookingDTO[]>(`/pro/venues/${encodeURIComponent(venueId)}/bookings`),
    accept: (bookingId) =>
      request<BookingDTO>(`/pro/bookings/${encodeURIComponent(bookingId)}/accept`, { method: "POST", body: {} }),
    decline: (bookingId, input) =>
      request<BookingDTO>(`/pro/bookings/${encodeURIComponent(bookingId)}/decline`, { method: "POST", body: input }),
    cancel: (bookingId, input) =>
      request<BookingDTO>(`/pro/bookings/${encodeURIComponent(bookingId)}/cancel`, { method: "POST", body: input })
  };
}
