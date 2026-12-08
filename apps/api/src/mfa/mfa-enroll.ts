// Rang 77 (D375, MFA-3) — les DÉCISIONS de l'inscription d'un administrateur à la MFA, module PUR (D187 : il se rejoue en millisecondes, donc se neutralise à chaque passage). Aucun Prisma, aucune horloge, aucun
// journal : les ports lisent et écrivent, ce module DÉCIDE.
//  · `start` : le défi se RÉSERVE (une tentative de plus, atomique) AVANT tout ; il doit être de finalité `ENROLL` ; le secret est TIRÉ, SCELLÉ pour le compte du défi (le coffre lie le secret à son compte), et le
//    code d'inscription HACHÉ (lié au compte et à sa finalité) ; le PORT juge — sous le verrou du compte — si le code est vivant, si le compte est encore un ADMIN actif sans facteur, et écrit le secret en attente ;
//  · `confirm` : le défi se réserve, finalité `ENROLL` ; le PORT relit tout sous le verrou du compte et APPELLE le JUGE (`EnrollJudge`) avec le secret en attente ; le juge ouvre le secret, vérifie le premier code,
//    tire les dix codes de secours et rend leurs hachés. Les codes en clair ne sortent que par la réponse (R-4).
//  · tout refus est le MÊME : EXACTEMENT un calcul (réel ou factice) payé par issue (MD-11E).
// ⛔ Le temps est celui de la BASE (MD-5) : le port rend `nowMs`, ce module ne lit aucune horloge. Aucun code, saisi ou attendu, n'est comparé par `===` : le TOTP passe par `verifyTotp` (temps constant).
import { randomBytes, randomInt } from "node:crypto";
import { generateBackupCodes, hashMfaCode, type MfaRandom } from "./mfa-codes";
import type { MfaChallengeReservation } from "./mfa-session";
import { openSecret, sealSecret, type MfaKeys, type SealedSecret } from "./mfa-vault";
import { TOTP_DIGITS, TOTP_PERIOD_SECONDS, base32Encode, verifyTotp } from "./totp";

/** La taille du secret TOTP : 160 bits, la taille de la sortie de HMAC-SHA-1 (RFC 4226, § 4). */
export const MFA_TOTP_SECRET_BYTES = 20;
/** L'émetteur affiché par l'application d'authentification. */
export const OTPAUTH_ISSUER = "Zwadj";

/** Les sources d'aléa de l'inscription : des octets (le secret) et un entier borné (les codes de secours). Un PARAMÈTRE : les tests les fixent. */
export interface MfaEnrollRandom {
  bytes: (n: number) => Buffer;
  int: MfaRandom;
}
const ALEA_REEL: MfaEnrollRandom = { bytes: randomBytes, int: randomInt };

/** Tire un secret de vingt octets. LÈVE si la source n'en rend pas exactement vingt (une source cassée ne doit jamais produire un secret court). */
export function generateTotpSecret(source: (n: number) => Buffer = randomBytes): Buffer {
  const secret = source(MFA_TOTP_SECRET_BYTES);
  if (secret.length !== MFA_TOTP_SECRET_BYTES) throw new Error("mfa-enroll : la source d'aléa n'a pas rendu vingt octets");
  return secret;
}

/** Le secret en Base32 SANS bourrage (vingt octets = 32 caractères), par groupes de quatre séparés par UNE espace : ce qu'un humain recopie. */
export function groupBase32(secret: Buffer): string {
  const compact = base32Encode(secret).replace(/=+$/u, "");
  return (compact.match(/.{1,4}/gu) ?? []).join(" ");
}

/** Le lien `otpauth://` (Key URI Format) : étiquette et émetteur encodés, le secret sans espaces, les paramètres que Zwadj vérifie. */
export function otpauthUri(label: string, secret: Buffer): string {
  const issuer = encodeURIComponent(OTPAUTH_ISSUER);
  const compact = base32Encode(secret).replace(/=+$/u, "");
  return `otpauth://totp/${issuer}:${encodeURIComponent(label)}?secret=${compact}&issuer=${issuer}&algorithm=SHA1&digits=${TOTP_DIGITS}&period=${TOTP_PERIOD_SECONDS}`;
}

/** La claim de la session ouverte à l'inscription : la version du facteur et sa date d'inscription en ms (la même forme que `MfaClaim` du garde, sans l'importer). */
export interface EnrolledClaim {
  v: number;
  at: number;
}

/** Ce que le juge reçoit : le secret en attente, tel que la base le garde, et l'instant de la BASE. */
export interface EnrollPending {
  secretCiphertext: Buffer;
  secretNonce: Buffer;
  keyVersion: number;
  nowMs: number;
}
export type EnrollJudgement = { ok: true; step: number; backupCodeHashes: string[] } | { ok: false };
/** Le juge : appelé PAR L'ADAPTATEUR, sous le verrou du compte, avec le secret en attente. */
export type EnrollJudge = (pending: EnrollPending) => EnrollJudgement;

export interface MfaEnrollStartPorts {
  /** Réserve UNE tentative sur le défi de ce haché, atomiquement, AVANT la vérification ; `null` : inconnu, expiré, consommé ou épuisé. */
  reserveChallenge(tokenHash: string): Promise<MfaChallengeReservation | null>;
  /** Sous le verrou du compte : refuse si le compte n'est plus un ADMIN actif, s'il a un facteur, si le code d'inscription n'est pas vivant ; sinon écrit le secret en attente (lié au défi) et rend le libellé du compte. */
  start(input: { userId: string; challengeId: string; codeHash: string; sealed: SealedSecret }): Promise<{ ok: true; label: string } | { ok: false }>;
  /** Paie un calcul FACTICE : sur tout chemin qui n'a pas payé le calcul réel. */
  payDummyCost(code: string): void;
}
export type MfaEnrollStartOutcome = { ok: true; secret: string; otpauthUrl: string } | { ok: false };

