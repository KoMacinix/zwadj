// Rang 79 (D377, MFA-5, LA-4, E5-1, E5-7, E5-8) — le CLASSEMENT d'un échec de l'approbation : un refus de CODE, une limite de débit, ou « rien à voir avec le code ».
//
// Le serveur répond le MÊME 401 `MFA_INVALID` à tout refus de code (aucune cause ne fuit) : l'écran ne dit que « refusé ». Un 401 ordinaire (`UNAUTHENTICATED`) est une SESSION qui a expiré, un 400 est un refus de
// l'approbation (la demande n'est plus en attente), une panne est une issue INCONNUE : AUCUN de ces trois n'est un refus de code (la boîte se fermerait au lieu de rester ouverte, ou resterait ouverte à tort).
import { AuthErrorCode } from "@zwadj/types";
import { describe, expect, it } from "vitest";
import { ApiError, NetworkError } from "../lib/auth-client";
import { classifyStepUpError } from "./stepup-errors";

describe("classifyStepUpError", () => {
  it("un 401 `MFA_INVALID` : un refus de CODE", () => {
    expect(classifyStepUpError(new ApiError(401, AuthErrorCode.MFA_INVALID, "auth.errors.mfaInvalid"))).toBe("refused");
  });

  it("un 429 : une limite de débit, jamais un refus de code", () => {
    expect(classifyStepUpError(new ApiError(429, "RATE_LIMITED", undefined))).toBe("rate-limited");
  });

  it("⛔ un 401 ordinaire (session expirée), un 403, un 400 `DELETION_REQUEST_NOT_PENDING`, un 404 : AUCUN n'est un refus de code (null)", () => {
    expect(classifyStepUpError(new ApiError(401, "UNAUTHENTICATED", "auth.errors.unauthenticated"))).toBeNull();
    expect(classifyStepUpError(new ApiError(403, "FORBIDDEN", "auth.errors.forbidden"))).toBeNull();
    expect(classifyStepUpError(new ApiError(400, "DELETION_REQUEST_NOT_PENDING", "account.errors.deletionNotPending"))).toBeNull();
    expect(classifyStepUpError(new ApiError(404, "DELETION_REQUEST_NOT_FOUND", "account.errors.deletionNotFound"))).toBeNull();
  });

  it("une panne (réseau coupé, 5xx, valeur levée qui n'est pas une erreur) : null — l'issue est INCONNUE, ce n'est pas un refus de code", () => {
    expect(classifyStepUpError(new NetworkError())).toBeNull();
    expect(classifyStepUpError(new ApiError(500, "INTERNAL_ERROR", undefined))).toBeNull();
    expect(classifyStepUpError(new Error("boum"))).toBeNull();
    expect(classifyStepUpError("MFA_INVALID")).toBeNull();
    expect(classifyStepUpError(null)).toBeNull();
    expect(classifyStepUpError(undefined)).toBeNull();
  });

  it("le code attendu est CELUI de `AuthErrorCode` : un autre 401 qui porte un autre code n'est pas reconnu, même avec un message qui ressemble", () => {
    expect(AuthErrorCode.MFA_INVALID).toBe("MFA_INVALID");
    expect(classifyStepUpError(new ApiError(401, "MFA_INVALID_X", "auth.errors.mfaInvalid"))).toBeNull();
  });
});
