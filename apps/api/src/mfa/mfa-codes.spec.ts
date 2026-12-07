// Rang 74 (D372, MFA-1, MD-5, S-420, Q4 c) — les codes de secours (dix, usage unique) et le code d'inscription (usage unique, 30 minutes) : tirés par `randomInt` (jamais un modulo, jamais
// `Math.random`), dans un alphabet sans confusions (ni 0/O, ni 1/I/L), HACHÉS en HMAC-SHA-256 par la clé de hachage DÉRIVÉE, le haché lié au COMPTE et à la FINALITÉ (un code de secours n'est jamais un
// code d'inscription). La base n'en voit que le haché.
import { describe, expect, it } from "vitest";
import {
  MFA_BACKUP_CODE_COUNT,
  MFA_CODE_ALPHABET,
  generateBackupCodes,
  generateEnrollmentCode,
  hashMfaCode,
  looksLikeTotp,
  normalizeMfaCode
} from "./mfa-codes";

const CLE = Buffer.alloc(32, 6);
const AUTRE_CLE = Buffer.alloc(32, 7);
const COMPTE_A = "018f0000-0000-7000-8000-00000000a001";
const COMPTE_B = "018f0000-0000-7000-8000-00000000b002";

describe("l'alphabet : 31 symboles, aucune confusion", () => {
  it("chiffres 2 à 9 et lettres majuscules sans I, L, O", () => {
    expect(MFA_CODE_ALPHABET).toBe("23456789ABCDEFGHJKMNPQRSTUVWXYZ");
    expect(MFA_CODE_ALPHABET).toHaveLength(31);
    expect(new Set(MFA_CODE_ALPHABET).size).toBe(31);
  });
});

describe("S-420 — dix codes de secours", () => {
  it("dix codes DISTINCTS, de la forme XXXXX-XXXXX, dans l'alphabet", () => {
    const codes = generateBackupCodes();
    expect(MFA_BACKUP_CODE_COUNT).toBe(10);
    expect(codes).toHaveLength(10);
    expect(new Set(codes).size).toBe(10);
    for (const c of codes) expect(c).toMatch(/^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{5}-[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{5}$/u);
  });

  it("le tirage passe par la source fournie, un symbole par appel, borné à la taille de l'alphabet (jamais un modulo)", () => {
    const bornes: number[] = [];
    let i = 0;
    const source = (max: number): number => {
      bornes.push(max);
      i += 1;
      return i % max;
    };
    const codes = generateBackupCodes(source);
    expect(new Set(bornes)).toEqual(new Set([31]));
    expect(bornes.length).toBeGreaterThanOrEqual(100);
    expect(codes).toHaveLength(10);
  });

  it("un tirage qui répète un code en tire un autre : jamais deux codes égaux", () => {
    const suite = [..."AAAAAAAAAA", ..."AAAAAAAAAA", ..."BBBBBBBBBB", ..."CCCCCCCCCC", ..."DDDDDDDDDD", ..."EEEEEEEEEE", ..."FFFFFFFFFF", ..."GGGGGGGGGG", ..."HHHHHHHHHH", ..."JJJJJJJJJJ", ..."KKKKKKKKKK"];
    let i = 0;
    const source = (): number => MFA_CODE_ALPHABET.indexOf(suite[i++] ?? "M");
    const codes = generateBackupCodes(source);
    expect(new Set(codes).size).toBe(10);
  });
});

describe("Q4 c — le code d'inscription", () => {
  it("de la forme XXXX-XXXX-XXXX, dans l'alphabet ; deux tirages diffèrent", () => {
    const a = generateEnrollmentCode();
    expect(a).toMatch(/^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{4}-[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{4}-[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{4}$/u);
    expect(generateEnrollmentCode()).not.toBe(a);
  });
});

describe("la saisie : un humain tape en minuscules, avec des espaces et sans tirets", () => {
  it("normalisée en majuscules, sans espaces ni tirets", () => {
    expect(normalizeMfaCode(" abcde-fghjk ")).toBe("ABCDEFGHJK");
    expect(normalizeMfaCode("abcde fghjk")).toBe("ABCDEFGHJK");
  });

  it("un code TOTP : exactement six chiffres ASCII (les espaces autour et au milieu sont tolérés)", () => {
    expect(looksLikeTotp("123456")).toBe(true);
    expect(looksLikeTotp("123 456")).toBe(true);
    expect(looksLikeTotp("12345")).toBe(false);
    expect(looksLikeTotp("ABCDE-FGHJK")).toBe(false);
    expect(looksLikeTotp("１２３４５６")).toBe(false);
  });
});

describe("MD-5 — le haché : lié à la clé, au COMPTE et à la FINALITÉ ; insensible à la mise en forme", () => {
  const code = "ABCDE-FGHJK";

  it("64 caractères hexadécimaux ; ne contient pas le code", () => {
    const h = hashMfaCode(CLE, COMPTE_A, "BACKUP", code);
    expect(h).toMatch(/^[0-9a-f]{64}$/u);
    expect(h.toUpperCase().includes("ABCDE")).toBe(false);
  });

  it("le même code d'un AUTRE compte a un autre haché (un code ne se transplante pas)", () => {
    expect(hashMfaCode(CLE, COMPTE_A, "BACKUP", code)).not.toBe(hashMfaCode(CLE, COMPTE_B, "BACKUP", code));
  });

  it("un code de secours et un code d'inscription de même texte ont deux hachés", () => {
    expect(hashMfaCode(CLE, COMPTE_A, "BACKUP", code)).not.toBe(hashMfaCode(CLE, COMPTE_A, "ENROLLMENT", code));
  });

  it("une autre clé, un autre haché", () => {
    expect(hashMfaCode(CLE, COMPTE_A, "BACKUP", code)).not.toBe(hashMfaCode(AUTRE_CLE, COMPTE_A, "BACKUP", code));
  });

  it("la saisie normalisée donne le MÊME haché", () => {
    expect(hashMfaCode(CLE, COMPTE_A, "BACKUP", " abcde fghjk ")).toBe(hashMfaCode(CLE, COMPTE_A, "BACKUP", code));
  });

  it("une sérialisation, pas une concaténation : (« A », « B-C ») et (« A-B », « C ») ne collisionnent pas", () => {
    expect(hashMfaCode(CLE, "A", "BACKUP", "BC")).not.toBe(hashMfaCode(CLE, "AB", "BACKUP", "C"));
  });
});
