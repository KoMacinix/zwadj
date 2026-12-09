// Rang 76 (D374, MFA-2) — le module PUR des décisions de la session d'un administrateur : le défi au login, la vérification d'un défi, la claim prise à la réservation, le verdict du
// renouvellement. Joué en millisecondes, sans base (D187) : c'est ce qui permet de le NEUTRALISER à chaque passage (`neutralisation/neutralize-r76.py`).
import { describe, expect, it, vi } from "vitest";
import {
  challengePurpose,
  decideStepUp,
  loginNeedsMfa,
  payMfaDummyCost,
  refreshMfaVerdict,
  verifyCodeWithClaim,
  verifyMfaChallenge,
  type MfaStepUpPorts,
  type MfaVerifyPorts
} from "./mfa-session";
import type { AdminMfaStore, MfaReserveResult } from "./mfa-store.types";
import { deriveMfaKeys, sealSecret } from "./mfa-vault";
import { totpAt, totpStep } from "./totp";

const CLES = deriveMfaKeys(Buffer.alloc(32, 7));
const SECRET = Buffer.alloc(20, 0x41);
const COMPTE = "0190e8b6-0000-7000-8000-0000000000aa";
const MAINTENANT = 1_800_000_000_000;
const INSCRIT = 1_799_000_000_123;

describe("le défi au login (MD-A, MD-A2, MD-B)", () => {
  it("drapeau levé : un ADMIN doit passer par un défi ; un CLIENT et un PRO jamais", () => {
    expect(loginNeedsMfa(true, "ADMIN")).toBe(true);
    expect(loginNeedsMfa(true, "CLIENT")).toBe(false);
    expect(loginNeedsMfa(true, "PRO")).toBe(false);
  });

  it("drapeau fermé : PERSONNE ne voit de défi, pas même un ADMIN", () => {
    expect(loginNeedsMfa(false, "ADMIN")).toBe(false);
    expect(loginNeedsMfa(false, "CLIENT")).toBe(false);
  });

  it("la finalité : VERIFY si le compte a un facteur, ENROLL sinon", () => {
    expect(challengePurpose(true)).toBe("VERIFY");
    expect(challengePurpose(false)).toBe("ENROLL");
  });
});

/** Des ports qui rendent ce qu'on leur dit, et COMPTENT : la vérification réelle et le calcul factice. */
function ports(over: Partial<{ reservation: Awaited<ReturnType<MfaVerifyPorts["reserveChallenge"]>>; compte: { role: string; status: string } | null; code: boolean }> = {}) {
  const reserveChallenge = vi.fn(async () => (over.reservation === undefined ? { id: "d1", userId: COMPTE, persistent: true, purpose: "VERIFY" } : over.reservation));
  const readAccount = vi.fn(async () => (over.compte === undefined ? { role: "ADMIN", status: "ACTIVE" } : over.compte));
  const verifyCode = vi.fn(async () => (over.code === false ? ({ ok: false } as const) : ({ ok: true, claim: { v: 3, at: INSCRIT } } as const)));
  const payDummyCost = vi.fn((_code: string) => undefined);
  const p = { reserveChallenge, readAccount, verifyCode, payDummyCost } satisfies MfaVerifyPorts;
  return p;
}

