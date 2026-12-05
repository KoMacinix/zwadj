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
// Le secret rendu par la connexion (le PIN) : aucun état, aucun événement ne le porte (ME-1). `adopt` ne reçoit que le MEMBRE. ⛔ Rang 71 (D369, (D)) : ni le mot de passe temporaire d'un membre — seulement son NOM, le temps
// qu'il est à l'écran de la carte des membres, pour que le portillon sache, quand l'application se COUVRE, qu'il n'a pas été noté (S-402).
import type { StaffKnownMemberDTO, StaffMemberDTO, StaffRole, StaffSessionStateDTO } from "@zwadj/types";

/**
 * S-297 (cadrage D358) — la PÉRIODE de l'interrogation de K-17 : trente secondes, UN seul endroit (le fournisseur la lit ici ; la garde de source de `staff-source-guard.test.ts` interdit de l'écrire ailleurs). ⚠ Ce n'est PAS une durée
 * d'inactivité : le navigateur n'en mesure aucune (le serveur la juge), il DEMANDE l'état — `STAFF_LIMITS` ne lui en donne aucune, et il n'en lit aucune.
 */
export const STAFF_POLL_INTERVAL_MS = 30_000;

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
  /** Rang 64 (D362, S-342) — le RÔLE du dernier membre identifié : ce que l'écran lit pour dire ce qu'il montre. Il ne devient PAS « aucun » pendant un verrou (l'application montée ne change pas sous le voile) ; `null` couche éteinte. */
  lastRole: StaffRole | null;
  /** +1 quand un AUTRE membre prend la place, ou au geste « Verrouiller » : l'application est remontée (la saisie du précédent ne survit pas). */
  epoch: number;
  /** L'application a été montrée pour ce compte (ouverte ou active) : elle reste alors montée sous un verrou. */
  shown: boolean;
  /** Un verrou voulu (« Verrouiller ») : aucune lecture ne rend l'accès sans identification. */
  sticky: boolean;
  /**
   * Rang 71 (D369, (D), S-402) — le NOM du membre dont le mot de passe temporaire est À L'ÉCRAN dans la carte des membres, ou `null`. JAMAIS le secret : il vit dans l'état LOCAL de la carte (ME-1) ; ce nom seul dit
   * qu'un temporaire est affiché.
   */
  temporaryOnScreen: string | null;
  /**
   * Rang 71 (D369, (D), S-402) — un temporaire était à l'écran quand l'application s'est COUVERTE (verrou, inactivité, refus de session, panne de lecture, un autre membre vu ailleurs) : le responsable qui le regardait et
   * le NOM du membre. La carte le DIT à ce responsable quand il revient ; un AUTRE membre qui prend le poste l'efface ; la couche éteinte ou un autre compte repartent de rien.
   */
  unnotedTemporary: { managerId: string; memberName: string } | null;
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
  | { type: "lock" }
  /** Rang 71 (D369, (D)) — la carte des membres montre un mot de passe temporaire : le NOM du membre (jamais le secret) ; `null` à l'acquittement ou au démontage. */
  | { type: "temporary-shown"; memberName: string | null }
  /** Rang 71 (D369, (D)) — la phrase « non noté » a servi : le geste suivant confirmé de la carte l'efface. */
  | { type: "unnoted-dismissed" };

