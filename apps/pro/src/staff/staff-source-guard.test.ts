// Rang 61 (D359, L36-4a) — LES GARDES DE SOURCE DU PORTILLON (D205 : une garde qui vit dans un composant n'est visible que si on LIT le composant).
//
// ⛔ Ce que ces gardes verrouillent, et que les tests de comportement ne peuvent pas voir : aucun secret ne s'écrit dans un stockage, une adresse, un historique, le presse-papiers (R-3, ME-1) ; l'écran du secret n'importe aucun
// fournisseur ; le navigateur ne lit aucune durée de `STAFF_LIMITS` et ne mesure aucune inactivité (le serveur la juge, S-297) ; le fournisseur du personnel est monté sous `AuthProvider` et au-dessus de `VenueProvider` ;
// le portillon se pose pour un PRO seulement (S-294). Les commentaires sont retirés AVANT d'asserter (règle de `AGENTS.md` : les gardes de source ont déjà rougi sur le commentaire qui expliquait l'interdit).
// ⚠ Chaque garde compte ce qu'elle a PARCOURU (D290) : un « 0 » sur zéro fichier ne mesure rien.
import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const SRC = resolve(__dirname, "..");
const lire = (chemin: string) => readFileSync(resolve(SRC, chemin), "utf8");
const sansCommentaires = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "").replace(/([^:])\/\/.*$/gm, "$1");

const fichiersDuPersonnel = readdirSync(resolve(SRC, "staff"))
  .filter((f) => /\.(ts|tsx)$/.test(f) && !/\.test\.(ts|tsx)$/.test(f))
  .map((f) => `staff/${f}`);

describe("le périmètre parcouru", () => {
  it("les fichiers de production du personnel sont trouvés (le « 0 » d'une garde ne vaut rien sur zéro fichier)", () => {
    expect(fichiersDuPersonnel.length).toBeGreaterThanOrEqual(9);
    for (const f of ["staff/staff-layer-state.ts", "staff/staff-layer-context.tsx", "staff/staff-gate.tsx", "staff/staff-secret-screen.tsx", "staff/staff-entry-screen.tsx"]) {
      expect(fichiersDuPersonnel.includes(f)).toBe(true);
    }
  });
});

describe("R-3, ME-1 — aucun secret ne s'écrit nulle part", () => {
  const INTERDITS = [
    /\blocalStorage\b/,
    /\bsessionStorage\b/,
    /\bindexedDB\b/,
    /\bdocument\.cookie\b/,
    /\bhistory\.(pushState|replaceState)\b/,
    /\bnavigator\.clipboard\b/,
    /\bexecCommand\b/,
    /\bwindow\.print\b/,
    /\bnavigate\([^)]*(pin|secret|password)/i,
    /\bsetSearchParams\b/,
    /\bURLSearchParams\b/
  ];
  it.each(fichiersDuPersonnel)("%s n'écrit dans aucun stockage, aucune adresse, aucun historique, ni le presse-papiers", (f) => {
    const source = sansCommentaires(lire(f));
    for (const motif of INTERDITS) expect(motif.test(source), `${f} : ${motif}`).toBe(false);
  });
  it("l'écran du secret n'importe AUCUN fournisseur, AUCUN crochet d'état ni de routage : il ne peut rien confier (ME-1)", () => {
    const source = sansCommentaires(lire("staff/staff-secret-screen.tsx"));
    expect(/useStaffLayer|useAuth|useWalkinDraft|useNavigate|useLocation|useState|useReducer|useRef/.test(source)).toBe(false);
    expect(/from\s+["'][^"']*(staff-layer-context|auth-context|walkin-draft-context)["']/.test(source)).toBe(false);
  });
  it("⛔ ni le fournisseur, ni la logique pure, ni la garde ne lisent `.pin` : le secret passe par l'APPELANT, jamais par leur état (ME-1)", () => {
    for (const f of ["staff/staff-layer-context.tsx", "staff/staff-layer-state.ts", "staff/staff-gate.tsx"]) {
      const source = sansCommentaires(lire(f));
      expect(/\.pin\b/.test(source), `${f} lit .pin`).toBe(false);
      expect(/\bset(Pin|Secret)\b|\bpinRef\b|\bsecretRef\b/.test(source), `${f} garde un secret`).toBe(false);
    }
  });
  it("aucun bouton « copier » ou « imprimer » : aucun libellé de ce genre dans les textes de l'écran du secret", () => {
    const source = sansCommentaires(lire("staff/staff-secret-screen.tsx"));
    expect(/copy|copier|print|imprim/i.test(source)).toBe(false);
  });
});

