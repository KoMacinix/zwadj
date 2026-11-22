// Rang 61 (D359, L36-4a) — LA LOGIQUE PURE DU PORTILLON DU PERSONNEL : les états de la couche, les transitions, la numérotation des opérations (ME-12), le propriétaire du brouillon (R-4, S-313).
//
// ⛔ D187 : une garde du chemin d'identité vit dans un module SANS DÉPENDANCE (ni React, ni réseau, ni navigateur) — il se rejoue en millisecondes, donc il se NEUTRALISE à chaque passage. Le fournisseur
// (`staff-layer-context.tsx`) ne fait que lire K-17, appeler le serveur et envoyer des ÉVÉNEMENTS à `staffLayerReducer` ; il ne décide rien.
//
// ── Les états (cadrage D358, § 3) ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
//   idle        aucun compte PRO connecté : le portillon ne lit rien (famille D115) ;
//   loading     K-17 en cours : AUCUN enfant (ME-16) ;
//   off         la couche est éteinte : l'application d'hier, exactement (ME-7) ;
//   unknown     K-17 est en panne : JAMAIS « éteint » (S-295, R-5), la garde reste fermée ;
//   entry       la couche est allumée et personne n'est identifié : l'écran du mot de passe (« password », aucun poste reconnu) ou, au lot b, le choix du membre (« pin », des membres reconnus) ;
//   must-change un membre est identifié mais son mot de passe est à changer : rien d'autre n'est accessible ;
//   active      un membre, rien à changer : l'application.
// « Verrouillé » n'est PAS un état de plus : c'est `entry` après avoir été `active` (`shown`) — l'application reste alors MONTÉE, masquée et inerte (S-311).
//
// ── Ce qui n'est PAS ici ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// Le secret rendu par la connexion (le PIN) : aucun état, aucun événement ne le porte (ME-1). `adopt` ne reçoit que le MEMBRE.
import type { StaffKnownMemberDTO, StaffMemberDTO, StaffSessionStateDTO } from "@zwadj/types";

export type StaffPhase = "idle" | "loading" | "off" | "unknown" | "entry" | "must-change" | "active";

export interface StaffLayerState {
  /** Le compte commun auquel cet état appartient : l'état d'un compte n'est jamais rendu à un autre (MD-ADM-10). */
  ownerId: string | null;
  phase: StaffPhase;
  /** Le membre identifié, ou `null`. */
  member: StaffMemberDTO | null;
  /** Les membres reconnus sur ce poste (K-17) — le lot b en fera le choix du membre. */
  knownMembers: StaffKnownMemberDTO[];
  /** Le dernier membre vu actif : la clé du brouillon (S-299, S-313). Il ne devient PAS « aucun » pendant un verrou, sans quoi une pause effacerait tout. */
  lastMemberId: string | null;
  /** +1 quand un AUTRE membre prend la place, ou au geste « Verrouiller » : l'application est remontée (la saisie du précédent ne survit pas). */
  epoch: number;
  /** L'application a été montrée pour ce compte (ouverte ou active) : elle reste alors montée sous un verrou. */
  shown: boolean;
  /** Un verrou voulu (« Verrouiller ») : aucune lecture ne rend l'accès sans identification. */
  sticky: boolean;
}

export type StaffLayerEvent =
  | { type: "owner"; ownerId: string | null }
  /** La réponse de K-17. `hold` : un secret est à l'écran — la lecture ne change pas la phase (LA-19). */
  | { type: "read"; dto: StaffSessionStateDTO; hold?: boolean }
  | { type: "read-failed" }
  | { type: "retry" }
  /** La connexion est aboutie ET son écran du secret acquitté : le membre est adopté. */
  | { type: "adopt"; member: StaffMemberDTO }
  /** Un appel protégé a rendu 401 `STAFF_SESSION_REQUIRED` (S-296). */
  | { type: "refused" }
  /** Le geste voulu « Verrouiller » (P8). */
  | { type: "lock" };

export function initialStaffState(ownerId: string | null = null): StaffLayerState {
  return { ownerId, phase: ownerId === null ? "idle" : "loading", member: null, knownMembers: [], lastMemberId: null, epoch: 0, shown: false, sticky: false };
}

/** La garde est OUVERTE : l'application se montre (couche éteinte, ou un membre actif). Aucune autre phase ne l'ouvre — surtout pas « inconnu ». */
export function isGateOpen(state: StaffLayerState): boolean {
  return state.phase === "off" || state.phase === "active";
}

