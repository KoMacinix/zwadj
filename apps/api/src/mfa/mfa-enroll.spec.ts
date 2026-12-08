// Rang 77 (D375, MFA-3) — les DÉCISIONS de l'inscription d'un administrateur à la MFA, module PUR : le tirage du secret, sa mise en forme (Base32 groupé, `otpauth://`), l'orchestration de `start` et de
// `confirm` sur des ports. Aucune base, aucune horloge : l'instant est celui que le port rend (MD-5 : celui de la base).
// Les modes : `docs/preuves/D375/modes-de-defaillance.md` (MD-9a, MD-9g, MD-11E, MD-4E, MD-1E, MD-U). Rien n'est imprimé par ce fichier : ni secret, ni code (masquage des pièces, règle des portes § 6).
// ⛔ Aucune valeur attendue n'est écrite de mémoire : le Base32 se dérive de `base32Encode` (l'autorité), le lien de `encodeURIComponent`, le haché de `hashMfaCode`, le code attendu de `totpAt`.
import { describe, expect, it } from "vitest";
import { MFA_BACKUP_CODE_COUNT, hashMfaCode } from "./mfa-codes";
import {
  MFA_TOTP_SECRET_BYTES,
  OTPAUTH_ISSUER,
  confirmMfaEnrollment,
  generateTotpSecret,
  groupBase32,
  otpauthUri,
  startMfaEnrollment,
  type EnrollJudge,
  type MfaEnrollConfirmPorts,
  type MfaEnrollStartPorts
} from "./mfa-enroll";
import type { MfaChallengeReservation } from "./mfa-session";
import { deriveMfaKeys, openSecret, sealSecret } from "./mfa-vault";
import { base32Decode, base32Encode, totpAt, totpStep } from "./totp";

const KEYS = deriveMfaKeys(Buffer.alloc(32, 9));
const USER = "11111111-1111-4111-8111-111111111111";
const AUTRE = "22222222-2222-4222-8222-222222222222";
const HACHE_DEFI = "d".repeat(64);
const MAINTENANT_MS = 1_800_000_000_000;

/** Un aléa déterministe : des octets constants, et un compteur qui ne répète jamais un symbole de suite (dix codes DISTINCTS). */
function alea() {
  let k = 0;
  return { bytes: (n: number) => Buffer.alloc(n, 0x2a), int: (max: number) => k++ % max };
}

const defi = (purpose: string): MfaChallengeReservation => ({ id: "c0000000-0000-4000-8000-000000000001", userId: USER, persistent: true, purpose });

describe("le secret : tirage, Base32 groupé, lien otpauth (MD-U)", () => {
  it("le secret fait vingt octets, tirés par la source qu'on lui passe ; sans source, deux tirages diffèrent", () => {
    expect(MFA_TOTP_SECRET_BYTES).toBe(20);
    const fixe = generateTotpSecret((n) => Buffer.alloc(n, 7));
    expect(fixe.length).toBe(MFA_TOTP_SECRET_BYTES);
    expect(fixe.equals(Buffer.alloc(20, 7))).toBe(true);
    const a = generateTotpSecret();
    const b = generateTotpSecret();
    expect(a.length).toBe(20);
    expect(a.equals(b)).toBe(false);
  });

  it("le Base32 groupé : huit groupes de quatre séparés par UNE espace, sans bourrage, et il se relit en les mêmes octets", () => {
    const secret = generateTotpSecret((n) => Buffer.from(Array.from({ length: n }, (_, i) => (i * 37 + 11) % 256)));
    const groupe = groupBase32(secret);
    const attendu = base32Encode(secret).replace(/=+$/u, "");
    expect(attendu.length).toBe(32);
    expect(groupe.split(" ")).toHaveLength(8);
    for (const g of groupe.split(" ")) expect(g).toMatch(/^[A-Z2-7]{4}$/u);
    expect(groupe.replace(/ /gu, "")).toBe(attendu);
    expect(groupe).not.toContain("=");
    expect(base32Decode(groupe).equals(secret)).toBe(true);
  });

  it("le lien : étiquette encodée, émetteur, et les paramètres que Zwadj vérifie (SHA1, six chiffres, 30 s) ; le secret y est SANS espaces", () => {
    const secret = Buffer.alloc(20, 0x2a);
    const etiquette = "aya.b+x@example.dz";
    const lien = otpauthUri(etiquette, secret);
    const [chemin = "", requete = ""] = lien.split("?");
    expect(chemin).toBe(`otpauth://totp/${encodeURIComponent(OTPAUTH_ISSUER)}:${encodeURIComponent(etiquette)}`);
    const params = new Map(requete.split("&").map((p) => p.split("=") as [string, string]));
    expect(params.get("secret")).toBe(base32Encode(secret).replace(/=+$/u, ""));
    expect(params.get("issuer")).toBe(encodeURIComponent(OTPAUTH_ISSUER));
    expect(params.get("algorithm")).toBe("SHA1");
    expect(params.get("digits")).toBe("6");
    expect(params.get("period")).toBe("30");
    expect([...params.keys()].sort()).toEqual(["algorithm", "digits", "issuer", "period", "secret"]);
  });
});

