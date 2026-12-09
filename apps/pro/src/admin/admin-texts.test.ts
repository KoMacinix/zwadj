// ADM-2 (D350, rang 52, R-5, S-183, D-2) — les textes de l'administration vivent HORS de `packages/i18n`, en français seul (exemption écrite, bornée aux écrans `/admin`). Ce fichier mesure que
// CE QUE L'ÉCRAN PEUT RECEVOIR a un texte, et que la distinction entre un REFUS et une PANNE (MD-ADM-15, D217) est celle que l'API fait.
//
// L'AUTORITÉ est la liste des codes et des clés que l'API peut rendre : les enums de `@zwadj/types` et les messages des schémas Zod PARTAGÉS (jouées sur des entrées invalides) — jamais une liste
// recopiée dans ce test (D209). Un code qui entre un jour dans l'enum sans texte fait rougir ce fichier ; sans lui, l'écran afficherait un identifiant technique à l'admin.
import { describe, expect, it } from "vitest";
import { AccountErrorCode, VenueErrorCode, VenueModerationErrorCode, deletionDecisionSchema, venuePendingQuerySchema, venueRejectSchema } from "@zwadj/types";
import { ApiError, NetworkError } from "../lib/auth-client";
import { ADMIN_TEXTS, classifyAdminError } from "./admin-texts";
import { formatAdminDate, formatBps } from "./admin-format";

/** Les codes que les trois écrans peuvent recevoir d'un appel qu'ils déclenchent : les deux codes de modération, les deux refus de la publication (`SLOT_TEMPLATE_REQUIRED`, 404), les deux de la file de suppression. */
const CODES_REÇUS = [
  ...Object.values(VenueModerationErrorCode),
  VenueErrorCode.SLOT_TEMPLATE_REQUIRED,
  VenueErrorCode.VENUE_NOT_FOUND,
  AccountErrorCode.DELETION_REQUEST_NOT_PENDING,
  AccountErrorCode.DELETION_REQUEST_NOT_FOUND
] as const;

/** Les clés de validation que les schémas partagés rendent : on joue chaque schéma sur des entrées invalides et on lit les `message` des issues. */
function clesDesSchemas(): string[] {
  const issues = [
    venueRejectSchema.safeParse({}),
    venueRejectSchema.safeParse({ reason: "" }),
    venueRejectSchema.safeParse({ reason: 3 }),
    venueRejectSchema.safeParse({ reason: "x".repeat(2000) }),
    venueRejectSchema.safeParse({ reason: "ok", intrus: 1 }),
    venuePendingQuerySchema.safeParse({ page: 0 }),
    venuePendingQuerySchema.safeParse({ pageSize: 500 }),
    venuePendingQuerySchema.safeParse({ page: "abc" }),
    venuePendingQuerySchema.safeParse({ inconnue: 1 }),
    deletionDecisionSchema.safeParse({ decisionNote: "x".repeat(2000) })
  ].flatMap((r) => (r.success ? [] : r.error.issues.map((i) => i.message)));
  return [...new Set(issues)];
}

describe("S-183 — chaque code et chaque clé que l'écran peut recevoir a un texte FRANÇAIS", () => {
  it("la liste des codes est non vide (D290 : zéro sur zéro n'est pas une mesure)", () => {
    expect(CODES_REÇUS.length).toBeGreaterThanOrEqual(6);
    expect(clesDesSchemas().length).toBeGreaterThanOrEqual(5);
  });

  for (const code of CODES_REÇUS) {
    it(`le code ${code} a un texte, non vide, qui n'est pas l'identifiant technique`, () => {
      const texte = (ADMIN_TEXTS.errors.codes as Record<string, string | undefined>)[code];
      expect(texte, code).toBeTypeOf("string");
      expect((texte ?? "").trim().length).toBeGreaterThan(10);
      expect(texte).not.toBe(code);
      expect(texte).not.toMatch(/[A-Z]{3,}_[A-Z_]{3,}/);
    });
  }

  it("chaque message d'un schéma partagé (clé `admin.validation.*` ou `account.validation.*`) a un texte", () => {
    for (const cle of clesDesSchemas()) {
      const texte = (ADMIN_TEXTS.errors.validation as Record<string, string | undefined>)[cle];
      expect(texte, cle).toBeTypeOf("string");
      expect((texte ?? "").trim().length, cle).toBeGreaterThan(5);
    }
  });

  it("les clés de validation PROPRES à l'écran (le motif d'un rejet de suppression) ont aussi leur texte", () => {
    expect(ADMIN_TEXTS.errors.validation["admin.validation.decisionNoteRequired"].trim().length).toBeGreaterThan(5);
  });
});

