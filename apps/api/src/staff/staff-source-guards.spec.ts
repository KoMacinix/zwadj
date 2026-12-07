// Les GARDES DE SOURCE de la couche du personnel — rang 44, L36-3a-1 (D341, MP-11, MP-33, MP-41, MP-43, S-98). Ce qu'aucun test de comportement ne voit parce que le défaut ne produit AUCUN comportement
// différent le jour où on l'écrit : une horloge lue côté API (dérive entre l'API et la base), une durée recopiée en dur (deux leviers pour une règle), un journal qui reçoit un secret, un second site qui
// écrit l'audit, un garde déplacé dans la chaîne, une route ajoutée à la liste blanche sans que personne le décide.
//
// ⛔ CHAQUE DÉTECTEUR SE CALIBRE SUR DEUX BRAS avant de servir (D286) : un échantillon fautif connu doit être VU, un échantillon sain connu ne doit PAS l'être. Un détecteur qui répond « rien » à tout
// passerait la garde et déclarerait sain ce qui ne l'est pas — un zéro sur zéro élément parcouru (D290). Chaque garde imprime donc aussi CE QU'ELLE A PARCOURU (nombre de fichiers).
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { StaffCapability } from "@zwadj/types";

const SRC = join(process.cwd(), "src");
const STAFF = join(SRC, "staff");

