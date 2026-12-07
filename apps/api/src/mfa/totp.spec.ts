// Rang 74 (D372, MFA-1, R-3, S-414) — le TOTP « maison » sur `node:crypto`. LE PREMIER ROUGE DU LOT : les SIX vecteurs publiés de la RFC 6238 (annexe B, SHA-1, huit chiffres, secret ASCII
// « 12345678901234567890 ») et les sept vecteurs Base32 de la RFC 4648 (§ 10). Les valeurs attendues sont celles des RFC, recopiées de leurs tableaux — pas calculées par le module qu'elles mesurent.
// Puis la fenêtre ±1 pas (MD-2), le rejeu (MD-1) et la comparaison à temps constant (LA-5) : les tests se placent sur des BORNES DE PAS, jamais sur un nombre de secondes.
import * as nodeCrypto from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { TOTP_DIGITS, TOTP_PERIOD_SECONDS, base32Decode, base32Encode, hotp, totpAt, totpStep, verifyTotp } from "./totp";

vi.mock("node:crypto", async (importOriginal) => {
  const reel = await importOriginal<typeof import("node:crypto")>();
  return { ...reel, timingSafeEqual: vi.fn(reel.timingSafeEqual) };
});

const RFC6238_SECRET = Buffer.from("12345678901234567890", "ascii");

describe("R-3 — les six vecteurs publiés de la RFC 6238 (annexe B, SHA-1, 8 chiffres)", () => {
  const vecteurs: ReadonlyArray<readonly [number, string]> = [
    [59, "94287082"],
    [1111111109, "07081804"],
    [1111111111, "14050471"],
    [1234567890, "89005924"],
    [2000000000, "69279037"],
    [20000000000, "65353130"]
  ];
  it.each(vecteurs)("T = %i s ⇒ %s", (secondes, attendu) => {
    const pas = totpStep(secondes * 1000);
    expect(pas).toBe(Math.floor(secondes / 30));
    expect(hotp(RFC6238_SECRET, pas, 8)).toBe(attendu);
  });
});

describe("les vecteurs Base32 de la RFC 4648 (§ 10)", () => {
  const vecteurs: ReadonlyArray<readonly [string, string]> = [
    ["", ""],
    ["f", "MY======"],
    ["fo", "MZXQ===="],
    ["foo", "MZXW6==="],
    ["foob", "MZXW6YQ="],
    ["fooba", "MZXW6YTB"],
    ["foobar", "MZXW6YTBOI======"]
  ];
  it.each(vecteurs)("« %s » ⇔ « %s »", (clair, code) => {
    expect(base32Encode(Buffer.from(clair, "ascii"))).toBe(code);
    expect(base32Decode(code).toString("ascii")).toBe(clair);
  });

  it("le décodage tolère ce qu'un humain tape : minuscules, espaces, sans bourrage", () => {
    expect(base32Decode("mzxw 6ytb oi").toString("ascii")).toBe("foobar");
  });

  it("un caractère hors de l'alphabet est REFUSÉ (jamais ignoré en silence)", () => {
    expect(() => base32Decode("MZXW1")).toThrow();
    expect(() => base32Decode("MZXW0")).toThrow();
  });

  it("un secret de 20 octets s'écrit en 32 caractères, sans bourrage", () => {
    const secret = Buffer.alloc(20, 7);
    const code = base32Encode(secret);
    expect(code).toHaveLength(32);
    expect(code.includes("=")).toBe(false);
    expect(base32Decode(code).equals(secret)).toBe(true);
  });
});

describe("le TOTP de Zwadj : 6 chiffres, 30 secondes", () => {
  it("les constantes", () => {
    expect(TOTP_DIGITS).toBe(6);
    expect(TOTP_PERIOD_SECONDS).toBe(30);
  });

  it("totpAt(secret, pas) est le HOTP à six chiffres de ce pas (les six derniers chiffres du vecteur à huit)", () => {
    expect(totpAt(RFC6238_SECRET, 1)).toBe("287082");
    expect(totpAt(RFC6238_SECRET, Math.floor(1234567890 / 30))).toBe("005924");
  });
});

