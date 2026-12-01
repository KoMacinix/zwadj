// Rang 65 (D363) — LE PANNEAU DU JOUR CHOISI, dans le Calendrier : « Périodes bloquées », « Bloquer cette date », « Débloquer ».
//
// ⛔ LE MÊME EFFET QUE « MA SALLE » (R-2) : ce composant n'a AUCUNE règle à lui. Il appelle `useAvailabilityBlocks` — le crochet que le volet de « Ma salle » emploie —, donc les trois mêmes routes, la même charge utile
// (« journées entières, du jour au jour », motif nul : `emptyDraft(date)`), les mêmes refus lus comme des refus (409 « réservation confirmée », 403 de capacité) et la même relecture « du 3 au 10 ». Ce qui est NEUF ici est
// d'AFFICHAGE : quelles périodes touchent la date (`blocksTouchingDay`), si la journée est déjà couverte (`coversWholeDay`), si la levée dépasse le jour (`exceedsDay`).
// ⛔ UN BLOCAGE EST UNE PLAGE DE TEMPS, PAS UN CRÉNEAU (mesuré, LA-10) : le geste est PAR DATE. « Débloquer » lève la PÉRIODE entière (suppression dure) ; quand elle dépasse le jour, la confirmation le DIT.
// ⛔ Le geste n'est offert qu'APRÈS la lecture : tant qu'on ne sait pas si un blocage couvre déjà toute la journée, offrir « Bloquer cette date » en poserait un double.
// ⚠ Le statut « Bloqué » du jour vient du SERVEUR (D78) : après chaque écriture réussie, `onChanged` fait relire la disponibilité ; ce composant ne le calcule jamais.
// ⚠ Les gestes suivent la table des capacités de l'app Pro (`venue.createAvailabilityBlock`, `venue.deleteAvailabilityBlock` : capacité agenda, écrire) — les MÊMES deux lignes que le volet de « Ma salle » ; la liste, elle, reste lisible.
import { useId, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ConfirmDialog } from "@zwadj/ui";
import type { AvailabilityBlockDTO } from "@zwadj/types";
import { StaffOnly, useStaffAccess } from "../staff/staff-access-view";
import { describeBlock, emptyDraft, useAvailabilityBlocks } from "./availability-blocks";
import { blocksTouchingDay, coversWholeDay, exceedsDay } from "./block-time";

/** La phrase au-dessus de la grille : le geste est annoncé à qui peut le faire, la phrase de lecture aux autres. */
export function BlockingHint() {
  const { t } = useTranslation();
  const can = useStaffAccess();
  return <p className="field-hint">{t(can("venue.createAvailabilityBlock") ? "venue.ui.calendar.blockHint" : "venue.ui.calendar.readOnly")}</p>;
}

export function CalendarDayBlocks({
  venueId,
  date,
  lastEndMinutes,
  onChanged
}: {
  venueId: string;
  /** La date CIVILE choisie, `YYYY-MM-DD`. */
  date: string;
  /** La fin du dernier créneau actif de la salle, en minutes depuis minuit de la date (peut dépasser 1440). */
  lastEndMinutes: number;
  /** Appelé après un blocage ou une levée RÉUSSIS : le Calendrier relit la disponibilité. */
  onChanged: () => void;
}) {
  const { t } = useTranslation();
  const titleId = useId();
  const window = useMemo(() => ({ from: date, to: date }), [date]);
  const { blocks, error, busy, create, lift } = useAvailabilityBlocks(venueId, window);
  const [confirming, setConfirming] = useState<AvailabilityBlockDTO | null>(null);

  const touching = useMemo(() => (blocks === null ? [] : blocksTouchingDay(blocks, date, lastEndMinutes)), [blocks, date, lastEndMinutes]);
  const covered = touching.some((block) => coversWholeDay(block, date));

  return (
    <section className="cal-slots" aria-labelledby={titleId}>
      <h3 id={titleId}>{t("venue.ui.blocks.section")}</h3>

      {error && (
        <p className="alert alert-error" role="alert">
          {error}
        </p>
      )}

      {blocks === null && <p className="field-hint">{t("venue.ui.blocks.loading")}</p>}
      {blocks !== null && touching.length === 0 && <p className="field-hint">{t("venue.ui.calendar.noBlock")}</p>}

      {blocks !== null && touching.length > 0 && (
        <ul>
          {touching.map((block) => (
            <li key={block.id} className="cal-slot">
              <span>{describeBlock(t, block)}</span>
              {block.reason && <span>{block.reason}</span>}
              <StaffOnly access="venue.deleteAvailabilityBlock">
                <button type="button" className="btn btn-danger" onClick={() => setConfirming(block)} disabled={busy}>
                  {t("venue.ui.calendar.unblockDay")}
                </button>
              </StaffOnly>
            </li>
          ))}
        </ul>
      )}

      {blocks !== null && !covered && (
        <StaffOnly access="venue.createAvailabilityBlock">
          <button type="button" className="btn btn-primary" onClick={() => void create(emptyDraft(date), onChanged)} disabled={busy}>
            {t("venue.ui.calendar.blockDay")}
          </button>
        </StaffOnly>
      )}

      {confirming && (
        <ConfirmDialog
          open
          title={t("venue.ui.blocks.confirmTitle")}
          description={
            exceedsDay(confirming, date)
              ? t("venue.ui.calendar.confirmWider", { range: describeBlock(t, confirming) })
              : t("venue.ui.blocks.confirmMessage")
          }
          confirmLabel={t("venue.ui.blocks.lift")}
          cancelLabel={t("venue.ui.slots.cancel")}
          destructive
          onConfirm={() => void lift(confirming, onChanged, () => setConfirming(null))}
          onCancel={() => setConfirming(null)}
        />
      )}
    </section>
  );
}
