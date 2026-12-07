// Rang 74 (D372, MFA-1, MD-4, MD-4b, MD-19, S-419, LA-4) — le COFFRE du secret TOTP. Module PUR, `node:crypto` seul.
//  - La clé maîtresse `MFA_ENCRYPTION_KEY` est le base64 CANONIQUE de 32 octets exactement (LA-4) : relu, il redonne la même chaîne ; tout autre texte est refusé SANS jamais être répété dans le message.
//  - Deux clés en sont DÉRIVÉES par HKDF-SHA-256 (S-419) : l'une chiffre (AES-256-GCM), l'autre hache les codes (`mfa-codes.ts`) — une fuite de l'une ne donne pas l'autre, et elles ne se confondent jamais.
//  - Le chiffrement lie le secret à son COMPTE et à la VERSION de la clé par la donnée authentifiée (patron de D357 : un secret ne se transplante pas d'un compte à un autre).
//  - Ouvrir un secret qui ne s'ouvre pas (mauvaise clé, compte, version, chiffré altéré, nonce faux) rend `null`, jamais une exception (MD-19).
import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "node:crypto";

/** La version de la clé maîtresse ; elle entre dans la donnée authentifiée de chaque secret scellé. Une rotation future l'incrémentera. */
export const MFA_KEY_VERSION = 1;
export const MFA_NONCE_BYTES = 12;
export const MFA_TAG_BYTES = 16;
const MASTER_KEY_BYTES = 32;

export interface MfaKeys {
  readonly encryption: Buffer;
  readonly hashing: Buffer;
  readonly version: number;
}

export interface SealedSecret {
  readonly ciphertext: Buffer;
  readonly nonce: Buffer;
  readonly keyVersion: number;
}

/** Lit la clé maîtresse. LÈVE sur toute valeur qui n'est pas le base64 canonique de 32 octets ; le message ne contient jamais la valeur. */
export function parseMfaMasterKey(valeur: string): Buffer {
  const octets = Buffer.from(valeur, "base64");
  if (octets.length !== MASTER_KEY_BYTES || octets.toString("base64") !== valeur) {
    throw new Error("la clé maîtresse de la MFA doit être le base64 canonique de 32 octets exactement");
  }
  return octets;
}

function deriver(maitresse: Buffer, finalite: string): Buffer {
  return Buffer.from(hkdfSync("sha256", maitresse, Buffer.alloc(0), `zwadj.admin-mfa.${finalite}.v1`, 32));
}

export function deriveMfaKeys(maitresse: Buffer): MfaKeys {
  return { encryption: deriver(maitresse, "encryption"), hashing: deriver(maitresse, "hashing"), version: MFA_KEY_VERSION };
}

/** La donnée authentifiée : un tableau SÉRIALISÉ, jamais une concaténation (la sérialisation est injective, D357). */
function donneeAuthentifiee(userId: string, keyVersion: number): Buffer {
  return Buffer.from(JSON.stringify(["zwadj.admin-mfa.secret.v1", userId, keyVersion]), "utf8");
}

export function sealSecret(keys: MfaKeys, userId: string, secret: Buffer): SealedSecret {
  const nonce = randomBytes(MFA_NONCE_BYTES);
  const chiffreur = createCipheriv("aes-256-gcm", keys.encryption, nonce, { authTagLength: MFA_TAG_BYTES });
  chiffreur.setAAD(donneeAuthentifiee(userId, keys.version));
  const chiffre = Buffer.concat([chiffreur.update(secret), chiffreur.final()]);
  return { ciphertext: Buffer.concat([chiffre, chiffreur.getAuthTag()]), nonce, keyVersion: keys.version };
}

export function openSecret(keys: MfaKeys, userId: string, keyVersion: number, ciphertext: Buffer, nonce: Buffer): Buffer | null {
  if (nonce.length !== MFA_NONCE_BYTES || ciphertext.length <= MFA_TAG_BYTES) return null;
  try {
    const dechiffreur = createDecipheriv("aes-256-gcm", keys.encryption, nonce, { authTagLength: MFA_TAG_BYTES });
    dechiffreur.setAAD(donneeAuthentifiee(userId, keyVersion));
    dechiffreur.setAuthTag(ciphertext.subarray(ciphertext.length - MFA_TAG_BYTES));
    return Buffer.concat([dechiffreur.update(ciphertext.subarray(0, ciphertext.length - MFA_TAG_BYTES)), dechiffreur.final()]);
  } catch {
    return null;
  }
}