function refus(): { ok: false } {
  return { ok: false };
}

/** `start`. EXACTEMENT un calcul (réel ou factice) par issue ; le même refus pour toutes les causes. */
export async function startMfaEnrollment(
  enforced: boolean,
  ports: MfaEnrollStartPorts,
  keys: MfaKeys,
  tokenHash: string,
  enrollmentCode: string,
  random: MfaEnrollRandom = ALEA_REEL
): Promise<MfaEnrollStartOutcome> {
  if (!enforced) {
    ports.payDummyCost(enrollmentCode);
    return refus();
  }
  const defi = await ports.reserveChallenge(tokenHash);
  if (defi === null || defi.purpose !== "ENROLL") {
    ports.payDummyCost(enrollmentCode);
    return refus();
  }
  const secret = generateTotpSecret(random.bytes);
  const sealed = sealSecret(keys, defi.userId, secret);
  const codeHash = hashMfaCode(keys.hashing, defi.userId, "ENROLLMENT", enrollmentCode);
  const ecrit = await ports.start({ userId: defi.userId, challengeId: defi.id, codeHash, sealed });
  if (!ecrit.ok) return refus();
  return { ok: true, secret: groupBase32(secret), otpauthUrl: otpauthUri(ecrit.label, secret) };
}

export interface MfaEnrollConfirmPorts {
  reserveChallenge(tokenHash: string): Promise<MfaChallengeReservation | null>;
  /**
   * UNE transaction, sous le verrou du compte (rôle et statut RELUS), qui lit l'inscription en attente — liée au défi —, le code d'inscription vivant, APPELLE `judge`, puis écrit : le facteur, la
   * consommation du code et du défi, les dix codes de secours, la ligne de rafraîchissement (avec sa preuve) et la ligne de journal. Un refus n'écrit RIEN.
   */
  confirm(input: { userId: string; challengeId: string; persistent: boolean; session: { refreshTokenHash: string; expiresAt: Date }; judge: EnrollJudge }): Promise<{ ok: true; claim: EnrolledClaim } | { ok: false }>;
  payDummyCost(code: string): void;
}
export type MfaEnrollConfirmOutcome = { ok: true; userId: string; persistent: boolean; claim: EnrolledClaim; backupCodes: string[] } | { ok: false };

const SECRET_FACTICE = Buffer.alloc(MFA_TOTP_SECRET_BYTES, 0);

/** `confirm`. Le juge paie le calcul RÉEL ; si le port refuse avant de l'appeler, un calcul FACTICE est payé : exactement un par issue. */
export async function confirmMfaEnrollment(
  enforced: boolean,
  ports: MfaEnrollConfirmPorts,
  keys: MfaKeys,
  tokenHash: string,
  saisie: string,
  session: { refreshTokenHash: string; expiresAt: Date },
  random: MfaEnrollRandom = ALEA_REEL
): Promise<MfaEnrollConfirmOutcome> {
  if (!enforced) {
    ports.payDummyCost(saisie);
    return refus();
  }
  const defi = await ports.reserveChallenge(tokenHash);
  if (defi === null || defi.purpose !== "ENROLL") {
    ports.payDummyCost(saisie);
    return refus();
  }
  const etat: { juge: boolean; clairs: string[] | null } = { juge: false, clairs: null };
  const judge: EnrollJudge = (pending) => {
    etat.juge = true;
    const secret = openSecret(keys, defi.userId, pending.keyVersion, pending.secretCiphertext, pending.secretNonce);
    // Le calcul TOTP est payé même quand le secret ne s'ouvre pas : le refus ne dit pas pourquoi.
    const verdict = verifyTotp(secret ?? SECRET_FACTICE, saisie.replace(/\s+/gu, ""), pending.nowMs, null);
    if (secret === null || !verdict.ok) return { ok: false };
    const clairs = generateBackupCodes(random.int);
    etat.clairs = clairs;
    return { ok: true, step: verdict.step, backupCodeHashes: clairs.map((c) => hashMfaCode(keys.hashing, defi.userId, "BACKUP", c)) };
  };
  const ecrit = await ports.confirm({ userId: defi.userId, challengeId: defi.id, persistent: defi.persistent, session, judge });
  if (!ecrit.ok) {
    if (!etat.juge) ports.payDummyCost(saisie);
    return refus();
  }
  // Un succès du port sans que le juge ait rendu les codes est une incohérence du port : on lève (500, rien n'est rendu), jamais un succès sans codes de secours.
  if (etat.clairs === null) throw new Error("mfa-enroll : le port a réussi sans que le juge ait accepté le code");
  return { ok: true, userId: defi.userId, persistent: defi.persistent, claim: ecrit.claim, backupCodes: etat.clairs };
}

/** Le PORT de l'adaptateur (`admin-mfa-enrollment.prisma.ts`), tel que le service de la connexion l'emploie. */
export interface AdminMfaEnrollmentStore {
  start: MfaEnrollStartPorts["start"];
  confirm: MfaEnrollConfirmPorts["confirm"];
}
