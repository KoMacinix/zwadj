// Rang 74 (D372, MFA-1, MD-14, MD-16) — les lignes de journal de la MFA, module PUR (patron d'`admin-audit.ts` et de `staff-pin-rotation.ts`) : la charge utile d'`audit_logs.create`, écrite par
// l'adaptateur DANS la transaction de l'acte. ⛔ Aucune ligne ne porte un code, un secret, un haché, une adresse : des nombres et des booléens. Une entrée incomprise LÈVE (elle ne s'écrit pas à moitié).
import { describe, expect, it } from "vitest";
import {
  MFA_AUDIT_ACTION,
  mfaBackupUsedEntry,
  mfaEnrollEntry,
  mfaEnrollmentCodeIssueEntry,
  mfaLockEntry,
  mfaResetEntry,
  mfaStepUpEntry,
  mfaVerifyFailedEntry
} from "./mfa-audit";

const COMPTE = "018f0000-0000-7000-8000-00000000a001";

describe("les sept actions", () => {
  it("leurs noms, dans le domaine « mfa. »", () => {
    expect(MFA_AUDIT_ACTION).toEqual({
      ENROLL: "mfa.enroll",
      VERIFY_FAILED: "mfa.verify_failed",
      LOCK: "mfa.lock",
      BACKUP_USED: "mfa.backup_used",
      RESET: "mfa.reset",
      STEPUP: "mfa.stepup",
      ENROLLMENT_CODE_ISSUE: "mfa.enrollment_code_issue"
    });
  });
});

describe("les entrées de l'administrateur lui-même (acteur = le compte, rôle ADMIN)", () => {
  it("un échec de vérification : le compteur après l'échec", () => {
    expect(mfaVerifyFailedEntry(COMPTE, 3)).toEqual({
      actorId: COMPTE,
      actorRole: "ADMIN",
      action: "mfa.verify_failed",
      entityType: "user",
      entityId: COMPTE,
      before: {},
      after: { failedCount: 3 }
    });
  });

  it("le verrou dur", () => {
    expect(mfaLockEntry(COMPTE, 10)).toEqual({
      actorId: COMPTE,
      actorRole: "ADMIN",
      action: "mfa.lock",
      entityType: "user",
      entityId: COMPTE,
      before: { locked: false },
      after: { locked: true, failedCount: 10 }
    });
  });

  it("un code de secours consommé : combien il en reste", () => {
    expect(mfaBackupUsedEntry(COMPTE, 9)).toMatchObject({ actorId: COMPTE, action: "mfa.backup_used", after: { remainingBackupCodes: 9 } });
  });

  it("l'inscription confirmée (MFA-3) et le code avant l'approbation (MFA-5) : construits ici, écrits par leurs lots", () => {
    expect(mfaEnrollEntry(COMPTE)).toMatchObject({ actorId: COMPTE, action: "mfa.enroll", entityId: COMPTE, after: { enrolled: true } });
    expect(mfaStepUpEntry(COMPTE, "018f0000-0000-7000-8000-0000000000d1")).toMatchObject({
      actorId: COMPTE,
      action: "mfa.stepup",
      entityType: "account_deletion_request",
      entityId: "018f0000-0000-7000-8000-0000000000d1"
    });
  });
});

describe("les entrées d'un script (acteur SCRIPT, aucun compte n'agit)", () => {
  it("la délivrance d'un code d'inscription : AUCUN code ni haché", () => {
    expect(mfaEnrollmentCodeIssueEntry(COMPTE)).toEqual({
      actorId: null,
      actorRole: "SCRIPT",
      action: "mfa.enrollment_code_issue",
      entityType: "user",
      entityId: COMPTE,
      before: {},
      after: { liveEnrollmentCodes: 1 }
    });
  });

  it("la remise à zéro : ce qui a été effacé, en nombres", () => {
    expect(
      mfaResetEntry(COMPTE, { factorVersion: 2, backupCodes: 9, enrollments: 0, challenges: 1, enrollmentCodes: 1, refreshTokensRevoked: 3 })
    ).toEqual({
      actorId: null,
      actorRole: "SCRIPT",
      action: "mfa.reset",
      entityType: "user",
      entityId: COMPTE,
      before: { factorVersion: 2, backupCodes: 9, enrollments: 0, challenges: 1, enrollmentCodes: 1, refreshTokensRevoked: 3 },
      after: { factor: false, backupCodes: 0, enrollments: 0, challenges: 0, enrollmentCodes: 0 }
    });
  });

  it("la remise à zéro sans facteur : `factorVersion` nul", () => {
    expect(mfaResetEntry(COMPTE, { factorVersion: null, backupCodes: 0, enrollments: 1, challenges: 0, enrollmentCodes: 0, refreshTokensRevoked: 0 }).before.factorVersion).toBeNull();
  });
});

describe("une entrée incomprise LÈVE", () => {
  it.each([
    ["un compte vide", () => mfaVerifyFailedEntry("", 1)],
    ["un compteur négatif", () => mfaVerifyFailedEntry(COMPTE, -1)],
    ["un compteur non entier", () => mfaLockEntry(COMPTE, 9.5)],
    ["un reste négatif", () => mfaBackupUsedEntry(COMPTE, -1)],
    ["une remise à zéro qui n'a RIEN fait (une trace sans acte)", () => mfaResetEntry(COMPTE, { factorVersion: null, backupCodes: 0, enrollments: 0, challenges: 0, enrollmentCodes: 0, refreshTokensRevoked: 0 })],
    ["une remise à zéro au nombre négatif", () => mfaResetEntry(COMPTE, { factorVersion: 1, backupCodes: -2, enrollments: 0, challenges: 0, enrollmentCodes: 0, refreshTokensRevoked: 0 })]
  ])("%s", (_nom, f) => {
    expect(f).toThrow();
  });
});

describe("⛔ MD-14 — aucune entrée ne porte une chaîne qui ressemble à un code ou à un haché", () => {
  it("toutes les valeurs de `before` et `after` sont des nombres, des booléens ou `null`", () => {
    const toutes = [
      mfaVerifyFailedEntry(COMPTE, 1),
      mfaLockEntry(COMPTE, 10),
      mfaBackupUsedEntry(COMPTE, 2),
      mfaEnrollEntry(COMPTE),
      mfaStepUpEntry(COMPTE, COMPTE),
      mfaEnrollmentCodeIssueEntry(COMPTE),
      mfaResetEntry(COMPTE, { factorVersion: 1, backupCodes: 1, enrollments: 0, challenges: 0, enrollmentCodes: 0, refreshTokensRevoked: 0 })
    ];
    for (const e of toutes) {
      for (const v of [...Object.values(e.before), ...Object.values(e.after)]) {
        expect(v === null || typeof v === "number" || typeof v === "boolean", `${e.action} : ${String(v)}`).toBe(true);
      }
    }
  });
});
