// La RELECTURE DU COMPTE sur les routes qui exigent ADMIN — rang 72 (D370, e3-c, D-9).
//
// Avant ce lot, le rôle était une claim du jeton d'accès (D4) que `RolesGuard` croyait sans relire la base : un administrateur rétrogradé, suspendu ou
// anonymisé gardait ses droits jusqu'à l'expiration de son jeton (`JWT_ACCESS_TTL`, quinze minutes). Ce module est le VERDICT PUR de la relecture : il reçoit ce
// que la base dit du compte et rend « admis, avec le rôle LU » ou « refusé ». Il ne lit rien, ne connaît ni Nest ni Prisma (D187 : un module sans dépendance se
// rejoue en millisecondes, donc se neutralise à chaque passage).
//
// ⛔ CE QU'IL FAIT, ET QU'UN SPEC MESURE :
//   · on ÉNUMÈRE LE PERMIS, pas l'interdit : seul `status === "ACTIVE"` passe — un statut futur, vide ou en minuscules est refusé ;
//   · le rôle LU doit figurer dans la liste de la route : un rôle inconnu n'y est pas ;
//   · un refus ne dit PAS pourquoi : le même `{ ok: false }` pour un compte absent, rétrogradé, suspendu ou anonymisé (aucune cause ne fuit vers le garde) ;
//   · en cas d'admission, il rend le rôle LU — jamais celui du jeton (un ADMIN rétrogradé PRO sur une route « ADMIN ou PRO » passe COMME PRO).
// ⛔ CE QU'IL NE FAIT PAS : il ne REHAUSSE jamais un droit — le rôle du jeton reste la première porte du garde (un client qui martèle une route ADMIN ne coûte
// aucune lecture) ; il ne met rien en cache (R-2 : « à chaque appel ») ; il ne juge pas une panne de la base (elle remonte, MD-6).
import type { UserRole } from "@zwadj/types";

/** Le nom du fournisseur du port (une chaîne : un test d'intégration le retrouve par son nom). */
export const ADMIN_ACCOUNT_READER = "ADMIN_ACCOUNT_READER";

/** Ce que la base dit d'un compte, rien de plus : deux colonnes. `string` et non l'énumération : un rôle ou un statut hors de ce que le code connaît se REFUSE, il ne fait pas planter le typage. */
export interface AdminAccountRow {
  readonly role: string;
  readonly status: string;
}

/** Le port étroit de la lecture : un compte par identifiant, ou `null` s'il n'existe pas. UNE requête, jamais mémorisée. */
export interface AdminAccountReader {
  read(userId: string): Promise<AdminAccountRow | null>;
}

export type AdminVerdict = { readonly ok: true; readonly role: UserRole } | { readonly ok: false };

/** Une route « exige ADMIN » au sens de la règle quand la liste de ses rôles CONTIENT ADMIN (seule ou avec d'autres, MD-8). */
export function requiresAdmin(requiredRoles: readonly string[]): boolean {
  return requiredRoles.includes("ADMIN");
}

const isRoleOf = (requiredRoles: readonly string[], role: string): role is UserRole => requiredRoles.includes(role);

/** Le verdict : le compte lu en base, jugé contre la liste des rôles de la route. */
export function adminAccessVerdict(requiredRoles: readonly string[], fresh: AdminAccountRow | null): AdminVerdict {
  if (fresh === null) return { ok: false };
  if (fresh.status !== "ACTIVE") return { ok: false };
  if (!isRoleOf(requiredRoles, fresh.role)) return { ok: false };
  return { ok: true, role: fresh.role };
}