describe("la vérification d'un défi (MD-10, MD-11, MD-F, MD-G)", () => {
  it("le cas nominal : le défi, le compte, le code — la session est due, avec la claim de la vérification", async () => {
    const p = ports();
    expect(await verifyMfaChallenge(true, p, "h", "123456")).toEqual({ ok: true, challengeId: "d1", userId: COMPTE, persistent: true, claim: { v: 3, at: INSCRIT } });
    expect(p.reserveChallenge).toHaveBeenCalledWith("h");
  });

  it("un défi inconnu, expiré, consommé ou épuisé (la réservation ne rend rien) : refusé, le calcul factice PAYÉ, aucune vérification", async () => {
    const p = ports({ reservation: null });
    expect(await verifyMfaChallenge(true, p, "h", "123456")).toEqual({ ok: false });
    expect(p.payDummyCost).toHaveBeenCalledTimes(1);
    expect(p.verifyCode).not.toHaveBeenCalled();
    expect(p.readAccount).not.toHaveBeenCalled();
  });

  it("un défi d'INSCRIPTION présenté à la vérification : refusé (MFA-3 seul le consomme)", async () => {
    const p = ports({ reservation: { id: "d1", userId: COMPTE, persistent: true, purpose: "ENROLL" } });
    expect(await verifyMfaChallenge(true, p, "h", "123456")).toEqual({ ok: false });
    expect(p.verifyCode).not.toHaveBeenCalled();
    expect(p.payDummyCost).toHaveBeenCalledTimes(1);
  });

  it("le compte relu n'est plus un ADMIN actif (rétrogradé, suspendu, disparu) : refusé, le calcul factice payé", async () => {
    for (const compte of [{ role: "CLIENT", status: "ACTIVE" }, { role: "ADMIN", status: "SUSPENDED" }, null]) {
      const p = ports({ compte });
      expect(await verifyMfaChallenge(true, p, "h", "123456"), JSON.stringify(compte)).toEqual({ ok: false });
      expect(p.verifyCode, JSON.stringify(compte)).not.toHaveBeenCalled();
      expect(p.payDummyCost, JSON.stringify(compte)).toHaveBeenCalledTimes(1);
    }
  });

  it("un code faux : refusé, sans calcul factice (la vérification a payé le calcul réel)", async () => {
    const p = ports({ code: false });
    expect(await verifyMfaChallenge(true, p, "h", "123456")).toEqual({ ok: false });
    expect(p.verifyCode).toHaveBeenCalledTimes(1);
    expect(p.payDummyCost).not.toHaveBeenCalled();
  });

  it("drapeau FERMÉ : refusé sans même réserver le défi (aucun défi ne peut exister), le calcul factice payé", async () => {
    const p = ports();
    expect(await verifyMfaChallenge(false, p, "h", "123456")).toEqual({ ok: false });
    expect(p.reserveChallenge).not.toHaveBeenCalled();
    expect(p.payDummyCost).toHaveBeenCalledTimes(1);
  });

  it("MD-11 : EXACTEMENT un calcul (réel OU factice) est payé par issue", async () => {
    const cas = [ports(), ports({ reservation: null }), ports({ code: false }), ports({ compte: null }), ports({ reservation: { id: "x", userId: COMPTE, persistent: false, purpose: "ENROLL" } })];
    for (const p of cas) {
      await verifyMfaChallenge(true, p, "h", "123456");
      expect(p.verifyCode.mock.calls.length + p.payDummyCost.mock.calls.length).toBe(1);
    }
  });
});

/** Un magasin en mémoire, pour la vérification qui CAPTURE la réservation (LA-1). */
function magasin(reservation: MfaReserveResult): AdminMfaStore & { succes: ReturnType<typeof vi.fn> } {
  const succes = vi.fn(async () => true);
  return {
    reserveAttempt: vi.fn(async () => reservation),
    recordTotpSuccess: succes,
    consumeBackupCode: vi.fn(async () => false),
    recordFailure: vi.fn(async () => ({ locked: false })),
    succes
  };
}

function reserve(version = 2, enrolledAtMs = INSCRIT): MfaReserveResult {
  const s = sealSecret(CLES, COMPTE, SECRET);
  return { reserved: true, secretCiphertext: s.ciphertext, secretNonce: s.nonce, keyVersion: s.keyVersion, version, enrolledAtMs, lastUsedStep: null, failedCount: 1, nowMs: MAINTENANT };
}

