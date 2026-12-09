// Rang 79 (D377, MFA-5, LA-4, E5-1, E5-7, E5-8) — le CLASSEMENT d'un échec de l'approbation d'une suppression de compte : un refus de CODE, une limite de débit, ou « rien à voir avec le code ».
//
// Le serveur répond le MÊME 401 `MFA_INVALID` à tout refus de code (code absent, faux, rejoué, d'un autre compte, facteur en pause ou verrouillé : aucune cause ne fuit) : l'écran ne dit que « refusé ».
// ⛔ Un 401 ORDINAIRE (`UNAUTHENTICATED`) est une SESSION qui a expiré, un 403 est un droit retiré, un 400 est un refus de l'approbation (la demande n'est plus en attente) et une panne est une issue INCONNUE :
// AUCUN de ces quatre n'est un refus de code — la boîte se fermerait au lieu de rester ouverte, ou resterait ouverte à tort. C'est pourquoi `classifyMfaError` (l'étape du code de la connexion, qui lit tout 400 comme
// « refusé ») n'est PAS réutilisé ici : la connexion n'a pas de refus d'approbation à distinguer.
// Module pur : l'erreur est reconnue par sa FORME (`ApiError` : un statut et un code) ; le code attendu vient de `AuthErrorCode`, jamais d'une chaîne recopiée.
import { AuthErrorCode } from "@zwadj/types";
import { ApiError } from "../lib/auth-client";

export type StepUpFailure = "refused" | "rate-limited";

/** `"refused"` : le code a été refusé ; `"rate-limited"` : trop de tentatives ; `null` : cet échec ne concerne PAS le code (il se traite comme avant, D350). */
export function classifyStepUpError(erreur: unknown): StepUpFailure | null {
  if (erreur instanceof ApiError) {
    if (erreur.status === 429) return "rate-limited";
    if (erreur.status === 401 && erreur.code === AuthErrorCode.MFA_INVALID) return "refused";
  }
  return null;
}
