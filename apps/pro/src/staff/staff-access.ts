// Rang 64 (D362, L36-4d, R-2, S-306, S-339) — LA TABLE UNIQUE de l'app Pro : « entrée ou action → capacité, mode », lue par `peut()` de `@zwadj/types`.
//
// ⛔ UN SEUL ENDROIT (D128). Les DROITS d'un rôle sont ceux de la table du serveur (`STAFF_CAPABILITIES`) : ce fichier ne dit JAMAIS ce qu'un rôle peut, seulement QUELLE capacité chaque entrée et chaque écriture
// exigent — celle que le serveur déclare sur la route. Changer la décision de la salle pilote = changer UNE ligne de la table du serveur, et l'écran suit.
// ⛔ La garde de SOURCE (`staff-access-source-guard.test.ts`) confronte chaque ligne aux déclarations des contrôleurs et aux chemins des clients d'API : une capacité qui diverge, une écriture sans ligne, la font rougir.
//
// La clé d'une ACTION est la méthode de client qu'elle appelle (« client.methode »). Une ENTRÉE (« nav.… », « menu.… ») nomme la méthode dont la route la justifie.
// Q2 (a) (Ko) : un employé ne voit pas ce qu'il ne peut pas utiliser. « Ma salle » exige d'ÉCRIRE la salle (l'assistant n'a pas de mode lecture) ; « Demandes », « Réservations » et « Calendrier » se lisent.
//
// Module PUR (D187) : ni React, ni réseau.
import { peut, type StaffAct, type StaffCapability, type StaffRole } from "@zwadj/types";

export interface ProAccessRule {
  readonly capability: StaffCapability;
  readonly mode: StaffAct;
  /** Entrées seulement : la méthode de client dont la route justifie la capacité. Une action porte sa méthode dans sa clé. */
  readonly route?: string;
}

const ecrit = (capability: StaffCapability): ProAccessRule => ({ capability, mode: "write" });

const TABLE = {
  // ── les écrans et les liens qui y mènent ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  "nav.dashboard": { capability: "devis", mode: "write", route: "quotes.create" },
  "nav.venues": { capability: "salle", mode: "write", route: "venue.update" },
  "nav.requests": { capability: "demandes", mode: "read", route: "bookings.listForVenue" },
  "nav.calendar": { capability: "agenda", mode: "read", route: "venue.availability" },
  "nav.bookings": { capability: "demandes", mode: "read", route: "bookings.listForVenue" },
  "menu.addVenue": { capability: "salle", mode: "write", route: "venue.create" },
  "menu.settings": { capability: "compte", mode: "write", route: "account.updateProfile" },
  // ── les écritures ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  "clients.lookup": ecrit("clients"),
  "clients.create": ecrit("clients"),
  "clients.completeNames": ecrit("clients"),
  "clients.update": ecrit("clients"),
  "quotes.create": ecrit("devis"),
  "quotes.revise": ecrit("devis"),
  "quotes.deliver": ecrit("devis"),
  "quotes.completeClientName": ecrit("devis"),
  "quotes.promote": ecrit("devis"),
  "quotes.convert": ecrit("devis"),
  "quotes.cancel": ecrit("devis"),
  "bookings.accept": ecrit("demandes"),
  "bookings.decline": ecrit("demandes"),
  "bookings.cancel": ecrit("demandes"),
  "venue.cancelVisitBooking": ecrit("demandes"),
  "staff.createMember": ecrit("personnel"),
  "staff.resetMemberPassword": ecrit("personnel"),
  "staff.disableMember": ecrit("personnel"),
  "venue.createAvailabilityBlock": ecrit("agenda"),
  "venue.deleteAvailabilityBlock": ecrit("agenda"),
  "venue.create": ecrit("salle"),
  "venue.update": ecrit("salle"),
  "venue.softDelete": ecrit("salle"),
  "venue.updateVirtualTour": ecrit("salle"),
  "venue.addPhoto": ecrit("salle"),
  "venue.reorderPhotos": ecrit("salle"),
  "venue.updatePhotoAlt": ecrit("salle"),
  "venue.deletePhoto": ecrit("salle"),
  "venue.createSlotTemplate": ecrit("salle"),
  "venue.updateSlotTemplate": ecrit("salle"),
  "venue.deleteSlotTemplate": ecrit("salle"),
  "venue.createPricingRule": ecrit("prix"),
  "venue.updatePricingRule": ecrit("prix"),
  "venue.deletePricingRule": ecrit("prix"),
  "services.create": ecrit("prestations"),
  "services.update": ecrit("prestations"),
  "services.remove": ecrit("prestations"),
  "account.updateProfile": ecrit("compte"),
  "account.changeEmail": ecrit("compte"),
  "account.changePassword": ecrit("compte"),
  "account.requestDeletion": ecrit("compte"),
  "account.cancelDeletion": ecrit("compte")
} satisfies Record<string, ProAccessRule>;

export type ProAccessId = keyof typeof TABLE;
export type ProEntryId = Extract<ProAccessId, `nav.${string}` | `menu.${string}`>;

export const PRO_ACCESS: Readonly<Record<ProAccessId, ProAccessRule>> = Object.freeze(TABLE);

/**
 * Ce membre peut-il utiliser cette entrée ou cette écriture ? `role === null` : la couche est ÉTEINTE (ou personne n'a encore été identifié, et l'application n'est alors pas montrée) — le compte commun voit
 * tout, comme avant (R-3). ⛔ Fermé par défaut pour un rôle : un identifiant inconnu est refusé.
 */
export function canUse(role: StaffRole | null, id: ProAccessId): boolean {
  if (role === null) return true;
  if (!Object.prototype.hasOwnProperty.call(PRO_ACCESS, id)) return false;
  const regle = PRO_ACCESS[id];
  return peut(role, regle.capability, regle.mode);
}
