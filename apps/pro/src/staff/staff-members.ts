// Rang 70 (D368, L36-4e) — LA LOGIQUE PURE DE LA GESTION DES MEMBRES (P9) : lire une réponse du serveur, SÉPARER le membre du secret, dire ce qu'une ligne offre. Module sans React ni réseau (D187) : il se rejoue en
// millisecondes, donc il se neutralise à chaque passage.
//
// ⛔ R-2 — LA RÈGLE DU SECRET : `splitTemporarySecret` est LA fonction qui sépare le membre du mot de passe temporaire (K-20, K-21), et le SEUL endroit du Pro qui lit `.temporaryPassword` (garde de source). Elle
// RECOPIE les six champs du membre, un par un : un secret glissé dans le membre n'en sortirait pas. Les trois séparations du PIN (K-14, K-15, K-18) restent dans leurs écrans (mesuré : aucune fonction commune n'existait).
// ⛔ D120 — une réponse se lit avant d'être crue : un champ de mauvais type ne fait pas tomber React, il S'AFFICHE. Une réponse mal formée rend `null` : l'écran la traite comme une panne.
// ⚠ Aucune règle de DROIT ici : l'état d'un membre est le jugement du serveur (`state`, R-3) ; ce module dit seulement quels gestes l'écran propose.
import { StaffAccountState, StaffRole, type StaffMemberListItemDTO } from "@zwadj/types";

const ROLES: readonly string[] = Object.values(StaffRole);
const ETATS: readonly string[] = Object.values(StaffAccountState);

/** Un membre tel que le serveur le rend : ses six champs, recopiés un par un — ou `null`. */
function readMember(value: unknown): StaffMemberListItemDTO | null {
  const m = value as Partial<Record<keyof StaffMemberListItemDTO, unknown>> | null | undefined;
  if (typeof m !== "object" || m === null) return null;
  const { id, accountName, role, state, lastLoginAt, createdAt } = m;
  if (typeof id !== "string" || typeof accountName !== "string" || typeof createdAt !== "string") return null;
  if (typeof role !== "string" || !ROLES.includes(role)) return null;
  if (typeof state !== "string" || !ETATS.includes(state)) return null;
  if (lastLoginAt !== null && typeof lastLoginAt !== "string") return null;
  return { id, accountName, role: role as StaffRole, state: state as StaffAccountState, lastLoginAt, createdAt };
}

/** K-19 — la liste, ou `null` si la réponse n'a pas la forme attendue (une seule ligne fausse suffit : on n'affiche pas une liste amputée comme la liste). */
export function readMembers(answer: unknown): StaffMemberListItemDTO[] | null {
  const liste = (answer as { members?: unknown } | null | undefined)?.members;
  if (!Array.isArray(liste)) return null;
  const lus = liste.map(readMember);
  return lus.some((m) => m === null) ? null : (lus as StaffMemberListItemDTO[]);
}

/** Le mot de passe temporaire et son échéance : il ne vit que dans l'état local de l'écran qui l'affiche (ME-1). */
export interface IssuedSecret {
  password: string;
  expiresAt: string;
}

/** K-20 et K-21 — LE point de séparation (R-2) : le membre d'un côté, le secret de l'autre ; `null` si la réponse ne porte pas un temporaire lisible. */
export function splitTemporarySecret(answer: unknown): { member: StaffMemberListItemDTO; secret: IssuedSecret } | null {
  const r = answer as { member?: unknown; temporaryPassword?: unknown; temporaryPasswordExpiresAt?: unknown } | null | undefined;
  if (typeof r !== "object" || r === null) return null;
  const member = readMember(r.member);
  const { temporaryPasswordExpiresAt: expiresAt } = r;
  const password = (r as { temporaryPassword?: unknown }).temporaryPassword;
  if (member === null || typeof password !== "string" || password === "" || typeof expiresAt !== "string") return null;
  return { member, secret: { password, expiresAt } };
}

/** Ce qu'une ligne offre (S-305) : MA ligne, le changement de mot de passe ; un autre membre actif, les deux gestes ; un membre désactivé, rien. Sans identifiant de soi, aucun geste. */
export type RowKind = "own" | "manage" | "none";

export function rowKind(member: StaffMemberListItemDTO, ownId: string | null): RowKind {
  if (ownId === null) return "none";
  if (member.id === ownId) return "own";
  return member.state === StaffAccountState.DISABLED ? "none" : "manage";
}

/** La clé de catalogue de chaque état (les quatre de `StaffAccountState`). */
export const MEMBER_STATE_KEYS: Readonly<Record<StaffAccountState, string>> = Object.freeze({
  ACTIVE: "staff.ui.members.stateActive",
  MUST_CHANGE_PASSWORD: "staff.ui.members.stateMustChange",
  TEMPORARY_EXPIRED: "staff.ui.members.stateTemporaryExpired",
  DISABLED: "staff.ui.members.stateDisabled"
});

/** Les rôles disent les mêmes mots que l'écran du PIN. */
export const MEMBER_ROLE_KEYS: Readonly<Record<StaffRole, string>> = Object.freeze({
  MANAGER: "staff.ui.pin.roleManager",
  EMPLOYEE: "staff.ui.pin.roleEmployee"
});
