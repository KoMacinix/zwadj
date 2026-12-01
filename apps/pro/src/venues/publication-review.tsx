// ADM-2 (D350, rang 52, R-6, D-5, MD-ADM-5) — le PRO lit son refus. Ce fichier est un COMPOSANT NEUF : `venue-form.tsx` n'est PAS modifié (la branche `par-carte` y écrit, R-9) ; `PublicationBadge` reste
// ce qu'il est, c'est la page de la salle qui choisit de ne plus le montrer pour une salle refusée.
// ⛔ (D352, rang 54, R-1 : `par-carte` est intégrée, `venue-form.tsx` n'est plus interdit — la phrase qui précède est PÉRIMÉE sur « n'est PAS modifié » : `PublicationBadge` accepte désormais `status={null}` (« l'état n'est pas connu » : le libellé « Publication » seul) et `busy` (`aria-busy`), pour la carte de « Mes salles » — `PublicationListBadge`, plus bas. Annoté, pas réécrit.)
//
// ⚠ LE DÉFAUT QU'IL CORRIGE. Une salle rejetée affichait « En attente de publication par Zwadj » : le pro croyait attendre alors qu'il avait été refusé, sans rien lire du motif. Le refus (motif, date) est lu
// par `GET /pro/venues/:id/publication` (ADM-1, D349) et s'affiche à DEUX endroits de la page de la salle : l'en-tête de l'assistant, qui ne dit plus « en attente » pour une salle refusée, et l'étape
// « Publication », qui porte le motif complet.
//
// ⛔ D133, D142 : UNE PANNE DE LECTURE N'EST PAS « PAS REFUSÉE ». Si la lecture échoue, l'étape le dit et propose de réessayer ; l'en-tête garde le badge d'avant (on ne SAIT pas). Une réponse malformée est une
// panne, jamais un « pas refusée ». ⛔ Une salle PUBLIÉE n'appelle pas la route : publier efface le motif, il n'y a rien à lire. ⛔ La lecture part UNE fois par ouverture de la salle, pas à chaque changement
// d'étape. ⚠ Le motif est écrit par l'admin (en français, le plus souvent) : il est rendu tel quel, avec `dir="auto"` — la phrase de l'interface autour de lui suit la langue du pro.
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { VenuePublicationStatus, intlLocale, type VenueProDTO, type VenuePublicationReviewDTO } from "@zwadj/types";
import { usePublicationClient } from "./venue-client-context";
import { PublicationBadge } from "./venue-form";
import { isCapabilityRefusal } from "../staff/staff-errors";

/** `refused` (rang 64, D362, R-4) : la lecture REFUSÉE au profil — pas une panne. */
export type PublicationReviewState = { kind: "idle" } | { kind: "loading" } | { kind: "error"; refused?: boolean } | { kind: "ready"; review: VenuePublicationReviewDTO };

/** D120 : la forme que la route promet — un état de publication et un refus ou `null`. Autre chose est une panne. */
function isReview(data: unknown): data is VenuePublicationReviewDTO {
  const d = data as Partial<VenuePublicationReviewDTO> | null;
  if (d === null || typeof d !== "object" || typeof d.publicationStatus !== "string") return false;
  if (d.rejection === null) return true;
  return d.rejection !== undefined && typeof d.rejection === "object" && typeof d.rejection.reason === "string";
}

/** Le jour du refus, à l'heure d'ALGER (UTC+1, sans heure d'été) — le fuseau n'est jamais dérivé de la locale (D48, D56) ; pas d'heure (D57). `locale` est la langue de l'interface du pro. */
export function formatReviewDate(iso: string, locale: string): string {
  return new Intl.DateTimeFormat(intlLocale(locale), { timeZone: "Africa/Algiers", day: "numeric", month: "long", year: "numeric" }).format(new Date(iso));
}

/**
 * Lit le refus de SA salle. `status` est l'état de publication connu par la page (`null` tant que la salle n'est pas lue) : il n'y a rien à lire avant, ni pour une salle publiée. La lecture part UNE fois
 * par ouverture de la salle (`venueId`) ; `retry` la relance après une panne.
 */
