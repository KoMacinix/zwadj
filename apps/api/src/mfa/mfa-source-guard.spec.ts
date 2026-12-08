// Les GARDES DE SOURCE de la MFA des administrateurs — rang 74, MFA-1 (D372). Ce qu'aucun test de comportement ne voit le jour où on l'écrit : une horloge lue côté API (MD-5 : le temps est celui
// de la BASE), un journal qui recevrait un code ou une clé (LA-11), un tirage prévisible, une durée recopiée hors de `MFA_LIMITS` (un seul levier), un module Nest ou une route ajoutés en MFA-1
// (LA-12 : aucune route, aucun fournisseur), un second lecteur de `MFA_ENCRYPTION_KEY` (R-1), un module pur qui importerait Prisma.
//
// ⛔ CHAQUE DÉTECTEUR SE CALIBRE SUR DEUX BRAS avant de servir (D286), et chaque garde dit ce qu'elle a PARCOURU (D290) : un zéro sur zéro fichier n'est pas une mesure.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { describe, expect, it } from "vitest";

const RACINE_API = process.cwd();
const SRC = join(RACINE_API, "src");
const MFA = join(SRC, "mfa");
const PRISMA = join(RACINE_API, "prisma");

function sansCommentaires(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`\\])\/\/.*$/gm, "$1");
}

function fichiersTs(dossier: string): string[] {
  const sortie: string[] = [];
  for (const nom of readdirSync(dossier)) {
    const chemin = join(dossier, nom);
    if (statSync(chemin).isDirectory()) {
      if (nom === "generated" || nom === "node_modules" || nom === "migrations") continue;
      sortie.push(...fichiersTs(chemin));
    } else if (nom.endsWith(".ts") && !nom.endsWith(".spec.ts") && !nom.endsWith(".int-spec.ts")) {
      sortie.push(chemin);
    }
  }
  return sortie;
}

const rel = (base: string, chemin: string) => relative(base, chemin).split(sep).join("/");
const sourcesMfa = () => fichiersTs(MFA).map((c) => ({ nom: rel(MFA, c), code: sansCommentaires(readFileSync(c, "utf8")) }));

/** Les modules PURS de la MFA (D187) : aucune dépendance hors `node:crypto` et d'autres modules purs du même dossier. Liste FERMÉE. */
// Rang 76 (D374, MFA-2) : + `mfa-session.ts`, le module pur des décisions de la session d'un administrateur.
// Rang 77 (D375, MFA-3) : + `mfa-enroll.ts`, le module pur des décisions de l'inscription (le secret, sa mise en forme, `start` et `confirm` sur des ports).
const MODULES_PURS = ["admin-mfa-reset.ts", "mfa-attempts.ts", "mfa-audit.ts", "mfa-codes.ts", "mfa-enroll.ts", "mfa-session.ts", "mfa-store.types.ts", "mfa-vault.ts", "mfa-verifier.ts", "totp.ts"];
/** Les SEULS fichiers de `src` hors du dossier qui importent la MFA (LA-12 : aucun module, aucun fournisseur, aucune route). Liste FERMÉE. */
/** Les modules purs HORS du dossier qu'un module pur de la MFA peut importer, NOMMÉS : la remise à zéro reprend la confirmation de la rotation (R-5 : une règle, pas une copie). */
// Rang 76 (D374) : la session lit le TYPE de la claim dans le verdict pur du garde (`auth/admin-access.ts`, sans dépendance) — une forme, pas une copie.
const PURS_EXTERIEURS: Record<string, string[]> = { "admin-mfa-reset.ts": ["../staff/staff-pin-rotation"], "mfa-session.ts": ["../auth/admin-access"] };
// ⛔ Rang 76 (D374, MFA-2, LA-12) — « aucune route » était l'interdit de MFA-1 ; MFA-2 ouvre la connexion à deux temps : le service qui câble les ports et le module qui les fournit importent la MFA.
// La liste reste FERMÉE : un sixième importeur la fait rougir.
const IMPORTEURS_AUTORISES = ["account/account-deletion.service.ts", "admin/first-admin.ts", "auth/admin-mfa-login.service.ts", "auth/auth.module.ts", "config/env.ts"];

// ── Les détecteurs ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
const HORLOGE = /\bnew Date\s*\(\s*\)|\bDate\.now\s*\(|\bperformance\.now\s*\(|\bsetTimeout\s*\(|\bsetInterval\s*\(/;
const JOURNAL = /\b(console|logger|Logger)\b\s*[.(]|new\s+Logger\s*\(/;
const ALEA = /\bMath\s*\.\s*random\s*\(/;
const NEST = /@(Injectable|Module|Controller|Get|Post|Put|Patch|Delete|Roles|Public)\s*\(|from\s+["']@nestjs\//;
const DUREE_SQL = /make_interval\(\s*(mins|hours|days|secs)\s*=>\s*\d|\binterval\s*'/i;
const IMPORT = /\bfrom\s+["']([^"']+)["']|\bimport\s*\(\s*["']([^"']+)["']\s*\)|\brequire\s*\(\s*["']([^"']+)["']\s*\)/g;

function imports(code: string): string[] {
  return [...code.matchAll(IMPORT)].map((m) => m[1] ?? m[2] ?? m[3] ?? "");
}

describe("calibration des détecteurs (deux bras chacun)", () => {
  it("l'horloge : `new Date()` et `Date.now()` sont VUS ; une date construite depuis une valeur reçue et le type `Date` ne le sont pas", () => {
    for (const fautif of ["const t = new Date();", "x(Date.now())", "setTimeout(f, 1)"]) expect(HORLOGE.test(fautif), fautif).toBe(true);
    for (const sain of ["new Date(row.nowMs)", "const d: Date = r.at;", "// Date.now() est interdit"]) expect(HORLOGE.test(sansCommentaires(sain)), sain).toBe(false);
  });

  it("le journal : `console.`, `logger.`, `new Logger(` sont VUS ; un identifiant qui contient le mot ne l'est pas", () => {
    for (const fautif of ["console.log(code)", "this.logger.warn(x)", "new Logger(X.name)"]) expect(JOURNAL.test(fautif), fautif).toBe(true);
    for (const sain of ["const blogger = 1;", "audit.journal(x)"]) expect(JOURNAL.test(sain), sain).toBe(false);
  });

  it("l'aléa prévisible : `Math.random()` est VU ; `randomInt(` et `randomBytes(` ne le sont pas", () => {
    expect(ALEA.test("Math.random()")).toBe(true);
    for (const sain of ["randomInt(31)", "randomBytes(20)"]) expect(ALEA.test(sain), sain).toBe(false);
  });

  it("Nest : un décorateur de route ou de fournisseur, et un import de `@nestjs/…`, sont VUS ; un nom qui contient « Module » ne l'est pas", () => {
    for (const fautif of ["@Injectable()", "@Post('mfa')", "import { X } from \"@nestjs/common\";", "@Module({})"]) expect(NEST.test(fautif), fautif).toBe(true);
    for (const sain of ["const MfaModuleName = 1;", "type Injectable = string;"]) expect(NEST.test(sain), sain).toBe(false);
  });

  it("les durées SQL en dur : un littéral dans un intervalle est VU ; un paramètre ne l'est pas", () => {
    for (const fautif of ["make_interval(mins => 30)", "now() + interval '15 minutes'"]) expect(DUREE_SQL.test(fautif), fautif).toBe(true);
    expect(DUREE_SQL.test("make_interval(mins => ${MFA_LIMITS.PAUSE_MINUTES}::int)")).toBe(false);
  });

  it("les imports : les trois formes sont lues", () => {
    expect(imports('import { a } from "./a";\nconst b = require("b");\nawait import("c");')).toEqual(["./a", "b", "c"]);
  });
});

describe("la MFA (MFA-1) : ce qu'elle ne contient PAS", () => {
  it("le dossier existe et porte ses modules purs (le parcours n'est pas vide)", () => {
    const noms = sourcesMfa().map((s) => s.nom);
    expect(noms.length, "zéro fichier parcouru ne prouve rien (D290)").toBeGreaterThanOrEqual(MODULES_PURS.length + 1);
    for (const pur of MODULES_PURS) expect(noms, pur).toContain(pur);
    expect(noms).toContain("admin-mfa-store.prisma.ts");
    expect(noms).toContain("admin-mfa-challenges.prisma.ts");
    expect(noms).toContain("admin-mfa-enrollment.prisma.ts");
  });

  it("aucune horloge de l'API (MD-5 : le temps est celui de la base, passé en paramètre)", () => {
    const fautifs = sourcesMfa().filter((s) => HORLOGE.test(s.code)).map((s) => s.nom);
    expect(fautifs).toEqual([]);
  });

  it("aucun journal (LA-11 : un code, un secret ou une clé ne peuvent pas y passer)", () => {
    expect(sourcesMfa().filter((s) => JOURNAL.test(s.code)).map((s) => s.nom)).toEqual([]);
  });

  it("aucun `Math.random`", () => {
    expect(sourcesMfa().filter((s) => ALEA.test(s.code)).map((s) => s.nom)).toEqual([]);
  });

  it("aucun module, fournisseur ni route Nest (LA-12 : MFA-1 n'ouvre AUCUNE route)", () => {
    expect(sourcesMfa().filter((s) => NEST.test(s.code)).map((s) => s.nom)).toEqual([]);
  });

  it("aucune durée en dur dans un intervalle SQL (un seul levier : `MFA_LIMITS`)", () => {
    expect(sourcesMfa().filter((s) => DUREE_SQL.test(s.code)).map((s) => s.nom)).toEqual([]);
  });

  it("les modules PURS n'importent que `node:crypto`, d'autres modules purs du dossier, et les modules purs extérieurs NOMMÉS (D187)", () => {
    const purs = new Set(MODULES_PURS.map((n) => `./${n.replace(/\.ts$/, "")}`));
    const fautes: string[] = [];
    for (const s of sourcesMfa().filter((x) => MODULES_PURS.includes(x.nom))) {
      for (const cible of imports(s.code)) if (cible !== "node:crypto" && !purs.has(cible) && !(PURS_EXTERIEURS[s.nom] ?? []).includes(cible)) fautes.push(`${s.nom} → ${cible}`);
    }
    expect(fautes).toEqual([]);
  });

  it("le chiffrement (AES-GCM) ne vit que dans le coffre ; la comparaison des codes est à temps constant", () => {
    const sources = sourcesMfa();
    // ⚠ Corrigé APRÈS les rouges (D372, déclaré) : l'expression d'avant, `create(De)?cipheriv`, ne voyait que `createDecipheriv(` (la casse de « Cipheriv ») — un `createCipheriv(` hors du coffre passait.
    const chiffre = /\bcreate(Cipheriv|Decipheriv)\s*\(/;
    expect(chiffre.test("createCipheriv(") && chiffre.test("createDecipheriv(") && !chiffre.test("createHmac("), "calibration : les deux appels VUS, un autre non").toBe(true);
    expect(sources.filter((s) => chiffre.test(s.code)).map((s) => s.nom)).toEqual(["mfa-vault.ts"]);
    const totp = sources.find((s) => s.nom === "totp.ts");
    expect(totp?.code.includes("timingSafeEqual(")).toBe(true);
    // MD-2b : aucun code, saisi ou attendu, n'est comparé par `===` / `!==` (ajouté APRÈS les rouges, déclaré : la garde ne regardait que la PRÉSENCE de `timingSafeEqual`).
    const egaliteSurUnCode = /\b(code|saisie|recu|attendu)\s*[!=]==|[!=]==\s*(code|saisie|recu|attendu)\b|[!=]==\s*totpAt\(|totpAt\([^)]*\)\s*[!=]==/;
    expect(egaliteSurUnCode.test("if (code === x)") && egaliteSurUnCode.test("x !== totpAt(s, 1)") && !egaliteSurUnCode.test("const codes = 1; a === b"), "calibration : deux bras").toBe(true);
    expect(sources.filter((s) => egaliteSurUnCode.test(s.code)).map((s) => s.nom)).toEqual([]);
  });
});

describe("hors du dossier : qui touche la MFA", () => {
  it("seuls cinq fichiers de `src` importent la MFA (liste fermée : l'effacement, la promotion, la configuration, et depuis MFA-2 le service et le module de la connexion)", () => {
    const fichiers = fichiersTs(SRC).filter((c) => !c.startsWith(MFA + sep));
    expect(fichiers.length, "zéro fichier parcouru ne prouve rien (D290)").toBeGreaterThan(50);
    const importeurs = fichiers
      .filter((c) => imports(sansCommentaires(readFileSync(c, "utf8"))).some((i) => /(^|\/)mfa\//.test(i)))
      .map((c) => rel(SRC, c))
      .sort();
    expect(importeurs).toEqual(IMPORTEURS_AUTORISES);
  });

  it("le NOM de la clé n'est lu qu'à deux endroits : la configuration (src) et le script de promotion (prisma) — R-1", () => {
    const porteursSrc = fichiersTs(SRC)
      .filter((c) => sansCommentaires(readFileSync(c, "utf8")).includes("MFA_ENCRYPTION_KEY"))
      .map((c) => rel(SRC, c));
    expect(porteursSrc).toEqual(["config/env.ts"]);
    const porteursPrisma = readdirSync(PRISMA)
      .filter((n) => n.endsWith(".ts"))
      .filter((n) => sansCommentaires(readFileSync(join(PRISMA, n), "utf8")).includes("MFA_ENCRYPTION_KEY"));
    expect(porteursPrisma).toEqual(["promote-first-admin.ts"]);
  });
});
