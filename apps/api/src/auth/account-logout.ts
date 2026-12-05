// Rang 71 (D369, L36-3c, (A), ME-15) — LA DÉCONNEXION DU COMPTE DE LA SALLE, DANS L'ORDRE. Module PUR (aucun Nest, aucun Prisma, aucune horloge) : il se rejoue en millisecondes, donc il se neutralise à chaque passage
// (D187). CHEMIN D'IDENTITÉ : méthode RENFORCÉE, revue humaine requise.
//
// ⛔ CE QUE CE MODULE DÉCIDE (S-394, à ratifier ; modes de défaillance MD-A4 à MD-A6 de `docs/preuves/D369/modes-de-defaillance.md`) :
//   · la session du MEMBRE que ce navigateur présente se ferme D'ABORD, le jeton de rafraîchissement ENSUITE : si une réponse se perdait entre les deux, un navigateur qui garderait une session de membre vivante
//     rouvrirait ME-15 à la reconnexion du compte (lecture adverse, LA-7) ;
//   · chacune est TENTÉE même si l'autre a échoué ;
//   · les cookies de CE navigateur s'effacent TOUJOURS, même après un échec : un navigateur qui a demandé à sortir ne garde aucun jeton utilisable (l'écran ignore déjà la réponse, LA-6) ;
//   · un échec n'est pas caché : la PREMIÈRE erreur est relancée (la déconnexion répond 500) — « la déconnexion du compte doit-elle échouer ? » OUI, elle le dit ; le navigateur sort quand même.
// ⚠ CE QU'IL NE PEUT PAS FAIRE : une réponse PERDUE sur le réseau (les `Set-Cookie` n'arrivent pas) laisse les cookies au navigateur ; si une écriture a aussi échoué, la fenêtre de ME-15 reste ouverte pour ce navigateur
//   jusqu'à l'inactivité du membre (dix minutes). Écrit, pas fermé.

export interface AccountLogoutSteps {
  /** Ferme la session du membre que ce navigateur présente ; `null` quand il n'en présente aucune (rien à fermer, aucune écriture). */
  endStaffSession: (() => Promise<unknown>) | null;
  /** Révoque le jeton de rafraîchissement présenté (D11 : idempotent, ne révoque que CE navigateur). */
  revokeRefresh: () => Promise<unknown>;
  /** Efface les cookies de ce navigateur. Appelé UNE fois, TOUJOURS, après les deux tentatives. */
  clearCookies: () => void;
}

/** La déconnexion du compte : la session du membre, puis le jeton, puis les cookies — et la première erreur relancée APRÈS l'effacement. */
export async function logoutAccount(steps: AccountLogoutSteps): Promise<void> {
  let premiere: { erreur: unknown } | null = null;
  if (steps.endStaffSession !== null) {
    try {
      await steps.endStaffSession();
    } catch (erreur) {
      premiere = { erreur };
    }
  }
  try {
    await steps.revokeRefresh();
  } catch (erreur) {
    premiere ??= { erreur };
  }
  steps.clearCookies();
  if (premiere !== null) throw premiere.erreur;
}
