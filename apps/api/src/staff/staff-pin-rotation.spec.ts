// LA ROTATION DU SECRET DU PIN, PAR EFFACEMENT — rang 59 (D357, R-2). Joué SANS base : une base ABSTRAITE (des espions qui enregistrent, dans l'ORDRE, ce que le module lui demande). La base réelle tranche dans
// `test/int/staff-pin-rotation.int-spec.ts`.
//
// ⛔ CE QUE CE FICHIER MESURE :
//   · les CINQ colonnes effacées sont celles que la consigne nomme (R-2) — l'oracle est écrit ICI, pas relu dans le module ;
//   · la ligne de journal est de l'acteur `SCRIPT`, UNE ligne, écrite DANS la transaction et APRÈS l'écriture (une action sans trace, ou une trace sans action, est MD-ADM-6) ; aucune donnée personnelle dedans ;
//   · `--dry-run` n'ÉCRIT rien (ni effacement, ni ligne) ; rien d'autre que les membres et le journal n'est atteint (jamais une session, jamais un appareil : aucune notion de « session ouverte par PIN » n'existe) ;
//   · SANS confirmation — le nom de la base, retapé — le script REFUSE (C-2 de la lecture adverse : « refus sans confirmation » est une règle NEUVE, pas un héritage de `admin:promote`).
// ⚠ UNE ASSERTION NATIVE par cas (D304, D352).
import { describe, expect, it, vi } from "vitest";
import {
  PIN_CLEAR_DATA,
  PIN_ROTATE_ACTION,
  PIN_STATE_WHERE,
  databaseNameOf,
  judgeRotationConfirmation,
  parseRotationArgs,
  pinRotationEntry,
  rotateStaffPins,
  type RotationDb,
  type RotationTx
} from "./staff-pin-rotation";

/** Les cinq colonnes que R-2 nomme : `pin_hash`, `pin_generated_at`, `pin_expires_at`, `pin_failed_count`, `pin_locked_at` — dans leur forme de modèle. L'ORACLE du test. */
const CINQ_COLONNES = ["pinHash", "pinGeneratedAt", "pinExpiresAt", "pinFailedCount", "pinLockedAt"].sort();

function monde(etat: { avecEtatDePin: number; echecDuJournal?: boolean }) {
  const appels: string[] = [];
  const ecritures: Array<{ nom: string; args: unknown }> = [];
  const tx: RotationTx = {
    proStaffMember: {
      count: vi.fn(async () => { appels.push("count"); return etat.avecEtatDePin; }),
      updateMany: vi.fn(async (args) => { appels.push("updateMany"); ecritures.push({ nom: "updateMany", args }); return { count: etat.avecEtatDePin }; })
    },
    auditLog: {
      create: vi.fn(async (args) => {
        appels.push("audit");
        ecritures.push({ nom: "audit", args });
        if (etat.echecDuJournal === true) throw new Error("échec forcé du journal");
        return {};
      })
    }
  };
  // La base HORS transaction : tout appel direct est une écriture qui échappe à la transaction (une action sans trace, ou une trace sans action).
  const db: RotationDb = {
    proStaffMember: {
      count: vi.fn(async () => { appels.push("HORS-TRANSACTION:count"); return 0; }),
      updateMany: vi.fn(async () => { appels.push("HORS-TRANSACTION:updateMany"); return { count: 0 }; })
    },
    auditLog: { create: vi.fn(async () => { appels.push("HORS-TRANSACTION:audit"); return {}; }) },
    $transaction: vi.fn(async (fn) => {
      appels.push("begin");
      const r = await fn(tx);
      appels.push("commit");
      return r;
    })
  };
  return { db, tx, appels, ecritures };
}

describe("l'effacement — les cinq colonnes de R-2, rien d'autre", () => {
  it("⛔ les données écrites sont EXACTEMENT les cinq colonnes du PIN remises à leur état d'avant le PIN (haché, deux dates, verrou : nuls ; compteur : zéro)", () => {
    expect(PIN_CLEAR_DATA).toEqual({ pinHash: null, pinGeneratedAt: null, pinExpiresAt: null, pinFailedCount: 0, pinLockedAt: null });
    expect(Object.keys(PIN_CLEAR_DATA).sort()).toEqual(CINQ_COLONNES);
  });

  it("⛔ le filtre cible les membres qui ont un ÉTAT de PIN : une clause par colonne effacée, et aucune de plus (un membre déjà propre n'est pas réécrit)", () => {
    const clauses = PIN_STATE_WHERE.OR;
    expect(clauses).toHaveLength(CINQ_COLONNES.length);
    const colonnesVisees = clauses.map((c) => Object.keys(c)[0]).sort();
    expect(colonnesVisees).toEqual(CINQ_COLONNES);
    // chaque clause dit « cette colonne n'est pas dans son état d'avant le PIN » (non nulle, ou compteur au-dessus de zéro)
    expect(PIN_STATE_WHERE.OR.find((c) => "pinFailedCount" in c)).toEqual({ pinFailedCount: { gt: 0 } });
    expect(PIN_STATE_WHERE.OR.find((c) => "pinHash" in c)).toEqual({ pinHash: { not: null } });
  });
});

