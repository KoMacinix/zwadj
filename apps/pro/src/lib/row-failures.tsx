// Rang 70 (D368, R-4) — LE PATRON « un échec de geste reste PRÈS DE SA LIGNE » (rang 69, D367, LD-13), EXTRAIT de la section des demandes pour être partagé avec la liste des membres : UNE règle, jamais recopiée.
//
// ⛔ Ce que le patron tient : l'échec est gardé PAR LIGNE (on garde la CAUSE, traduite au rendu : la langue peut changer après le refus) ; il survit à la relecture ; il s'efface au geste suivant sur ELLE (`forget`,
// appelé au geste) ; une ligne qui quitte la liste affichée l'emporte (`keepOnly`) ; il est annoncé au lecteur d'écran (`role="alert"`). Le refus de CAPACITÉ, lui, reste au bandeau de la section (D362) : c'est
// l'appelant qui le trie.
import { useCallback, useState } from "react";

export type RowFailures = ReadonlyMap<string, unknown>;

const withoutFailure = (all: RowFailures, id: string): RowFailures => new Map([...all].filter(([key]) => key !== id));

/** Ne garde que les messages des lignes à l'écran ; rend la MÊME carte quand rien ne part (pas de rendu de plus). */
function onlyShown(all: RowFailures, shown: ReadonlySet<string>): RowFailures {
  const kept = [...all].filter(([id]) => shown.has(id));
  return kept.length === all.size ? all : new Map(kept);
}

export function useRowFailures() {
  const [failures, setFailures] = useState<RowFailures>(() => new Map());
  const forget = useCallback((id: string) => setFailures((all) => withoutFailure(all, id)), []);
  const record = useCallback((id: string, cause: unknown) => setFailures((all) => new Map(all).set(id, cause)), []);
  const keepOnly = useCallback((shown: ReadonlySet<string>) => setFailures((all) => onlyShown(all, shown)), []);
  return { failures, forget, record, keepOnly };
}

/** Le message d'un échec, sous la ligne qui l'a reçu. */
export function RowFailure({ message }: { message: string }) {
  return (
    <p className="field-error" role="alert" style={{ margin: 0 }}>
      {message}
    </p>
  );
}