describe("start — l'orchestration (MD-9a, MD-9g, MD-11E, MD-4E)", () => {
  function ports(reserve: MfaChallengeReservation | null, start: MfaEnrollStartPorts["start"]) {
    const appels = { reserve: 0, start: 0, dummy: 0 };
    const p: MfaEnrollStartPorts = {
      reserveChallenge: async () => {
        appels.reserve += 1;
        return reserve;
      },
      start: async (input) => {
        appels.start += 1;
        return start(input);
      },
      payDummyCost: () => {
        appels.dummy += 1;
      }
    };
    return { p, appels };
  }

  it("drapeau FERMÉ : refus, AUCUN port lu ni écrit (pas même la réservation du défi), un calcul factice payé", async () => {
    const { p, appels } = ports(defi("ENROLL"), async () => ({ ok: true, label: "x" }));
    expect(await startMfaEnrollment(false, p, KEYS, HACHE_DEFI, "ABCD-EFGH-JKMN", alea())).toEqual({ ok: false });
    expect(appels).toEqual({ reserve: 0, start: 0, dummy: 1 });
  });

  it("défi inconnu, expiré ou épuisé (la réservation rend null) : refus, UN calcul factice, `start` jamais appelé", async () => {
    const { p, appels } = ports(null, async () => ({ ok: true, label: "x" }));
    expect(await startMfaEnrollment(true, p, KEYS, HACHE_DEFI, "ABCD-EFGH-JKMN", alea())).toEqual({ ok: false });
    expect(appels).toEqual({ reserve: 1, start: 0, dummy: 1 });
  });

  it("⛔ MD-9g — un défi de finalité VERIFY à `start` : refus, UN calcul factice, `start` jamais appelé", async () => {
    const { p, appels } = ports(defi("VERIFY"), async () => ({ ok: true, label: "x" }));
    expect(await startMfaEnrollment(true, p, KEYS, HACHE_DEFI, "ABCD-EFGH-JKMN", alea())).toEqual({ ok: false });
    expect(appels).toEqual({ reserve: 1, start: 0, dummy: 1 });
  });

  it("le port refuse (code faux, compte inéligible, facteur existant…) : le MÊME refus, le calcul RÉEL a été payé — aucun calcul factice de plus", async () => {
    const { p, appels } = ports(defi("ENROLL"), async () => ({ ok: false }));
    expect(await startMfaEnrollment(true, p, KEYS, HACHE_DEFI, "ABCD-EFGH-JKMN", alea())).toEqual({ ok: false });
    expect(appels).toEqual({ reserve: 1, start: 1, dummy: 0 });
  });

  it("succès : le haché du code est celui de `hashMfaCode(ENROLLMENT)` du COMPTE du défi, la saisie est normalisée ; le secret rendu est celui qui est SCELLÉ pour ce compte", async () => {
    let vu: Parameters<MfaEnrollStartPorts["start"]>[0] | null = null;
    const { p, appels } = ports(defi("ENROLL"), async (input) => {
      vu = input;
      return { ok: true, label: "aya.b+x@example.dz" };
    });
    const r = await startMfaEnrollment(true, p, KEYS, HACHE_DEFI, "  abcd-efgh jkmn ", alea());
    expect(appels).toEqual({ reserve: 1, start: 1, dummy: 0 });
    if (!r.ok || vu === null) throw new Error("succès attendu");
    const entree = vu as Parameters<MfaEnrollStartPorts["start"]>[0];
    expect(entree.userId).toBe(USER);
    expect(entree.challengeId).toBe(defi("ENROLL").id);
    expect(entree.codeHash).toBe(hashMfaCode(KEYS.hashing, USER, "ENROLLMENT", "ABCD-EFGH-JKMN"));
    expect(entree.codeHash).not.toBe(hashMfaCode(KEYS.hashing, AUTRE, "ENROLLMENT", "ABCD-EFGH-JKMN"));
    expect(entree.codeHash).not.toBe(hashMfaCode(KEYS.hashing, USER, "BACKUP", "ABCD-EFGH-JKMN"));
    // MD-4E : le secret scellé s'ouvre pour CE compte, et seulement lui ; il donne les octets que le Base32 rendu décode.
    const ouvert = openSecret(KEYS, USER, entree.sealed.keyVersion, entree.sealed.ciphertext, entree.sealed.nonce);
    expect(ouvert).not.toBeNull();
    expect(openSecret(KEYS, AUTRE, entree.sealed.keyVersion, entree.sealed.ciphertext, entree.sealed.nonce)).toBeNull();
    expect(base32Decode(r.secret).equals(ouvert as Buffer)).toBe(true);
    expect(r.secret).toBe(groupBase32(ouvert as Buffer));
    expect(r.otpauthUrl).toBe(otpauthUri("aya.b+x@example.dz", ouvert as Buffer));
  });
});