describe("rotateStaffPins — une transaction : l'effacement, puis UNE ligne de journal", () => {
  it("⛔ des PIN à effacer : l'ordre est « ouvrir, effacer, journaliser, valider » ; le résultat dit combien de membres ; RIEN n'est écrit hors de la transaction", async () => {
    const m = monde({ avecEtatDePin: 3 });
    expect(await rotateStaffPins(m.db, {})).toEqual({ outcome: "ROTATED", cleared: 3 });
    expect(m.appels).toEqual(["begin", "updateMany", "audit", "commit"]);
    expect(m.appels.filter((a) => a.startsWith("HORS-TRANSACTION"))).toEqual([]);
  });

  it("⛔ l'effacement est écrit avec le filtre et les données de R-2, rien d'autre", async () => {
    const m = monde({ avecEtatDePin: 3 });
    await rotateStaffPins(m.db, {});
    expect(m.ecritures[0]).toEqual({ nom: "updateMany", args: { where: PIN_STATE_WHERE, data: PIN_CLEAR_DATA } });
  });

  it("⛔ la ligne de journal est d'acteur `SCRIPT` (ni compte, ni membre), porte le nombre de membres, n'a aucune donnée personnelle — et c'est la SEULE ligne", async () => {
    const m = monde({ avecEtatDePin: 3 });
    await rotateStaffPins(m.db, {});
    expect(m.ecritures.filter((e) => e.nom === "audit")).toHaveLength(1);
    expect(m.ecritures[1]).toEqual({
      nom: "audit",
      args: {
        data: {
          actorId: null,
          actorRole: "SCRIPT",
          action: "staff.pin_rotate",
          entityType: "staff_member",
          entityId: null,
          before: { membersWithPinState: 3 },
          after: { membersWithPinState: 0 }
        }
      }
    });
    expect(PIN_ROTATE_ACTION).toBe("staff.pin_rotate");
  });

  it("⛔ `--dry-run` : il COMPTE, il n'écrit RIEN (ni effacement, ni ligne), et le dit ; l'ouverture d'une transaction n'est pas une écriture", async () => {
    const m = monde({ avecEtatDePin: 3 });
    expect(await rotateStaffPins(m.db, { dryRun: true })).toEqual({ outcome: "WOULD_ROTATE", cleared: 3 });
    expect(m.tx.proStaffMember.updateMany).not.toHaveBeenCalled();
    expect(m.tx.auditLog.create).not.toHaveBeenCalled();
    expect(m.appels).toEqual(["begin", "count", "commit"]);
  });

  it("⛔ aucun membre n'a d'état de PIN : rien à effacer, AUCUNE ligne de journal (une ligne sans action est un mensonge)", async () => {
    const m = monde({ avecEtatDePin: 0 });
    // Le résultat se lit APRÈS un `then`/`catch` : un module qui lève (la ligne de journal d'un compte de zéro est refusée) doit échouer sur l'ASSERTION du résultat, pas sur une `Error` qui n'est pas une morsure (D304).
    const issue = await rotateStaffPins(m.db, {}).then(
      (r) => ({ rejetee: false as const, r }),
      () => ({ rejetee: true as const, r: null })
    );
    expect(issue.r).toEqual({ outcome: "NOTHING" });
    expect(m.tx.auditLog.create).not.toHaveBeenCalled();
    expect(m.appels).toEqual(["begin", "updateMany", "commit"]);
  });

  it("⛔ un journal qui ÉCHOUE fait échouer toute l'opération : l'erreur remonte, la transaction n'est pas validée (le script sort en échec, rien n'est effacé en base — mesuré sur PostgreSQL réel)", async () => {
    const m = monde({ avecEtatDePin: 3, echecDuJournal: true });
    await expect(rotateStaffPins(m.db, {})).rejects.toThrow("échec forcé du journal");
    expect(m.appels).not.toContain("commit");
  });
});