describe("la claim vient de la RÉSERVATION qui a vérifié le code (LA-1, LA-1 b)", () => {
  it("le bon code : la claim est la version ET la date d'inscription LUES à la réservation", async () => {
    const m = magasin(reserve(2, INSCRIT));
    expect(await verifyCodeWithClaim(m, CLES, COMPTE, totpAt(SECRET, totpStep(MAINTENANT)), () => undefined)).toEqual({ ok: true, claim: { v: 2, at: INSCRIT } });
  });

  it("un code faux : refusé, aucune claim", async () => {
    const m = magasin(reserve());
    expect(await verifyCodeWithClaim(m, CLES, COMPTE, totpAt(SECRET, totpStep(MAINTENANT) + 50), () => undefined)).toEqual({ ok: false });
  });

  it("une réservation REFUSÉE (pause, verrou, aucun facteur) : refusé, et le calcul factice PAYÉ (aucun calcul réel n'a eu lieu)", async () => {
    for (const reason of ["NO_FACTOR", "PAUSED", "LOCKED"] as const) {
      const m = magasin({ reserved: false, reason });
      const factice = vi.fn();
      expect(await verifyCodeWithClaim(m, CLES, COMPTE, "123456", factice), reason).toEqual({ ok: false });
      expect(factice, reason).toHaveBeenCalledTimes(1);
    }
  });

  it("une réservation ACCEPTÉE ne paie pas de calcul factice (le calcul réel est payé)", async () => {
    const factice = vi.fn();
    await verifyCodeWithClaim(magasin(reserve()), CLES, COMPTE, "123456", factice);
    expect(factice).not.toHaveBeenCalled();
  });
});

describe("le calcul factice", () => {
  it("il calcule (un TOTP de la fenêtre et un haché de code de secours) sans lever, quelle que soit la saisie", () => {
    for (const saisie of ["123456", "ABCDE-FGHJK", "", "x".repeat(40)]) expect(() => payMfaDummyCost(CLES, saisie), saisie).not.toThrow();
  });
});

describe("le verdict du renouvellement (MD-6, LA-3, LA-4)", () => {
  const FACTEUR = { v: 2, at: INSCRIT };

  it("drapeau levé, un ADMIN dont la ligne porte une preuve POSTÉRIEURE à son facteur : accepté, avec la claim du facteur courant", () => {
    expect(refreshMfaVerdict({ enforced: true, role: "ADMIN", mfaVerifiedAtMs: INSCRIT + 60_000, factor: FACTEUR })).toEqual({ ok: true, claim: FACTEUR });
  });

  it("drapeau levé, un ADMIN dont la ligne n'a AUCUNE preuve (promu, ou d'avant la levée) : refusé", () => {
    expect(refreshMfaVerdict({ enforced: true, role: "ADMIN", mfaVerifiedAtMs: null, factor: FACTEUR })).toEqual({ ok: false });
  });

  it("drapeau levé, un ADMIN sans facteur (remis à zéro) : refusé, même avec une preuve", () => {
    expect(refreshMfaVerdict({ enforced: true, role: "ADMIN", mfaVerifiedAtMs: INSCRIT + 60_000, factor: null })).toEqual({ ok: false });
  });

  it("drapeau levé, une preuve ANTÉRIEURE à l'inscription du facteur courant (MD-6 e) : refusé", () => {
    expect(refreshMfaVerdict({ enforced: true, role: "ADMIN", mfaVerifiedAtMs: INSCRIT - 1, factor: FACTEUR })).toEqual({ ok: false });
  });

  it("un CLIENT ou un PRO : accepté sans claim, quel que soit le drapeau", () => {
    for (const enforced of [true, false]) {
      expect(refreshMfaVerdict({ enforced, role: "CLIENT", mfaVerifiedAtMs: null, factor: null })).toEqual({ ok: true, claim: undefined });
      expect(refreshMfaVerdict({ enforced, role: "PRO", mfaVerifiedAtMs: null, factor: null })).toEqual({ ok: true, claim: undefined });
    }
  });

  it("drapeau FERMÉ : un ADMIN sans preuve est accepté sans claim (rien ne change)", () => {
    expect(refreshMfaVerdict({ enforced: false, role: "ADMIN", mfaVerifiedAtMs: null, factor: null })).toEqual({ ok: true, claim: undefined });
  });
});

