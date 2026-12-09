// Rang 79 (D377, MFA-5, S-496, LA-5, S5-14) — UNE formule du 401 `MFA_INVALID`.
//
// Le corps de ce refus est identique, à l'OCTET, pour toutes les causes (code absent, faux, rejoué, d'un autre compte, facteur en pause ou verrouillé, défi inconnu ou expiré : aucune cause ne fuit, MD-11) ET pour toutes les
// routes qui le rendent : `POST /auth/mfa/verify`, les deux routes d'inscription et l'approbation d'une suppression de compte. Il était construit dans une méthode PRIVÉE d'`AuthService` ; l'approbation en aurait écrit une
// seconde copie d'une formule dont l'égalité est une garantie — deux copies finissent par diverger, et la divergence est silencieuse. `AuthService` rappelle désormais cette fonction ; son comportement ne change pas.
import { UnauthorizedException } from "@nestjs/common";
import { AuthErrorCode } from "@zwadj/types";

/** Le 401 unique du second facteur : `{ code: MFA_INVALID, message: "auth.errors.mfaInvalid" }`. */
export function mfaInvalidException(): UnauthorizedException {
  return new UnauthorizedException({
    code: AuthErrorCode.MFA_INVALID,
    message: "auth.errors.mfaInvalid"
  });
}
