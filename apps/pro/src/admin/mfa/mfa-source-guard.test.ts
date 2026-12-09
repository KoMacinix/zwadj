// Rang 78 (D376, MFA-4, R-2) — LES GARDES DE SOURCE de l'étape MFA (D205 : une garde qui vit dans un composant n'est visible que si on LIT le composant).
//
// ⛔ Ce que ces gardes verrouillent et que les tests de comportement ne voient pas : UN SEUL fichier de l'administration lit les dix codes de secours ; UN SEUL lit la clé et le lien de l'inscription ; l'écran des codes n'a
// AUCUN crochet d'état ni de routage ; rien de tout cela ne s'écrit dans un stockage, une adresse, un historique ni le presse-papiers ; le jeton de défi n'est connu que du flux ; les textes sont en français SEUL, dans
// `admin-texts.ts` (aucun i18next, aucun libellé en dur). ⚠ La garde cherche l'IDENTIFIANT, pas l'appel (leçon de D263) : `const { backupCodes: codes } = …` est vu. Les commentaires sont retirés AVANT d'asserter, et chaque
// garde rend ce qu'elle a PARCOURU (D290) : un « 0 » sur zéro fichier ne mesure rien.
import { readFileSync, readdirSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const SRC = resolve(__dirname, "../..");
const sansCommentaires = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "").replace(/([^:])\/\/.*$/gm, "$1");

function sources(dossier: string): Array<{ chemin: string; code: string }> {
  const sortie: Array<{ chemin: string; code: string }> = [];
  const parcourir = (d: string): void => {
    for (const entree of readdirSync(d, { withFileTypes: true })) {
      const plein = join(d, entree.name);
      if (entree.isDirectory()) parcourir(plein);
      else if (/\.(ts|tsx)$/.test(entree.name) && !/\.(test|spec)\.(ts|tsx)$/.test(entree.name)) sortie.push({ chemin: relative(SRC, plein).replace(/\\/g, "/"), code: sansCommentaires(readFileSync(plein, "utf8")) });
    }
  };
  parcourir(resolve(SRC, dossier));
  return sortie;
}

const TOUT = sources(".");
const MFA = TOUT.filter((s) => s.chemin.startsWith("admin/mfa/"));
const ADMIN = TOUT.filter((s) => s.chemin.startsWith("admin/") && s.chemin !== "admin/admin-texts.ts");
const de = (chemin: string) => (TOUT.find((s) => s.chemin === chemin) ?? { code: "" }).code;
const nommant = (motif: RegExp, parmi = TOUT) => parmi.filter((s) => motif.test(s.code)).map((s) => s.chemin).sort();

describe("le périmètre parcouru (D290)", () => {
  it("les sources de l'application et celles de l'étape MFA sont trouvées (le « 0 » d'une garde ne vaut rien sur zéro fichier)", () => {
    expect(TOUT.length).toBeGreaterThan(100);
    for (const attendu of ["admin/mfa/mfa-flow.tsx", "admin/mfa/mfa-verify-screen.tsx", "admin/mfa/mfa-enroll-code-screen.tsx", "admin/mfa/mfa-enroll-secret-screen.tsx", "admin/mfa/mfa-backup-codes-screen.tsx", "admin/mfa/mfa-input.ts", "admin/mfa/mfa-errors.ts", "auth/auth-context.tsx", "auth/login-page.tsx"]) {
      expect(TOUT.some((s) => s.chemin === attendu), attendu).toBe(true);
    }
    expect(MFA.length).toBeGreaterThanOrEqual(7);
  });

  it("le retrait des commentaires fonctionne : un commentaire disparaît, une chaîne qui contient `//` reste (calibration à deux bras)", () => {
    expect(sansCommentaires("a(); // backupCodes\nb();").includes("backupCodes")).toBe(false);
    expect(sansCommentaires('const u = "http://x";').includes("http://x")).toBe(true);
  });
});

describe("R-2 — UN SEUL fichier lit les dix codes de secours, UN SEUL lit la clé et le lien", () => {
  it("`backupCodes` n'est nommé, dans l'administration, que par le flux ; dans toute l'application, que par le flux et le contexte (qui rend la réponse à l'appelant)", () => {
    expect(nommant(/\bbackupCodes\b/, ADMIN)).toEqual(["admin/mfa/mfa-flow.tsx"]);
    expect(nommant(/\bbackupCodes\b/)).toEqual(["admin/mfa/mfa-flow.tsx", "auth/auth-context.tsx"]);
  });

  it("la clé et le lien se LISENT (`.secret`, `.otpauthUrl`, ou une déstructuration) dans le flux seul ; l'écran de la clé ne les reçoit qu'en propriétés", () => {
    const lecture = /\.\s*(?:secret|otpauthUrl)\b|\{[^}]*\b(?:secret|otpauthUrl)\b[^}]*\}\s*=[^=>]/;
    expect(nommant(lecture, ADMIN)).toEqual(["admin/mfa/mfa-flow.tsx"]);
  });

  it("le jeton de défi n'est nommé ni par le contexte ni par un écran : il ne voyage que dans le flux", () => {
    expect(nommant(/\bchallengeToken\b/)).toEqual(["admin/mfa/mfa-flow.tsx"]);
  });
});