describe("MD-2 — la fenêtre de ±1 pas, sur des BORNES DE PAS", () => {
  const PAS = 59_000_000;
  const debutDuPas = PAS * 30_000; // la première milliseconde du pas
  const finDuPas = debutDuPas + 29_999; // la dernière

  it.each([
    ["le pas courant", 0],
    ["le pas précédent", -1],
    ["le pas suivant", 1]
  ] as const)("%s est accepté, au début comme à la fin du pas courant", (_nom, decalage) => {
    const code = totpAt(RFC6238_SECRET, PAS + decalage);
    expect(verifyTotp(RFC6238_SECRET, code, debutDuPas, null)).toEqual({ ok: true, step: PAS + decalage });
    expect(verifyTotp(RFC6238_SECRET, code, finDuPas, null)).toEqual({ ok: true, step: PAS + decalage });
  });

  it.each([-2, 2, -3, 3])("le pas courant %i est REFUSÉ", (decalage) => {
    const code = totpAt(RFC6238_SECRET, PAS + decalage);
    expect(verifyTotp(RFC6238_SECRET, code, debutDuPas, null)).toEqual({ ok: false, reason: "MISMATCH" });
  });

  it("une borne de pas : la dernière milliseconde du pas N accepte N − 1, la première du pas N + 1 ne l'accepte plus", () => {
    const code = totpAt(RFC6238_SECRET, PAS - 1);
    expect(verifyTotp(RFC6238_SECRET, code, finDuPas, null).ok).toBe(true);
    expect(verifyTotp(RFC6238_SECRET, code, finDuPas + 1, null).ok).toBe(false);
  });
});

describe("MD-1 — le rejeu : un pas ne sert qu'une fois, et jamais un pas plus ancien", () => {
  const PAS = 59_000_000;
  const maintenant = PAS * 30_000;

  it("le pas déjà utilisé est refusé (REPLAY)", () => {
    expect(verifyTotp(RFC6238_SECRET, totpAt(RFC6238_SECRET, PAS), maintenant, PAS)).toEqual({ ok: false, reason: "REPLAY" });
  });

  it("un pas ANTÉRIEUR au dernier utilisé est refusé, même dans la fenêtre", () => {
    expect(verifyTotp(RFC6238_SECRET, totpAt(RFC6238_SECRET, PAS - 1), maintenant, PAS)).toEqual({ ok: false, reason: "REPLAY" });
  });

  it("le pas suivant le dernier utilisé est accepté", () => {
    expect(verifyTotp(RFC6238_SECRET, totpAt(RFC6238_SECRET, PAS + 1), maintenant, PAS)).toEqual({ ok: true, step: PAS + 1 });
  });
});

describe("le format et la comparaison à temps constant (LA-5)", () => {
  const maintenant = 59_000_000 * 30_000;

  it.each(["", "12345", "1234567", "12a456", " 123456", "１２３４５６"])("« %s » : FORMAT, jamais une exception", (code) => {
    expect(verifyTotp(RFC6238_SECRET, code, maintenant, null)).toEqual({ ok: false, reason: "FORMAT" });
  });

  it("TROIS comparaisons `timingSafeEqual` à chaque appel — bon code, mauvais code, code mal formé : aucune sortie anticipée", () => {
    const espion = vi.mocked(nodeCrypto.timingSafeEqual);
    const bon = totpAt(RFC6238_SECRET, 59_000_000 - 1); // trouvé à la PREMIÈRE des trois positions
    for (const code of [bon, "000000", "abc"]) {
      espion.mockClear();
      verifyTotp(RFC6238_SECRET, code, maintenant, null);
      expect(espion.mock.calls.length, `code « ${code} »`).toBe(3);
    }
  });
});