describe("MD-ADM-15 — un REFUS métier n'est pas une PANNE, et l'inverse non plus (D217)", () => {
  it("un code connu en 4xx : un REFUS, avec le texte du code", () => {
    for (const [statut, code] of [
      [409, "SLOT_TEMPLATE_REQUIRED"],
      [409, "VENUE_NOT_DRAFT"],
      [409, "VENUE_ALREADY_REJECTED"],
      [400, "DELETION_REQUEST_NOT_PENDING"],
      [404, "VENUE_NOT_FOUND"]
    ] as const) {
      const r = classifyAdminError(new ApiError(statut, code, undefined));
      expect(r.kind, code).toBe("refused");
      expect(r.text, code).toBe((ADMIN_TEXTS.errors.codes as Record<string, string>)[code]);
    }
  });

  it("un code INCONNU en 4xx : un refus au texte générique (jamais l'identifiant technique, jamais « panne »)", () => {
    const r = classifyAdminError(new ApiError(422, "CODE_QUI_N_EXISTE_PAS", undefined));
    expect(r.kind).toBe("refused");
    expect(r.text).toBe(ADMIN_TEXTS.errors.refusedGeneric);
  });

  it("401 et 403 : la SESSION ou les DROITS (l'API reste l'autorité), ni refus métier ni panne", () => {
    for (const statut of [401, 403]) {
      const r = classifyAdminError(new ApiError(statut, "FORBIDDEN", undefined));
      expect(r.kind, String(statut)).toBe("rights");
      expect(r.text, String(statut)).toBe(ADMIN_TEXTS.errors.rights);
    }
  });

  it("réseau coupé, 5xx, valeur levée qui n'est pas une erreur : l'issue est INCONNUE — jamais « refusé »", () => {
    for (const erreur of [new NetworkError(), new ApiError(500, "INTERNAL", undefined), new ApiError(502, "BAD_GATEWAY", undefined), "texte levé", undefined, null]) {
      const r = classifyAdminError(erreur);
      expect(r.kind, String(erreur)).toBe("unknown");
      expect(r.text, String(erreur)).toBe(ADMIN_TEXTS.errors.unknownOutcome);
    }
  });
});

describe("les formateurs partagés (une seule formule, D48)", () => {
  it("une date s'écrit à l'heure d'ALGER (UTC+1, sans heure d'été) : 23 h 30 UTC du 12 est déjà le 13", () => {
    expect(formatAdminDate("2026-11-12T23:30:00.000Z")).toContain("13");
    expect(formatAdminDate("2026-11-12T10:15:00.000Z")).toContain("12");
    expect(formatAdminDate("2026-11-12T10:15:00.000Z")).toContain("2026");
  });

  it("l'heure, quand elle est écrite, est en 24 h (D57) — jamais AM/PM", () => {
    expect(formatAdminDate("2026-11-12T14:05:00.000Z")).not.toMatch(/am|pm/i);
  });

  it("un taux en points de base s'écrit en pour cent, avec ses décimales significatives, et deux taux différents s'écrivent différemment", () => {
    expect(formatBps(250)).not.toBe(formatBps(125));
    expect(formatBps(250)).toContain("%");
    expect(formatBps(250)).toMatch(/2[.,]5/);
    expect(formatBps(125)).toMatch(/1[.,]25/);
    expect(formatBps(0)).toMatch(/^0\s?%$/);
    expect(formatBps(500)).toMatch(/^5\s?%$/);
    expect(formatBps(250)).not.toContain("NaN");
  });
});

