// Rang 62 (D360, L36-4b) — LA RÈGLE DE SAISIE DU CHAMP DU PIN (ME-8, S-301 ; patron de `applyPhoneInput`, D325).
//
// ⛔ Ce qui est mesuré : un clavier arabe produit des chiffres ARABO-INDIENS (« ٤٢٠٧ ») que le schéma du serveur refuse (`^[0-9]{4}$`) — sans conversion, un PIN JUSTE serait refusé sans raison visible ET décompterait un essai
// sur trois. La règle convertit, écarte tout ce qui n'est pas un chiffre, et coupe à `PIN_LENGTH` — une longueur LUE de `@zwadj/types` (le seul paramètre de durée-ou-longueur que le navigateur peut lire), jamais un 4 écrit ici.
// ⚠ Les attendus de longueur se DÉRIVENT de `STAFF_LIMITS.PIN_LENGTH` ; les attendus de conversion sont des chaînes écrites en toutes lettres (« ٤٨٢٧ » vaut « 4827 » : c'est la définition de la conversion, pas une valeur lue du système).
import { describe, expect, it } from "vitest";
import { STAFF_LIMITS } from "@zwadj/types";
import { applyPinInput, isPinComplete } from "./staff-pin-input";

const N = STAFF_LIMITS.PIN_LENGTH;
const quatre = "4827";
const arabo = "٤٨٢٧"; // ٤ ٨ ٢ ٧ — chiffres arabo-indiens
const persan = "۴۸۲۷"; // ۴ ۸ ۲ ۷ — chiffres arabo-indiens étendus

describe("applyPinInput — ce que le champ garde de ce qu'on tape ou colle", () => {
  it("des chiffres ASCII sont gardés tels quels, jusqu'à la longueur du PIN", () => {
    expect(applyPinInput(quatre)).toBe(quatre);
    expect(applyPinInput("48")).toBe("48");
    expect(applyPinInput("")).toBe("");
  });
  it("⛔ les chiffres ARABO-INDIENS sont convertis vers l'ASCII (sans quoi un PIN juste est refusé sans raison visible)", () => {
    expect(applyPinInput(arabo)).toBe(quatre);
    expect(applyPinInput("٤٨")).toBe("48");
  });
  it("les chiffres arabo-indiens ÉTENDUS (clavier persan, ourdou) sont convertis de même", () => {
    expect(applyPinInput(persan)).toBe(quatre);
  });
  it("un mélange des trois alphabets de chiffres est converti chiffre par chiffre", () => {
    expect(applyPinInput("٤8۲7")).toBe(quatre);
  });
  it("tout ce qui n'est pas un chiffre est écarté (espaces, tirets, lettres, signes, retours à la ligne)", () => {
    expect(applyPinInput("4 8-2.7")).toBe(quatre);
    expect(applyPinInput("a4b8c2d7")).toBe(quatre);
    expect(applyPinInput("4\n8\t2 7")).toBe(quatre);
    expect(applyPinInput("abcd")).toBe("");
  });
  it("⛔ la longueur est celle de `STAFF_LIMITS.PIN_LENGTH` : un collage plus long est COUPÉ APRÈS la conversion, jamais avant", () => {
    const trop = "1".repeat(N + 3);
    expect(applyPinInput(trop).length).toBe(N);
    // coupé APRÈS conversion : des lettres au début ne mangent pas la place des chiffres
    expect(applyPinInput(`ab${"٣".repeat(N + 2)}`)).toBe("3".repeat(N));
  });
  it("la règle est idempotente : ce qu'elle a produit, elle le laisse tel quel", () => {
    for (const brut of [quatre, arabo, persan, "4 8-2.7", "123456789", "٠١٢٣٤٥٦٧٨٩"]) {
      const une = applyPinInput(brut);
      expect(applyPinInput(une)).toBe(une);
    }
  });
});

describe("isPinComplete", () => {
  it("vrai à `PIN_LENGTH` chiffres, faux avant", () => {
    expect(isPinComplete("1".repeat(N))).toBe(true);
    expect(isPinComplete("1".repeat(N - 1))).toBe(false);
    expect(isPinComplete("")).toBe(false);
  });
  it("faux pour une chaîne de la bonne longueur qui n'est pas faite de chiffres ASCII (la règle de saisie ne l'a pas produite)", () => {
    expect(isPinComplete("ab".repeat(N))).toBe(false);
    expect(isPinComplete("٤".repeat(N))).toBe(false);
  });
});