export function initialStaffState(ownerId: string | null = null): StaffLayerState {
  return {
    ownerId,
    phase: ownerId === null ? "idle" : "loading",
    member: null,
    knownMembers: [],
    lastMemberId: null,
    lastRole: null,
    epoch: 0,
    shown: false,
    sticky: false,
    temporaryOnScreen: null,
    unnotedTemporary: null
  };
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

/** Rang 62 (D360) : « pin » — des membres reconnus sur ce poste — rend le CHOIX DU MEMBRE et son PIN ; « password » (aucun membre reconnu) rend le formulaire du mot de passe. */
export function entryKindOf(state: StaffLayerState): "password" | "pin" {
  return state.knownMembers.length === 0 ? "password" : "pin";
}

/** S-297, S-323 — l'interrogation de K-17 ne tourne QUE tant qu'un membre est identifié (actif, ou changement obligatoire). Couche éteinte, sans compte, au chargement, en panne, à l'entrée : aucune minuterie, aucun appel de plus (R-1, ME-7). */
export function shouldPollStaff(state: StaffLayerState): boolean {
  return state.phase === "active" || state.phase === "must-change";
}

/** Verrouillé : l'application a été montrée et l'on est revenu à l'entrée (S-298). Une entrée à froid n'est pas un verrou. */
export function isLockedState(state: StaffLayerState): boolean {
  return state.phase === "entry" && state.shown;
}

/** Le propriétaire du brouillon : (compte, dernier membre actif, époque). Le 401 et l'inactivité ne le changent PAS ; un autre membre et « Verrouiller » le changent. */
export function draftOwnerOf(state: StaffLayerState): string {
  return `${state.ownerId ?? ""}|${state.lastMemberId ?? ""}|${state.epoch}`;
}

function adoptMember(state: StaffLayerState, member: StaffMemberDTO): StaffLayerState {
  const changed = state.lastMemberId !== null && state.lastMemberId !== member.id;
  const phase: StaffPhase = member.mustChangePassword ? "must-change" : "active";
  return { ...state, phase, member, lastMemberId: member.id, lastRole: member.role, epoch: changed ? state.epoch + 1 : state.epoch, shown: state.shown || phase === "active", sticky: false };
}

function sameMember(a: StaffMemberDTO | null, b: StaffMemberDTO | null): boolean {
  if (a === b) return true;
  return a !== null && b !== null && a.id === b.id && a.accountName === b.accountName && a.role === b.role && a.mustChangePassword === b.mustChangePassword;
}

function sameKnownMembers(a: StaffKnownMemberDTO[], b: StaffKnownMemberDTO[]): boolean {
  return a.length === b.length && a.every((m, i) => m.id === b[i]?.id && m.accountName === b[i]?.accountName && m.role === b[i]?.role);
}

function sameUnnoted(a: StaffLayerState["unnotedTemporary"], b: StaffLayerState["unnotedTemporary"]): boolean {
  if (a === b) return true;
  return a !== null && b !== null && a.managerId === b.managerId && a.memberName === b.memberName;
}

/** Deux états qui disent la MÊME chose : l'interrogation toutes les 30 s ne doit pas re-rendre la coquille quand rien n'a changé (LB-15). */
function sameState(a: StaffLayerState, b: StaffLayerState): boolean {
  return (
    a.ownerId === b.ownerId &&
    a.phase === b.phase &&
    sameMember(a.member, b.member) &&
    sameKnownMembers(a.knownMembers, b.knownMembers) &&
    a.lastMemberId === b.lastMemberId &&
    a.lastRole === b.lastRole &&
    a.epoch === b.epoch &&
    a.shown === b.shown &&
    a.sticky === b.sticky &&
    a.temporaryOnScreen === b.temporaryOnScreen &&
    sameUnnoted(a.unnotedTemporary, b.unnotedTemporary)
  );
}

/** Une LECTURE qui n'apporte rien rend le MÊME état (rang 62, LB-15) : React ne re-rend rien. Toute autre transition est celle de `reduceStaffLayer`, inchangée. */
export function staffLayerReducer(state: StaffLayerState, event: StaffLayerEvent): StaffLayerState {
  const next = suivreLeTemporaire(reduceStaffLayer(state, event));
  return event.type === "read" && sameState(state, next) ? state : next;
}

/**
 * ⛔ Rang 71 (D369, (D), S-402) — LE TEMPORAIRE NON NOTÉ, une règle pour toutes les transitions (appliquée APRÈS chacune) :
 *   · l'application se COUVRE (toute phase autre qu'« active ») pendant qu'un temporaire est à l'écran : il n'a pas été noté — la marque garde le responsable et le NOM du membre ; le secret, lui, quitte la page avec
 *     la carte (elle ne le rend que couche active, et l'efface au verrou) ;
 *   · un AUTRE membre est identifié : la marque est effacée (elle appartient au responsable qui regardait le temporaire) ;
 *   · la couche éteinte : rien ne reste.
 * Rend le MÊME objet quand rien ne change (LB-15).
 */
function suivreLeTemporaire(state: StaffLayerState): StaffLayerState {
  if (state.phase === "off" && (state.temporaryOnScreen !== null || state.unnotedTemporary !== null)) return { ...state, temporaryOnScreen: null, unnotedTemporary: null };
  if (state.temporaryOnScreen !== null && state.phase !== "active" && state.lastMemberId !== null) {
    return { ...state, temporaryOnScreen: null, unnotedTemporary: { managerId: state.lastMemberId, memberName: state.temporaryOnScreen } };
  }
  if (state.unnotedTemporary !== null && state.member !== null && state.member.id !== state.unnotedTemporary.managerId) return { ...state, unnotedTemporary: null };
  return state;
}

function reduceStaffLayer(state: StaffLayerState, event: StaffLayerEvent): StaffLayerState {
  switch (event.type) {
    case "temporary-shown":
      return state.temporaryOnScreen === event.memberName ? state : { ...state, temporaryOnScreen: event.memberName };
    case "unnoted-dismissed":
      return state.unnotedTemporary === null ? state : { ...state, unnotedTemporary: null };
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
      if (!dto.enabled) return { ...state, phase: "off", member: null, knownMembers: [], lastMemberId: null, lastRole: null, shown: true, sticky: false };
      if (dto.member === null) return { ...state, phase: "entry", member: null, knownMembers: dto.knownMembers };
      // Un membre est rendu. Un secret à l'écran, ou un verrou voulu, interdit de s'en servir pour ouvrir quoi que ce soit.
      if (event.hold) return { ...state, knownMembers: dto.knownMembers };
      if (state.sticky) return { ...state, phase: "entry", member: null, knownMembers: dto.knownMembers };
      // Une autre fenêtre a identifié QUELQU'UN D'AUTRE sur ce poste (ME-4) : l'écran ne l'adopte pas, il faut s'identifier — ET le brouillon du premier est EFFACÉ (l'époque avance : le propriétaire change), parce que le serveur
      // attribuait déjà à l'autre ce que cet onglet faisait (LB-14, rang 62). La fenêtre entre le retour de focus et la réponse reste ouverte : elle est écrite au cadrage, pas fermée.
      if (state.shown && state.lastMemberId !== null && dto.member.id !== state.lastMemberId) return { ...state, phase: "entry", member: null, knownMembers: dto.knownMembers, sticky: true, epoch: state.epoch + 1 };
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
