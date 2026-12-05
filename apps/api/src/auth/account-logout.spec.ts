// Rang 71 (D369, L36-3c, (A), ME-15) — LA DÉCONNEXION DU COMPTE DE LA SALLE, DANS L'ORDRE (`account-logout.ts`, module pur). Joué sans base ni Nest : des étapes qui enregistrent, dans l'ORDRE, ce que le module leur demande.
// La base réelle tranche dans `test/int/staff-account-logout.int-spec.ts`.
//
// ⛔ CE QUE CE FICHIER MESURE (modes de défaillance MD-A1, MD-A2, MD-A4 à MD-A6 de `docs/preuves/D369/modes-de-defaillance.md`) :
//   · la session du membre se ferme AVANT le jeton de rafraîchissement ;
//   · sans session de membre présentée, rien n'est demandé de ce côté ;
//   · un échec de l'une n'empêche pas l'autre ; les cookies s'effacent TOUJOURS, une fois, APRÈS les deux tentatives ; la PREMIÈRE erreur est relancée (S-394).
// ⚠ UNE ASSERTION NATIVE par verdict (D304, D352) : un résultat qui lève se lit après un `then` / `catch`, jamais en laissant l'erreur faire rougir.
import { describe, expect, it } from "vitest";
import { logoutAccount, type AccountLogoutSteps } from "./account-logout";

const panne = (nom: string): Error => new Error(`échec forcé : ${nom}`);

function etapes(options: { membre?: "present" | "absent"; echecMembre?: boolean; echecJeton?: boolean } = {}) {
  const journal: string[] = [];
  const steps: AccountLogoutSteps = {
    endStaffSession:
      options.membre === "absent"
        ? null
        : async () => {
            journal.push("membre");
            if (options.echecMembre === true) throw panne("membre");
          },
    revokeRefresh: async () => {
      journal.push("jeton");
      if (options.echecJeton === true) throw panne("jeton");
    },
    clearCookies: () => {
      journal.push("cookies");
    }
  };
  return { steps, journal };
}

/** L'issue, lue après coup : `null` si la déconnexion a abouti, le message de l'erreur sinon. */
async function issue(steps: AccountLogoutSteps): Promise<string | null> {
  return logoutAccount(steps).then(
    () => null,
    (e: unknown) => (e instanceof Error ? e.message : String(e))
  );
}

describe("logoutAccount — la session du membre, puis le jeton, puis les cookies", () => {
  it("⛔ MD-A5 — une session de membre présentée : elle se ferme D'ABORD, le jeton de rafraîchissement ENSUITE, les cookies EN DERNIER ; aucune erreur", async () => {
    const e = etapes();
    expect(await issue(e.steps)).toBeNull();
    expect(e.journal).toEqual(["membre", "jeton", "cookies"]);
  });

  it("⛔ MD-A1, MD-A2 — aucune session de membre présentée (un compte sans couche, un compte CLIENT) : rien n'est demandé de ce côté ; le jeton, puis les cookies", async () => {
    const e = etapes({ membre: "absent" });
    expect(await issue(e.steps)).toBeNull();
    expect(e.journal).toEqual(["jeton", "cookies"]);
  });
});

describe("⛔ S-394 — un échec : la déconnexion ÉCHOUE, et le navigateur sort QUAND MÊME", () => {
  it("⛔ MD-A4 — la fermeture de la session du membre échoue : le jeton est révoqué QUAND MÊME, les cookies s'effacent, et l'erreur de la session est relancée", async () => {
    const e = etapes({ echecMembre: true });
    expect(await issue(e.steps)).toBe("échec forcé : membre");
    expect(e.journal).toEqual(["membre", "jeton", "cookies"]);
  });

  it("⛔ MD-A6 — la révocation du jeton échoue : la session du membre est FERMÉE, les cookies s'effacent, et l'erreur du jeton est relancée", async () => {
    const e = etapes({ echecJeton: true });
    expect(await issue(e.steps)).toBe("échec forcé : jeton");
    expect(e.journal).toEqual(["membre", "jeton", "cookies"]);
  });

  it("⛔ les DEUX échouent : les cookies s'effacent, une fois, et c'est la PREMIÈRE erreur (la session du membre) qui est relancée", async () => {
    const e = etapes({ echecMembre: true, echecJeton: true });
    expect(await issue(e.steps)).toBe("échec forcé : membre");
    expect(e.journal).toEqual(["membre", "jeton", "cookies"]);
  });

  it("sans session de membre, la révocation du jeton échoue : les cookies s'effacent, l'erreur est relancée", async () => {
    const e = etapes({ membre: "absent", echecJeton: true });
    expect(await issue(e.steps)).toBe("échec forcé : jeton");
    expect(e.journal).toEqual(["jeton", "cookies"]);
  });
});
