// Rang 61 (D359, L36-4a) — LE MONTAGE COMMUN des tests du portillon du personnel : le VRAI `AppProviders` (donc le VRAI fournisseur de la couche, le VRAI observateur de refus de session, le VRAI brouillon), un faux client
// d'authentification, un faux serveur du personnel HONNÊTE (`staff-doubles.ts`) et, au choix, l'application derrière `RequireProSession`. Un test qui monterait un morceau sans les autres ne mesurerait pas le portillon.
import type { ReactNode } from "react";
import { cleanup, render, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { vi } from "vitest";
import type { VenueProClient } from "@zwadj/api-client";
import { AppProviders } from "../App";
import { RequireProSession } from "../auth/require-pro";
import { initI18n } from "../i18n";
import type { AuthClient } from "../lib/auth-client";
import { PRO_USER, makeAuthDouble, makeVenueClientDouble } from "./client-doubles";
import type { StaffServerDouble } from "./staff-doubles";

export interface StaffHarnessOptions {
  staff: StaffServerDouble;
  /** L'utilisateur que le démarrage restaure (le compte commun). `null` : personne. Défaut : le PRO de test. */
  user?: Awaited<ReturnType<AuthClient["bootstrap"]>>;
  /** L'application : ce que la garde protège. Défaut : un élément repérable. */
  app?: ReactNode;
  /** `true` (défaut) : l'application est derrière `RequireProSession`, comme dans les routes réelles. `false` : montée telle quelle sous `AppProviders` (tests du fournisseur seul). */
  gated?: boolean;
  route?: string;
  auth?: Partial<AuthClient>;
  venues?: VenueProClient;
}

export const APP_TESTID = "application-protegee";

export function renderStaffApp(options: StaffHarnessOptions) {
  initI18n();
  const user = options.user === undefined ? PRO_USER : options.user;
  const auth = makeAuthDouble({
    bootstrap: vi.fn().mockResolvedValue(user),
    logout: vi.fn().mockResolvedValue({ status: "ok" }),
    ...options.auth
  });
  const venues = options.venues ?? makeVenueClientDouble(null);
  const app = options.app ?? <p data-testid={APP_TESTID}>Tableau de bord</p>;
  const gated = options.gated ?? true;
  const utils = render(
    <MemoryRouter initialEntries={[options.route ?? "/"]}>
      <AppProviders client={auth} staffClient={options.staff.client} venues={venues}>
        {gated ? (
          <Routes>
            <Route path="*" element={<RequireProSession>{app}</RequireProSession>} />
          </Routes>
        ) : (
          app
        )}
      </AppProviders>
    </MemoryRouter>
  );
  return { ...utils, auth, venues, staff: options.staff };
}

/** Attend que le démarrage soit retombé : K-17 a répondu et la lecture de la liste des salles aussi (sinon des mises à jour tombent APRÈS le test — `act(…)`, D269). */
export async function settled(staff: StaffServerDouble): Promise<void> {
  await waitFor(() => {
    if (staff.count("session") === 0) throw new Error("K-17 n'a pas encore été appelé");
  });
  await new Promise<void>((resolve) => setTimeout(resolve, 30));
}

export { cleanup };
