// Les GARDES DE SOURCE de la relecture du compte sur les routes ADMIN — rang 72 (D370, e3-c, D-9, R-2, MD-6, MD-11).
// Ce qu'aucun test de comportement ne voit parce que le défaut ne paraît qu'un autre jour : un contrôleur neuf qui juge « est-ce un ADMIN ? » dans son corps
// (une route ADMIN « marquée autrement » échappe à la relecture), une SECONDE lecture du compte copiée dans un contrôleur (R-2 : « jamais une copie par
// contrôleur »), un `try/catch` qui avale la panne de la base (MD-6 : un défaut de lecture ne se traduit jamais en « ADMIN valide »).
//
// ⛔ CHAQUE DÉTECTEUR SE CALIBRE SUR DEUX BRAS avant de servir (D286) : un échantillon fautif connu doit être VU, un échantillon sain connu ne doit PAS l'être. Chaque
// garde imprime aussi ce qu'elle a PARCOURU (D290) : « 0 fautif sur zéro fichier » n'est pas une mesure.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { describe, expect, it } from "vitest";

const SRC = join(process.cwd(), "src");

/** Commentaires retirés (bloc et ligne) AVANT toute recherche : la documentation qui explique pourquoi un jeton est interdit ne doit pas faire rougir la garde. */
function sansCommentaires(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`\\])\/\/.*$/gm, "$1");
}

function sourcesDeProduction(): Array<{ chemin: string; code: string }> {
  const sortie: Array<{ chemin: string; code: string }> = [];
  const parcourir = (dossier: string): void => {
    for (const nom of readdirSync(dossier)) {
      const complet = join(dossier, nom);
      if (statSync(complet).isDirectory()) {
        if (nom === "generated") continue;
        parcourir(complet);
      } else if (nom.endsWith(".ts") && !nom.endsWith(".spec.ts")) {
        sortie.push({ chemin: relative(SRC, complet).split(sep).join("/"), code: sansCommentaires(readFileSync(complet, "utf8")) });
      }
    }
  };
  parcourir(SRC);
  return sortie;
}

/** Lit un fichier de production, ou rend « absent » SANS lever : un fichier qui n'existe pas doit faire échouer une ASSERTION, jamais la collecte. */
function lire(chemin: string): { existe: boolean; code: string } {
  const complet = join(SRC, chemin);
  return existsSync(complet) ? { existe: true, code: sansCommentaires(readFileSync(complet, "utf8")) } : { existe: false, code: "" };
}

// ── Les détecteurs ───────────────────────────────────────────────────────────
/** « ADMIN » employé comme VALEUR : le littéral, ou le membre de l'énumération. */
const ADMIN_VALEUR = /\bUserRole\.ADMIN\b|["']ADMIN["']/;
/** La lecture du compte : le port, son jeton, le verdict. */
const LECTURE_DU_COMPTE = /\bADMIN_ACCOUNT_READER\b|\badminAccessVerdict\b/;
const ESSAI_CAPTURE = /\btry\s*\{|\bcatch\s*[({]|\.catch\s*\(/;

/** Les fichiers qui ont le DROIT de nommer ADMIN, chacun avec la raison. Un fichier neuf qui le nomme fait rougir la garde : on décide alors, par écrit, si c'est une exigence d'accès (alors la relecture doit la couvrir) ou un simple libellé. */
const ADMIN_AUTORISE: Record<string, string> = {
  "auth/admin-access.ts": "le module pur de la relecture : « cette route exige ADMIN » et le verdict",
  "venues/venues-admin.controller.ts": "l'exigence `@Roles(UserRole.ADMIN)` de classe — la relecture la couvre (RolesGuard)",
  "account/account-admin.controller.ts": "l'exigence `@Roles(UserRole.ADMIN)` de classe — la relecture la couvre (RolesGuard)",
  "account/account-deletion.service.ts": "le rôle de l'ACTEUR écrit dans la ligne de journal (`deletionDecisionEntry`) — une valeur, pas une condition d'accès",
  "common/admin-audit.ts": "les lignes de journal des actions ADMIN : le rôle de l'acteur est une valeur écrite",
  "admin/first-admin.ts": "le script de promotion : il LIT la base et écrit le rôle, il n'ouvre aucune route",
  // Rang 74 (D372, MFA-1) — deux fichiers de la MFA nomment ADMIN SANS ouvrir aucune route (aucune route en MFA-1) :
  "mfa/mfa-audit.ts": "les lignes de journal de la MFA : le rôle de l'acteur est une valeur écrite (patron de common/admin-audit.ts)",
  "mfa/admin-mfa-reset.ts": "le script de remise à zéro refuse un compte qui n'est pas ADMIN (LA-8) : il LIT la base, il n'ouvre aucune route",
  // Rang 76 (D374, MFA-2) — la session d'un administrateur : « ce rôle passe par un défi », « ce compte peut vérifier », « cette ligne doit porter une preuve ». Une décision sur la CONNEXION, pas une route.
  "mfa/mfa-session.ts": "le module pur de la session d'un administrateur : le défi au login, la relecture du compte à la vérification, le verdict du renouvellement",
  // Rang 77 (D375, MFA-3) — l'inscription : « ce compte est-il encore un ADMIN ? » relu SOUS le verrou du compte, à `start` et à `confirm`. Une décision d'ÉLIGIBILITÉ à s'inscrire, pas une route.
  "mfa/admin-mfa-enrollment.prisma.ts": "l'adaptateur de l'inscription relit le rôle du compte sous verrou (MD-7) : il LIT la base, il n'ouvre aucune route (patron de mfa/mfa-session.ts)",
  "account/account-emails.service.ts": "le type du rôle du DESTINATAIRE d'un e-mail (union de libellés)",
  "auth/auth-emails.service.ts": "le type du rôle du DESTINATAIRE d'un e-mail (union de libellés)",
  "auth/auth.service.ts": "le type du rôle du DESTINATAIRE d'un e-mail (union de libellés)"
};

describe("D370 — calibration des détecteurs (deux bras chacun, D286)", () => {
  it("ADMIN_VALEUR : voit le littéral et le membre de l'énumération ; ne voit ni CLIENT, ni PRO, ni un mot qui contient « ADMIN »", () => {
    expect(ADMIN_VALEUR.test('if (user.role === "ADMIN") {')).toBe(true);
    expect(ADMIN_VALEUR.test("if (user.role === UserRole.ADMIN) {")).toBe(true);
    expect(ADMIN_VALEUR.test("@Roles(UserRole.PRO)")).toBe(false);
    expect(ADMIN_VALEUR.test('const x = "SUPERADMINISTRATEUR";')).toBe(false);
    expect(ADMIN_VALEUR.test(sansCommentaires("// if (user.role === 'ADMIN')"))).toBe(false);
  });

  it("LECTURE_DU_COMPTE : voit le jeton du port et le verdict ; ne voit pas un nom voisin", () => {
    expect(LECTURE_DU_COMPTE.test("@Inject(ADMIN_ACCOUNT_READER)")).toBe(true);
    expect(LECTURE_DU_COMPTE.test("adminAccessVerdict(roles, row)")).toBe(true);
    expect(LECTURE_DU_COMPTE.test("STAFF_STORE")).toBe(false);
  });

  it("ESSAI_CAPTURE : voit try, catch et .catch( ; ne voit pas « retry » ni un identifiant voisin", () => {
    expect(ESSAI_CAPTURE.test("try { x } finally {}")).toBe(true);
    expect(ESSAI_CAPTURE.test("} catch (e) {")).toBe(true);
    expect(ESSAI_CAPTURE.test("p.catch(() => null)")).toBe(true);
    expect(ESSAI_CAPTURE.test("const retryCount = 3; const entry = 1;")).toBe(false);
  });
});

describe("D370 — MD-11 : aucune route ADMIN « marquée autrement »", () => {
  const sources = sourcesDeProduction();

  it("le parcours a vu l'arbre (D290 : un zéro sur zéro élément ne mesure rien)", () => {
    expect(sources.length).toBeGreaterThan(150);
    // Le nombre de fichiers parcourus s'imprime à côté du verdict (D290).
    console.info(`[D370] fichiers de production parcourus : ${sources.length}`);
  });

  it("⛔ SEULS les fichiers de la liste fermée nomment ADMIN comme valeur : un fichier neuf qui le nomme est vu et décidé par écrit", () => {
    const nommant = sources.filter((s) => ADMIN_VALEUR.test(s.code)).map((s) => s.chemin).sort();
    const hors = nommant.filter((c) => !(c in ADMIN_AUTORISE));
    expect(hors, `fichiers qui nomment ADMIN hors de la liste fermée :\n${hors.join("\n")}`).toEqual([]);
    // Et la liste n'est pas périmée : chacun des fichiers autorisés nomme bien ADMIN (une entrée qui ne mord plus est un permis qu'on a oublié de retirer).
    const inutiles = Object.keys(ADMIN_AUTORISE).filter((c) => !nommant.includes(c));
    expect(inutiles, `entrées autorisées qui ne nomment plus ADMIN :\n${inutiles.join("\n")}`).toEqual([]);
  });

  it("les deux contrôleurs ADMIN portent l'exigence au niveau de la CLASSE (la relecture lit `@Roles` : une route de plus en hérite)", () => {
    for (const chemin of ["venues/venues-admin.controller.ts", "account/account-admin.controller.ts"]) {
      const { existe, code } = lire(chemin);
      expect(existe, chemin).toBe(true);
      expect(code, chemin).toMatch(/@Roles\(UserRole\.ADMIN\)\s*\n\s*@Controller\(/);
    }
  });
});

describe("D370 — R-2 : UNE lecture, à UN endroit ; MD-6 : jamais « ouvert » sur une panne", () => {
  const sources = sourcesDeProduction();

  it("seuls le module pur, le garde et la déclaration du fournisseur nomment le port ou le verdict ; l'adaptateur nomme la classe, pas le jeton", () => {
    const nommant = sources.filter((s) => LECTURE_DU_COMPTE.test(s.code)).map((s) => s.chemin).sort();
    expect(nommant).toEqual(["auth/admin-access.ts", "auth/auth.module.ts", "auth/roles.guard.ts"]);
  });

  it("le garde appelle `.read(` EXACTEMENT une fois et le verdict EXACTEMENT une fois : une seule lecture par appel", () => {
    const { existe, code } = lire("auth/roles.guard.ts");
    expect(existe).toBe(true);
    expect(code.match(/\.read\(/g)?.length ?? 0).toBe(1);
    expect(code.match(/\badminAccessVerdict\(/g)?.length ?? 0).toBe(1);
  });

  it("le garde ne CAPTURE aucune erreur (MD-6) et ne connaît pas Prisma (D187)", () => {
    const { existe, code } = lire("auth/roles.guard.ts");
    expect(existe).toBe(true);
    expect(ESSAI_CAPTURE.test(code), "un try/catch dans roles.guard.ts avalerait la panne de la base").toBe(false);
    expect(/prisma/i.test(code), "roles.guard.ts nomme Prisma : la lecture passe par le port").toBe(false);
  });

  it("le module pur ne dépend de rien (aucun import de framework, de base ni d'horloge)", () => {
    const { existe, code } = lire("auth/admin-access.ts");
    expect(existe).toBe(true);
    const imports = [...code.matchAll(/^\s*import\s[^;]*from\s+["']([^"']+)["']/gm)].map((m) => m[1]);
    expect(imports.filter((i) => i !== "@zwadj/types")).toEqual([]);
    expect(/\bnew Date\s*\(|\bDate\.now\s*\(/.test(code)).toBe(false);
  });

  // ⛔ Rang 76 (D374, R-4) — la forme change, la règle non : « deux colonnes par `findUnique` » devient UNE requête SQL écrite à la main, par clé primaire, avec la jointure du facteur
  // (un `select` imbriqué de Prisma peut émettre deux requêtes : LA-13). Le NOMBRE de requêtes est MESURÉ au journal par `admin-mfa-login.int-spec.ts` ; ici, la forme.
  it("la lecture du compte est UNE requête par clé primaire : le rôle, le statut et le facteur, par UNE jointure — l'adaptateur ne rend rien d'autre", () => {
    const { existe, code } = lire("auth/admin-account.prisma.ts");
    expect(existe).toBe(true);
    expect(code.match(/\$queryRaw\b/g)?.length ?? 0).toBe(1);
    expect(code).toMatch(/FROM users u LEFT JOIN admin_mfa_factors f ON f\.user_id = u\.id WHERE u\.id = /);
    expect(/\bfindUnique\(|\bfindMany\(|\bfindFirst\(|\bcount\(|\$queryRawUnsafe|\$executeRaw/.test(code)).toBe(false);
  });
});