/** L'application reste dans l'arbre : ouverte, ou — après avoir été montrée — sous une entrée, un changement obligatoire ou une panne (S-311). */
export function keepsChildrenMounted(state: StaffLayerState): boolean {
  if (isGateOpen(state)) return true;
  return state.shown && (state.phase === "entry" || state.phase === "must-change" || state.phase === "unknown");
}

/** Lot a (S-310) : « pin » rend le même écran que « password » ; le lot b y branche le choix du membre. */
export function entryKindOf(state: StaffLayerState): "password" | "pin" {
  return state.knownMembers.length === 0 ? "password" : "pin";
}

/** Le propriétaire du brouillon : (compte, dernier membre actif, époque). Le 401 et l'inactivité ne le changent PAS ; un autre membre et « Verrouiller » le changent. */
export function draftOwnerOf(state: StaffLayerState): string {
  return `${state.ownerId ?? ""}|${state.lastMemberId ?? ""}|${state.epoch}`;
}

function adoptMember(state: StaffLayerState, member: StaffMemberDTO): StaffLayerState {
  const changed = state.lastMemberId !== null && state.lastMemberId !== member.id;
  const phase: StaffPhase = member.mustChangePassword ? "must-change" : "active";
  return { ...state, phase, member, lastMemberId: member.id, epoch: changed ? state.epoch + 1 : state.epoch, shown: state.shown || phase === "active", sticky: false };
}

export function staffLayerReducer(state: StaffLayerState, event: StaffLayerEvent): StaffLayerState {
  switch (event.type) {
    case "owner":
      return event.ownerId === state.ownerId ? state : initialStaffState(event.ownerId);
    case "retry":
      return state.phase === "unknown" ? { ...state, phase: "loading" } : state;
    case "read-failed":
      // Une panne ne rend JAMAIS « éteint » et ne laisse JAMAIS la garde ouverte (S-295, R-5).
      return state.phase === "idle" ? state : { ...state, phase: "unknown", member: null };
    case "refused":
      // Un refus de session met dehors sans rien afficher : ni message, ni « panne » (ME-6). Chargement, panne et entrée n'ont rien à fermer.
      return state.phase === "off" || state.phase === "active" || state.phase === "must-change" ? { ...state, phase: "entry", member: null, sticky: false } : state;
    case "lock":
      return state.phase === "active" || state.phase === "must-change" ? { ...state, phase: "entry", member: null, sticky: true, epoch: state.epoch + 1 } : state;
    case "adopt":
      return state.phase === "idle" ? state : adoptMember(state, event.member);
    case "read": {
      if (state.phase === "idle") return state;
      const { dto } = event;
      if (!dto.enabled) return { ...state, phase: "off", member: null, knownMembers: [], lastMemberId: null, shown: true, sticky: false };
      if (dto.member === null) return { ...state, phase: "entry", member: null, knownMembers: dto.knownMembers };
      // Un membre est rendu. Un secret à l'écran, ou un verrou voulu, interdit de s'en servir pour ouvrir quoi que ce soit.
      if (event.hold) return { ...state, knownMembers: dto.knownMembers };
      if (state.sticky) return { ...state, phase: "entry", member: null, knownMembers: dto.knownMembers };
      // Une autre fenêtre a identifié QUELQU'UN D'AUTRE sur ce poste (ME-4) : l'écran ne l'adopte pas, il faut s'identifier.
      if (state.shown && state.lastMemberId !== null && dto.member.id !== state.lastMemberId) return { ...state, phase: "entry", member: null, knownMembers: dto.knownMembers, sticky: true };
      return adoptMember({ ...state, knownMembers: dto.knownMembers }, dto.member);
    }
  }
}

/**
 * L'HORLOGE DES OPÉRATIONS (ME-12). Chaque opération (une lecture de K-17, une adoption, un refus, un changement de compte) prend un numéro à son DÉPART ; une réponse n'est appliquée que si aucune opération plus
 * récente n'a démarré depuis. Sans elle, la réponse lente d'une première lecture écraserait le membre que la connexion vient d'adopter.
 */
export function createOperationClock(): { begin(): number; isCurrent(ticket: number): boolean } {
  let courant = 0;
  return {
    begin: () => (courant += 1),
    isCurrent: (ticket) => ticket === courant
  };
}
