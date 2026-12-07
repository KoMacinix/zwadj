// Rang 74 (D372, MFA-1, S-414, R-3) — le TOTP de la MFA ADMIN, sur `node:crypto` seul : HOTP (RFC 4226, HMAC-SHA-1), TOTP (RFC 6238, pas de 30 s, six chiffres), Base32 (RFC 4648). Module PUR : il ne lit
// AUCUNE horloge — l'instant est passé en paramètre, et l'adaptateur passe celui de la BASE (MD-5). Aucune dépendance tierce (S-414 : la logique tient en quelques dizaines de lignes, mesurée par les vecteurs des RFC).
//
// ⛔ La comparaison est à TEMPS CONSTANT et ne sort jamais en avance (LA-5) : `verifyTotp` calcule les TROIS codes de la fenêtre (pas − 1, pas, pas + 1) et appelle `timingSafeEqual` sur chacun, que le code reçu soit bon,
// mauvais ou mal formé — le temps de réponse ne dit ni lequel des trois a correspondu, ni si la saisie était bien formée.
// ⛔ Le rejeu (MD-1) : un pas déjà utilisé, ou plus ancien, est REFUSÉ ; l'adaptateur écrit le pas accepté par check-and-set (`last_used_step < pas`), seule garantie sous concurrence.
import { createHmac, timingSafeEqual } from "node:crypto";

export const TOTP_DIGITS = 6;
export const TOTP_PERIOD_SECONDS = 30;
/** La fenêtre : un pas de part et d'autre du pas courant (MD-2, S-414). */
export const TOTP_WINDOW_STEPS = 1;

const BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

/** Base32 de la RFC 4648, avec bourrage `=` jusqu'à un multiple de huit caractères. */
export function base32Encode(data: Buffer): string {
  let sortie = "";
  let tampon = 0;
  let bits = 0;
  for (const octet of data) {
    tampon = (tampon << 8) | octet;
    bits += 8;
    while (bits >= 5) {
      sortie += BASE32[(tampon >>> (bits - 5)) & 31];
      bits -= 5;
    }
    tampon &= (1 << bits) - 1;
  }
  if (bits > 0) sortie += BASE32[(tampon << (5 - bits)) & 31];
  while (sortie.length % 8 !== 0) sortie += "=";
  return sortie;
}

/** Décode ce qu'un humain tape : minuscules, espaces et bourrage tolérés ; tout autre caractère est REFUSÉ (jamais ignoré). */
export function base32Decode(texte: string): Buffer {
  const propre = texte.replace(/\s+/gu, "").replace(/=+$/u, "").toUpperCase();
  const octets: number[] = [];
  let tampon = 0;
  let bits = 0;
  for (const c of propre) {
    const v = BASE32.indexOf(c);
    if (v < 0) throw new Error("base32 : caractère hors de l'alphabet");
    tampon = (tampon << 5) | v;
    bits += 5;
    if (bits >= 8) {
      octets.push((tampon >>> (bits - 8)) & 255);
      bits -= 8;
    }
    tampon &= (1 << bits) - 1;
  }
  return Buffer.from(octets);
}

/** Le pas TOTP d'un instant en millisecondes (RFC 6238 : T0 = 0). */
export function totpStep(instantMs: number): number {
  return Math.floor(instantMs / (TOTP_PERIOD_SECONDS * 1000));
}

/** HOTP (RFC 4226) : HMAC-SHA-1 du compteur sur huit octets, troncature dynamique, `digits` chiffres. */
export function hotp(secret: Buffer, counter: number, digits: number): string {
  const message = Buffer.alloc(8);
  message.writeBigUInt64BE(BigInt(counter));
  const mac = createHmac("sha1", secret).update(message).digest();
  const decalage = (mac[mac.length - 1] ?? 0) & 0x0f;
  const binaire = (((mac[decalage] ?? 0) & 0x7f) << 24) | ((mac[decalage + 1] ?? 0) << 16) | ((mac[decalage + 2] ?? 0) << 8) | (mac[decalage + 3] ?? 0);
  return (binaire % 10 ** digits).toString().padStart(digits, "0");
}

/** Le code TOTP de Zwadj (six chiffres) d'un PAS donné. */
export function totpAt(secret: Buffer, step: number): string {
  return hotp(secret, step, TOTP_DIGITS);
}

export type TotpVerdict = { ok: true; step: number } | { ok: false; reason: "MISMATCH" | "REPLAY" | "FORMAT" };

const FORMAT = /^[0-9]{6}$/u;

/**
 * Vérifie un code à l'instant `nowMs` (celui de la BASE), contre le dernier pas utilisé. TROIS `timingSafeEqual` à chaque appel, aucune sortie anticipée.
 * Un code bien formé qui correspond à un pas ≤ `lastUsedStep` est REPLAY ; aucun pas ne correspond : MISMATCH ; mal formé : FORMAT (après les trois comparaisons).
 */
export function verifyTotp(secret: Buffer, code: string, nowMs: number, lastUsedStep: number | null): TotpVerdict {
  const bienForme = FORMAT.test(code);
  const recu = Buffer.from(bienForme ? code : "0".repeat(TOTP_DIGITS), "ascii");
  const courant = totpStep(nowMs);
  let trouve: number | null = null;
  for (let d = -TOTP_WINDOW_STEPS; d <= TOTP_WINDOW_STEPS; d += 1) {
    const attendu = Buffer.from(totpAt(secret, courant + d), "ascii");
    const egal = timingSafeEqual(attendu, recu);
    if (egal && trouve === null) trouve = courant + d;
  }
  if (!bienForme) return { ok: false, reason: "FORMAT" };
  if (trouve === null) return { ok: false, reason: "MISMATCH" };
  if (lastUsedStep !== null && trouve <= lastUsedStep) return { ok: false, reason: "REPLAY" };
  return { ok: true, step: trouve };
}
