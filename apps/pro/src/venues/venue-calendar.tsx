// Calendrier d'une salle, côté PRO — Lot B6, D56/D57.
// EXTRAIT de `venue-calendar-page.tsx` par UIP-A : ce fichier n'est plus une
// PAGE mais un COMPOSANT qui reçoit sa salle. La page `/salles/:id/calendrier`
// disparaît ; le calendrier devient l'entrée « Calendrier » du top panel, et
// les trois sections qui l'accompagnaient partent où elles ont un sens :
// demandes + visites dans « Demandes », devis au tableau de bord.
//
// ── Ce que cet écran est, et ce qu'il n'est pas ──────────────────────────────
// C'est d'abord une vue de LECTURE : le pro voit d'un coup d'oeil ce qui est pris, ce
// qui est demandé, ce qu'il a bloqué, et à quel prix chaque créneau se vend ce
// jour-là. ⛔ Rang 65 (D363) : sur l'écran « Calendrier » SEULEMENT (`blocking`), un jour
// choisi offre « Bloquer cette date » et la levée des périodes qui le touchent
// (`calendar-day-blocks.tsx`) — par le MÊME crochet (`availability-blocks.ts`) que le volet
// « Périodes bloquées » de « Ma salle » : les mêmes routes, la même charge utile, les mêmes
// refus, pas une seconde règle. Il n'écrit toujours rien d'autre : les prix se posent dans
// le volet créneaux (B4b/B4c), et le statut d'un jour vient toujours du SERVEUR (D78),
// relu après chaque blocage.
//
// ── Rang 66 (D364) — ce qu'une CASE montre ───────────────────────────────────
// Une petite marque par créneau du jour, dans l'ordre reçu, à l'état de CE créneau (les couleurs de la légende) ; la case entière n'est colorée que si TOUS ses
// créneaux sont dans le même état, sinon elle reste claire et ce sont les marques qui parlent. La couleur ne parle jamais seule : le texte pour lecteur d'écran
// nomme chaque créneau et son état ; les marques sont décoratives. L'état d'un créneau vient du SERVEUR (D78), jamais d'un calcul ici.
//
// ── ⚠ CORRECTION : il consomme désormais la route PRO ───────────────────────
// Il appelait `GET /venues/:slug/availability`, l'endpoint public. Le motif était
// juste — ne pas dupliquer le moteur — mais la conséquence n'avait jamais été
// vérifiée sur une salle réelle : cet endpoint exige
// `publicationStatus = PUBLISHED`. Un pro dont la salle est encore en brouillon
// recevait donc « Le calendrier n'a pas pu être chargé » sur SON PROPRE
// calendrier, et depuis la refonte l'écran « Nouvelle réservation » mourait avec.
//
// `GET /pro/venues/:id/availability` appelle le MÊME `compute` : mêmes règles de
// prix, mêmes statuts, même écrêtage. Seule la clause de recherche change — le pro
// voit donc exactement ce que verront ses clients (D78).
//
// Deux bénéfices au passage : plus de `fetch` brut hors du client authentifié, et
// plus d'aller-retour `getMine` pour un slug dont on n'a plus besoin.
//
// ── Semaine algérienne (D56) et 24 h (D57) ───────────────────────────────────
// Grille du DIMANCHE au SAMEDI, week-end vendredi-samedi en fin de ligne.
// Toutes les heures en 24 h, via le formateur partagé.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { formatDZD } from "@zwadj/i18n";
import { MonthNextIcon, MonthPrevIcon } from "@zwadj/ui";
import { formatSlotRange, type VenueAvailabilityDayDTO, type VenueAvailabilityResponse } from "@zwadj/types";
import { useApiErrorMessage } from "../auth/auth-ui";
import { useVenueAvailability } from "./venue-client-context";
import { failureKey } from "../staff/staff-errors";
import { BlockingHint, CalendarDayBlocks } from "./calendar-day-blocks";
import {
  compareMonths,
  currentMonth,
  monthGrid,
  monthLabel,
  monthWindow,
  shiftMonth,
  weekdayHeaders,
  type MonthCursor
} from "./pro-calendar";

const HORIZON_MONTHS = 18;

const STATUS_CLASS: Record<string, string> = {
  AVAILABLE: "is-available",
  REQUESTED: "is-requested",
  BOOKED: "is-booked",
  BLOCKED: "is-blocked"
};

/** L'ordre des états dans la LÉGENDE : libre, demandé, réservé, bloqué. */
const LEGEND_ORDER = ["AVAILABLE", "REQUESTED", "BOOKED", "BLOCKED"];