describe("l'écran des codes n'a AUCUN crochet d'état ni de routage (ME-1, patron de D359)", () => {
  it("ni état, ni référence, ni effet, ni contexte, ni routage, ni import d'un fournisseur", () => {
    const source = de("admin/mfa/mfa-backup-codes-screen.tsx");
    expect(source.length).toBeGreaterThan(50);
    expect(/\buse(State|Reducer|Ref|Effect|LayoutEffect|Context|Memo|Callback|Navigate|Location|Auth|Params|SearchParams)\b/.test(source)).toBe(false);
    expect(/from\s+["'][^"']*(auth-context|react-router|walkin-draft-context|staff-layer-context)["']/.test(source)).toBe(false);
  });

  it("ni « copier » ni « imprimer » (un seul bouton : « Je les ai notés »)", () => {
    expect(/copy|copier|print|imprim|clipboard/i.test(de("admin/mfa/mfa-backup-codes-screen.tsx"))).toBe(false);
  });
});

describe("R-2, MF-5, MF-6, MF-7 — rien ne s'écrit nulle part", () => {
  const INTERDITS = [
    /\blocalStorage\b/,
    /\bsessionStorage\b/,
    /\bindexedDB\b/,
    /\bdocument\.cookie\b/,
    /\bhistory\.(pushState|replaceState)\b/,
    /\bnavigator\.clipboard\b/,
    /\bexecCommand\b/,
    /\bwindow\.print\b/,
    /\bsetSearchParams\b/,
    /\bURLSearchParams\b/
  ];
  it("aucune source de l'administration n'écrit dans un stockage, une adresse, un historique ni le presse-papiers", () => {
    expect(ADMIN.length).toBeGreaterThan(10);
    for (const s of ADMIN) for (const motif of INTERDITS) expect(motif.test(s.code), `${s.chemin} : ${motif}`).toBe(false);
  });

  it("le flux et les écrans n'appellent jamais `navigate(…)` : la page de connexion décide de la destination", () => {
    for (const s of MFA) {
      expect(/\bnavigate\s*\(/.test(s.code), s.chemin).toBe(false);
      expect(/\buseNavigate\b/.test(s.code), s.chemin).toBe(false);
    }
  });

  it("le contexte garde un jeton de défi nulle part : aucun `setChallenge`, `challengeRef`, `setToken`", () => {
    expect(/\bsetChallenge\b|\bchallengeRef\b|\bsetToken\b|\btokenRef\b/.test(de("auth/auth-context.tsx"))).toBe(false);
  });
});

describe("D-2, S-421, S-483 — les textes sont en français SEUL, dans `admin-texts.ts`", () => {
  it("aucune source de l'étape n'importe i18next ni ne lit un catalogue", () => {
    for (const s of MFA) expect(/react-i18next|from ["']i18next["']|useTranslation|@zwadj\/i18n/.test(s.code), s.chemin).toBe(false);
  });

  it("aucun libellé français en dur dans un `.tsx` de l'étape (hors constantes du module des textes)", () => {
    for (const s of MFA.filter((x) => x.chemin.endsWith(".tsx"))) {
      expect(/>\s*[A-ZÉÈÀ][a-zéèêàùç' ]{6,}\s*</.test(s.code), s.chemin).toBe(false);
      expect(/\b(?:aria-label|title|placeholder)=["'][A-Za-zÉÈÀéèêà]/.test(s.code), s.chemin).toBe(false);
    }
  });

  it("aucun champ numérique ni `inputMode=numeric` : la saisie peut être un code de secours, et le navigateur ne doit pas imposer un clavier de chiffres (MF-17)", () => {
    for (const s of MFA.filter((x) => x.chemin.endsWith(".tsx"))) {
      expect(/type=["'{]\s*["']?(?:number|range)/.test(s.code), s.chemin).toBe(false);
      expect(/inputMode=["']numeric["']/.test(s.code), s.chemin).toBe(false);
    }
  });

  it("le champ de code ne porte JAMAIS de `maxLength` (D325 : un collage long n'est pas rogné avant la règle)", () => {
    for (const s of MFA.filter((x) => x.chemin.endsWith(".tsx"))) expect(/\bmaxLength\b/.test(s.code), s.chemin).toBe(false);
  });

  it("la page de connexion ne lit PAS `admin-texts` : ce module est l'exemption des écrans de l'administration, la page reste bilingue", () => {
    expect(/admin-texts/.test(de("auth/login-page.tsx"))).toBe(false);
  });

  it("aucune adresse écrite en dur dans l'étape (`routes.ts` est la seule table)", () => {
    for (const s of MFA) expect(/["'`]\/(?:admin|auth)(?:["'`/?#])/.test(s.code), s.chemin).toBe(false);
  });
});
