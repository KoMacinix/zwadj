// Rang 78 (D376, MFA-4, MF-16) — la règle de SAISIE d'un code de la MFA : UN module pur, mesuré ici.
//
// Ce que l'écran envoie est la saisie dont SEULS les chiffres arabo-indiens sont convertis en ASCII : le serveur ne les lit pas (`looksLikeTotp` exige des chiffres ASCII) et un administrateur dont le clavier est arabe tape
// des chiffres arabes. Les espaces, les tirets et la casse sont normalisés par le SERVEUR (`normalizeMfaCode`) : le client ne devine pas lequel des deux codes c'est, et ne recopie pas l'alphabet des codes de secours.
// ⚠ Les bornes viennent des SCHÉMAS PARTAGÉS (D55 : une borne ne se valide jamais deux fois) : aucune longueur n'est écrite ici — l'attendu se DÉRIVE du schéma, jamais d'un nombre recopié.
import { describe, expect, it } from "vitest";
import { mfaEnrollConfirmSchema, mfaEnrollStartSchema, mfaVerifySchema } from "@zwadj/types";
import { checkMfaCode, toAsciiDigits } from "./mfa-input";

const ARABO_INDIENS = "٠١٢٣٤٥٦٧٨٩";
const ARABO_INDIENS_ETENDUS = "۰۱۲۳۴۵۶۷۸۹";

describe("toAsciiDigits — SEULS les chiffres arabo-indiens sont convertis", () => {
  it("les dix chiffres arabo-indiens et les dix étendus donnent 0123456789", () => {
    expect(toAsciiDigits(ARABO_INDIENS)).toBe("0123456789");
    expect(toAsciiDigits(ARABO_INDIENS_ETENDUS)).toBe("0123456789");
  });

  it("un code collé « ١٢٣ ٤٥٦ » garde son espace : le serveur normalise, pas l'écran", () => {
    expect(toAsciiDigits("١٢٣ ٤٥٦")).toBe("123 456");
  });

  it("RIEN d'autre n'est touché : lettres, casse, tirets, espaces, chiffres ASCII (un code de secours reste tel qu'il est tapé)", () => {
    for (const saisie of ["abcd-EFGH", "  23 45 ", "ZZ-99", "", "123456"]) {
      expect(toAsciiDigits(saisie), saisie).toBe(saisie);
    }
  });

  it("un mélange : seuls les chiffres arabes bougent", () => {
    expect(toAsciiDigits("A١B٢-٣")).toBe("A1B2-3");
  });
});

describe("checkMfaCode — la validation est celle des schémas PARTAGÉS", () => {
  it("une saisie vide ou faite d'espaces : « required » (la clé du schéma, jamais un texte recopié)", () => {
    for (const champ of ["code", "enrollmentCode"] as const) {
      for (const saisie of ["", "   "]) {
        const verdict = checkMfaCode(champ, saisie);
        expect(verdict.ok, `${champ} « ${saisie} »`).toBe(false);
        if (!verdict.ok) expect(verdict.problem).toBe("required");
      }
    }
  });

  it("une saisie plus longue que ce que les schémas admettent : « invalid » — la borne est DÉRIVÉE du schéma, pas écrite ici", () => {
    // Cherche, dans le schéma, la plus petite longueur qu'il refuse (≥ 2) : aucun nombre n'est recopié.
    const champs = [
      ["code", (v: string) => mfaVerifySchema.shape.code.safeParse(v)],
      ["enrollmentCode", (v: string) => mfaEnrollStartSchema.shape.enrollmentCode.safeParse(v)]
    ] as const;
    for (const [champ, analyse] of champs) {
      let trop = 1;
      while (analyse("A".repeat(trop)).success) {
        trop += 1;
        if (trop > 5000) throw new Error("le schéma n'a aucune borne haute : la mesure n'a plus d'objet");
      }
      expect(trop, `la borne haute de ${champ} existe (D290 : zéro sur zéro n'est pas une mesure)`).toBeGreaterThan(6);
      const verdict = checkMfaCode(champ, "A".repeat(trop));
      expect(verdict.ok, champ).toBe(false);
      if (!verdict.ok) expect(verdict.problem).toBe("invalid");
      expect(checkMfaCode(champ, "A".repeat(trop - 1)).ok, `${champ} : juste sous la borne, accepté`).toBe(true);
    }
  });

  it("les trois schémas disent la MÊME chose du champ de code (si l'un diverge un jour, cet écran n'est plus juste)", () => {
    for (const saisie of ["", "   ", "123456", "A".repeat(100)]) {
      const a = mfaVerifySchema.shape.code.safeParse(saisie).success;
      expect(mfaEnrollConfirmSchema.shape.code.safeParse(saisie).success, saisie).toBe(a);
      expect(mfaEnrollStartSchema.shape.enrollmentCode.safeParse(saisie).success, saisie).toBe(a);
    }
  });

  it("une saisie valide rend la valeur CONVERTIE, jamais rognée : un code arabe « ١٢٣٤٥٦ » part « 123456 »", () => {
    const verdict = checkMfaCode("code", "١٢٣ ٤٥٦");
    expect(verdict.ok).toBe(true);
    if (verdict.ok) expect(verdict.value).toBe("123 456");
  });

  it("un collage long de la clé d'un code de secours n'est PAS rogné avant la règle (aucun `maxLength`, D325) : la valeur rendue est la saisie entière", () => {
    const saisie = "ABCD-EFGH-JKMN";
    const verdict = checkMfaCode("code", saisie);
    expect(verdict.ok).toBe(true);
    if (verdict.ok) expect(verdict.value).toBe(saisie);
  });
});
