// Rang 78 (D376, MFA-4, MF-10 à MF-12) — UN REFUS, une LIMITE DE DÉBIT et une PANNE ne se lisent JAMAIS l'un comme l'autre (D217).
//
// Le serveur répond le MÊME 401 `MFA_INVALID` à tout refus d'un code (défi inconnu, expiré, consommé, code faux : aucune cause ne fuit) : l'écran ne peut donc dire ni « expiré » ni « mauvais code » — il dit « refusé ».
// Un 429 est une limite de débit : l'administrateur PATIENTE. Une panne (réseau coupé, 5xx, erreur que rien ne reconnaît) : il RÉESSAIE. Un 400 est la FORME de la saisie rejetée par le serveur : elle se ressaisit, rien n'est en panne.
// Module pur : l'erreur est reconnue par sa FORME (`ApiError` : un statut et un code), le code attendu vient de `AuthErrorCode`, jamais d'une chaîne recopiée.
import { AuthErrorCode } from "@zwadj/types";
import { ApiError } from "../../lib/auth-client";

export type MfaFailure = "refused" | "rate-limited" | "unavailable";

export function classifyMfaError(erreur: unknown): MfaFailure {
  if (erreur instanceof ApiError) {
    if (erreur.status === 429) return "rate-limited";
    if (erreur.status === 401 && erreur.code === AuthErrorCode.MFA_INVALID) return "refused";
    if (erreur.status === 400) return "refused";
  }
  return "unavailable";
}
