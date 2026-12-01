// Rang 65 (D363) — LE CODE COMMUN DES BLOCAGES DE DATES : le chargement, la création, la levée, la lecture de l'erreur, la relecture d'une période. Le volet « Périodes bloquées » de « Ma salle » (`blocks-section.tsx`) et le panneau
// du jour du Calendrier (`calendar-day-blocks.tsx`) passent TOUS DEUX par ici : une seule copie de la règle (R-2 de la consigne), donc les mêmes routes, la même charge utile (`toBlockPayload`), les mêmes refus (`useApiErrorMessage`,
// qui lit le refus de capacité comme un REFUS, R-4 de D362) et la même relecture symétrique « du 3 au 10 ».
//
// ⚠ EXTRAIT de `blocks-section.tsx` SANS changer une ligne de son comportement (S-353) : ses tests, `a3-unexpected-responses.test.tsx` compris, sont rejoués avant et après, non modifiés. Le chargement garde la garde de forme
// (`Array.isArray`, D120) ; l'état affiché vient de la RÉPONSE du serveur, jamais du brouillon local.
// ⚠ `useApiErrorMessage` rend une NOUVELLE fonction à chaque rendu : la mettre en dépendance d'effet relancerait la requête indéfiniment. Elle est lue par ref, hors du graphe de dépendances.
import { useEffect, useRef, useState } from "react";
import type { TFunction } from "i18next";
import type { AvailabilityBlockDTO } from "@zwadj/types";
import { useApiErrorMessage } from "../auth/auth-ui";
import { useVenueAvailability } from "./venue-client-context";
import { inclusiveEndDate, isWholeDays, toBlockPayload } from "./block-time";

export interface BlockDraft {
  startDate: string;
  startTime: string;
  endDate: string;
  endTime: string;
  allDay: boolean;
  reason: string;
}

/** Un brouillon de JOURNÉES ENTIÈRES, du jour `from` au jour `from` : c'est aussi la charge utile de « Bloquer cette date » du Calendrier. */
export const emptyDraft = (from: string): BlockDraft => ({
  startDate: from,
  startTime: "08:00",
  endDate: from,
  endTime: "18:00",
  allDay: true,
  reason: ""
});

/** Relecture SYMÉTRIQUE de la saisie : un blocage de journées entières se
 *  réaffiche « du 3 au 10 », pas « du 3 au 11 à 00:00 » — sans quoi le pro
 *  croit à un décalage d'un jour et corrige une erreur qui n'existe pas. */
export function describeBlock(t: TFunction, block: AvailabilityBlockDTO): string {
  if (isWholeDays(block.startsAt, block.endsAt)) {
    const first = block.startsAt.slice(0, 10);
    const last = inclusiveEndDate(block.endsAt);
    return first === last ? first : t("venue.ui.blocks.range", { from: first, to: last });
  }
  return t("venue.ui.blocks.range", { from: block.startsAt.replace("T", " "), to: block.endsAt.replace("T", " ") });
}

/**
 * Les blocages d'une salle sur une fenêtre, et les deux écritures. `window` : ses DEUX bornes sont lues, jamais l'identité de l'objet (un appelant peut en passer un neuf à chaque rendu sans relancer la lecture).
 * `create` et `lift` ne lèvent JAMAIS : l'échec se lit dans `error`, avec le texte du refus ou de la panne ; les rappels disent ce qui s'est passé (`onCreated` / `onLifted` : seulement au succès ; `onSettled` : dans les deux cas).
 */
export function useAvailabilityBlocks(venueId: string, window: { from: string; to: string }) {
  const venues = useVenueAvailability();
  const toMessage = useApiErrorMessage();
  const [blocks, setBlocks] = useState<AvailabilityBlockDTO[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const toMessageRef = useRef(toMessage);
  toMessageRef.current = toMessage;
  const { from, to } = window;

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const rows = await venues.listAvailabilityBlocks(venueId, { from, to });
        // D120 — GARDE DE FORME, voir `visits-section`. Ici le rendu lit aussi
        // `.endsWith()` sur des champs de chaque ligne : un tableau d'éléments
        // amputés casse tout autant qu'une non-liste.
        if (!cancelled) setBlocks(Array.isArray(rows) ? rows : []);
      } catch (cause) {
        if (cancelled) return;
        setError(toMessageRef.current(cause));
        setBlocks([]);
      }
    })();
    // Démontage pendant la requête : on n'écrit plus dans un état mort.
    return () => {
      cancelled = true;
    };
  }, [venues, venueId, from, to]);

  async function create(draft: BlockDraft, onCreated?: () => void): Promise<void> {
    setBusy(true);
    setError(null);
    try {
      const payload = toBlockPayload(draft);
      const created = await venues.createAvailabilityBlock(venueId, {
        ...payload,
        reason: draft.reason.trim() === "" ? null : draft.reason.trim()
      });
      // L'état affiché vient de la RÉPONSE serveur, jamais du brouillon local.
      setBlocks((current) => [...(current ?? []), created].sort((a, b) => a.startsAt.localeCompare(b.startsAt)));
      onCreated?.();
    } catch (cause) {
      setError(toMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  async function lift(block: AvailabilityBlockDTO, onLifted?: () => void, onSettled?: () => void): Promise<void> {
    setBusy(true);
    setError(null);
    try {
      await venues.deleteAvailabilityBlock(venueId, block.id);
      setBlocks((current) => (current ?? []).filter((b) => b.id !== block.id));
      onLifted?.();
      onSettled?.();
    } catch (cause) {
      setError(toMessage(cause));
      onSettled?.();
    } finally {
      setBusy(false);
    }
  }

  return { blocks, error, busy, create, lift };
}