/** Commentaires retirés (bloc et ligne) AVANT toute recherche : la documentation qui explique pourquoi un jeton est interdit ne doit pas faire rougir la garde (AGENTS.md, « une garde peut mesurer la documentation »). */
function sansCommentaires(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`\\])\/\/.*$/gm, "$1");
}

function sourcesDuPersonnel(): Array<{ nom: string; code: string }> {
  return readdirSync(STAFF)
    .filter((f) => f.endsWith(".ts") && !f.endsWith(".spec.ts") && f !== "staff-common-passwords.ts")
    .map((nom) => ({ nom, code: sansCommentaires(readFileSync(join(STAFF, nom), "utf8")) }));
}

function lire(chemin: string): string {
  return readFileSync(join(SRC, chemin), "utf8");
}

// ── Les détecteurs ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const HORLOGE = /\bnew Date\s*\(|\bDate\.now\s*\(|\bperformance\.now\s*\(|\bsetTimeout\s*\(|\bsetInterval\s*\(/;
const DUREES_EN_DUR: RegExp[] = [
  /make_interval\(\s*(mins|hours|days|secs)\s*=>\s*\d/,
  /\binterval\s*'/i,
  /\b(10|12|15|90)\s*\*\s*(60|3600|60_?000|86_?400(?:_?000)?|24)\b/,
  /\b(600|900|43_?200|36_?000|54_?000_?000|600_?000|900_?000|7_?776_?000)\b/,
  // D354 : les SEPT jours du temporaire — 604 800 s, 604 800 000 ms, « 7 * 24 », « 7 * 86400 » — viennent aussi du levier
  /\b604_?800(?:_?000)?\b/,
  /\b7\s*\*\s*(24|86_?400)\b/
];
const JOURNAL = /\b(console|logger|Logger)\b\s*[.(]|new\s+Logger\s*\(/;
/** D354 (S-109) : l'aléa est PASSÉ en paramètre aux modules purs ; aucune source du personnel ne tire de hasard prévisible. */
const ALEA = /\bMath\s*\.\s*random\s*\(/;
const duree = (code: string) => DUREES_EN_DUR.some((r) => r.test(code));

describe("calibration des détecteurs (deux bras chacun)", () => {
  it("l'horloge : `new Date()`, `Date.now()` et leurs voisins sont VUS ; `Date` comme type et `date.toISOString()` ne le sont pas", () => {
    for (const fautif of ["const t = new Date();", "x(Date.now())", "performance.now()", "setTimeout(() => 1, 10)"]) expect(HORLOGE.test(fautif), fautif).toBe(true);
    for (const sain of ["const d: Date = row.createdAt;", "row.expiresAt.toISOString()", "enabledAt: Date | null", "// new Date() est interdit"]) expect(HORLOGE.test(sansCommentaires(sain)), sain).toBe(false);
  });

  it("les durées en dur : un littéral dans un intervalle SQL, un produit « 15 * 60_000 », une valeur dérivée (900) sont VUS ; un paramètre, une constante et un facteur de conversion ne le sont pas", () => {
    for (const fautif of ["make_interval(mins => 10)", "now() - interval '10 minutes'", "const x = 15 * 60_000;", "const s = 12 * 3600;", "const ms = 900_000;", "maxAge: 90 * 86_400_000", "const t = 43200;", "const semaine = 604800;", "const ms7 = 604_800_000;", "const j = 7 * 24 * 3600;", "const j = 7 * 86400;"]) expect(duree(fautif), fautif).toBe(true);
    for (const sain of ["make_interval(mins => ${STAFF_LIMITS.IDLE_TIMEOUT_MINUTES}::int)", "STAFF_LIMITS.PIN_VALIDITY_DAYS * 24 * 60 * 60 * 1000", "const MS_PAR_JOUR = 24 * 60 * 60 * 1000;", "limit: 10", "make_interval(days => ${STAFF_LIMITS.TEMPORARY_PASSWORD_DAYS}::int)", "const x = 17 * 24;"]) expect(duree(sain), sain).toBe(false);
  });

  it("le journal : un appel à `logger.`, `console.` ou `new Logger(` est VU ; un identifiant qui contient seulement le mot ne l'est pas", () => {
    for (const fautif of ["this.logger.warn(x)", "console.log(x)", "new Logger(Cls.name)", "Logger.log('a')"]) expect(JOURNAL.test(fautif), fautif).toBe(true);
    for (const sain of ["const journalisation = 1;", "blogger = 2", "audit.journal(x)"]) expect(JOURNAL.test(sain), sain).toBe(false);
  });

  it("l'aléa : `Math.random()` (et ses variantes d'espacement) est VU ; `randomBytes`, `generate()` et `random` comme simple mot ne le sont pas", () => {
    for (const fautif of ["Math.random()", "const x = Math . random ();", "Math.random() * 31"]) expect(ALEA.test(fautif), fautif).toBe(true);
    for (const sain of ["randomBytes(32)", "this.tokens.generate()", "const randomisation = 1;", "// Math.random() est interdit"]) expect(ALEA.test(sansCommentaires(sain)), sain).toBe(false);
  });

  it("le retrait des commentaires ne mange pas du code : une URL dans une chaîne reste, un commentaire de fin de ligne part", () => {
    expect(sansCommentaires('const u = "https://exemple.dz"; // commentaire')).toContain("https://exemple.dz");
    expect(sansCommentaires('const u = "https://exemple.dz"; // commentaire')).not.toContain("commentaire");
    expect(sansCommentaires("/* bloc new Date() */ const a = 1;")).not.toContain("new Date");
  });
});

describe("les sources du personnel", () => {
  const sources = sourcesDuPersonnel();

  it("le détecteur a parcouru les fichiers attendus (un zéro sur zéro fichier ne prouve rien, D290) — au moins neuf sources hors specs et hors liste générée", () => {
    expect(sources.length, sources.map((s) => s.nom).join(", ")).toBeGreaterThanOrEqual(9);
    for (const attendu of ["staff.module.ts", "staff-session.controller.ts", "staff-session.service.ts", "staff-session.guard.ts", "staff-decorators.ts", "staff-cookies.ts", "staff-store.types.ts", "staff-store.prisma.ts", "staff-session-policy.ts", "staff-members.controller.ts", "staff-members.service.ts", "staff-account-state.ts", "staff-access-policy.ts", "staff-members-policy.ts", "staff-temporary-password.ts", "staff-password-policy.ts", "staff-pin.ts", "staff-pin-hasher.ts"]) {
      expect(sources.map((s) => s.nom), attendu).toContain(attendu);
    }
  });

  it("⛔ MP-41 — AUCUNE horloge côté API dans les sources du personnel : tout ce qui se décide dans le temps se décide dans la base (`now()`)", () => {
    expect(sources.length, "zéro fichier parcouru ne prouve rien (D290)").toBeGreaterThanOrEqual(9);
    const fautifs = sources.filter((s) => HORLOGE.test(s.code)).map((s) => s.nom);
    expect(fautifs, `fichiers qui lisent l'horloge de l'API : ${fautifs.join(", ")}`).toEqual([]);
  });

  it("⛔ MP-43 — AUCUNE durée en dur dans les sources du personnel : toutes viennent de `STAFF_LIMITS` (un levier ; changer 10 minutes en 11 se fait à UN endroit)", () => {
    expect(sources.length, "zéro fichier parcouru ne prouve rien (D290)").toBeGreaterThanOrEqual(9);
    const fautifs = sources.filter((s) => duree(s.code)).map((s) => s.nom);
    expect(fautifs, `fichiers qui écrivent une durée en dur : ${fautifs.join(", ")}`).toEqual([]);
  });

  it("⛔ MP-11 — le module du personnel NE JOURNALISE RIEN (ni `console`, ni `Logger`) : un journal qui ne reçoit aucun appel ne peut recevoir aucun secret (mot de passe, jeton, PIN)", () => {
    expect(sources.length, "zéro fichier parcouru ne prouve rien (D290)").toBeGreaterThanOrEqual(9);
    const fautifs = sources.filter((s) => JOURNAL.test(s.code)).map((s) => s.nom);
    expect(fautifs, `fichiers qui journalisent : ${fautifs.join(", ")}`).toEqual([]);
  });

  it("⛔ S-109 (D354) — AUCUN `Math.random` dans les sources du personnel : le mot de passe temporaire se tire d'un jeton cryptographique (`TokenService`) et l'aléa se PASSE en paramètre aux modules purs", () => {
    expect(sources.length, "zéro fichier parcouru ne prouve rien (D290)").toBeGreaterThanOrEqual(15);
    const fautifs = sources.filter((s) => ALEA.test(s.code)).map((s) => s.nom);
    expect(fautifs, `fichiers qui tirent un hasard prévisible : ${fautifs.join(", ")}`).toEqual([]);
  });

  it("⛔ R-5 (D354) — le MAGASIN ne voit JAMAIS le mot de passe temporaire en clair : ni `staff-store.types.ts` ni `staff-store.prisma.ts` ne nomment `temporaryPassword` (il ne reçoit que le hachage)", () => {
    const magasin = sources.filter((s) => s.nom.startsWith("staff-store."));
    expect(magasin.map((s) => s.nom).sort()).toEqual(["staff-store.prisma.ts", "staff-store.types.ts"]);
    for (const s of magasin) expect(/temporaryPassword/.test(s.code), s.nom).toBe(false);
  });

  it("⛔ MP-33 — l'audit n'a que DEUX sites d'écriture dans le module, NOMMÉS : `auditLog.create` apparaît UNE fois dans l'adaptateur (les actions du personnel) et UNE fois dans le module de rotation du secret du PIN (rang 59, D357, R-2 : la ligne d'acteur `SCRIPT` que la consigne demande) ; aucune autre source du module ne touche `audit_logs`", () => {
    const sites = sources.flatMap((s) => (s.code.match(/\bauditLog\s*\.\s*create\s*\(/g) ?? []).map(() => s.nom));
    expect(sites).toEqual(["staff-pin-rotation.ts", "staff-store.prisma.ts"]);
    const tables = sources.filter((s) => /audit_logs/.test(s.code)).map((s) => s.nom);
    expect(tables).toEqual([]);
  });

  it("⛔ D187 — les trois modules PURS n'importent ni Nest, ni Prisma, ni le système de fichiers : un module sans dépendance se rejoue en millisecondes et se neutralise à chaque passage", () => {
    for (const nom of ["staff-session-policy.ts", "staff-password-policy.ts", "staff-cookies.ts", "staff-account-state.ts", "staff-access-policy.ts", "staff-members-policy.ts", "staff-temporary-password.ts", "staff-pin.ts"]) {
      const fichier = sources.find((s) => s.nom === nom);
      expect(fichier, `le module pur ${nom} existe`).toBeDefined();
      const source = fichier!.code;
      const imports = [...source.matchAll(/^\s*import\s+(type\s+)?[^;]*?from\s+["']([^"']+)["']/gm)].map((m) => ({ type: m[1] !== undefined, de: m[2]! }));
      for (const i of imports) {
        const admis = i.type || i.de === "@zwadj/types" || i.de.startsWith("./");
        expect(admis, `${nom} importe « ${i.de} »`).toBe(true);
      }
      expect(source, nom).not.toMatch(/@nestjs\/|@prisma\/|\.\.\/prisma|node:fs|node:crypto/);
    }
  });
});

describe("le câblage", () => {
  const module = sansCommentaires(lire("app.module.ts"));

  it("⛔ S-98 — le garde du personnel est le QUATRIÈME garde global, après `ThrottlerGuard`, `JwtAuthGuard` et `RolesGuard` (l'ordre d'enregistrement EST l'ordre d'exécution, D6)", () => {
    const gardes = [...module.matchAll(/provide:\s*APP_GUARD\s*,\s*useClass:\s*(\w+)/g)].map((m) => m[1]);
    expect(gardes).toEqual(["ThrottlerGuard", "JwtAuthGuard", "RolesGuard", "StaffSessionGuard"]);
  });

  it("l'application importe le module du personnel (leçon R1 : un contrôleur écrit mais non enregistré ne répond à rien, et les portes passent quand même)", () => {
    expect(module).toMatch(/\bStaffModule\b/);
    expect(module).toMatch(/imports:\s*\[[\s\S]*\bStaffModule\b[\s\S]*\]/);
  });

  it("⛔ MP-37 — `Secure` des cookies du personnel suit le levier EXISTANT `AUTH_COOKIE_SECURE`, lu par le contrôleur : ni littéral `secure = true|false`, ni second levier (aucun test d'intégration ne démarre l'application avec ce levier allumé)", () => {
    const litteral = /\bsecure\s*[=:]\s*(true|false)\b/;
    // calibration, deux bras : un littéral est VU, la lecture du levier ne l'est pas
    expect(litteral.test("const secure = false;")).toBe(true);
    expect(litteral.test('const secure = this.config.getOrThrow<boolean>("AUTH_COOKIE_SECURE");')).toBe(false);
    const controleur = sansCommentaires(readFileSync(join(STAFF, "staff-session.controller.ts"), "utf8"));
    expect(controleur).toMatch(/getOrThrow<boolean>\(\s*"AUTH_COOKIE_SECURE"\s*\)/);
    expect(controleur).not.toMatch(litteral);
  });

  it("⛔ R-7 (D341) / SIG-1 — le journal des requêtes masque le `Set-Cookie` de RÉPONSE, en plus de l'`Authorization` et du `Cookie` entrants (la garde qui lit la sortie réelle est `test/int/log-set-cookie.int-spec.ts`)", () => {
    expect(module).toMatch(/redact:\s*\[[^\]]*req\.headers\.authorization[^\]]*req\.headers\.cookie[^\]]*res\.headers\["set-cookie"\][^\]]*\]/);
  });

  it("⛔ la liste blanche des routes EXEMPTÉES du garde est FERMÉE : `@StaffExempt()` apparaît sur exactement CINQ handlers dans tout `apps/api/src` (GET /auth/me, activer, se connecter, lire l'état, et — rang 58 — `pin-login`, la cinquième)", () => {
    const comptes: Record<string, number> = {};
    const parcourir = (dossier: string): void => {
      for (const e of readdirSync(dossier, { withFileTypes: true })) {
        const chemin = join(dossier, e.name);
        if (e.isDirectory()) {
          if (e.name !== "generated") parcourir(chemin);
        } else if (e.name.endsWith(".ts") && !e.name.endsWith(".spec.ts")) {
          const n = (sansCommentaires(readFileSync(chemin, "utf8")).match(/@StaffExempt\s*\(\s*\)/g) ?? []).length;
          if (n > 0) comptes[chemin.slice(SRC.length + 1).replace(/\\/g, "/")] = n;
        }
      }
    };
    parcourir(SRC);
    expect(comptes).toEqual({ "auth/auth.controller.ts": 1, "staff/staff-session.controller.ts": 4 });
  });
});

// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// LE PIN ET SON SECRET — rang 58, L36-3b (D356, R-2, MP-10, MP-11, MP-12). Ce qu'aucun test de comportement ne voit : le secret lu hors du seul endroit prévu, un HMAC calculé ailleurs que dans le hacheur, une
// comparaison de hachés qui n'est pas à temps constant, un PIN en clair dans le magasin, une valeur réelle dans le fichier d'exemple. Mêmes règles : commentaires retirés avant de chercher, deux bras de calibration, ce que
// chaque garde a parcouru.
// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
describe("rang 58 — le PIN et son secret : les gardes de SOURCE", () => {
  /** Tous les fichiers `.ts` de `apps/api/src` hors specs et hors code généré, commentaires retirés. */
  function toutesLesSources(): Array<{ chemin: string; code: string }> {
    const out: Array<{ chemin: string; code: string }> = [];
    const parcourir = (dossier: string): void => {
      for (const e of readdirSync(dossier, { withFileTypes: true })) {
        const chemin = join(dossier, e.name);
        if (e.isDirectory()) {
          if (e.name !== "generated") parcourir(chemin);
        } else if (e.name.endsWith(".ts") && !e.name.endsWith(".spec.ts")) {
          out.push({ chemin: chemin.slice(SRC.length + 1).replace(/\\/g, "/"), code: sansCommentaires(readFileSync(chemin, "utf8")) });
        }
      }
    };
    parcourir(SRC);
    return out;
  }
  const sources = toutesLesSources();

  it("⛔ R-2 — le NOM du secret n'est écrit que dans `config/env.ts` (le schéma) et `staff/staff.module.ts` (le fournisseur qui le lit) : aucun service, aucun contrôleur ne lit la variable", () => {
    expect(sources.length, "zéro fichier parcouru ne prouve rien (D290)").toBeGreaterThan(100);
    const lecteurs = sources.filter((s) => s.code.includes("STAFF_PIN_HMAC_SECRET")).map((s) => s.chemin).sort();
    expect(lecteurs).toEqual(["config/env.ts", "staff/staff.module.ts"]);
  });

  it("⛔ MP-11 — `createHmac` n'est appelé que dans le hacheur du PIN : un HMAC calculé ailleurs serait un second endroit où se tromper de secret", () => {
    const calculs = sources.filter((s) => /\bcreateHmac\s*\(/.test(s.code)).map((s) => s.chemin).sort();
    // Rang 74 (D372, MFA-1) — DEUX sites de plus, NOMMÉS, d'un AUTRE secret (la MFA des administrateurs) : le TOTP (HMAC-SHA-1 de la RFC 4226, S-414) et le haché des codes de secours et d'inscription (clé DÉRIVÉE de
    // `MFA_ENCRYPTION_KEY`, S-419). Le secret du PIN reste calculé à UN seul endroit ; tout autre site rougit.
    expect(calculs).toEqual(["mfa/mfa-codes.ts", "mfa/totp.ts", "staff/staff-pin-hasher.ts"]);
  });

  it("⛔ rang 59, R-1 — l'entrée du HMAC LIE le membre : le PIN SEUL n'est JAMAIS passé à `update`, et `digest` reçoit l'identifiant (calibré : un échantillon fautif est VU, un sain ne l'est pas)", () => {
    const pinSeul = /createHmac\([^)]*\)\s*\.update\(\s*pin\s*\)/;
    expect(pinSeul.test('return createHmac("sha256", this.secret).update(pin).digest();'), "calibration : le PIN seul est VU").toBe(true);
    expect(pinSeul.test('return createHmac("sha256", this.secret).update(JSON.stringify([domaine, membre, pin])).digest();'), "calibration : l'entrée liée n'est PAS vue").toBe(false);
    const hacheur = sources.find((s) => s.chemin === "staff/staff-pin-hasher.ts");
    expect(hacheur, "le hacheur existe").toBeDefined();
    expect(pinSeul.test(hacheur!.code), "le HMAC ne porte pas sur le PIN seul").toBe(false);
    expect(/\bdigest\(\s*memberId\s*:\s*string\s*,\s*pin\s*:\s*string\s*\)/.test(hacheur!.code), "`digest` reçoit l'identifiant du membre ET le PIN").toBe(true);
  });

  // ⛔ Rang 71 (D369, L36-3c, (B)) — CETTE GARDE EST RÉORIENTÉE (fichier MODIFIÉ, déclaré) : elle disait « le module de rotation ne NOMME ni session ni appareil » (rang 59, C-3) ; Ko a décidé que la rotation FERME
  // toutes les sessions avec une valeur NEUVE (D358 1 c et 1 d). Ce qui reste interdit : nommer un APPAREIL (S-399), et écrire une raison de fin EXISTANTE (le journal mentirait).
  it("⛔ rang 59, R-2 — le module de rotation ne NOMME aucun appareil ; ⛔ rang 71 (D369, (B)) — il termine les sessions, par la raison NEUVE `PIN_SECRET_ROTATED` du type partagé, jamais par une raison existante — calibré sur deux bras", () => {
    const appareil = /proStaffDevice|pro_staff_devices/;
    expect(appareil.test("tx.proStaffDevice.updateMany({})"), "calibration : un appareil touché est VU").toBe(true);
    expect(appareil.test("tx.proStaffSession.updateMany({})"), "calibration : une session n'est PAS vue comme un appareil").toBe(false);
    const raisonExistante = /end_reason\s*=\s*'(IDLE|LOGOUT|DISABLED|PASSWORD_CHANGED|PIN_LOCKED)'/;
    expect(raisonExistante.test("SET ended_at = now(), end_reason = 'LOGOUT'"), "calibration : une raison existante écrite en dur est VUE").toBe(true);
    expect(raisonExistante.test('SET ended_at = now(), end_reason = ${ROTATION_END_REASON}::"StaffSessionEndReason"'), "calibration : la raison passée en paramètre n'est PAS vue").toBe(false);
    const rotation = sources.find((s) => s.chemin === "staff/staff-pin-rotation.ts");
    expect(rotation, "le module de rotation existe").toBeDefined();
    expect(appareil.test(rotation!.code), "aucun appareil n'est nommé").toBe(false);
    expect(/UPDATE\s+pro_staff_sessions\b/.test(rotation!.code), "la rotation TERMINE les sessions (rang 71)").toBe(true);
    expect(raisonExistante.test(rotation!.code), "aucune raison EXISTANTE n'est écrite par la rotation").toBe(false);
    expect(/\bROTATION_END_REASON\s*=\s*StaffSessionEndReason\.PIN_SECRET_ROTATED\b/.test(rotation!.code), "la raison est la valeur NEUVE du type partagé").toBe(true);
  });

  it("⛔ la comparaison des hachés est À TEMPS CONSTANT : `timingSafeEqual` est employé, et aucun haché n'est comparé par `===` ou `==` (calibré : un échantillon fautif est VU, un sain ne l'est pas)", () => {
    const comparaisonNaive = /(\bstored|\bhash|\bdigest|\bexpected)\w*\s*[!=]==?\s*\w|[\w)\]]\s*[!=]==?\s*(stored|hash|digest|expected)\w*\b/;
    for (const fautif of ["return stored === hash;", "if (digest == stored) {}", "a.toString('hex') === stored"]) expect(comparaisonNaive.test(fautif), fautif).toBe(true);
    for (const sain of ["return timingSafeEqual(a, b);", "if (b.length !== a.length) return false;", "const n = hashes.length === 0;"]) expect(comparaisonNaive.test(sain), sain).toBe(false);
    const hacheur = sources.find((s) => s.chemin === "staff/staff-pin-hasher.ts");
    expect(hacheur, "le hacheur existe").toBeDefined();
    expect(/\btimingSafeEqual\s*\(/.test(hacheur!.code), "le hacheur compare à temps constant").toBe(true);
    expect(comparaisonNaive.test(hacheur!.code), "aucune comparaison naïve de hachés dans le hacheur").toBe(false);
  });

  it("⛔ MP-11 — le MAGASIN ne voit JAMAIS le PIN en clair : ni `staff-store.types.ts` ni `staff-store.prisma.ts` ne nomment `pin` comme mot entier (ils ne connaissent que `pinHash`, `newPinHash`, `expectedPinHash`, `pin_…`) — calibré sur deux bras", () => {
    const motPin = /\bpin\b/;
    for (const fautif of ["const pin = x;", "pin: string;", "input.pin"]) expect(motPin.test(fautif), fautif).toBe(true);
    for (const sain of ["pinHash: string", "newPinHash", "expectedPinHash", "pin_hash", '"staff.pin_login"', "pinIssued"]) expect(motPin.test(sain), sain).toBe(false);
    const magasin = sources.filter((s) => s.chemin.startsWith("staff/staff-store."));
    expect(magasin.map((s) => s.chemin).sort()).toEqual(["staff/staff-store.prisma.ts", "staff/staff-store.types.ts"]);
    for (const s of magasin) expect(motPin.test(s.code), s.chemin).toBe(false);
  });

  it("⛔ D200 — `apps/api/.env.example` porte le NOM du secret du PIN, SANS valeur : une ligne `STAFF_PIN_HMAC_SECRET=` et rien après le signe égal (un fichier d'exemple est suivi, poussé et recopié par chaque poste)", () => {
    const nomSeul = /^STAFF_PIN_HMAC_SECRET=[ \t]*\r?$/m;
    expect(nomSeul.test("STAFF_PIN_HMAC_SECRET=\n"), "calibration : le nom seul est VU").toBe(true);
    expect(nomSeul.test("STAFF_PIN_HMAC_SECRET=une-valeur-quelconque\n"), "calibration : une valeur n'est PAS vue").toBe(false);
    const exemple = readFileSync(join(process.cwd(), ".env.example"), "utf8");
    expect(exemple.split(/\r?\n/).filter((l) => l.startsWith("STAFF_PIN_HMAC_SECRET=")).length, "exactement une ligne du nom").toBe(1);
    expect(nomSeul.test(exemple), "la ligne du nom ne porte aucune valeur").toBe(true);
  });

  it("⛔ MP-10 — l'aléa du PIN vient du système (`randomInt`), jamais de `Math.random` : le hacheur tire par `node:crypto`", () => {
    const hacheur = sources.find((s) => s.chemin === "staff/staff-pin-hasher.ts");
    expect(hacheur, "le hacheur existe").toBeDefined();
    expect(/\brandomInt\b/.test(hacheur!.code)).toBe(true);
    expect(ALEA.test(hacheur!.code)).toBe(false);
  });

  it("⛔ R-5 — l'union fermée des lignes d'audit nomme les QUATRE actions du PIN, et rien de plus qu'elles : `staff.pin_login`, `staff.pin_login_failed`, `staff.pin_lock`, `staff.pin_unlock` (la réponse de Ko, 1 d : aucune action n'est ajoutée au-delà de la liste de DR5)", () => {
    const port = sources.find((s) => s.chemin === "staff/staff-store.types.ts");
    expect(port, "le port existe").toBeDefined();
    const actions = [...port!.code.matchAll(/action:\s*"(staff\.pin_[a-z_]+)"/g)].map((m) => m[1]).sort();
    expect(actions).toEqual(["staff.pin_lock", "staff.pin_login", "staff.pin_login_failed", "staff.pin_unlock"]);
  });
});

// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// LES DÉCLARATIONS DE CAPACITÉ DES CONTRÔLEURS — rang 56, L36-3a-2 (D354, R-2, S-107, S-239). « Une garde de SOURCE qui liste chaque contrôleur `@Roles(PRO)` et dit ce qu'il déclare (pour qu'un contrôleur neuf ne passe
// pas sans qu'on le voie). » La table ci-dessous EST cette liste : elle est écrite d'après la consigne (§ 1 c) et le cadrage (§ 5.4), jamais dérivée du code qu'elle surveille. Un contrôleur Pro neuf, absent de la table,
// fait rougir ce test — c'est le but : quelqu'un doit DÉCIDER ce qu'il déclare avant qu'il atteigne un employé.
// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
/**
 * Contrôleur → capacité déclarée AU NIVEAU DE LA CLASSE. Les SEPT premiers sont ceux de l'employé (consigne § 1 c) ; les SEPT suivants sont les déclarations de la SESSION (S-239, à ratifier : `salle`, `prix`,
 * `prestations`, `personnel`, `compte`) — elles ne changent aucun comportement (l'employé lit, n'écrit pas) mais rendent « changer d'avis = changer UNE ligne » vrai de ces lignes aussi. `null` : le contrôleur
 * ne déclare AUCUNE capacité (la route du membre sur sa propre session, qui porte `@StaffAnyMember()`).
 */
const DECLARATIONS: Readonly<Record<string, string | null>> = {
  "venues/availability-blocks.controller.ts": "agenda",
  "venues/availability.controller.ts": "agenda",
  "venues/bookings-pro.controller.ts": "demandes",
  "venues/visit-bookings.controller.ts": "demandes",
  "venues/quotes.controller.ts": "devis",
  "documents/quote-document.controller.ts": "devis",
  "clients/pro-clients.controller.ts": "clients",
  "venues/venues.controller.ts": "salle",
  "venues/venue-media.controller.ts": "salle",
  "venues/visit-availabilities.controller.ts": "salle",
  "venues/slot-templates.controller.ts": "salle",
  "venues/pricing-rules.controller.ts": "prix",
  "venues/services.controller.ts": "prestations",
  "staff/staff-members.controller.ts": "personnel",
  "account/account.controller.ts": "compte",
  "staff/staff-session.controller.ts": null
};
const CONTROLEUR_PRO = /@Roles\(\s*UserRole\.PRO\b/;
const DECLARATION = /@RequiresStaffCapability\(\s*"([^"]+)"\s*\)/g;
const declarationsDe = (code: string): string[] => [...code.matchAll(DECLARATION)].map((m) => m[1]!);

function tousLesControleurs(): Array<{ chemin: string; code: string }> {
  const sorties: Array<{ chemin: string; code: string }> = [];
  const parcourir = (dossier: string): void => {
    for (const e of readdirSync(dossier, { withFileTypes: true })) {
      const chemin = join(dossier, e.name);
      if (e.isDirectory()) {
        if (e.name !== "generated") parcourir(chemin);
      } else if (e.name.endsWith(".controller.ts")) {
        sorties.push({ chemin: chemin.slice(SRC.length + 1).replace(/\\/g, "/"), code: sansCommentaires(readFileSync(chemin, "utf8")) });
      }
    }
  };
  parcourir(SRC);
  return sorties;
}

describe("les DÉCLARATIONS DE CAPACITÉ — calibration (deux bras)", () => {
  it("un contrôleur `@Roles(UserRole.PRO)` est VU, un `@Roles(UserRole.CLIENT)` ou un commentaire ne l'est pas ; une déclaration est lue, une déclaration COMMENTÉE ne l'est pas", () => {
    expect(CONTROLEUR_PRO.test("@Roles(UserRole.PRO)\n@Controller()")).toBe(true);
    expect(CONTROLEUR_PRO.test("@Roles(UserRole.CLIENT)")).toBe(false);
    expect(CONTROLEUR_PRO.test(sansCommentaires("// @Roles(UserRole.PRO)"))).toBe(false);
    expect(declarationsDe('@RequiresStaffCapability("agenda")\n@Controller()')).toEqual(["agenda"]);
    expect(declarationsDe('@RequiresStaffCapability( "salle" )\n@RequiresStaffCapability("prix")')).toEqual(["salle", "prix"]);
    expect(declarationsDe(sansCommentaires('// @RequiresStaffCapability("agenda")'))).toEqual([]);
    expect(declarationsDe("@StaffExempt()")).toEqual([]);
  });
});

describe("les DÉCLARATIONS DE CAPACITÉ des contrôleurs (R-2, D354) — chaque contrôleur Pro dit ce qu'il déclare", () => {
  const controleurs = tousLesControleurs();
  const parChemin = new Map(controleurs.map((c) => [c.chemin, c.code]));

  it("le détecteur a parcouru les contrôleurs de l'application (un zéro sur zéro fichier ne prouve rien, D290) : au moins 25, dont les seize de la table", () => {
    expect(controleurs.length, controleurs.map((c) => c.chemin).join(", ")).toBeGreaterThanOrEqual(25);
    for (const chemin of Object.keys(DECLARATIONS)) expect(parChemin.has(chemin), `le contrôleur de la table n'existe pas : ${chemin}`).toBe(true);
  });

  it("⛔ TOUT contrôleur `@Roles(UserRole.PRO)` de l'application figure dans la table : un contrôleur Pro NEUF ne passe pas sans qu'on décide ce qu'il déclare", () => {
    const pro = controleurs.filter((c) => CONTROLEUR_PRO.test(c.code)).map((c) => c.chemin);
    expect(pro.length, "des contrôleurs Pro ont été trouvés").toBeGreaterThanOrEqual(14);
    const inconnus = pro.filter((c) => !(c in DECLARATIONS));
    expect(inconnus, `contrôleurs Pro absents de la table des déclarations : ${inconnus.join(", ")}`).toEqual([]);
  });

  it("⛔ chaque contrôleur de la table déclare EXACTEMENT ce que la table écrit, UNE fois, et la valeur est une capacité de la TABLE DES CAPACITÉS (jamais une faute de frappe que le garde refuserait pour tout le monde)", () => {
    const capacites = new Set<string>(Object.values(StaffCapability));
    for (const [chemin, attendue] of Object.entries(DECLARATIONS)) {
      const declarees = declarationsDe(parChemin.get(chemin)!);
      if (attendue === null) {
        expect(declarees, `${chemin} ne déclare aucune capacité`).toEqual([]);
      } else {
        expect(declarees, `${chemin} déclare`).toEqual([attendue]);
        expect(capacites.has(attendue), `${attendue} (${chemin}) n'est pas dans la table des capacités`).toBe(true);
      }
    }
  });

  it("⛔ aucun contrôleur HORS de la table ne déclare une capacité (une déclaration orpheline serait une décision que personne n'a écrite ici)", () => {
    const orphelins = controleurs.filter((c) => !(c.chemin in DECLARATIONS) && declarationsDe(c.code).length > 0).map((c) => c.chemin);
    expect(orphelins).toEqual([]);
  });

  it("`availability.controller.ts` porte DEUX classes : la déclaration `agenda` est sur celle de `pro/venues` (la publique, `@Public()`, n'a rien à déclarer) — elle précède immédiatement son `@Controller`", () => {
    const code = parChemin.get("venues/availability.controller.ts")!;
    const iPro = code.indexOf('@Controller("pro/venues")');
    const iDecl = code.indexOf('@RequiresStaffCapability("agenda")');
    expect(iPro, "la classe `pro/venues` existe").toBeGreaterThan(0);
    expect(iDecl, "la déclaration existe").toBeGreaterThan(0);
    expect(iPro - iDecl, "la déclaration est juste avant `@Controller(\"pro/venues\")`").toBeLessThan(120);
    expect(iDecl).toBeLessThan(iPro);
  });

  it("⛔ la route du MEMBRE sur sa propre session est une liste FERMÉE : `@StaffAnyMember()` n'apparaît que dans `staff-session.controller.ts`, sur exactement DEUX handlers (se déconnecter, changer son mot de passe)", () => {
    const comptes: Record<string, number> = {};
    for (const c of controleurs) {
      const n = (c.code.match(/@StaffAnyMember\s*\(\s*\)/g) ?? []).length;
      if (n > 0) comptes[c.chemin] = n;
    }
    expect(comptes).toEqual({ "staff/staff-session.controller.ts": 2 });
  });

  it("⛔ K-20 et K-21 (R-5) — `Cache-Control: no-store` est posé sur EXACTEMENT deux handlers du contrôleur du personnel : ceux qui rendent le mot de passe temporaire", () => {
    const code = parChemin.get("staff/staff-members.controller.ts")!;
    expect((code.match(/@Header\(\s*"Cache-Control"\s*,\s*"no-store"\s*\)/g) ?? []).length).toBe(2);
  });

  it("les deux routes à `:id` du contrôleur du personnel valident l'identifiant (`ParseUUIDPipe`) : un identifiant qui n'est pas un UUID est refusé en 400, jamais transmis au SQL (`::uuid` lèverait une 500)", () => {
    const code = parChemin.get("staff/staff-members.controller.ts")!;
    expect((code.match(/@Param\(\s*"id"\s*,\s*new ParseUUIDPipe\(\)\s*\)/g) ?? []).length).toBe(2);
  });

  it("le contrôleur du personnel est sous `@Roles(UserRole.PRO)` ET sous `@Controller(\"pro/staff/members\")` : le chemin des quatre routes est celui du contrat (K-19 à K-22)", () => {
    const code = parChemin.get("staff/staff-members.controller.ts")!;
    expect(CONTROLEUR_PRO.test(code)).toBe(true);
    expect(code).toMatch(/@Controller\(\s*"pro\/staff\/members"\s*\)/);
  });
});
