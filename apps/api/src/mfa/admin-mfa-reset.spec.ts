// Rang 74 (D372, MFA-1, R-5, S-423, MD-R1) — les arguments du script `admin:mfa-reset` (patron de `staff:rotate-pins`) : `--dry-run`, `--confirmer <nom de la base>`, UNE adresse. Un mauvais appel n'écrit
// rien. La confirmation est CELLE de la rotation (`judgeRotationConfirmation`, importée : une règle, pas une copie).
import { describe, expect, it } from "vitest";
import { judgeRotationConfirmation } from "../staff/staff-pin-rotation";
import { judgeMfaResetConfirmation, parseMfaResetArgs } from "./admin-mfa-reset";

describe("les arguments", () => {
  it.each([
    [["ko@example.dz"], { ok: true, dryRun: false, confirm: null, email: "ko@example.dz" }],
    [["--dry-run", "ko@example.dz"], { ok: true, dryRun: true, confirm: null, email: "ko@example.dz" }],
    [["--", "--confirmer", "zwadj", "ko@example.dz"], { ok: true, dryRun: false, confirm: "zwadj", email: "ko@example.dz" }],
    [["ko@example.dz", "--confirmer=zwadj"], { ok: true, dryRun: false, confirm: "zwadj", email: "ko@example.dz" }]
  ] as const)("%j : lus", (args, attendu) => {
    expect(parseMfaResetArgs(args)).toEqual(attendu);
  });

  it.each([
    [[]],
    [["--dry-run"]],
    [["a@example.dz", "b@example.dz"]],
    [["--confirmer", "ko@example.dz"]],
    [["--confirmer"]],
    [["--dry-run", "--dry-run", "ko@example.dz"]],
    [["--inconnue", "ko@example.dz"]],
    [["--confirmer", "a", "--confirmer", "b", "ko@example.dz"]]
  ] as const)("%j : REFUSÉS", (args) => {
    expect(parseMfaResetArgs(args)).toEqual({ ok: false });
  });
});

describe("la confirmation : celle de la rotation, la même règle", () => {
  it("le module n'en écrit pas une seconde : c'est la MÊME fonction", () => {
    expect(judgeMfaResetConfirmation).toBe(judgeRotationConfirmation);
  });

  it("toute écriture exige le NOM de la base retapé ; `--dry-run` n'en exige aucun", () => {
    expect(judgeMfaResetConfirmation({ dryRun: true, confirm: null }, "zwadj")).toEqual({ ok: true });
    expect(judgeMfaResetConfirmation({ dryRun: false, confirm: null }, "zwadj")).toEqual({ ok: false, reason: "CONFIRMATION_MISSING" });
    expect(judgeMfaResetConfirmation({ dryRun: false, confirm: "zwadj_test" }, "zwadj")).toEqual({ ok: false, reason: "CONFIRMATION_MISMATCH" });
    expect(judgeMfaResetConfirmation({ dryRun: false, confirm: "zwadj" }, "zwadj")).toEqual({ ok: true });
  });
});