// ── Rang 78 (D376, MFA-4, R-7, MF-13, MF-15) — les textes de la MFA d'un administrateur : FRANÇAIS SEUL, dans ce module, aucun catalogue. ⚠ Aucune valeur attendue n'est recopiée : la forme (des chaînes, jamais une fonction qui
// interpole une saisie) se MESURE sur l'objet, et la phrase des 30 s (S-467) se cherche par ses deux termes.
describe("Rang 78 — les textes de la MFA", () => {
  const feuilles = (objet: unknown, chemin = "mfa"): Array<[string, unknown]> =>
    typeof objet === "object" && objet !== null ? Object.entries(objet).flatMap(([cle, valeur]) => feuilles(valeur, `${chemin}.${cle}`)) : [[chemin, objet]];
  const toutes = feuilles(ADMIN_TEXTS.mfa);

  it("le bloc existe et porte plusieurs feuilles (D290 : zéro sur zéro n'est pas une mesure)", () => {
    expect(toutes.length).toBeGreaterThanOrEqual(25);
  });

  it("MF-15 — chaque feuille est une CHAÎNE non vide : aucune fonction, donc aucun texte qui interpole la saisie, un jeton ou un secret", () => {
    for (const [chemin, valeur] of toutes) {
      expect(typeof valeur, chemin).toBe("string");
      expect((valeur as string).trim().length, chemin).toBeGreaterThan(0);
    }
  });

  it("aucune feuille n'est une CLÉ de catalogue (`auth.validation.…`, `auth.errors.…`) : l'étape est en français, pas un identifiant technique", () => {
    for (const [chemin, valeur] of toutes) {
      expect(/^[a-z]+(\.[A-Za-z]+){1,}$/.test(valeur as string), chemin).toBe(false);
      expect((valeur as string).includes("{"), chemin).toBe(false);
    }
  });

  it("MF-13 (S-467) — le refus d'un code dit d'attendre le code SUIVANT et donne les 30 secondes ; l'écran des codes de secours le dit aussi", () => {
    expect(ADMIN_TEXTS.mfa.verify.refused).toMatch(/code suivant/);
    expect(ADMIN_TEXTS.mfa.verify.refused).toMatch(/30/);
    expect(ADMIN_TEXTS.mfa.codes.nextCodeNote).toMatch(/code suivant/);
    expect(ADMIN_TEXTS.mfa.codes.nextCodeNote).toMatch(/30/);
  });

  it("D217 — un refus, une limite de débit et une panne ont TROIS textes différents, et le refus d'inscription n'est pas celui du code de connexion", () => {
    const textes = [ADMIN_TEXTS.mfa.verify.refused, ADMIN_TEXTS.mfa.rateLimited, ADMIN_TEXTS.mfa.unavailable, ADMIN_TEXTS.mfa.enroll.codeRefused, ADMIN_TEXTS.mfa.enroll.firstCodeRefused];
    expect(new Set(textes).size).toBe(textes.length);
  });

  it("aucun texte ne propose « copier » ni « imprimer » les codes : « Je les ai notés » est le seul geste (patron de D359)", () => {
    for (const [chemin, valeur] of toutes) expect(/copier|imprimer/i.test(valeur as string), chemin).toBe(false);
  });
});

describe("Rang 79 (D377, MFA-5) — les textes de la boîte d'approbation avec le code", () => {
  const D = ADMIN_TEXTS.deletions.approveDialog;

  it("la boîte porte le libellé du champ, la phrase qui l'explique et le libellé de l'attente : des CHAÎNES non vides, françaises, pas des clés de catalogue", () => {
    for (const [nom, texte] of Object.entries({ intro: D.code.intro, label: D.code.label, confirming: D.confirming })) {
      expect(typeof texte, nom).toBe("string");
      expect(texte.trim().length, nom).toBeGreaterThan(0);
      expect(/^[a-z]+(\.[A-Za-z]+){1,}$/.test(texte), nom).toBe(false);
      expect(texte.includes("{"), nom).toBe(false);
    }
  });

  it("la phrase d'explication dit qu'un CODE est demandé, et qu'un code de secours convient ; elle n'interpole ni saisie ni secret", () => {
    expect(D.code.intro).toMatch(/code/);
    expect(D.code.intro).toMatch(/secours/);
  });

  it("le titre, la description de l'irréversible et le bouton de confirmation d'avant sont CONSERVÉS (D350)", () => {
    expect(D.title).toBe("Approuver la suppression de ce compte ?");
    expect(D.description(2)).toMatch(/IRRÉVERSIBLE/);
    expect(D.confirm).toBe("Approuver la suppression");
  });

  it("D217 — l'attente, le refus d'un code et la limite de débit ont des textes DIFFÉRENTS (la boîte réutilise ceux de l'étape du code de MFA-4, jamais un texte de panne ni de session expirée)", () => {
    const textes = [D.confirming, ADMIN_TEXTS.mfa.verify.refused, ADMIN_TEXTS.mfa.rateLimited, ADMIN_TEXTS.errors.rights, ADMIN_TEXTS.errors.unknownOutcome];
    expect(new Set(textes).size).toBe(textes.length);
  });
});
