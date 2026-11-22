// Rang 61 (D359, L36-4a) — L'INTERRUPTEUR UNIQUE DU 401 `STAFF_SESSION_REQUIRED` (S-296, D128 : UN endroit).
//
// Un enveloppeur de `authedRequest` — celui sur lequel TOUS les clients du domaine se bâtissent (`VenueProvider`, `AdminClientProvider`, le client du personnel…) — qui SIGNALE le refus de session du personnel puis
// RELANCE l'erreur, la même. Aucun écran n'a à le savoir : c'est ce qui empêche « le refus lu comme une panne » d'être corrigé écran par écran (ME-6).
// ⛔ Il ne REJOUE RIEN : aucune clé d'idempotence n'existe dans le dépôt, rejouer un POST doublerait une réservation (AGENTS.md). Après un verrouillage au milieu d'un enregistrement, la personne REFAIT le geste.
// ⚠ Il transmet `...args` tel quel : un appel à un seul argument reste un appel à un seul argument (des tests existants l'assertent : `toHaveBeenCalledWith("/auth/me")`).
// ⚠ Il lit `authedRequest` à l'APPEL, pas à la construction : un double de test réassigné après coup est vu.
import { StaffErrorCode } from "@zwadj/types";
import type { AuthClient } from "../lib/auth-client";

/** Un refus de session du personnel : le 401 portant `STAFF_SESSION_REQUIRED`, et RIEN d'autre (ni le 401 `UNAUTHENTICATED` du compte commun, que le client rejoue lui-même, ni un autre code du personnel). */
export function isStaffSessionRefusal(error: unknown): boolean {
  const e = error as { name?: unknown; status?: unknown; code?: unknown } | null;
  return typeof e === "object" && e !== null && e.name === "ApiError" && e.status === 401 && e.code === StaffErrorCode.STAFF_SESSION_REQUIRED;
}

export function observeStaffRefusals(api: AuthClient, onRefusal: () => void): AuthClient {
  return {
    ...api,
    authedRequest: async <T,>(...args: Parameters<AuthClient["authedRequest"]>): Promise<T> => {
      try {
        return await api.authedRequest<T>(...args);
      } catch (error) {
        if (isStaffSessionRefusal(error)) onRefusal();
        throw error;
      }
    }
  };
}
