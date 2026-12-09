// Rang 78 (D376, MFA-4, MF-10 à MF-12, MF-15) — UN refus, une limite de débit et une panne ne se lisent JAMAIS l'un comme l'autre (D217).
//
// Le serveur répond le MÊME 401 `MFA_INVALID` à tout refus (aucune cause ne fuit) : l'écran ne peut dire ni « expiré » ni « mauvais code » — il dit « refusé ». Un 429 est une limite de débit, qui invite à PATIENTER ; une
// panne (réseau coupé, 5xx, réponse que rien ne reconnaît) invite à RÉESSAYER. ⚠ Les codes viennent de l'AUTORITÉ (`AuthErrorCode`), jamais d'une chaîne recopiée.
import { describe, expect, it } from "vitest";
import { AuthErrorCode } from "@zwadj/types";
import { ApiError, NetworkError } from "../../lib/auth-client";
import { classifyMfaError } from "./mfa-errors";

describe("classifyMfaError", () => {
  it("MF-10 — un 401 MFA_INVALID est « refused » : jamais une panne, jamais une limite de débit", () => {
    expect(classifyMfaError(new ApiError(401, AuthErrorCode.MFA_INVALID, undefined))).toBe("refused");
  });

  it("MF-11 — un 429 est « rate-limited » (le code que le client d'API pose sur un 429 sans corps), jamais « refused »", () => {
    expect(classifyMfaError(new ApiError(429, "RATE_LIMITED", undefined))).toBe("rate-limited");
    expect(classifyMfaError(new ApiError(429, "UNKNOWN", undefined))).toBe("rate-limited");
  });

  it("MF-12 — le réseau coupé, un 5xx et une erreur que rien ne reconnaît sont « unavailable » : jamais « refused »", () => {
    expect(classifyMfaError(new NetworkError())).toBe("unavailable");
    expect(classifyMfaError(new ApiError(500, "UNKNOWN", undefined))).toBe("unavailable");
    expect(classifyMfaError(new ApiError(502, "UNKNOWN", undefined))).toBe("unavailable");
    expect(classifyMfaError(new Error("n'importe quoi"))).toBe("unavailable");
    expect(classifyMfaError("une chaîne")).toBe("unavailable");
    expect(classifyMfaError(undefined)).toBe("unavailable");
  });

  it("un 401 d'un AUTRE code n'est pas un refus de code : c'est « unavailable » (le défi ne se jette pas sur ce qu'on ne reconnaît pas)", () => {
    expect(classifyMfaError(new ApiError(401, AuthErrorCode.UNAUTHENTICATED, undefined))).toBe("unavailable");
  });

  it("un 400 (le serveur a rejeté la FORME de la saisie) est « refused » : l'administrateur ressaisit, rien n'est en panne", () => {
    expect(classifyMfaError(new ApiError(400, "VALIDATION_FAILED", undefined))).toBe("refused");
  });
});
