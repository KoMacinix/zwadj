// Rang 61 (D359, L36-4a) — LE CLASSEMENT UNIQUE DES ERREURS DU PERSONNEL (ME-6, R-5, patron MD-ADM-15 de `classifyAdminError`).
//
// ⛔ Trois choses que l'écran ne doit jamais confondre : un REFUS (identifiants, droits, règle métier : réessayer ne servira à rien), une LIMITE DE DÉBIT (429 : attendre) et une PANNE (réseau, 5xx : réessayer
// sert). Le 401 `STAFF_SESSION_REQUIRED` n'est PAS un message : c'est le passage en « entrée » (S-296), il se classe à part. Chaque verdict est natif (`toBe`, `toEqual`).
import { describe, expect, it } from "vitest";
import { messages } from "@zwadj/i18n";
import { StaffErrorCode, STAFF_ERROR_MESSAGE_KEYS } from "@zwadj/types";
import { ApiError, NetworkError } from "../test-support/staff-doubles";
import { classifyStaffError, staffProblemMessageKey } from "./staff-errors";

const get = (tree: unknown, key: string): unknown => key.split(".").reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], tree);

describe("les refus du personnel ne se lisent jamais comme une panne (ME-6)", () => {
  it("le 401 `STAFF_SESSION_REQUIRED` est la classe « session », pas un message", () => {
    const p = classifyStaffError(new ApiError(401, StaffErrorCode.STAFF_SESSION_REQUIRED, STAFF_ERROR_MESSAGE_KEYS.STAFF_SESSION_REQUIRED));
    expect(p.kind).toBe("session");
  });
  it("le 401 `STAFF_INVALID_CREDENTIALS` est « identifiants » : un seul message, celui du catalogue", () => {
    const p = classifyStaffError(new ApiError(401, StaffErrorCode.STAFF_INVALID_CREDENTIALS, "x"));
    expect(p.kind).toBe("credentials");
    expect(staffProblemMessageKey(p)).toBe(STAFF_ERROR_MESSAGE_KEYS.STAFF_INVALID_CREDENTIALS);
  });
  it("le 403 `STAFF_CAPABILITY_DENIED` est « droits » : « votre profil ne le permet pas », jamais une panne", () => {
    const p = classifyStaffError(new ApiError(403, StaffErrorCode.STAFF_CAPABILITY_DENIED, "x"));
    expect(p.kind).toBe("rights");
    expect(staffProblemMessageKey(p)).toBe(STAFF_ERROR_MESSAGE_KEYS.STAFF_CAPABILITY_DENIED);
  });
  it("le 429 est la classe « limite de débit » : ni refus d'identifiants ni panne, avec son message", () => {
    const p = classifyStaffError(new ApiError(429, "RATE_LIMITED", undefined));
    expect(p.kind).toBe("rate-limit");
    expect(staffProblemMessageKey(p)).toBe("staff.ui.errors.rateLimited");
  });
  it("le réseau coupé et les 5xx sont des PANNES : un message qui invite à réessayer", () => {
    for (const e of [new NetworkError(), new ApiError(500, "INTERNAL", undefined), new ApiError(502, "UNKNOWN", undefined), new ApiError(503, "UNKNOWN", undefined)]) {
      const p = classifyStaffError(e);
      expect(p.kind).toBe("outage");
      expect(staffProblemMessageKey(p)).toBe("staff.ui.errors.outage");
    }
  });
  it("une valeur levée qui n'est pas une erreur d'API est une panne (l'issue est inconnue), jamais un refus", () => {
    for (const e of [undefined, null, "boom", 42, {}, new Error("x"), { status: 401 }, { name: "ApiError", status: "401", code: "X" }]) {
      expect(classifyStaffError(e).kind).toBe("outage");
    }
  });
  it("une erreur d'API qui n'est pas du personnel (4xx inconnu) est un refus GÉNÉRIQUE, pas une panne", () => {
    const p = classifyStaffError(new ApiError(404, "NOT_FOUND", undefined));
    expect(p.kind).toBe("refused");
    expect(staffProblemMessageKey(p)).toBe("staff.ui.errors.refusedGeneric");
  });
  it("le 401 du compte commun (`UNAUTHENTICATED`) n'est PAS le refus du personnel : jamais le passage en « entrée »", () => {
    expect(classifyStaffError(new ApiError(401, "UNAUTHENTICATED", undefined)).kind).not.toBe("session");
  });
  it("une validation du serveur (400 avec des issues) est « validation » et garde ses clés", () => {
    const p = classifyStaffError(new ApiError(400, "VALIDATION_ERROR", undefined, [{ path: "newPassword", message: "auth.validation.passwordTooShort" }]));
    expect(p.kind).toBe("validation");
    if (p.kind === "validation") expect(p.issues.map((i) => i.message)).toEqual(["auth.validation.passwordTooShort"]);
  });
});

describe("chaque code du personnel est un refus qui porte SON message (l'autorité : `StaffErrorCode`)", () => {
  const classes = new Set(["session", "credentials", "rights"]);
  it.each(Object.values(StaffErrorCode))("%s", (code) => {
    const status = code === StaffErrorCode.STAFF_SESSION_REQUIRED || code === StaffErrorCode.STAFF_INVALID_CREDENTIALS ? 401 : code === StaffErrorCode.STAFF_CAPABILITY_DENIED || code === StaffErrorCode.STAFF_EMAIL_NOT_VERIFIED ? 403 : 409;
    const p = classifyStaffError(new ApiError(status, code, STAFF_ERROR_MESSAGE_KEYS[code]));
    // aucun code du personnel ne se lit comme une panne ni comme une limite de débit
    expect(p.kind).not.toBe("outage");
    expect(p.kind).not.toBe("rate-limit");
    if (!classes.has(p.kind)) expect(staffProblemMessageKey(p)).toBe(STAFF_ERROR_MESSAGE_KEYS[code]);
  });
});

describe("tout message du classement existe dans les DEUX catalogues (R-6)", () => {
  const cles = [
    ...Object.values(STAFF_ERROR_MESSAGE_KEYS),
    "staff.ui.errors.sessionEnded",
    "staff.ui.errors.rateLimited",
    "staff.ui.errors.outage",
    "staff.ui.errors.refusedGeneric"
  ];
  it.each(cles)("%s", (cle) => {
    expect(typeof get(messages.fr, cle)).toBe("string");
    expect(typeof get(messages.ar, cle)).toBe("string");
  });
  it("les trois classes se lisent différemment : refus ≠ limite de débit ≠ panne", () => {
    const textes = [
      staffProblemMessageKey(classifyStaffError(new ApiError(401, StaffErrorCode.STAFF_INVALID_CREDENTIALS, "x"))),
      staffProblemMessageKey(classifyStaffError(new ApiError(429, "RATE_LIMITED", undefined))),
      staffProblemMessageKey(classifyStaffError(new NetworkError()))
    ].map((k) => get(messages.fr, k));
    expect(new Set(textes).size).toBe(3);
  });
});
