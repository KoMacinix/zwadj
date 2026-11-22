// D359 — SONDE de défaut de R-4 (pièce de preuve, JAMAIS promue en test : elle se COPIE sous `apps/pro/src/` le temps d'un jeu, puis se retire).
//
// POURQUOI UNE SONDE : tous les tests du lot importent des modules qui n'existent pas encore (le fournisseur de la couche) : ils tombent à la COLLECTE — un rouge d'ABSENCE, qui prouve que les tests ne passent pas à vide
// et rien d'autre. Pour R-4 (« le brouillon porte son propriétaire, un autre membre ne le retrouve pas »), la pièce de DÉFAUT est celle-ci : elle monte le VRAI `AppProviders` D'AUJOURD'HUI et pose la question que le lot
// doit rendre vraie. Aujourd'hui la clé du brouillon est le COMPTE seul : rien ne peut distinguer deux personnes du même compte. Un « autre membre qui prend le poste » est donc modélisé par le seul événement qu'un
// compte connaisse sans changer d'identifiant — `applyUser` (le DTO est rechargé, l'`id` ne bouge pas).
// ⚠ LIMITE ÉCRITE : cette modélisation est la SEULE possible sur le code d'avant (il n'a pas de notion de membre) ; elle montre l'ABSENCE de propriétaire, pas le comportement d'un vrai second membre — c'est
// `staff-draft-owner.test.tsx` qui le mesure, sur le code d'après.
// Deux bras : (1) le comportement ATTENDU (rouge aujourd'hui, `AssertionError`) ; (2) le contrôle — un changement de COMPTE efface déjà le brouillon (vert aujourd'hui : la sonde ne rougit pas partout).
import { act, cleanup, render, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it } from "vitest";
import { AppProviders } from "./App";
import { useAuth } from "./auth/auth-context";
import { useWalkinDraft, type WalkinDraftStore } from "./dashboard/walkin-draft-context";
import type { WalkinDraft } from "./dashboard/walkin-draft";
import { initI18n } from "./i18n";
import { PRO_USER, makeAuthDouble, makeVenueClientDouble } from "./test-support/client-doubles";

initI18n();
const SALLE = "salle-1";
const brouillon = { venueId: SALLE, step: "contact", guests: "brouillon-de-A" } as unknown as WalkinDraft;

let draft!: WalkinDraftStore;
let auth!: ReturnType<typeof useAuth>;
function Sonde() {
  draft = useWalkinDraft();
  auth = useAuth();
  return <p>monte</p>;
}
afterEach(() => cleanup());

async function monte() {
  render(
    <MemoryRouter>
      <AppProviders client={makeAuthDouble()} venues={makeVenueClientDouble(null)}>
        <Sonde />
      </AppProviders>
    </MemoryRouter>
  );
  await waitFor(() => expect(auth.user).not.toBeNull());
  await new Promise<void>((resolve) => setTimeout(resolve, 30));
}

describe("sonde R-4 — le propriétaire du brouillon", () => {
  it("bras 1 (ATTENDU) : un AUTRE membre prend le poste, le compte commun ne change pas — le brouillon de A n'est plus lisible", async () => {
    await monte();
    act(() => draft.ecrire(brouillon));
    expect(draft.lire(SALLE)?.guests).toBe("brouillon-de-A");
    await act(async () => auth.applyUser({ ...PRO_USER }));
    expect(draft.lire(SALLE)).toBeNull();
  });
  it("bras 2 (CONTRÔLE) : un changement de COMPTE efface déjà le brouillon (D345)", async () => {
    await monte();
    act(() => draft.ecrire(brouillon));
    await act(async () => auth.applyUser({ ...PRO_USER, id: "u2" }));
    expect(draft.lire(SALLE)).toBeNull();
  });
});
