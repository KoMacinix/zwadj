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

/** Ce que la base dit d'un compte, rien de plus. `string` et non l'énumération : un rôle ou un statut hors de ce que le code connaît se REFUSE, il ne fait pas planter le typage.
 *  Rang 76 (D374, MFA-2) — + le facteur du compte, lu dans la MÊME requête (une jointure, R-4) : sa version et sa date d'inscription en millisecondes. ABSENTS ou `null` : aucun facteur
 *  — et drapeau levé, un ADMIN sans facteur est REFUSÉ (l'absence ne vaut jamais « vérifié »). */
export interface AdminAccountRow {
  readonly role: string;
  readonly status: string;
  readonly mfaVersion?: number | null;
  readonly mfaEnrolledAtMs?: number | null;
}

/**
 * Rang 76 (D374, MFA-2, S-450, LA-1 b) — la CLAIM de la preuve du second facteur, portée par le jeton d'accès d'un administrateur vérifié : la version du facteur qui a
 * vérifié le code (`v`) ET sa date d'inscription en millisecondes depuis l'époque (`at`). La date est ce qui distingue un facteur RÉINSCRIT avec la même version
 * (`admin:mfa-reset` supprime le facteur : la version renaît à 1, LA-1). Absente : aucune preuve.
 */
export interface MfaClaim {
  readonly v: number;
  readonly at: number;
}

/** Ce que le garde sait de la MFA à l'appel : le drapeau (un seul fournisseur, LA-10) et la claim du jeton. */
export interface AdminMfaCheck {
  readonly enforced: boolean;
  readonly claim: MfaClaim | undefined;
}

/** Le drapeau FERMÉ : le verdict de D370, inchangé. Le garde passe TOUJOURS son état réel (garde de source) ; ce défaut ne sert qu'aux appels d'avant MFA-2. */
const MFA_FERMEE: AdminMfaCheck = { enforced: false, claim: undefined };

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

/** Le verdict : le compte lu en base, jugé contre la liste des rôles de la route — et, drapeau levé, la claim du jeton contre le facteur LU (MD-13, MD-I). */
export function adminAccessVerdict(requiredRoles: readonly string[], fresh: AdminAccountRow | null, mfa: AdminMfaCheck = MFA_FERMEE): AdminVerdict {
  if (fresh === null) return { ok: false };
  if (fresh.status !== "ACTIVE") return { ok: false };
  if (!isRoleOf(requiredRoles, fresh.role)) return { ok: false };
  // ⛔ Drapeau levé, un ADMIN LU doit porter la claim du facteur ACTUEL : même version ET même date d'inscription. Un PRO lu sur une route « ADMIN ou PRO » n'en a pas besoin (S-454).
  if (mfa.enforced && fresh.role === "ADMIN" && !claimDuFacteur(mfa.claim, fresh)) return { ok: false };
  return { ok: true, role: fresh.role };
}

/** La claim correspond-elle au facteur lu ? Un facteur absent ne correspond à RIEN. */
function claimDuFacteur(claim: MfaClaim | undefined, fresh: AdminAccountRow): boolean {
  if (claim === undefined) return false;
  if (fresh.mfaVersion === undefined || fresh.mfaVersion === null) return false;
  if (fresh.mfaEnrolledAtMs === undefined || fresh.mfaEnrolledAtMs === null) return false;
  return claim.v === fresh.mfaVersion && claim.at === fresh.mfaEnrolledAtMs;
}
