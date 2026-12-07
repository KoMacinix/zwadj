// Rang 74 (D372, MFA-1) — le vérificateur d'un code, sur un PORT (aucun Prisma) : réserver la tentative AVANT de vérifier (MD-3), ouvrir le secret (MD-4, MD-19), vérifier le TOTP à l'heure
// RENDUE PAR LA BASE (MD-2, R-3), écrire le succès par check-and-set (MD-1), ou consommer un code de secours (MD-5), sinon enregistrer l'échec. Le faux magasin ci-dessous est HONNÊTE (D331) : il rend ce
// qu'on lui a donné et note chaque appel ; il ne fabrique aucun effet.
import { describe, expect, it } from "vitest";
import { hashMfaCode } from "./mfa-codes";
import type { AdminMfaStore, MfaReserveResult } from "./mfa-store.types";
import { deriveMfaKeys, sealSecret } from "./mfa-vault";
import { verifyAdminMfaCode } from "./mfa-verifier";
import { totpAt } from "./totp";

const COMPTE = "018f0000-0000-7000-8000-00000000a001";
const CLES = deriveMfaKeys(Buffer.alloc(32, 11));
const SECRET = Buffer.alloc(20, 3);
// ⚠ Un instant de la BASE volontairement LOIN de l'horloge du processus (2001) : si le vérificateur lisait `Date.now()`, le bon code serait refusé.
const PAS = Math.floor(1_000_000_000 / 30);
const MAINTENANT_BASE = PAS * 30_000 + 5_000;

function magasin(reservation: MfaReserveResult, options: { totpOk?: boolean; backupOk?: boolean } = {}) {
  const appels: string[] = [];
  const succes: Array<[string, number, number]> = [];
  const secours: Array<[string, number, string]> = [];
  const store: AdminMfaStore = {
    async reserveAttempt(userId) {
      appels.push(`reserve:${userId}`);
      return reservation;
    },
    async recordTotpSuccess(userId, version, step) {
      appels.push("totpSuccess");
      succes.push([userId, version, step]);
      return options.totpOk ?? true;
    },
    async consumeBackupCode(userId, version, codeHash) {
      appels.push("backup");
      secours.push([userId, version, codeHash]);
      return options.backupOk ?? true;
    },
    async recordFailure(userId) {
      appels.push(`failure:${userId}`);
      return { locked: false };
    }
  };
  return { store, appels, succes, secours };
}

function reservee(lastUsedStep: number | null = null, cles = CLES): MfaReserveResult {
  const s = sealSecret(cles, COMPTE, SECRET);
  return { reserved: true, secretCiphertext: s.ciphertext, secretNonce: s.nonce, keyVersion: s.keyVersion, version: 4, enrolledAtMs: 1_799_000_000_000, lastUsedStep, failedCount: 1, nowMs: MAINTENANT_BASE };
}

describe("la réservation refusée : rien d'autre n'est appelé", () => {
  it.each(["NO_FACTOR", "LOCKED", "PAUSED"] as const)("%s", async (reason) => {
    const m = magasin({ reserved: false, reason });
    expect(await verifyAdminMfaCode(m.store, CLES, COMPTE, totpAt(SECRET, PAS))).toEqual({ ok: false, reason });
    expect(m.appels).toEqual([`reserve:${COMPTE}`]);
  });
});

describe("un code TOTP", () => {
  it("le bon code, à l'heure DE LA BASE : succès écrit avec la version et le pas lus", async () => {
    const m = magasin(reservee());
    expect(await verifyAdminMfaCode(m.store, CLES, COMPTE, totpAt(SECRET, PAS))).toEqual({ ok: true, method: "TOTP" });
    expect(m.succes).toEqual([[COMPTE, 4, PAS]]);
    expect(m.appels).toEqual([`reserve:${COMPTE}`, "totpSuccess"]);
  });

  it("le bon code saisi avec un espace au milieu", async () => {
    const m = magasin(reservee());
    const code = totpAt(SECRET, PAS);
    expect(await verifyAdminMfaCode(m.store, CLES, COMPTE, `${code.slice(0, 3)} ${code.slice(3)}`)).toEqual({ ok: true, method: "TOTP" });
  });

  it("un mauvais code : l'échec est enregistré, aucun succès écrit", async () => {
    const m = magasin(reservee());
    const faux = totpAt(SECRET, PAS + 5);
    expect(await verifyAdminMfaCode(m.store, CLES, COMPTE, faux)).toEqual({ ok: false, reason: "INVALID" });
    expect(m.appels).toEqual([`reserve:${COMPTE}`, `failure:${COMPTE}`]);
  });

  it("MD-1 — le pas déjà utilisé : refusé comme un mauvais code, sans écrire de succès", async () => {
    const m = magasin(reservee(PAS));
    expect(await verifyAdminMfaCode(m.store, CLES, COMPTE, totpAt(SECRET, PAS))).toEqual({ ok: false, reason: "INVALID" });
    expect(m.succes).toEqual([]);
    expect(m.appels).toContain(`failure:${COMPTE}`);
  });

  it("MD-1 — le check-and-set du succès PERD (une autre requête a pris ce pas) : refusé, échec enregistré", async () => {
    const m = magasin(reservee(), { totpOk: false });
    expect(await verifyAdminMfaCode(m.store, CLES, COMPTE, totpAt(SECRET, PAS))).toEqual({ ok: false, reason: "INVALID" });
    expect(m.appels).toEqual([`reserve:${COMPTE}`, "totpSuccess", `failure:${COMPTE}`]);
  });

  it("MD-19 — le secret ne s'ouvre pas (clé remplacée) : UNREADABLE, jamais une exception, aucun succès", async () => {
    const m = magasin(reservee(null, deriveMfaKeys(Buffer.alloc(32, 12))));
    expect(await verifyAdminMfaCode(m.store, CLES, COMPTE, totpAt(SECRET, PAS))).toEqual({ ok: false, reason: "UNREADABLE" });
    expect(m.succes).toEqual([]);
  });
});

describe("MD-5 — un code de secours", () => {
  it("consommé par son haché (clé de HACHAGE, compte, finalité BACKUP), avec la version lue", async () => {
    const m = magasin(reservee());
    expect(await verifyAdminMfaCode(m.store, CLES, COMPTE, "abcde-fghjk")).toEqual({ ok: true, method: "BACKUP" });
    expect(m.secours).toEqual([[COMPTE, 4, hashMfaCode(CLES.hashing, COMPTE, "BACKUP", "ABCDE-FGHJK")]]);
    expect(m.appels).toEqual([`reserve:${COMPTE}`, "backup"]);
  });

  it("déjà consommé ou inconnu : refusé, échec enregistré", async () => {
    const m = magasin(reservee(), { backupOk: false });
    expect(await verifyAdminMfaCode(m.store, CLES, COMPTE, "ABCDE-FGHJK")).toEqual({ ok: false, reason: "INVALID" });
    expect(m.appels).toEqual([`reserve:${COMPTE}`, "backup", `failure:${COMPTE}`]);
  });
});