export function usePublicationReview(venueId: string, status: VenuePublicationStatus | null): { state: PublicationReviewState; retry: () => void } {
  const client = usePublicationClient();
  const [state, setState] = useState<PublicationReviewState>({ kind: "idle" });
  const [attempt, setAttempt] = useState(0);
  const active = status !== null && status !== VenuePublicationStatus.PUBLISHED;

  useEffect(() => {
    if (!active) {
      setState({ kind: "idle" });
      return;
    }
    let cancelled = false;
    setState({ kind: "loading" });
    // `new Promise` : un appel qui LÈVE sur place, ou qui ne rend pas une promesse, devient un rejet ou une valeur — une panne de lecture, jamais un plantage de la page de la salle.
    new Promise<unknown>((resolve) => resolve(client.getPublicationReview(venueId)))
      .then((review) => {
        if (!cancelled) setState(isReview(review) ? { kind: "ready", review } : { kind: "error" });
      })
      .catch((cause: unknown) => {
        if (!cancelled) setState(isCapabilityRefusal(cause) ? { kind: "error", refused: true } : { kind: "error" });
      });
    return () => {
      cancelled = true;
    };
  }, [client, venueId, active, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return { state, retry };
}

/** L'en-tête de l'assistant : le badge d'avant, SAUF pour une salle refusée — « en attente » y serait faux. */
export function PublicationHeaderState({ status, review }: { status: VenuePublicationStatus; review: PublicationReviewState }) {
  const { t } = useTranslation();
  if (review.kind === "ready" && review.review.rejection !== null) {
    return (
      <span
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 6,
          fontSize: 11.5,
          lineHeight: 1.4,
          paddingBlock: 4,
          paddingInline: 8,
          borderRadius: "var(--radius)",
          border: "1px solid var(--line)",
          background: "var(--danger-soft)",
          color: "var(--danger-ink)"
        }}
      >
        <span style={{ textTransform: "uppercase", letterSpacing: "0.06em" }}>{t("venue.ui.publication.label")}</span>
        {t("publicationReview.refusedBadge")}
      </span>
    );
  }
  return <PublicationBadge status={status} />;
}

/**
 * Rang 54 (D352, R-1) — l'état de publication sur la CARTE de « Mes salles ». Une salle PUBLIÉE n'appelle rien (publier efface le motif) ; une salle NON publiée lit son refus par la même route et le même crochet
 * que l'assistant (`GET /pro/venues/:id/publication`, D349 — aucun contrat neuf). ⛔ Trois règles, mesurées par `venue-list.test.tsx` :
 *  · tant que la lecture n'a pas répondu, la carte n'affirme AUCUN état (badge sans libellé, `aria-busy`) : « en attente » avant la réponse serait faux pour une salle refusée — un affichage qui saute ;
 *  · une PANNE de lecture n'est pas « pas refusée » (D133, D142) : la carte le dit (`publicationReview.loadError`, la phrase de l'étape « Publication ») au lieu d'afficher « en attente » ;
 *  · ⛔ le MOTIF et la DATE du refus n'entrent JAMAIS dans la liste : la carte dit « Refusée », rien de plus — ils se lisent en OUVRANT la salle (`PublicationRefusalNotice`).
 * La lecture part UNE fois par montage de la carte (`usePublicationReview`).
 */
export function PublicationListBadge({ venue }: { venue: Pick<VenueProDTO, "id" | "publicationStatus"> }) {
  const { t } = useTranslation();
  const { state } = usePublicationReview(venue.id, venue.publicationStatus);
  if (venue.publicationStatus === VenuePublicationStatus.PUBLISHED) return <PublicationBadge status={venue.publicationStatus} />;
  if (state.kind === "ready") return <PublicationHeaderState status={venue.publicationStatus} review={state} />;
  if (state.kind === "error") {
    return (
      <>
        <PublicationBadge status={null} />
        <p className="field-hint" style={{ margin: 0 }}>
          {t(state.refused ? "staff.errors.capabilityDenied" : "publicationReview.loadError")}
        </p>
      </>
    );
  }
  return <PublicationBadge status={null} busy />;
}

/** L'étape « Publication » : le refus complet (motif, date), ou la panne de lecture avec son bouton. Ni alerte ni statut : un avis qui reste, qui ne prend pas la place du message d'enregistrement. */
export function PublicationRefusalNotice({ review, retry }: { review: PublicationReviewState; retry: () => void }) {
  const { t, i18n } = useTranslation();
  if (review.kind === "error") {
    return (
      <div>
        <p className="field-hint">{t(review.refused ? "staff.errors.capabilityDenied" : "publicationReview.loadError")}</p>
        {review.refused ? null : (
          <button type="button" className="btn btn-ghost" onClick={retry}>
            {t("publicationReview.retry")}
          </button>
        )}
      </div>
    );
  }
  if (review.kind !== "ready" || review.review.rejection === null) return null;
  const { reason, rejectedAt } = review.review.rejection;
  return (
    <section aria-label={t("publicationReview.noticeTitle")} style={{ borderInlineStart: "3px solid var(--danger)", paddingInlineStart: 12, marginBlockEnd: 16 }}>
      <h3 style={{ margin: "0 0 6px" }}>{t("publicationReview.noticeTitle")}</h3>
      <p dir="auto" style={{ margin: "0 0 6px" }}>
        {reason}
      </p>
      {rejectedAt ? <p className="field-hint">{t("publicationReview.noticeDate", { date: formatReviewDate(rejectedAt, i18n.language) })}</p> : null}
      <p className="field-hint">{t("publicationReview.noticeHelp")}</p>
    </section>
  );
}
