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
    for (const f of ["staff/staff-layer-state.ts", "staff/staff-layer-context.tsx", "staff/staff-gate.tsx", "staff/staff-secret-screen.tsx", "staff/staff-entry-screen.tsx", "staff/staff-pin-screen.tsx", "staff/staff-pin-input.ts"]) {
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
    // rang 62 (D360, S-323) : la règle du lot a (« aucune minuterie ») est REMPLACÉE par « UNE seule, celle de l'interrogation » — voir le bloc suivant
    for (const f of fichiersDuPersonnel.filter((x) => x !== "staff/staff-layer-context.tsx")) {
      expect(/\bsetInterval\b|\bsetTimeout\b/.test(sansCommentaires(lire(f))), `${f} arme une minuterie`).toBe(false);
    }
  });
});

describe("⛔ rang 62 (D360), S-297, S-323 — UNE seule minuterie : celle du fournisseur, de période LA constante, jamais un nombre écrit", () => {
  const fournisseur = () => sansCommentaires(lire("staff/staff-layer-context.tsx"));
  it("le fournisseur arme UN `setInterval`, désarmé par `clearInterval`, de période `STAFF_POLL_INTERVAL_MS`", () => {
    const source = fournisseur();
    expect(source.match(/\bsetInterval\(/g)?.length).toBe(1);
    expect(source.match(/\bclearInterval\(/g)?.length).toBe(1);
    expect(/setInterval\([^;]*STAFF_POLL_INTERVAL_MS\)/.test(source)).toBe(true);
    expect(/import\s*\{[^}]*STAFF_POLL_INTERVAL_MS[^}]*\}\s*from\s*["']\.\/staff-layer-state["']/.test(source)).toBe(true);
  });
  it("aucun fichier du personnel n'écrit la période (30 000, 30_000, 30 * 1000) : un seul endroit pour la valeur", () => {
    const fichiers = fichiersDuPersonnel.filter((f) => f !== "staff/staff-layer-state.ts");
    expect(fichiers.length).toBeGreaterThanOrEqual(10);
    for (const f of fichiers) expect(/\b30[_ ]?000\b|\b30\s*\*\s*1000\b/.test(sansCommentaires(lire(f))), f).toBe(false);
    expect(/STAFF_POLL_INTERVAL_MS\s*=\s*30_?000/.test(sansCommentaires(lire("staff/staff-layer-state.ts")))).toBe(true);
  });
  it("l'interrogation ne tourne que pour un membre identifié (`shouldPollStaff`) et lit la visibilité et le focus de la FENÊTRE", () => {
    const source = fournisseur();
    expect(/shouldPollStaff\(/.test(source)).toBe(true);
    expect(/visibilityState/.test(source)).toBe(true);
    expect(/addEventListener\(\s*["']visibilitychange["']/.test(source)).toBe(true);
    expect(/addEventListener\(\s*["']focus["']/.test(source)).toBe(true);
    expect(/removeEventListener\(\s*["']focus["']/.test(source)).toBe(true);
    // jamais en capture : un écouteur en capture entendrait chaque champ qui prend le focus
    expect(/addEventListener\(\s*["']focus["'][^)]*true\s*\)/.test(source)).toBe(false);
  });
  it("le navigateur ne mesure toujours AUCUNE durée d'inactivité : ni `Date.now`, ni `performance.now`, ni `lastActivity` dans le dossier du personnel", () => {
    for (const f of fichiersDuPersonnel) {
      expect(/\bDate\.now\(|\bperformance\.now\(|lastActivity|idleSince/.test(sansCommentaires(lire(f))), f).toBe(false);
    }
  });
});

describe("⛔ rang 62 (D360), R-4, S-301 — le champ du PIN", () => {
  const ecran = () => sansCommentaires(lire("staff/staff-pin-screen.tsx"));
  it("le champ est un `password` NUMÉRIQUE, `autoComplete=\"off\"`, de nom `staff-pin`, de gauche à droite", () => {
    const source = ecran();
    expect(/type="password"/.test(source)).toBe(true);
    expect(/inputMode="numeric"/.test(source)).toBe(true);
    expect(/autoComplete="off"/.test(source)).toBe(true);
    expect(/name="staff-pin"/.test(source)).toBe(true);
    expect(/dir="ltr"/.test(source)).toBe(true);
  });
  it("⛔ aucun `maxLength` : un collage long ne doit pas être rogné par le navigateur AVANT la règle de saisie (D325)", () => {
    expect(/maxLength/i.test(ecran())).toBe(false);
  });
  it("⛔ l'écran VIDE sa saisie AVANT d'attendre la réponse (le champ contrôlé de React recopie sa valeur dans l'attribut du document, LB-19)", () => {
    const source = ecran();
    const debut = source.indexOf("const send");
    const appel = source.indexOf("pinLogin(");
    expect(debut).toBeGreaterThan(-1);
    expect(appel).toBeGreaterThan(debut);
    // le corps de `send`, de sa première ligne jusqu'à l'appel : c'est LÀ que la saisie est vidée
    expect(source.slice(debut, appel).includes('setDigits("")')).toBe(true);
  });
  it("⛔ l'envoi est à VOL UNIQUE : un drapeau de référence lu avant tout appel", () => {
    const source = ecran();
    expect(/useRef\(false\)/.test(source)).toBe(true);
    expect(/if\s*\(\s*inFlight\.current\s*\)\s*return/.test(source)).toBe(true);
  });
  it("la longueur du PIN vient de `@zwadj/types` : aucun 4 écrit dans la règle de saisie", () => {
    const regle = sansCommentaires(lire("staff/staff-pin-input.ts"));
    expect(/STAFF_LIMITS\.PIN_LENGTH/.test(regle)).toBe(true);
    expect(/slice\(\s*0\s*,\s*4\s*\)|\{\s*4\s*\}|length\s*[<>=]=*\s*4\b/.test(regle)).toBe(false);
  });
  it("l'écran du PIN ne lit pas `.pin` d'une réponse : K-23 n'en rend jamais", () => {
    // les chaînes sont retirées d'abord : les clés de catalogue `"staff.ui.pin.…"` portent « .pin » sans rien lire (correction déclarée, D360)
    const sansChaines = ecran().replace(/"(?:[^"\\\n]|\\.)*"/g, '""');
    expect(sansChaines.includes("staff.ui.pin")).toBe(false);
    expect(/\.pin\b/.test(sansChaines)).toBe(false);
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

describe("⛔ rang 63 (D361) — LA SEULE PORTE : un seul chemin de l'app Pro allume la couche (M06 côté écran)", () => {
  const production = () =>
    readdirSync(SRC, { recursive: true, encoding: "utf8" })
      .map((f) => f.replace(/\\/g, "/"))
      .filter((f) => /\.(ts|tsx)$/.test(f) && !/\.test\.(ts|tsx)$/.test(f) && !f.startsWith("test-support/"));
  it("le fichier de la section « Équipe » est dans le périmètre des gardes du personnel (aucun stockage, aucune adresse, aucune minuterie pour lui non plus)", () => {
    expect(fichiersDuPersonnel.includes("staff/staff-team-section.tsx")).toBe(true);
  });
  it("UN SEUL fichier de production appelle K-14 sur le client du personnel : le fournisseur ; UN SEUL appelle l'`activate` du fournisseur : la section « Équipe »", () => {
    const tous = production();
    expect(tous.length).toBeGreaterThan(60);
    const appellentLeClient = tous.filter((f) => /\bstaff\.activate\(/.test(sansCommentaires(lire(f))));
    const appellentLeFournisseur = tous.filter((f) => /\blayer\.activate\(/.test(sansCommentaires(lire(f))));
    const toutAppel = tous.filter((f) => /\.activate\(/.test(sansCommentaires(lire(f))));
    expect(appellentLeClient).toEqual(["staff/staff-layer-context.tsx"]);
    expect(appellentLeFournisseur).toEqual(["staff/staff-team-section.tsx"]);
    expect(toutAppel.sort()).toEqual(["staff/staff-layer-context.tsx", "staff/staff-team-section.tsx"]);
  });
  it("aucun autre fichier de production ne construit un client du personnel (un second client pourrait appeler K-14 sans passer par la porte)", () => {
    const construisent = production().filter((f) => /\bcreateStaffClient\(/.test(sansCommentaires(lire(f))));
    expect(construisent).toEqual(["staff/staff-default-client.ts"]);
  });
  it("⛔ la porte n'est offerte qu'à un e-mail DIT vérifié : `emailVerified === true`, jamais une négation (un champ absent n'ouvre rien)", () => {
    const source = sansCommentaires(lire("staff/staff-team-section.tsx"));
    expect(/emailVerified\s*===\s*true/.test(source)).toBe(true);
    expect(/!\s*user\??\.emailVerified|emailVerified\s*!==\s*false|emailVerified\s*\?\?\s*true/.test(source)).toBe(false);
  });
  it("⛔ le fournisseur rend la réponse de K-14 telle quelle à l'appelant : il ne la lit pas (`.pin`, déjà gardé plus haut) et ne la confie à aucun état", () => {
    const source = sansCommentaires(lire("staff/staff-layer-context.tsx"));
    const debut = source.indexOf("const activate = useCallback(");
    expect(debut).toBeGreaterThan(-1);
    // le corps de `activate` : de sa déclaration jusqu'au `useCallback(` suivant
    const suivant = source.indexOf("useCallback(", debut + "const activate = useCallback(".length);
    expect(suivant).toBeGreaterThan(debut);
    const corps = source.slice(debut, suivant);
    expect(/return await staff\.activate\(input\)/.test(corps)).toBe(true);
    expect(/dispatch\(/.test(corps)).toBe(false);
  });
});
