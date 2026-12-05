// Rang 71 (D369, L36-3c, (A), ME-15) — L'INSTRUCTION de la déconnexion du COMPTE de la salle, dans l'adaptateur (`PrismaStaffStore.endSessionOnAccountLogout`). Joué avec un faux client qui enregistre, dans l'ORDRE,
// chaque requête brute (texte normalisé, paramètres) et chaque écriture d'audit — le patron de `staff-store.prisma.spec.ts`. La base réelle tranche dans `test/int/staff-account-logout.int-spec.ts`.
//
// ⛔ CE QUE CE FICHIER MESURE (MD-A3, MD-A7 à MD-A9, MD-A11, MD-A13 de `docs/preuves/D369/modes-de-defaillance.md`) :
//   · UNE instruction : la fin `LOGOUT` de la session présentée par son HACHÉ, sous les conditions d'une session VIVANTE pour le garde (non terminée, sous le plafond, sous l'inactivité — un PARAMÈTRE du levier
//     unique, MP-43 —, membre actif) — S-395 ;
//   · la ligne `staff.logout` SEULEMENT si la session s'est terminée, dans la MÊME transaction, l'acteur étant le compte de la salle LU EN BASE (S-393) ;
//   · un journal qui échoue fait échouer la fermeture : la transaction n'est pas validée.
// ⚠ Chaque test EXIGE d'abord la méthode par une assertion (avant le code, le rouge est une `AssertionError`, jamais un appel qui plante — D304).
import { describe, expect, it, vi } from "vitest";
import { STAFF_LIMITS } from "@zwadj/types";
import { PrismaStaffStore } from "./staff-store.prisma";

const SESSION = "018f0000-0000-7000-8000-0000000071a1";
const MEMBRE = "018f0000-0000-7000-8000-0000000071b1";
const COMPTE = "018f0000-0000-7000-8000-0000000071c1";
const HACHE = "c".repeat(64);

interface Appel {
  sql: string;
  valeurs: unknown[];
}

/** Texte de la requête, blancs comprimés (la mise en forme n'est pas une règle). */
const normaliser = (strings: TemplateStringsArray): string => strings.join("?").replace(/\s+/g, " ").trim();

function faux(reponses: unknown[], options: { echecDuJournal?: boolean } = {}) {
  const appels: Appel[] = [];
  const audits: Array<{ data: Record<string, unknown> }> = [];
  const issues: string[] = [];
  const file = [...reponses];
  const client = {
    $queryRaw: vi.fn(async (strings: TemplateStringsArray, ...valeurs: unknown[]) => {
      appels.push({ sql: normaliser(strings), valeurs });
      if (file.length === 0) expect.fail(`réponse non prévue pour : ${normaliser(strings)}`);
      return file.shift();
    }),
    $executeRaw: vi.fn(async (strings: TemplateStringsArray, ...valeurs: unknown[]) => {
      appels.push({ sql: normaliser(strings), valeurs });
      expect.fail(`une écriture SANS RETOUR n'était pas attendue : ${normaliser(strings)}`);
    }),
    auditLog: {
      create: vi.fn(async (args: { data: Record<string, unknown> }) => {
        audits.push(args);
        if (options.echecDuJournal === true) throw new Error("échec forcé du journal");
        return {};
      })
    },
    $transaction: vi.fn(async (fn: (tx: unknown) => Promise<unknown>) => {
      try {
        const r = await fn(client);
        issues.push("validée");
        return r;
      } catch (e) {
        issues.push("annulée");
        throw e;
      }
    })
  };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return { store: new PrismaStaffStore(client as any), appels, audits, issues };
}

type Fermeture = (input: { tokenHash: string }) => Promise<{ ended: boolean }>;

/** La méthode, EXIGÉE par une assertion avant tout appel. */
function fermeture(store: PrismaStaffStore): Fermeture {
  const methode = (store as unknown as { endSessionOnAccountLogout?: Fermeture }).endSessionOnAccountLogout;
  expect(typeof methode, "l'adaptateur sait fermer la session présentée à la déconnexion du compte").toBe("function");
  return methode!.bind(store);
}

const LIGNE_FERMEE = { sessionId: SESSION, memberId: MEMBRE, userId: COMPTE };

describe("endSessionOnAccountLogout — UNE instruction, sous les conditions d'une session VIVANTE (S-395)", () => {
  it("⛔ MD-A3, MD-A9, MD-A13 — la fin `LOGOUT` de la session dont le HACHÉ est présenté : non terminée, sous le plafond, sous l'inactivité (un PARAMÈTRE, MP-43), membre actif ; l'heure est celle de la BASE", async () => {
    const f = faux([[LIGNE_FERMEE]]);
    await fermeture(f.store)({ tokenHash: HACHE });
    expect(f.appels).toHaveLength(1);
    const { sql, valeurs } = f.appels[0]!;
    expect(sql.startsWith("UPDATE pro_staff_sessions"), sql).toBe(true);
    expect(sql).toContain("SET ended_at = now(), end_reason = 'LOGOUT'");
    expect(sql).toContain("token_hash = ?");
    expect(sql).toContain("ended_at IS NULL");
    expect(sql).toContain("expires_at > now()");
    expect(sql).toContain("last_activity_at > now() - make_interval(mins => ?::int)");
    expect(sql).toContain("status = 'ACTIVE'");
    expect(sql).toContain("RETURNING");
    expect(valeurs).toEqual([HACHE, STAFF_LIMITS.IDLE_TIMEOUT_MINUTES]);
  });

  it("⛔ MD-A7, MD-A8 — une session terminée : UNE ligne `staff.logout`, l'acteur est le compte de la salle LU EN BASE (rôle `PRO`), le membre, `{ memberId }` — rien d'autre ; dans la transaction validée ; `ended: true`", async () => {
    const f = faux([[LIGNE_FERMEE]]);
    expect(await fermeture(f.store)({ tokenHash: HACHE })).toEqual({ ended: true });
    expect(f.audits).toEqual([
      { data: { actorId: COMPTE, actorRole: "PRO", actorMemberId: MEMBRE, action: "staff.logout", entityType: "staff_session", entityId: SESSION, after: { memberId: MEMBRE } } }
    ]);
    expect(f.issues).toEqual(["validée"]);
  });

  it("⛔ MD-A9, MD-A10, MD-A11 — AUCUNE session vivante ne répond (déjà terminée, morte, inconnue, ou terminée par la déconnexion concurrente) : AUCUNE ligne, `ended: false`", async () => {
    const f = faux([[]]);
    expect(await fermeture(f.store)({ tokenHash: HACHE })).toEqual({ ended: false });
    expect(f.audits).toEqual([]);
  });

  it("⛔ MD-A7 — un journal qui ÉCHOUE fait échouer la fermeture : l'erreur remonte, la transaction n'est PAS validée (aucune fin sans trace)", async () => {
    const f = faux([[LIGNE_FERMEE]], { echecDuJournal: true });
    const issue = await fermeture(f.store)({ tokenHash: HACHE }).then(
      () => "aboutie",
      (e: unknown) => (e instanceof Error ? e.message : String(e))
    );
    expect(issue).toBe("échec forcé du journal");
    expect(f.issues).toEqual(["annulée"]);
  });
});
