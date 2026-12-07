// Rang 76 (D374, MFA-2) — le verdict du garde des routes ADMIN, drapeau levé : la claim du jeton comparée au facteur LU dans la même relecture (MD-13, MD-I, LA-1 b).
// Le verdict reste PUR (D187) : il reçoit la ligne lue, la claim du jeton et le drapeau, et rend « admis » ou « refusé » — le même refus pour toutes les causes.
import { describe, expect, it } from "vitest";
import { adminAccessVerdict, type AdminAccountRow } from "./admin-access";

const ADMIN = ["ADMIN"];
const INSCRIT = 1_799_000_000_123;
const LU: AdminAccountRow = { role: "ADMIN", status: "ACTIVE", mfaVersion: 2, mfaEnrolledAtMs: INSCRIT };
const LEVE = (claim?: { v: number; at: number }) => ({ enforced: true, claim });
const FERME = (claim?: { v: number; at: number }) => ({ enforced: false, claim });

describe("drapeau levé — la claim est EXIGÉE d'un ADMIN, et comparée au facteur lu", () => {
  it("la claim correspond (version ET date d'inscription) : admis", () => {
    expect(adminAccessVerdict(ADMIN, LU, LEVE({ v: 2, at: INSCRIT }))).toEqual({ ok: true, role: "ADMIN" });
  });

  it("un jeton SANS claim (émis drapeau fermé, ou sans preuve) : refusé", () => {
    expect(adminAccessVerdict(ADMIN, LU, LEVE(undefined))).toEqual({ ok: false });
  });

  it("une version DIFFÉRENTE (remise à zéro puis réinscription) : refusé", () => {
    expect(adminAccessVerdict(ADMIN, LU, LEVE({ v: 1, at: INSCRIT }))).toEqual({ ok: false });
  });

  it("la MÊME version, une date d'inscription DIFFÉRENTE (la renaissance de LA-1, réponse (b)) : refusé", () => {
    expect(adminAccessVerdict(ADMIN, LU, LEVE({ v: 2, at: INSCRIT - 1000 }))).toEqual({ ok: false });
  });

  it("aucun facteur lu (supprimé, jamais inscrit) : refusé, même avec une claim", () => {
    expect(adminAccessVerdict(ADMIN, { role: "ADMIN", status: "ACTIVE", mfaVersion: null, mfaEnrolledAtMs: null }, LEVE({ v: 2, at: INSCRIT }))).toEqual({ ok: false });
    expect(adminAccessVerdict(ADMIN, { role: "ADMIN", status: "ACTIVE" }, LEVE({ v: 2, at: INSCRIT }))).toEqual({ ok: false });
  });

  it("le reste du verdict de D370 tient : un compte suspendu reste refusé, même avec la bonne claim", () => {
    expect(adminAccessVerdict(ADMIN, { ...LU, status: "SUSPENDED" }, LEVE({ v: 2, at: INSCRIT }))).toEqual({ ok: false });
  });

  it("une route « ADMIN ou PRO » (S-454) : un PRO LU n'a pas besoin de claim ; un ADMIN LU, si", () => {
    expect(adminAccessVerdict(["ADMIN", "PRO"], { role: "PRO", status: "ACTIVE", mfaVersion: null, mfaEnrolledAtMs: null }, LEVE(undefined))).toEqual({ ok: true, role: "PRO" });
    expect(adminAccessVerdict(["ADMIN", "PRO"], LU, LEVE(undefined))).toEqual({ ok: false });
  });
});

describe("drapeau FERMÉ — rien ne change (le verdict de D370)", () => {
  it("un ADMIN actif sans claim est admis, avec ou sans facteur", () => {
    expect(adminAccessVerdict(ADMIN, LU, FERME(undefined))).toEqual({ ok: true, role: "ADMIN" });
    expect(adminAccessVerdict(ADMIN, { role: "ADMIN", status: "ACTIVE" }, FERME(undefined))).toEqual({ ok: true, role: "ADMIN" });
  });

  it("sans troisième argument, le verdict est celui du drapeau fermé (les appels de D370 ne changent pas)", () => {
    expect(adminAccessVerdict(ADMIN, { role: "ADMIN", status: "ACTIVE" })).toEqual({ ok: true, role: "ADMIN" });
  });
});
