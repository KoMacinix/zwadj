// Rang 61 (D359, L36-4a) — LE CLASSEMENT UNIQUE DES ERREURS DU PERSONNEL (ME-6, R-5 ; patron MD-ADM-15 de `classifyAdminError`, D350).
//
// ⛔ Trois choses que l'écran ne confond JAMAIS : un REFUS (identifiants, droits, règle métier : réessayer ne servira à rien), une LIMITE DE DÉBIT (429 : attendre) et une PANNE (réseau, 5xx : réessayer sert).
// Un refus qu'on lit comme une panne invite à retenter une requête qui ne marchera jamais ; une panne qu'on lit comme un refus fait croire que le serveur a répondu. Chaque écran du personnel passe par CETTE fonction.
// Le 401 `STAFF_SESSION_REQUIRED` n'est PAS un message : c'est le passage en « entrée » (S-296), il se classe à part (« session »).
//
// ⚠ Une erreur d'API se reconnaît à sa FORME (`name`, `status`, `code`), jamais par `instanceof` : ce module n'importe aucun client, et un double de test ou un paquet dupliqué ne casse pas la reconnaissance.
import { STAFF_ERROR_MESSAGE_KEYS, StaffErrorCode } from "@zwadj/types";

export interface StaffIssue {
  path: string;
  message: string;
}

export type StaffProblem =
  /** 401 `STAFF_SESSION_REQUIRED` : la session du personnel est finie. Traité par le portillon, jamais affiché comme une erreur de formulaire. */
  | { kind: "session" }
  /** 401 `STAFF_INVALID_CREDENTIALS` : UN message, quelle que soit la cause (R-3 de D341). */
  | { kind: "credentials" }
  /** 403 `STAFF_CAPABILITY_DENIED` : « votre profil ne le permet pas ». */
  | { kind: "rights" }
  | { kind: "rate-limit" }
  /** Un refus métier : le code du serveur porte son message. */
  | { kind: "refused"; messageKey: string }
  /** Une validation du serveur (400 avec des issues) : leurs clés de message. */
  | { kind: "validation"; issues: StaffIssue[] }
  /** Réseau coupé, 5xx, tout ce qu'on ne sait pas lire : l'issue est inconnue. */
  | { kind: "outage" };

interface ApiErrorShape {
  status: number;
  code: string;
  issues?: unknown;
}

function isApiError(error: unknown): error is ApiErrorShape {
  const e = error as { name?: unknown; status?: unknown; code?: unknown } | null;
  return typeof e === "object" && e !== null && e.name === "ApiError" && typeof e.status === "number" && typeof e.code === "string";
}

const KEYS_BY_CODE = STAFF_ERROR_MESSAGE_KEYS as Readonly<Record<string, string | undefined>>;

export function classifyStaffError(error: unknown): StaffProblem {
  if (!isApiError(error)) return { kind: "outage" };
  if (error.status === 429 || error.code === "RATE_LIMITED") return { kind: "rate-limit" };
  if (error.status === 401 && error.code === StaffErrorCode.STAFF_SESSION_REQUIRED) return { kind: "session" };
  if (error.status === 401 && error.code === StaffErrorCode.STAFF_INVALID_CREDENTIALS) return { kind: "credentials" };
  if (error.status === 403 && error.code === StaffErrorCode.STAFF_CAPABILITY_DENIED) return { kind: "rights" };
  if (error.status >= 400 && error.status < 500) {
    const known = KEYS_BY_CODE[error.code];
    if (known !== undefined) return { kind: "refused", messageKey: known };
    if (error.status === 400 && Array.isArray(error.issues) && error.issues.length > 0) return { kind: "validation", issues: error.issues as StaffIssue[] };
    return { kind: "refused", messageKey: "staff.ui.errors.refusedGeneric" };
  }
  return { kind: "outage" };
}

/** Un 403 `STAFF_CAPABILITY_DENIED` : le profil ne permet pas ce geste (un refus, jamais une panne). */
export function isCapabilityRefusal(error: unknown): boolean {
  return classifyStaffError(error).kind === "rights";
}

/** Rang 64 (D362, R-4) — la clé à afficher pour l'échec d'un écran ordinaire : le REFUS de capacité l'emporte sur le message de panne propre à l'écran. UN seul endroit pour la règle. */
export function failureKey(error: unknown, fallback: string): string {
  return isCapabilityRefusal(error) ? STAFF_ERROR_MESSAGE_KEYS.STAFF_CAPABILITY_DENIED : fallback;
}

/** La clé de catalogue du texte d'un problème. Une validation du serveur se lit champ par champ par l'écran ; ici, son repli générique. */
export function staffProblemMessageKey(problem: StaffProblem): string {
  switch (problem.kind) {
    case "session":
      return "staff.ui.errors.sessionEnded";
    case "credentials":
      return STAFF_ERROR_MESSAGE_KEYS.STAFF_INVALID_CREDENTIALS;
    case "rights":
      return STAFF_ERROR_MESSAGE_KEYS.STAFF_CAPABILITY_DENIED;
    case "rate-limit":
      return "staff.ui.errors.rateLimited";
    case "refused":
      return problem.messageKey;
    case "validation":
      return "staff.ui.errors.refusedGeneric";
    case "outage":
      return "staff.ui.errors.outage";
  }
}
