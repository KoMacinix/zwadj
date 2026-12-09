// Rang 78 (D376, MFA-4, MF-16) — LA RÈGLE DE SAISIE d'un code de la MFA : UN module pur, sans dépendance d'interface.
//
// ⛔ Ce que l'écran envoie est la saisie dont SEULS les chiffres arabo-indiens sont convertis en ASCII : le serveur ne les lit pas (`looksLikeTotp` exige des chiffres ASCII), et un administrateur dont le clavier est
// arabe tape des chiffres arabes (D360 : même règle que le PIN). Les espaces, les tirets et la casse sont normalisés par le SERVEUR (`normalizeMfaCode`) : le client ne devine pas lequel des deux codes c'est (un code de
// l'application ou un code de secours) et ne recopie pas l'alphabet des codes de secours. ⛔ AUCUNE longueur n'est écrite ici (D55 : une borne ne se valide jamais deux fois) : la borne est celle du schéma PARTAGÉ
// (`@zwadj/types`), que le serveur applique aussi. ⛔ Aucun `maxLength` ailleurs : un collage long n'est pas rogné AVANT cette règle (D325).
import { mfaEnrollStartSchema, mfaVerifySchema } from "@zwadj/types";

/** Les deux champs de saisie de l'étape : le code (connexion, premier code d'inscription : MÊME schéma) et le code d'inscription. */
export type MfaCodeField = "code" | "enrollmentCode";
export type MfaCodeProblem = "required" | "invalid";
export type MfaCodeCheck = { ok: true; value: string } | { ok: false; problem: MfaCodeProblem };

const ARABO_INDIENS = /[٠-٩۰-۹]/gu;

/** Convertit les chiffres arabo-indiens (٠-٩) et arabo-indiens étendus (۰-۹) en chiffres ASCII ; RIEN d'autre n'est touché. */
export function toAsciiDigits(saisie: string): string {
  return saisie.replace(ARABO_INDIENS, (chiffre) => {
    const code = chiffre.charCodeAt(0);
    return String(code >= 0x06f0 ? code - 0x06f0 : code - 0x0660);
  });
}

const SCHEMAS = {
  code: mfaVerifySchema.shape.code,
  enrollmentCode: mfaEnrollStartSchema.shape.enrollmentCode
} as const;

/**
 * Valide une saisie par le schéma PARTAGÉ du champ. Une saisie vide (ou faite d'espaces) est « required » ; toute autre saisie que le schéma refuse est « invalid ». Valide : la valeur CONVERTIE, jamais rognée.
 */
export function checkMfaCode(champ: MfaCodeField, saisie: string): MfaCodeCheck {
  const valeur = toAsciiDigits(saisie);
  if (SCHEMAS[champ].safeParse(valeur).success) return { ok: true, value: valeur };
  return { ok: false, problem: valeur.trim().length === 0 ? "required" : "invalid" };
}
