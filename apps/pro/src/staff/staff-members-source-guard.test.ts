// Rang 70 (D368, L36-4e) — LES GARDES DE SOURCE DE LA GESTION DES MEMBRES (D205 : une garde qui vit dans un composant n'est visible que si on LIT le composant). Les gardes générales du personnel
// (`staff-source-guard.test.ts` : aucun stockage, aucune adresse, aucun historique, aucune minuterie, un seul client) couvrent déjà les fichiers neufs ; celles-ci tiennent la RÈGLE DU SECRET (R-2) et le patron
// partagé des échecs (R-4). Les commentaires sont retirés AVANT d'asserter ; chaque garde compte ce qu'elle a parcouru (D290).
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const SRC = resolve(__dirname, "..");
const lire = (f: string) => (existsSync(resolve(SRC, f)) ? readFileSync(resolve(SRC, f), "utf8") : "");
const sansCommentaires = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "").replace(/([^:])\/\/.*$/gm, "$1");
const production = () =>
  readdirSync(SRC, { recursive: true, encoding: "utf8" })
    .map((f) => f.replace(/\\/g, "/"))
    .filter((f) => /\.(ts|tsx)$/.test(f) && !/\.test\.(ts|tsx)$/.test(f) && !f.startsWith("test-support/"));

const SECTION = "staff/staff-members-section.tsx";
const PUR = "staff/staff-members.ts";

describe("le périmètre", () => {
  it("la section des membres et son module pur existent, parmi plus de soixante fichiers de production", () => {
    const tous = production();
    expect(tous.length).toBeGreaterThan(60);
    expect(tous.includes(SECTION)).toBe(true);
    expect(tous.includes(PUR)).toBe(true);
  });
});

describe("⛔ R-2 — la règle du secret", () => {
  it("UN SEUL fichier de production lit `.temporaryPassword` : le module pur qui sépare ; la section appelle la séparation", () => {
    const lisent = production().filter((f) => /\.temporaryPassword\b/.test(sansCommentaires(lire(f))));
    expect(lisent).toEqual([PUR]);
    expect(/splitTemporarySecret\(/.test(sansCommentaires(lire(SECTION)))).toBe(true);
    const appellent = production().filter((f) => f !== PUR && /\bsplitTemporarySecret\(/.test(sansCommentaires(lire(f))));
    expect(appellent).toEqual([SECTION]);
  });
  it("⛔ ni le fournisseur, ni la logique pure du portillon, ni la garde ne nomment le secret des membres : il passe par l'APPELANT", () => {
    for (const f of ["staff/staff-layer-context.tsx", "staff/staff-layer-state.ts", "staff/staff-gate.tsx"]) {
      expect(/temporaryPassword|splitTemporarySecret|IssuedSecret/.test(sansCommentaires(lire(f))), f).toBe(false);
    }
  });
  it("⛔ la section ne journalise rien, n'écrit aucune adresse et ne pose aucun attribut avec le secret", () => {
    const source = sansCommentaires(lire(SECTION));
    expect(source.length).toBeGreaterThan(0);
    expect(/\bconsole\./.test(source)).toBe(false);
    expect(/data-[a-z-]*=\{[^}]*(secret|password)/i.test(source)).toBe(false);
    expect(/(title|value|aria-label)=\{[^}]*\bsecret\b/i.test(source)).toBe(false);
  });
});

describe("R-3 — la section ne décide pas ce qu'un rôle peut", () => {
  it("elle passe par le contexte des membres, jamais par un client à elle ni par `peut()`", () => {
    const source = sansCommentaires(lire(SECTION));
    expect(/useStaffMembersApi\(/.test(source)).toBe(true);
    expect(/createStaffClient|createDefaultStaffClient|\bpeut\(/.test(source)).toBe(false);
  });
});

describe("⛔ R-4 — UN patron des échecs, partagé (D367), jamais recopié", () => {
  it("la liste des demandes et la liste des membres importent `useRowFailures` ; aucun autre fichier ne redéfinit l'oubli", () => {
    for (const f of ["venues/booking-requests-section.tsx", SECTION]) {
      expect(/import\s*\{[^}]*\buseRowFailures\b[^}]*\}\s*from\s*["']\.\.\/lib\/row-failures["']/.test(sansCommentaires(lire(f))), f).toBe(true);
    }
    const redefinissent = production().filter((f) => f !== "lib/row-failures.tsx" && /(function|const)\s+(onlyShown|withoutFailure)\b/.test(sansCommentaires(lire(f))));
    expect(redefinissent).toEqual([]);
  });
});
