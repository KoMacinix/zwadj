// Rang 47 (D345) — le fournisseur du brouillon du parcours « Nouvelle réservation ».
//
// ── Pourquoi un fournisseur au-dessus des routes ─────────────────────────────
// Le parcours (`WalkinJourney`) garde ses réponses dans des `useState` locaux : changer d'onglet (« Demandes », « Calendrier »…) le DÉMONTE, et au retour le pro
// retrouvait la première question, vide. Le brouillon vit donc ICI, dans un composant monté AU-DESSUS des routes (`AppProviders`), à côté de `ProVenuesProvider`.
//
// ⛔ EN MÉMOIRE SEULEMENT (R-1). Ni `localStorage`, ni `sessionStorage`, ni `IndexedDB`, ni cookie : le brouillon porte le numéro, l'e-mail et le nom d'un client, et
// le poste du comptoir est partagé. Il survit au changement d'onglet, il ne survit NI au rechargement NI à la fermeture (R-2) — c'est le comportement attendu, et
// aucun texte ne l'annonce à l'écran. Une garde de SOURCE (`walkin-draft.test.tsx`) lit ce fichier et le module pur.
//
// ── Ce qui l'efface (R-4, R-5) ───────────────────────────────────────────────
//   · la déconnexion et le changement de compte : l'effacement suit l'identifiant du compte (`user.id`, jamais l'objet `user` : `reloadUser` et `applyUser` remplacent
//     l'objet sans changer le compte, et ne doivent rien effacer) ;
//   · le brouillon d'une AUTRE salle : `lire` l'efface au lieu de le montrer ;
//   · la fin du parcours : le parcours appelle `effacer` ; « Recommencer » remet les réponses à zéro, et le parcours en rend l'état vide au fournisseur à son rendu suivant.
//
// ⚠ L'écriture ne fait RIEN rendre : le brouillon est dans une référence, pas dans un état React. Le parcours écrit à chaque rendu ; un état ferait re-rendre tout
// l'arbre abonné à chaque frappe.
import { createContext, useContext, useMemo, useState } from "react";
import { useStaffLayer } from "../staff/staff-layer-context";
import type { WalkinDraft } from "./walkin-draft";

export interface WalkinDraftStore {
  /** Le brouillon de CETTE salle pour CE propriétaire, ou `null`. Un brouillon d'une autre salle est EFFACÉ, pas rendu. */
  lire: (venueId: string) => WalkinDraft | null;
  /** Garde le brouillon (le dernier écrit remplace le précédent). */
  ecrire: (brouillon: WalkinDraft) => void;
  effacer: () => void;
}

const WalkinDraftContext = createContext<WalkinDraftStore | null>(null);

/**
 * ⛔ Rang 61 (D359, R-4, S-299, S-313) — LE BROUILLON PORTE SON PROPRIÉTAIRE : (compte, dernier membre actif, époque), `draftOwner` du portillon du personnel. Avant ce lot la clé était le COMPTE seul : sur un poste
 * partagé, le membre B qui prenait la place de A trouvait le brouillon de A — un client que B n'a jamais vu.
 * UNE boîte par propriétaire : quand le propriétaire change, une boîte NEUVE remplace l'ancienne DANS LE RENDU, donc le parcours remonté pour le nouveau membre lit une boîte vide dès son PREMIER rendu — un effacement
 * fait dans un `useEffect` arriverait APRÈS ce premier rendu, et le parcours aurait déjà lu le brouillon du précédent (c'est ce que `staff-draft-owner.test.tsx` mesure). L'ancienne boîte est perdue : rien ne la retient.
 * Le 401 de session et, au lot b, l'inactivité NE changent PAS le propriétaire (le même membre retrouve son brouillon, DR5) ; « Verrouiller », « Quitter ce poste », un autre membre et un autre compte le changent.
 * ⚠ Le brouillon est dans une boîte MUTABLE, pas dans un état React : l'écriture ne fait RIEN rendre (un état ferait re-rendre tout l'arbre abonné à chaque frappe).
 */
class BoiteBrouillon {
  garde: WalkinDraft | null = null;
  constructor(readonly proprietaire: string) {}
}

export function WalkinDraftProvider({ children }: { children: React.ReactNode }) {
  const { draftOwner } = useStaffLayer();
  const [boite, setBoite] = useState(() => new BoiteBrouillon(draftOwner));
  // Le propriétaire a changé : une boîte neuve, DANS ce rendu (« stocker des informations des rendus précédents ») — jamais dans un effet.
  let courante = boite;
  if (boite.proprietaire !== draftOwner) {
    courante = new BoiteBrouillon(draftOwner);
    setBoite(courante);
  }

  const store = useMemo<WalkinDraftStore>(
    () => ({
      lire: (venueId) => {
        const garde = courante.garde;
        if (garde === null) return null;
        // R-5 : le brouillon d'une AUTRE salle n'est pas montré — il est effacé.
        if (garde.venueId !== venueId) {
          courante.garde = null;
          return null;
        }
        return garde;
      },
      ecrire: (brouillon) => {
        courante.garde = brouillon;
      },
      effacer: () => {
        courante.garde = null;
      }
    }),
    [courante]
  );

  return <WalkinDraftContext.Provider value={store}>{children}</WalkinDraftContext.Provider>;
}

export function useWalkinDraft(): WalkinDraftStore {
  const ctx = useContext(WalkinDraftContext);
  if (ctx === null) throw new Error("useWalkinDraft doit être utilisé sous <WalkinDraftProvider>.");
  return ctx;
}