// ── Rang 79 (D377, MFA-5) — l'ÉTAPE SUPPLÉMENTAIRE avant l'approbation irréversible d'une suppression de compte ───────────────────────────────────────────────────────────
function portsStepUp(over: Partial<{ code: boolean }> = {}) {
  const verifyCode = vi.fn(async (_userId: string, _code: string) => (over.code === false ? ({ ok: false } as const) : ({ ok: true, claim: { v: 3, at: INSCRIT } } as const)));
  const payDummyCost = vi.fn((_code: string) => undefined);
  return { verifyCode, payDummyCost } satisfies MfaStepUpPorts;
}

describe("l'étape supplémentaire (MD-8, S5-1, S5-11, U5-1, U5-2)", () => {
  it("drapeau FERMÉ : aucun code demandé, aucun code LU, aucun vérificateur appelé, aucun calcul payé — avec ou sans code fourni", async () => {
    for (const code of [undefined, "123456", "AAAAA-BBBBB", ""]) {
      const p = portsStepUp();
      expect(await decideStepUp(false, p, COMPTE, code), String(code)).toEqual({ ok: true, verified: false });
      expect(p.verifyCode, String(code)).not.toHaveBeenCalled();
      expect(p.payDummyCost, String(code)).not.toHaveBeenCalled();
    }
  });

  it("⛔ drapeau LEVÉ, code ABSENT : refusé, AUCUN vérificateur appelé (un code absent n'est pas une tentative : la réservation n'a pas lieu), UN calcul factice payé", async () => {
    const p = portsStepUp();
    expect(await decideStepUp(true, p, COMPTE, undefined)).toEqual({ ok: false });
    expect(p.verifyCode).not.toHaveBeenCalled();
    expect(p.payDummyCost).toHaveBeenCalledTimes(1);
  });

  it("drapeau levé, code présent et JUSTE : accepté, `verified: true`, le vérificateur est appelé avec l'ADMIN et la saisie, tels quels ; ce niveau ne paie aucun calcul factice", async () => {
    const p = portsStepUp();
    expect(await decideStepUp(true, p, COMPTE, "123456")).toEqual({ ok: true, verified: true });
    expect(p.verifyCode).toHaveBeenCalledTimes(1);
    expect(p.verifyCode).toHaveBeenCalledWith(COMPTE, "123456");
    expect(p.payDummyCost).not.toHaveBeenCalled();
  });

  it("⛔ drapeau levé, code présent et FAUX : refusé, rien n'est dit de la cause", async () => {
    const p = portsStepUp({ code: false });
    expect(await decideStepUp(true, p, COMPTE, "000000")).toEqual({ ok: false });
    expect(p.verifyCode).toHaveBeenCalledTimes(1);
  });

  it("un code de SECOURS passe par le même vérificateur que le code de l'application (la saisie n'est pas interprétée ici)", async () => {
    const p = portsStepUp();
    expect(await decideStepUp(true, p, COMPTE, "AAAAA-BBBBB")).toEqual({ ok: true, verified: true });
    expect(p.verifyCode).toHaveBeenCalledWith(COMPTE, "AAAAA-BBBBB");
  });

  it("le verdict est le MÊME objet de refus pour toutes les causes (code absent, faux), et ne se partage pas : muter l'un ne change pas l'autre", async () => {
    const absent = await decideStepUp(true, portsStepUp(), COMPTE, undefined);
    const faux = await decideStepUp(true, portsStepUp({ code: false }), COMPTE, "000000");
    expect(JSON.stringify(absent)).toBe(JSON.stringify(faux));
    expect(absent).not.toBe(faux);
  });
});