describe("pinRotationEntry — la ligne de journal, construite à UN endroit", () => {
  it("la charge utile ne porte que des valeurs simples : des nombres, jamais un nom, un numéro, un haché ni un PIN", () => {
    const e = pinRotationEntry(5);
    expect(JSON.stringify(e)).toBe(
      '{"actorId":null,"actorRole":"SCRIPT","action":"staff.pin_rotate","entityType":"staff_member","entityId":null,"before":{"membersWithPinState":5},"after":{"membersWithPinState":0}}'
    );
  });

  it("un nombre qui n'est pas un entier positif LÈVE : une ligne incomprise n'est pas écrite à moitié", () => {
    for (const mauvais of [0, -1, 1.5, Number.NaN]) expect(() => pinRotationEntry(mauvais), String(mauvais)).toThrow();
  });
});

describe("parseRotationArgs — les arguments du script", () => {
  it("aucun argument, `--dry-run`, `--confirmer <nom>` et `--confirmer=<nom>` sont compris ; le `--` que `pnpm run` peut transmettre est ignoré", () => {
    expect(parseRotationArgs([])).toEqual({ ok: true, dryRun: false, confirm: null });
    expect(parseRotationArgs(["--", "--dry-run"])).toEqual({ ok: true, dryRun: true, confirm: null });
    expect(parseRotationArgs(["--confirmer", "zwadj"])).toEqual({ ok: true, dryRun: false, confirm: "zwadj" });
    expect(parseRotationArgs(["--confirmer=zwadj"])).toEqual({ ok: true, dryRun: false, confirm: "zwadj" });
    expect(parseRotationArgs(["--dry-run", "--confirmer", "zwadj"])).toEqual({ ok: true, dryRun: true, confirm: "zwadj" });
  });

  it("⛔ une option inconnue, un argument qui n'est pas une option, `--confirmer` sans nom ou deux fois : REFUSÉ (un mauvais appel n'écrit rien)", () => {
    for (const mauvais of [["--force"], ["zwadj"], ["--confirmer"], ["--confirmer="], ["--confirmer", "a", "--confirmer", "b"], ["--dry-run", "--dry-run"]]) {
      expect(parseRotationArgs(mauvais), JSON.stringify(mauvais)).toEqual({ ok: false });
    }
  });
});

describe("judgeRotationConfirmation — « refus sans confirmation » : le nom de la base visée, retapé (C-2, S-285)", () => {
  it("⛔ sans confirmation ou avec un autre nom : REFUSÉ ; avec le nom de la base : accepté", () => {
    expect(judgeRotationConfirmation({ dryRun: false, confirm: null }, "zwadj")).toEqual({ ok: false, reason: "CONFIRMATION_MISSING" });
    expect(judgeRotationConfirmation({ dryRun: false, confirm: "zwadj_test" }, "zwadj")).toEqual({ ok: false, reason: "CONFIRMATION_MISMATCH" });
    expect(judgeRotationConfirmation({ dryRun: false, confirm: "ZWADJ" }, "zwadj")).toEqual({ ok: false, reason: "CONFIRMATION_MISMATCH" });
    expect(judgeRotationConfirmation({ dryRun: false, confirm: "zwadj" }, "zwadj")).toEqual({ ok: true });
  });

  it("`--dry-run` n'exige AUCUNE confirmation (il n'écrit rien) ; une base dont le nom est illisible refuse toute écriture", () => {
    expect(judgeRotationConfirmation({ dryRun: true, confirm: null }, "zwadj")).toEqual({ ok: true });
    expect(judgeRotationConfirmation({ dryRun: false, confirm: "zwadj" }, null)).toEqual({ ok: false, reason: "DATABASE_UNREADABLE" });
    expect(judgeRotationConfirmation({ dryRun: true, confirm: null }, null)).toEqual({ ok: true });
  });
});

describe("databaseNameOf — le nom de la base, lu dans l'adresse de connexion (jamais l'identifiant ni le mot de passe)", () => {
  it("rend le dernier segment du chemin, sans le paramétrage ; `null` quand l'adresse est illisible ou sans base", () => {
    expect(databaseNameOf("postgresql://u:p@localhost:5432/zwadj")).toBe("zwadj");
    expect(databaseNameOf("postgresql://u:p@localhost:5432/zwadj?schema=public")).toBe("zwadj");
    expect(databaseNameOf("postgresql://u:p@localhost:5432/")).toBeNull();
    expect(databaseNameOf("postgresql://u:p@localhost:5432")).toBeNull();
    expect(databaseNameOf("pas une adresse")).toBeNull();
  });
});
