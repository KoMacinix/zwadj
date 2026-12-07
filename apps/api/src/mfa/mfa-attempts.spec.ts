// Rang 74 (D372, MFA-1, MD-3, S-417, LA-2) — LA décision de pause et de verrou, module PUR : l'adaptateur lit la ligne sous `FOR UPDATE` à l'heure de la base et écrit ce que ce module décide.
// La réservation qui porte le compteur à CINQ pose la pause de quinze minutes ; l'ÉCHEC qui porte le compteur à DIX pose le verrou dur (le code juste du dixième essai entre encore) ; un succès remet tout à zéro.
import { describe, expect, it } from "vitest";
import { MFA_LIMITS, MFA_SUCCESS_STATE, decideFailure, decideReservation, type MfaAttemptState } from "./mfa-attempts";

const T0 = new Date("2026-12-06T10:00:00.000Z");
const minutes = (n: number) => new Date(T0.getTime() + n * 60_000);
const etat = (failedCount: number, pausedUntil: Date | null = null, lockedAt: Date | null = null): MfaAttemptState => ({ failedCount, pausedUntil, lockedAt });

describe("les limites (S-417, cadrage § 4 MD-3)", () => {
  it("pause de 15 minutes après 5 échecs, verrou dur après 10, défi de 5 minutes et 5 essais, code d'inscription de 30 minutes", () => {
    expect(MFA_LIMITS).toEqual({
      PAUSE_AFTER_FAILURES: 5,
      PAUSE_MINUTES: 15,
      LOCK_AFTER_FAILURES: 10,
      CHALLENGE_TTL_MINUTES: 5,
      CHALLENGE_MAX_ATTEMPTS: 5,
      ENROLLMENT_CODE_TTL_MINUTES: 30
    });
  });
});

describe("la réservation : compter AVANT de vérifier", () => {
  it.each([0, 1, 2, 3])("compteur %i, ni pause ni verrou : réservée, compteur + 1, aucune pause", (n) => {
    expect(decideReservation(etat(n), T0)).toEqual({ ok: true, failedCount: n + 1, pausedUntil: null });
  });

  it("⛔ la réservation qui porte le compteur à CINQ pose la pause de quinze minutes (à l'heure reçue)", () => {
    expect(decideReservation(etat(4), T0)).toEqual({ ok: true, failedCount: 5, pausedUntil: minutes(15) });
  });

  it("pendant la pause : REFUSÉE (PAUSED), rien ne change — la sixième de vingt requêtes parallèles s'arrête ici", () => {
    expect(decideReservation(etat(5, minutes(15)), T0)).toEqual({ ok: false, reason: "PAUSED" });
    expect(decideReservation(etat(5, minutes(15)), minutes(14))).toEqual({ ok: false, reason: "PAUSED" });
  });

  it("la pause ÉCHUE (à la milliseconde) : réservée de nouveau, la pause passée reste écrite telle quelle", () => {
    expect(decideReservation(etat(5, minutes(15)), minutes(15))).toEqual({ ok: true, failedCount: 6, pausedUntil: minutes(15) });
    expect(decideReservation(etat(8, minutes(15)), minutes(20))).toEqual({ ok: true, failedCount: 9, pausedUntil: minutes(15) });
  });

  it("de 9 à 10 : réservée — le dixième essai se VÉRIFIE (le verrou se pose à l'échec, jamais à la réservation)", () => {
    expect(decideReservation(etat(9, minutes(-30)), T0)).toEqual({ ok: true, failedCount: 10, pausedUntil: minutes(-30) });
  });

  it("compteur au plafond (10) sans verrou écrit (une requête interrompue) : REFUSÉE, LOCKED", () => {
    expect(decideReservation(etat(10), T0)).toEqual({ ok: false, reason: "LOCKED" });
  });

  it("verrouillé : REFUSÉE, quel que soit le compteur", () => {
    expect(decideReservation(etat(0, null, minutes(-1)), T0)).toEqual({ ok: false, reason: "LOCKED" });
    expect(decideReservation(etat(10, null, minutes(-1)), T0)).toEqual({ ok: false, reason: "LOCKED" });
  });
});

describe("l'échec enregistré", () => {
  it.each([1, 4, 5, 9])("compteur %i après réservation : aucun verrou", (n) => {
    expect(decideFailure(etat(n))).toEqual({ lock: false });
  });

  it("⛔ compteur 10 : VERROU dur", () => {
    expect(decideFailure(etat(10))).toEqual({ lock: true });
  });
});

describe("le succès", () => {
  it("remet le compteur, la pause et le verrou à zéro", () => {
    expect(MFA_SUCCESS_STATE).toEqual({ failedCount: 0, pausedUntil: null, lockedAt: null });
  });
});

describe("le calcul de la consigne : vingt réservations successives sur un compteur neuf ⇒ exactement CINQ", () => {
  it("cinq passent, la pause arrête les quinze autres", () => {
    let e = etat(0);
    let reservees = 0;
    for (let i = 0; i < 20; i += 1) {
      const d = decideReservation(e, T0);
      if (d.ok) {
        reservees += 1;
        e = { failedCount: d.failedCount, pausedUntil: d.pausedUntil, lockedAt: null };
      }
    }
    expect(reservees).toBe(5);
    expect(e).toEqual(etat(5, minutes(15)));
  });
});