/** ⛔ Rang 66 (D364) — la classe de la CASE entière : la couleur de l'état commun quand TOUS les créneaux du jour sont dans le même état ; `is-mixed` sinon (la case reste claire, les marques parlent) ;
 *  `is-empty` sans créneau. Il n'y a plus de « statut du jour le plus grave » : le prendre faisait paraître entièrement réservé un jour dont un seul créneau l'était. */
function dayClass(day: VenueAvailabilityDayDTO | undefined): string {
  const first = day?.slots[0];
  if (!day || !first) return "is-empty";
  return day.slots.every((s) => s.status === first.status) ? `${STATUS_CLASS[first.status]}` : "is-mixed";
}

/** ⚠ Le même calendrier sert DEUX écrans : la vue « Calendrier » en lecture, et
 *  le sélecteur de date du parcours « client sur place ». Il devient donc
 *  PILOTABLE de l'extérieur au lieu d'être recopié — un second calendrier aurait
 *  été une seconde source de vérité sur « ce jour est-il libre ? », exactement ce
 *  que D78 interdit. Sans les props de pilotage, il se comporte comme avant.
 *
 *  Ce qu'il apporte au parcours, et qu'un `<input type="date">` ne pouvait pas :
 *  la disponibilité RÉELLE jour par jour, le tarif du jour rendu par le moteur
 *  (B2/B3), et les créneaux du jour avec leur prix — donc aucune date vendue ne
 *  peut plus être saisie à la main. */
