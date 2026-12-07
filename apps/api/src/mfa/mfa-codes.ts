// Rang 74 (D372, MFA-1, MD-5, S-420, Q4 c) — les codes de SECOURS (dix, usage unique) et le code d'INSCRIPTION (usage unique, 30 minutes). Module PUR, `node:crypto` seul.
//  - Tirés symbole par symbole par une source bornée à la taille de l'alphabet (`randomInt` par défaut ; jamais un modulo, jamais `Math.random`) ; la source est un PARAMÈTRE (les tests la fixent).
//  - L'alphabet n'a ni 0/O ni 1/I/L : un code se recopie d'une feuille sans confusion.
//  - La base n'en voit que le HACHÉ : HMAC-SHA-256 par la clé de hachage DÉRIVÉE de `MFA_ENCRYPTION_KEY` (S-419), sur un tableau SÉRIALISÉ qui lie le code à son COMPTE et à sa FINALITÉ — un code de secours
//    n'est jamais un code d'inscription, et un code ne se transplante pas d'un compte à un autre.
import { createHmac, randomInt } from "node:crypto";

export const MFA_CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
export const MFA_BACKUP_CODE_COUNT = 10;

export type MfaCodePurpose = "BACKUP" | "ENROLLMENT";
/** Une source d'aléa : un entier dans [0, max[. */
export type MfaRandom = (max: number) => number;

function tirer(groupes: number, taille: number, random: MfaRandom): string {
  const parties: string[] = [];
  for (let g = 0; g < groupes; g += 1) {
    let partie = "";
    for (let i = 0; i < taille; i += 1) partie += MFA_CODE_ALPHABET[random(MFA_CODE_ALPHABET.length)] ?? "";
    parties.push(partie);
  }
  return parties.join("-");
}

/** Dix codes DISTINCTS de la forme XXXXX-XXXXX ; un tirage qui répète un code en tire un autre. */
export function generateBackupCodes(random: MfaRandom = randomInt): string[] {
  const codes = new Set<string>();
  while (codes.size < MFA_BACKUP_CODE_COUNT) codes.add(tirer(2, 5, random));
  return [...codes];
}

/** Un code d'inscription de la forme XXXX-XXXX-XXXX. */
export function generateEnrollmentCode(random: MfaRandom = randomInt): string {
  return tirer(3, 4, random);
}

/** Ce qu'un humain tape : majuscules, sans espaces ni tirets. */
export function normalizeMfaCode(saisie: string): string {
  return saisie.replace(/[\s-]+/gu, "").toUpperCase();
}

/** Un code TOTP : exactement six chiffres ASCII, espaces tolérés. */
export function looksLikeTotp(saisie: string): boolean {
  return /^[0-9]{6}$/u.test(saisie.replace(/\s+/gu, ""));
}

/** Le haché stocké : 64 caractères hexadécimaux. La saisie est normalisée AVANT le hachage. */
export function hashMfaCode(hashingKey: Buffer, userId: string, purpose: MfaCodePurpose, code: string): string {
  return createHmac("sha256", hashingKey).update(JSON.stringify(["zwadj.admin-mfa.code.v1", purpose, userId, normalizeMfaCode(code)]), "utf8").digest("hex");
}