describe("confirm — l'orchestration et le juge (MD-9g, MD-11E, MD-1E, MD-4E)", () => {
  const SESSION = { refreshTokenHash: "r".repeat(64), expiresAt: new Date(MAINTENANT_MS + 86_400_000) };

  function ports(reserve: MfaChallengeReservation | null, confirm: MfaEnrollConfirmPorts["confirm"]) {
    const appels = { reserve: 0, confirm: 0, dummy: 0 };
    const p: MfaEnrollConfirmPorts = {
      reserveChallenge: async () => {
        appels.reserve += 1;
        return reserve;
      },
      confirm: async (input) => {
        appels.confirm += 1;
        return confirm(input);
      },
      payDummyCost: () => {
        appels.dummy += 1;
      }
    };
    return { p, appels };
  }

  /** Un secret en attente scellé pour `userId`, tel que l'adaptateur le lirait, et le juge appelé comme lui. */
  function attente(userId: string, secret: Buffer) {
    const s = sealSecret(KEYS, userId, secret);
    return { secretCiphertext: s.ciphertext, secretNonce: s.nonce, keyVersion: s.keyVersion, nowMs: MAINTENANT_MS };
  }

  it("drapeau FERMÉ, défi inconnu, défi VERIFY : refus, `confirm` jamais appelé, UN calcul factice", async () => {
    for (const [enforced, reserve] of [[false, defi("ENROLL")], [true, null], [true, defi("VERIFY")]] as const) {
      const { p, appels } = ports(reserve, async () => ({ ok: false }));
      expect(await confirmMfaEnrollment(enforced, p, KEYS, HACHE_DEFI, "123456", SESSION, alea())).toEqual({ ok: false });
      expect(appels.confirm).toBe(0);
      expect(appels.dummy).toBe(1);
    }
  });

  it("le port refuse AVANT d'appeler le juge (compte inéligible, aucune inscription…) : UN calcul factice, et c'est tout", async () => {
    const { p, appels } = ports(defi("ENROLL"), async () => ({ ok: false }));
    expect(await confirmMfaEnrollment(true, p, KEYS, HACHE_DEFI, "123456", SESSION, alea())).toEqual({ ok: false });
    expect(appels).toEqual({ reserve: 1, confirm: 1, dummy: 1 });
  });

  it("le juge rend le MÊME refus pour un code faux, un code mal formé, un secret d'un autre compte, une clé illisible — et le calcul RÉEL a été payé (aucun factice)", async () => {
    const secret = Buffer.alloc(20, 0x55);
    const bon = totpAt(secret, totpStep(MAINTENANT_MS));
    const cas: Array<[string, string, ReturnType<typeof attente>]> = [
      ["code faux", totpAt(secret, totpStep(MAINTENANT_MS) + 50), attente(USER, secret)],
      ["code mal formé", "12ab56", attente(USER, secret)],
      ["secret scellé pour un autre compte", bon, attente(AUTRE, secret)],
      ["nonce altéré", bon, { ...attente(USER, secret), secretNonce: Buffer.alloc(12, 1) }]
    ];
    for (const [nom, code, pending] of cas) {
      let verdict: ReturnType<EnrollJudge> | null = null;
      const { p, appels } = ports(defi("ENROLL"), async (input) => {
        verdict = input.judge(pending);
        return { ok: false };
      });
      expect(await confirmMfaEnrollment(true, p, KEYS, HACHE_DEFI, code, SESSION, alea()), nom).toEqual({ ok: false });
      expect(verdict, nom).toEqual({ ok: false });
      expect(appels.dummy, `${nom} : le calcul réel a été payé`).toBe(0);
    }
  });

  it("⛔ MD-1E — le juge accepte le code du pas COURANT et le rend (le pas à inscrire) ; il tolère un pas de part et d'autre, pas deux ; les espaces de la saisie sont tolérés", async () => {
    const secret = Buffer.alloc(20, 0x55);
    const pas = totpStep(MAINTENANT_MS);
    for (const [decalage, attendu] of [[0, true], [-1, true], [1, true], [-2, false], [2, false]] as const) {
      let verdict: ReturnType<EnrollJudge> | null = null;
      const { p } = ports(defi("ENROLL"), async (input) => {
        verdict = input.judge(attente(USER, secret));
        return { ok: false };
      });
      const code = totpAt(secret, pas + decalage);
      await confirmMfaEnrollment(true, p, KEYS, HACHE_DEFI, ` ${code.slice(0, 3)} ${code.slice(3)} `, SESSION, alea());
      const v = verdict as ReturnType<EnrollJudge> | null;
      expect(v?.ok, `décalage ${decalage}`).toBe(attendu);
      if (v?.ok) expect(v.step).toBe(pas + decalage);
    }
  });

  it("succès : le port reçoit la session, le défi, l'habitude `persistent` ; le juge rend dix hachés de codes de secours LIÉS AU COMPTE, et les dix codes en clair ne sortent que par la réponse", async () => {
    const secret = Buffer.alloc(20, 0x55);
    const code = totpAt(secret, totpStep(MAINTENANT_MS));
    let recu: Parameters<MfaEnrollConfirmPorts["confirm"]>[0] | null = null;
    let juge: ReturnType<EnrollJudge> | null = null;
    const { p, appels } = ports(defi("ENROLL"), async (input) => {
      recu = input;
      juge = input.judge(attente(USER, secret));
      return { ok: true, claim: { v: 1, at: MAINTENANT_MS } };
    });
    const r = await confirmMfaEnrollment(true, p, KEYS, HACHE_DEFI, code, SESSION, alea());
    expect(appels).toEqual({ reserve: 1, confirm: 1, dummy: 0 });
    if (!r.ok || recu === null || juge === null) throw new Error("succès attendu");
    const entree = recu as Parameters<MfaEnrollConfirmPorts["confirm"]>[0];
    expect(entree).toMatchObject({ userId: USER, challengeId: defi("ENROLL").id, persistent: true, session: SESSION });
    expect(r).toMatchObject({ userId: USER, persistent: true, claim: { v: 1, at: MAINTENANT_MS } });
    expect(r.backupCodes).toHaveLength(MFA_BACKUP_CODE_COUNT);
    expect(new Set(r.backupCodes).size).toBe(MFA_BACKUP_CODE_COUNT);
    const v = juge as ReturnType<EnrollJudge>;
    if (!v.ok) throw new Error("juge : succès attendu");
    expect(v.step).toBe(totpStep(MAINTENANT_MS));
    expect(v.backupCodeHashes).toEqual(r.backupCodes.map((c) => hashMfaCode(KEYS.hashing, USER, "BACKUP", c)));
    for (const c of r.backupCodes) expect(v.backupCodeHashes).not.toContain(c);
    // la forme : XXXXX-XXXXX, sans 0/O/1/I/L
    for (const c of r.backupCodes) expect(c).toMatch(/^[2-9A-HJKMNP-Z]{5}-[2-9A-HJKMNP-Z]{5}$/u);
  });
});
