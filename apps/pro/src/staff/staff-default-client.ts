// Rang 61 (D359, L36-4a) — LA FABRIQUE PAR DÉFAUT DU CLIENT DU PERSONNEL (S-309).
//
// ⛔ UNE SEULE valeur ici : le VRAI client, bâti sur `authedRequest` (le jeton mémoire, le mutex de rafraîchissement et l'interrupteur de 401 sont ceux de la session). Aucune lecture de l'environnement, aucun mode de
// test : c'est ce que la garde de `staff-default-client.test.ts` lit. La valeur par défaut de TEST — « la couche est éteinte » — est posée par `src/test-setup.ts`, qui REMPLACE ce module pour les tests, et pour
// rien d'autre : trente fichiers de test montent `AppProviders` avec un faux `authedRequest` qui rend `undefined`, et sans elle K-17 y serait « en panne ».
import { createStaffClient, type StaffClient } from "@zwadj/api-client";
import type { AuthClient } from "../lib/auth-client";

export function createDefaultStaffClient(request: AuthClient["authedRequest"]): StaffClient {
  return createStaffClient(request);
}
