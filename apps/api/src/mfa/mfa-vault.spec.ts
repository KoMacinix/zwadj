// Rang 74 (D372, MFA-1, MD-4, MD-4b, MD-19, LA-4) — le coffre : la clé maîtresse (base64 canonique de 32 octets), deux clés DÉRIVÉES (HKDF), AES-256-GCM avec une donnée authentifiée qui lie
// le secret au COMPTE et à la VERSION de clé (patron de D357 : un secret ne se transplante pas). Un déchiffrement qui échoue rend `null`, jamais une exception.
// ⚠ Les clés de ce fichier sont des valeurs JETABLES fabriquées à l'exécution (octets constants) : jamais une valeur réelle (R-1).
import { describe, expect, it } from "vitest";
import { MFA_KEY_VERSION, MFA_NONCE_BYTES, MFA_TAG_BYTES, deriveMfaKeys, openSecret, parseMfaMasterKey, sealSecret } from "./mfa-vault";

const maitresse = (octet: number) => Buffer.alloc(32, octet);
const COMPTE_A = "018f0000-0000-7000-8000-00000000a001";
const COMPTE_B = "018f0000-0000-7000-8000-00000000b002";
const SECRET = Buffer.from("0123456789abcdefghij", "ascii"); // 20 octets

describe("MD-4b — la clé maîtresse : un base64 CANONIQUE de 32 octets exactement", () => {
  it("32 octets en base64 : acceptée, rendue telle quelle", () => {
    const k = maitresse(1);
    expect(parseMfaMasterKey(k.toString("base64")).equals(k)).toBe(true);
  });

  it.each([
    ["31 octets", Buffer.alloc(31, 1).toString("base64")],
    ["33 octets", Buffer.alloc(33, 1).toString("base64")],
    ["vide", ""],
    ["base64 non canonique (un caractère parasite)", `${maitresse(1).toString("base64")}!`],
    ["base64 sans bourrage", maitresse(1).toString("base64").replace(/=+$/u, "")],
    ["espaces autour", ` ${maitresse(1).toString("base64")} `]
  ])("%s : REFUSÉE", (_nom, valeur) => {
    expect(() => parseMfaMasterKey(valeur)).toThrow();
  });

  it("le refus ne RÉPÈTE jamais la valeur reçue", () => {
    const valeur = `${maitresse(9).toString("base64")}!`;
    let message = "";
    try {
      parseMfaMasterKey(valeur);
    } catch (e) {
      message = e instanceof Error ? e.message : String(e);
    }
    expect(message).not.toBe("");
    expect(message.includes(valeur)).toBe(false);
    expect(message.includes(maitresse(9).toString("base64"))).toBe(false);
  });
});

describe("les clés dérivées (S-419)", () => {
  it("deux clés de 32 octets, DIFFÉRENTES l'une de l'autre et de la maîtresse ; déterministes", () => {
    const k = deriveMfaKeys(maitresse(2));
    expect(k.encryption).toHaveLength(32);
    expect(k.hashing).toHaveLength(32);
    expect(k.encryption.equals(k.hashing)).toBe(false);
    expect(k.encryption.equals(maitresse(2))).toBe(false);
    expect(k.hashing.equals(maitresse(2))).toBe(false);
    expect(deriveMfaKeys(maitresse(2)).encryption.equals(k.encryption)).toBe(true);
    expect(k.version).toBe(MFA_KEY_VERSION);
  });

  it("deux maîtresses différentes ⇒ des clés dérivées différentes", () => {
    expect(deriveMfaKeys(maitresse(2)).encryption.equals(deriveMfaKeys(maitresse(3)).encryption)).toBe(false);
  });
});

describe("MD-4 — sceller et ouvrir un secret", () => {
  const cles = deriveMfaKeys(maitresse(4));

  it("aller-retour : le secret ressort intact ; le nonce fait 12 octets ; le chiffré porte l'étiquette de 16 octets", () => {
    const s = sealSecret(cles, COMPTE_A, SECRET);
    expect(s.nonce).toHaveLength(MFA_NONCE_BYTES);
    expect(MFA_NONCE_BYTES).toBe(12);
    expect(s.ciphertext).toHaveLength(SECRET.length + MFA_TAG_BYTES);
    expect(s.keyVersion).toBe(MFA_KEY_VERSION);
    expect(s.ciphertext.includes(SECRET)).toBe(false);
    expect(openSecret(cles, COMPTE_A, s.keyVersion, s.ciphertext, s.nonce)?.equals(SECRET)).toBe(true);
  });

  it("deux scellements du même secret : deux nonces, deux chiffrés différents", () => {
    const a = sealSecret(cles, COMPTE_A, SECRET);
    const b = sealSecret(cles, COMPTE_A, SECRET);
    expect(a.nonce.equals(b.nonce)).toBe(false);
    expect(a.ciphertext.equals(b.ciphertext)).toBe(false);
  });

  it("⛔ un secret TRANSPLANTÉ sur un autre compte ne s'ouvre pas (donnée authentifiée = le compte)", () => {
    const s = sealSecret(cles, COMPTE_A, SECRET);
    expect(openSecret(cles, COMPTE_B, s.keyVersion, s.ciphertext, s.nonce)).toBeNull();
  });

  it("une version de clé différente ne s'ouvre pas", () => {
    const s = sealSecret(cles, COMPTE_A, SECRET);
    expect(openSecret(cles, COMPTE_A, s.keyVersion + 1, s.ciphertext, s.nonce)).toBeNull();
  });

  it("MD-19 — une MAUVAISE clé ne s'ouvre pas : `null`, jamais une exception", () => {
    const s = sealSecret(cles, COMPTE_A, SECRET);
    const autres = deriveMfaKeys(maitresse(5));
    expect(openSecret(autres, COMPTE_A, s.keyVersion, s.ciphertext, s.nonce)).toBeNull();
  });

  it("un chiffré ALTÉRÉ (un bit), une étiquette tronquée, un nonce faux : `null`", () => {
    const s = sealSecret(cles, COMPTE_A, SECRET);
    const altere = Buffer.from(s.ciphertext);
    altere[0] = (altere[0] ?? 0) ^ 1;
    expect(openSecret(cles, COMPTE_A, s.keyVersion, altere, s.nonce)).toBeNull();
    expect(openSecret(cles, COMPTE_A, s.keyVersion, s.ciphertext.subarray(0, s.ciphertext.length - 1), s.nonce)).toBeNull();
    expect(openSecret(cles, COMPTE_A, s.keyVersion, s.ciphertext, Buffer.alloc(12, 0))).toBeNull();
    expect(openSecret(cles, COMPTE_A, s.keyVersion, s.ciphertext, Buffer.alloc(11, 0))).toBeNull();
  });

  it("la clé de HACHAGE ne déchiffre pas (les deux dérivations ne se confondent pas)", () => {
    const s = sealSecret(cles, COMPTE_A, SECRET);
    const confondues = { ...cles, encryption: cles.hashing };
    expect(openSecret(confondues, COMPTE_A, s.keyVersion, s.ciphertext, s.nonce)).toBeNull();
  });
});