export function VenueCalendar({
  venueId,
  selectedDate,
  onSelectDate,
  selectedSlotId,
  onSelectSlot,
  compact = false,
  show = "all",
  blocking = false
}: {
  venueId: string;
  /** Pilotage externe. Absent ⇒ le composant garde sa sélection interne. */
  selectedDate?: string | null;
  onSelectDate?: (date: string) => void;
  selectedSlotId?: string | null;
  /** Fourni ⇒ les créneaux du jour deviennent cliquables. */
  onSelectSlot?: (slotTemplateId: string, priceCents: number) => void;
  /** Masque la phrase « lecture seule », hors de propos dans le parcours. */
  compact?: boolean;
  /**
   * Ce qui est RENDU — la donnée chargée, elle, ne change pas.
   *
   * ⚠ POURQUOI UN PARAMÈTRE DE RENDU PLUTÔT QUE DEUX MONTAGES. Le parcours Pro
   * pose « quelle date ? » puis « quel créneau ? » sur deux écrans. Rendre deux
   * `<VenueCalendar>` dans deux branches distinctes en démonterait un pour en
   * monter l'autre : rechargement de la disponibilité et clignotement de la
   * grille, au moment précis où le pro vient de cliquer. Une seule instance,
   * dont on change ce qu'elle MONTRE.
   * `month` = la grille seule · `slots` = les créneaux du jour seuls.
   */
  show?: "all" | "month" | "slots";
  /**
   * ⛔ Rang 65 (D363, S-349) — le geste « Bloquer cette date » / « Débloquer » n'existe QUE sur l'écran « Calendrier » : ce composant sert aussi de sélecteur de date au parcours « Nouvelle réservation »,
   * où un blocage serait un accident. Absent par défaut ; `calendar-page.tsx` seul le passe.
   */
  blocking?: boolean;
}) {
  const { t, i18n } = useTranslation();
  const venues = useVenueAvailability();
  const toMessage = useApiErrorMessage();

  const nowRef = useRef(Date.now());
  const toMessageRef = useRef(toMessage);
  toMessageRef.current = toMessage;

  const [cursor, setCursor] = useState<MonthCursor>(() => currentMonth(nowRef.current));
  const [data, setData] = useState<VenueAvailabilityResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  /** ⛔ Rang 65 (D363, S-350) — un blocage posé ou levé fait RELIRE la disponibilité (le statut « Bloqué » vient du serveur, jamais d'un calcul ici) SANS perdre le jour choisi : l'effet ci-dessous remet la
   *  sélection à zéro à chaque exécution, sauf quand l'exécution est ce rechargement voulu. */
  const [reloadTick, setReloadTick] = useState(0);
  const lastReloadRef = useRef(0);
  const reload = useCallback(() => setReloadTick((n) => n + 1), []);
  const [ownSelected, setOwnSelected] = useState<string | null>(null);
  /** Contrôlé si le parent fournit la paire date + rappel, sinon interne. */
  const piloted = onSelectDate !== undefined;
  const selected = piloted ? (selectedDate ?? null) : ownSelected;
  const pick = (date: string) => {
    if (onSelectDate) onSelectDate(date);
    else setOwnSelected(date);
  };

  const firstMonth = useMemo(() => currentMonth(nowRef.current), []);
  const lastMonth = useMemo(() => shiftMonth(firstMonth, HORIZON_MONTHS), [firstMonth]);


  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const isReload = lastReloadRef.current !== reloadTick;
    lastReloadRef.current = reloadTick;
    if (!piloted && !isReload) setOwnSelected(null);
    const { from, to } = monthWindow(cursor.year, cursor.month);
    void (async () => {
      try {
        const res = await venues.availability(venueId, { from, to });
        if (cancelled) return;
        setData(res);
        setError(null);
      } catch (cause) {
        if (!cancelled) setError(t(failureKey(cause, "venue.ui.calendar.error")));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [venueId, venues, cursor, t, piloted, reloadTick]);

  const byDate = useMemo(() => {
    const map = new Map<string, VenueAvailabilityDayDTO>();
    for (const day of data?.days ?? []) map.set(day.date, day);
    return map;
  }, [data]);

  const grid = useMemo(() => monthGrid(cursor.year, cursor.month), [cursor]);
  const headers = useMemo(() => weekdayHeaders(i18n.language), [i18n.language]);
  const slotsById = useMemo(() => new Map((data?.slots ?? []).map((s) => [s.id, s])), [data]);
  const selectedDay = selected ? byDate.get(selected) : undefined;
  /** Le nom d'un créneau dans la langue de l'écran (le même que le détail du jour). */
  const slotName = (slotTemplateId: string): string => {
    const meta = slotsById.get(slotTemplateId);
    return (i18n.language === "ar" ? meta?.nameAr : meta?.nameFr) ?? "";
  };
  /** Rang 66 (D364, R-3) — ce qu'un lecteur d'écran lit dans la case, après son numéro : chaque créneau et son état, dans l'ordre des marques. Le séparateur ouvre le texte pour que le numéro ne se colle pas au premier créneau. */
  const daySummary = (day: VenueAvailabilityDayDTO): string => {
    const separator = t("venue.ui.calendar.slotSeparator");
    return `${separator}${day.slots
      .map((s) => t("venue.ui.calendar.slotState", { name: slotName(s.slotTemplateId), status: t(`venue.ui.calendar.status.${s.status}`) }))
      .join(separator)}`;
  };
  const montreMois = show !== "slots";
  const montreCreneaux = show !== "month";
  /** La fin du dernier créneau actif (minutes, minuit franchi compris) : l'enveloppe d'une date pour les périodes qui la touchent. */
  const lastEndMinutes = Math.max(0, ...(data?.slots ?? []).map((s) => s.endMinutes));

  return (
    <>
      {/* ⚠ « Vue en lecture » ne se dit QUE sur l'écran Calendrier. Dans le
          parcours, le calendrier sert à CHOISIR une date : la phrase y serait
          fausse, et une phrase fausse en petit gris est encore une phrase fausse. */}
      {compact ? null : blocking ? <BlockingHint /> : <p className="field-hint">{t("venue.ui.calendar.readOnly")}</p>}

      {error && (
        <p className="alert alert-error" role="alert">
          {error}
        </p>
      )}

      {montreMois ? (
        <>
      <div className="cal-head">
        {/* Même contrat que côté client : glyphe décoratif, nom accessible
            porté par `aria-label`. */}
        <button
          type="button"
          className="btn btn-icon"
          onClick={() => setCursor(shiftMonth(cursor, -1))}
          disabled={compareMonths(cursor, firstMonth) <= 0}
          aria-label={t("venue.ui.calendar.previous")}
        >
          <MonthPrevIcon />
        </button>
        <strong aria-live="polite">{monthLabel(cursor, i18n.language)}</strong>
        <button
          type="button"
          className="btn btn-icon"
          onClick={() => setCursor(shiftMonth(cursor, 1))}
          disabled={compareMonths(cursor, lastMonth) >= 0}
          aria-label={t("venue.ui.calendar.next")}
        >
          <MonthNextIcon />
        </button>
      </div>

      {/* Légende : sans elle, quatre couleurs ne veulent rien dire. Chaque
          pastille est DOUBLÉE d'un mot — la couleur seule exclurait un pro
          daltonien, et ce sont ses réservations. */}
      <ul className="cal-legend">
        {LEGEND_ORDER.map((status) => (
          <li key={status}>
            <span className={`cal-chip ${STATUS_CLASS[status]}`} aria-hidden="true" />
            {t(`venue.ui.calendar.status.${status}`)}
          </li>
        ))}
      </ul>

      <table className="cal-grid">
        <caption className="sr-only">
          {t("venue.ui.calendar.caption", { month: monthLabel(cursor, i18n.language) })}
        </caption>
        <thead>
          <tr>
            {headers.map((label) => (
              <th key={label} scope="col">
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: grid.length / 7 }, (_, week) => (
            <tr key={week}>
              {grid.slice(week * 7, week * 7 + 7).map((cell, i) => {
                if (cell.date === null) return <td key={`pad-${i}`} className="cal-pad" />;
                const day = byDate.get(cell.date);
                const slotsOfDay = day?.slots ?? [];
                return (
                  <td key={cell.date} className={cell.isWeekend ? "cal-cell is-weekend" : "cal-cell"}>
                    <button
                      type="button"
                      className={[
                        "cal-day",
                        dayClass(day),
                        selected === cell.date ? "is-selected" : ""
                      ]
                        .filter(Boolean)
                        .join(" ")}
                      onClick={() => pick(cell.date as string)}
                      disabled={!day}
                      aria-pressed={selected === cell.date}
                    >
                      <span className="cal-num">{Number(cell.date.slice(8, 10))}</span>
                      {day && slotsOfDay.length > 0 && (
                        <>
                          <span className="sr-only">{daySummary(day)}</span>
                          {/* Décoratives : la couleur ne parle jamais seule, le texte ci-dessus dit tout (R-3). */}
                          <span className="cal-marks" aria-hidden="true">
                            {slotsOfDay.map((s) => (
                              <span key={s.slotTemplateId} className={`cal-chip ${STATUS_CLASS[s.status]}`} />
                            ))}
                          </span>
                        </>
                      )}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
        </>
      ) : null}

      {loading && <p className="field-hint">{t("venue.ui.calendar.loading")}</p>}

      {selectedDay && montreCreneaux && (
        <section className="cal-slots" aria-label={t("venue.ui.calendar.dayDetail", { date: selectedDay.date })}>
          <h2>{t("venue.ui.calendar.dayDetail", { date: selectedDay.date })}</h2>
          <ul>
            {selectedDay.slots.map((entry) => {
              const meta = slotsById.get(entry.slotTemplateId);
              const libre = entry.status === "AVAILABLE";
                const contenu = (
                  <>
                    <span>{i18n.language === "ar" ? meta?.nameAr : meta?.nameFr}</span>
                    {/* D57 — 24 h. Une soirée s'écrit « 20:00 – 02:00 ». */}
                    {meta && <span className="cal-slot-hours">{formatSlotRange(meta.startMinutes, meta.endMinutes)}</span>}
                    <span className="cal-slot-price">{formatDZD(entry.priceCents, i18n.language === "ar" ? "ar" : "fr")}</span>
                    <span className="cal-status">{t(`venue.ui.calendar.status.${entry.status}`)}</span>
                  </>
                );
                // ⚠ Seuls les créneaux LIBRES sont cliquables, et c'est le moteur
                // qui le dit — pas une règle recopiée ici.
                return onSelectSlot === undefined ? (
                  <li key={entry.slotTemplateId} className={`cal-slot ${STATUS_CLASS[entry.status]}`}>
                    {contenu}
                  </li>
                ) : (
                  <li key={entry.slotTemplateId}>
                    <button
                      type="button"
                      className={[
                        "cal-slot",
                        "cal-slot-pick",
                        STATUS_CLASS[entry.status],
                        selectedSlotId === entry.slotTemplateId ? "is-picked" : ""
                      ]
                        .filter(Boolean)
                        .join(" ")}
                      disabled={!libre}
                      aria-pressed={selectedSlotId === entry.slotTemplateId}
                      onClick={() => onSelectSlot(entry.slotTemplateId, entry.priceCents)}
                    >
                      {contenu}
                    </button>
                  </li>
                );
            })}
          </ul>
        </section>
      )}

      {blocking && selectedDay && montreCreneaux && (
        <CalendarDayBlocks
          key={`${venueId}:${selectedDay.date}`}
          venueId={venueId}
          date={selectedDay.date}
          lastEndMinutes={lastEndMinutes}
          onChanged={reload}
        />
      )}
    </>
  );
}
