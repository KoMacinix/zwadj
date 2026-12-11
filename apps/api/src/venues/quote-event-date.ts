// La date d'un devis est-elle déjà passée ? — module PUR, rang 86 (D384, NB-6).
//
// Décision de Ko (D335, point 4) : « un devis pour une date d'événement antérieure à aujourd'hui (heure d'Alger) sera refusé ». La décision tient en une comparaison ; ce module est séparé du service pour la même raison que `booking-admission.ts` (D187, réécrit par D192) : une garde pure se neutralise et se rejoue en millisecondes, sans base ni client généré.
//
// ⚠ LA BORNE EST STRICTE DU CÔTÉ « PASSÉ » : le devis d'AUJOURD'HUI passe. Ce n'est PAS la règle de la demande d'un client (`decideBookingAdmission` refuse aujourd'hui : la salle doit avoir le temps de répondre). Les deux règles diffèrent exprès — un devis se tape au comptoir, devant le client, le jour même (D55 : écrire d'abord le cas réel qu'une borne doit accepter).
//
// ⚠ CE QUI N'EST PAS ICI : la lecture de l'horloge (le service la lit UNE fois par requête, D48 ; jamais dans un schéma Zod, D213), la forme de la date (Zod l'a déjà refusée : une borne ne se valide qu'une fois, D55), et tout horizon HAUT (aucun n'est demandé pour un devis).
// « Aujourd'hui » est une date civile d'ALGER, calculée par `civilTodayAt` chez l'appelant : jamais une locale, jamais le fuseau du serveur (D48).
import { civilUtcMs, type CivilDate } from "./availability-time";

export type QuoteEventDateVerdict = { readonly outcome: "ADMITTED" } | { readonly outcome: "EVENT_DATE_PAST" };

export interface QuoteEventDateInput {
  /** Date civile du devis, déjà validée par Zod. */
  readonly date: CivilDate;
  /** Date civile d'Alger à l'instant de la requête. */
  readonly today: CivilDate;
}

export function decideQuoteEventDate(input: QuoteEventDateInput): QuoteEventDateVerdict {
  const { date, today } = input;
  if (civilUtcMs(date) < civilUtcMs(today)) return { outcome: "EVENT_DATE_PAST" };
  return { outcome: "ADMITTED" };
}