describe("S-297 — le navigateur ne mesure aucune durée d'inactivité", () => {
  it("aucun fichier de l'app Pro n'importe une durée de `STAFF_LIMITS`, et le portillon n'arme aucune minuterie dans ce lot", () => {
    const tous = [...fichiersDuPersonnel, "shell/pro-header.tsx", "auth/require-pro.tsx", "auth/auth-context.tsx", "dashboard/walkin-draft-context.tsx", "shell/pro-venues-context.tsx", "App.tsx"];
    expect(tous.length).toBeGreaterThanOrEqual(15);
    for (const f of tous) {
      const source = sansCommentaires(lire(f));
      expect(/IDLE_TIMEOUT|SESSION_MAX_HOURS|PASSWORD_PAUSE|PASSWORD_VALIDITY|PIN_VALIDITY|TEMPORARY_PASSWORD_DAYS/.test(source), f).toBe(false);
    }
    for (const f of fichiersDuPersonnel) {
      expect(/\bsetInterval\b/.test(sansCommentaires(lire(f))), `${f} arme une minuterie`).toBe(false);
    }
  });
});

describe("S-294 — le montage", () => {
  it("`StaffLayerProvider` est monté sous `AuthProvider` et AU-DESSUS de `VenueProvider`, de `ProVenuesProvider` et du brouillon", () => {
    const source = sansCommentaires(lire("App.tsx"));
    const ordre = ["<AuthProvider", "<StaffLayerProvider", "<VenueProvider", "<ProVenuesProvider", "<WalkinDraftProvider"].map((m) => source.indexOf(m));
    expect(ordre.every((i) => i >= 0)).toBe(true);
    expect([...ordre].sort((a, b) => a - b)).toEqual(ordre);
  });
  it("le portillon se pose dans `RequireProSession`, APRÈS le refus d'un autre rôle : pour un PRO seulement", () => {
    const source = sansCommentaires(lire("auth/require-pro.tsx"));
    const garde = source.slice(source.indexOf("export function RequireProSession"), source.indexOf("export function RedirectIfSession"));
    expect(garde.includes("<StaffGate>")).toBe(true);
    expect(garde.indexOf("<StaffGate>")).toBeGreaterThan(garde.indexOf('user.role !== "PRO"'));
    expect(garde.indexOf("<StaffGate>")).toBeGreaterThan(garde.indexOf('user.role === "ADMIN"'));
  });
  it("`RequireAdminSession` ne passe PAS par le portillon (DR5 : « le garde ne s'applique pas à ADMIN »)", () => {
    expect(/StaffGate/.test(sansCommentaires(lire("auth/require-admin.tsx")))).toBe(false);
  });
  it("le menu de compte lit l'état du portillon (un seul endroit pour savoir si la couche est active)", () => {
    expect(/useStaffLayer/.test(sansCommentaires(lire("shell/pro-header.tsx")))).toBe(true);
  });
});

describe("D128 — UN endroit pour l'interrupteur de 401", () => {
  it("seul `auth-context.tsx` enveloppe `authedRequest` ; aucun autre fichier du Pro ne lit `STAFF_SESSION_REQUIRED`", () => {
    const tous = readdirSync(SRC, { recursive: true, encoding: "utf8" })
      .map((f) => f.replace(/\\/g, "/"))
      .filter((f) => /\.(ts|tsx)$/.test(f) && !/\.test\.(ts|tsx)$/.test(f) && !f.startsWith("test-support/"));
    expect(tous.length).toBeGreaterThan(60);
    const lisent = tous.filter((f) => /STAFF_SESSION_REQUIRED/.test(sansCommentaires(lire(f))));
    expect(lisent.sort()).toEqual(["staff/staff-errors.ts", "staff/staff-refusal.ts"]);
    expect(/observeStaffRefusals/.test(sansCommentaires(lire("auth/auth-context.tsx")))).toBe(true);
  });
});
