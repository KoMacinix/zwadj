// Rang 64 (D362, L36-4d, R-2, S-339) — LA GARDE DE SOURCE DE LA TABLE : elle confronte la table de l'app Pro à ce que le SERVEUR exige, route par route.
//
// ⛔ Pourquoi elle lit `apps/api` et `packages/api-client` (sans jamais les modifier) : la table de `@zwadj/types` dit ce qu'un rôle peut d'une capacité, pas QUELLE capacité une route exige. Cette correspondance est
// la déclaration `@RequiresStaffCapability` de chaque contrôleur ; le client d'API dit quelle route chaque méthode appelle (chemin LITTÉRAL, D182). Une capacité qui diverge, une ligne retirée, une méthode
// d'écriture nouvelle sans ligne : cette garde rougit. ⚠ Les deux lectures passent par l'ARBRE TypeScript (jamais un commentaire).
// ⚠ Chaque garde compte ce qu'elle a PARCOURU (D290) ; la lecture est calibrée sur des cas connus avant d'être crue (D275).
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { STAFF_CAPABILITIES } from "@zwadj/types";
import { PRO_ACCESS, type ProAccessId } from "./staff-access";

const RACINE = resolve(__dirname, "../../../..");
const PRO = resolve(__dirname, "..");

const normaliser = (chemin: string) =>
  "/" +
  chemin
    .replace(/\?.*$/, "")
    .replace(/:[A-Za-z_]+/g, "*")
    .split("/")
    .filter((s) => s !== "")
    .join("/");

function fichiersControleurs(dossier: string): string[] {
  return readdirSync(dossier).flatMap((nom) => {
    const chemin = join(dossier, nom);
    if (statSync(chemin).isDirectory()) return fichiersControleurs(chemin);
    return nom.endsWith(".controller.ts") ? [chemin] : [];
  });
}

interface Route {
  capability: string | undefined;
  exempt: boolean;
  anyMember: boolean;
}

const decorateurs = (node: ts.Node): Map<string, ts.NodeArray<ts.Expression>> => {
  const out = new Map<string, ts.NodeArray<ts.Expression>>();
  if (!ts.canHaveDecorators(node)) return out;
  for (const d of ts.getDecorators(node) ?? []) {
    if (ts.isCallExpression(d.expression) && ts.isIdentifier(d.expression.expression)) out.set(d.expression.expression.text, d.expression.arguments);
  }
  return out;
};
const texte = (e: ts.Expression | undefined): string => (e !== undefined && ts.isStringLiteralLike(e) ? e.text : "");

const VERBES: Record<string, string> = { Get: "GET", Post: "POST", Patch: "PATCH", Put: "PUT", Delete: "DELETE" };

function routesServeur(): { routes: Map<string, Route>; controleurs: number } {
  const routes = new Map<string, Route>();
  let controleurs = 0;
  for (const fichier of fichiersControleurs(join(RACINE, "apps/api/src"))) {
    const source = ts.createSourceFile(fichier, readFileSync(fichier, "utf8"), ts.ScriptTarget.Latest, true);
    for (const node of source.statements) {
      if (!ts.isClassDeclaration(node)) continue;
      const classe = decorateurs(node);
      if (!classe.has("Controller")) continue;
      controleurs += 1;
      for (const membre of node.members) {
        if (!ts.isMethodDeclaration(membre)) continue;
        const methode = decorateurs(membre);
        const verbe = Object.keys(VERBES).find((v) => methode.has(v));
        if (verbe === undefined) continue;
        const cle = `${VERBES[verbe]} ${normaliser(`${texte(classe.get("Controller")?.[0])}/${texte(methode.get(verbe)?.[0])}`)}`;
        const declaree = methode.get("RequiresStaffCapability") ?? classe.get("RequiresStaffCapability");
        routes.set(cle, {
          capability: declaree === undefined ? undefined : texte(declaree[0]),
          exempt: methode.has("StaffExempt") || classe.has("StaffExempt"),
          anyMember: methode.has("StaffAnyMember") || classe.has("StaffAnyMember")
        });
      }
    }
  }
  return { routes, controleurs };
}

const CLIENTS: Record<string, [string, string]> = {
  venue: ["venue-client.ts", "createVenueProClient"],
  quotes: ["quotes-client.ts", "createQuotesClient"],
  services: ["services-client.ts", "createServicesClient"],
  bookings: ["bookings-client.ts", "createBookingsProClient"],
  clients: ["clients-client.ts", "createProClientsClient"],
  account: ["account-client.ts", "createAccountClient"],
  publication: ["venue-publication-client.ts", "createVenuePublicationClient"],
  staff: ["staff-client.ts", "createStaffClient"]
};

/** Le chemin d'un littéral ou d'un gabarit : chaque `${…}` devient `*`. */
function chemin(e: ts.Expression): string | null {
  if (ts.isStringLiteralLike(e)) return e.text;
  if (ts.isTemplateExpression(e)) return e.head.text + e.templateSpans.map((s) => "*" + s.literal.text).join("");
  return null;
}

function premierAppel(node: ts.Node): ts.CallExpression | null {
  if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === "request") return node;
  let trouve: ts.CallExpression | null = null;
  node.forEachChild((enfant) => {
    trouve ??= premierAppel(enfant);
  });
  return trouve;
}

/** `client.methode` → « VERBE /chemin ». */
function methodesClient(): Map<string, string> {
  const out = new Map<string, string>();
  for (const [cle, [fichier, fabrique]] of Object.entries(CLIENTS)) {
    const source = ts.createSourceFile(fichier, readFileSync(join(RACINE, "packages/api-client/src", fichier), "utf8"), ts.ScriptTarget.Latest, true);
    const fonction = source.statements.find((s): s is ts.FunctionDeclaration => ts.isFunctionDeclaration(s) && s.name?.text === fabrique);
    expect(fonction, fabrique).not.toBeUndefined();
    const retour = fonction?.body?.statements.find(ts.isReturnStatement)?.expression;
    expect(retour !== undefined && ts.isObjectLiteralExpression(retour), `${fabrique} rend un objet`).toBe(true);
    for (const propriete of (retour as ts.ObjectLiteralExpression).properties) {
      const nom = propriete.name !== undefined && ts.isIdentifier(propriete.name) ? propriete.name.text : null;
      const appel = premierAppel(propriete);
      if (nom === null || appel === null) continue;
      const adresse = appel.arguments[0] === undefined ? null : chemin(appel.arguments[0]);
      if (adresse === null) continue;
      const options = appel.arguments[1];
      let verbe = "GET";
      if (options !== undefined && ts.isObjectLiteralExpression(options)) {
        for (const p of options.properties) {
          if (ts.isPropertyAssignment(p) && ts.isIdentifier(p.name) && p.name.text === "method" && ts.isStringLiteralLike(p.initializer)) verbe = p.initializer.text;
        }
      }
      out.set(`${cle}.${nom}`, `${verbe} ${normaliser(adresse)}`);
    }
  }
  return out;
}

const { routes, controleurs } = routesServeur();
const methodes = methodesClient();
const route = (cle: string): Route | undefined => routes.get(methodes.get(cle) ?? "");
const IDS = Object.keys(PRO_ACCESS) as ProAccessId[];
const estEntree = (id: string) => id.startsWith("nav.") || id.startsWith("menu.");

/**
 * Les écritures qui n'ont PAS de ligne dans la table, chacune avec la raison que le serveur doit confirmer. Une liste FERMÉE : une écriture neuve n'y est pas, donc exige une ligne.
 */
const EXEMPTIONS: Record<string, (r: Route) => boolean> = {
  // routes exemptées du garde du personnel : elles OUVRENT une session
  "staff.activate": (r) => r.exempt,
  "staff.login": (r) => r.exempt,
  "staff.pinLogin": (r) => r.exempt,
  // routes du membre sur sa propre session : tout rôle
  "staff.logout": (r) => r.anyMember,
  "staff.changePassword": (r) => r.anyMember,
  // la gestion des membres : aucun écran avant le lot e (L36-4e)
  "staff.createMember": (r) => r.capability === "personnel",
  "staff.resetMemberPassword": (r) => r.capability === "personnel",
  "staff.disableMember": (r) => r.capability === "personnel"
};

describe("la lecture est calibrée sur des cas connus, et dit ce qu'elle a parcouru", () => {
  it("au moins 25 contrôleurs, 90 routes et 55 méthodes de client", () => {
    expect(controleurs).toBeGreaterThanOrEqual(25);
    expect(routes.size).toBeGreaterThanOrEqual(90);
    expect(methodes.size).toBeGreaterThanOrEqual(55);
  });
  it("quatre cas connus : devis, exempte, la déclaration de CLASSE d'un contrôleur aux rôles mêlés, deux classes dans un fichier", () => {
    expect(methodes.get("quotes.create")).toBe("POST /venues/*/quotes");
    expect(route("quotes.create")?.capability).toBe("devis");
    expect(route("staff.activate")?.exempt).toBe(true);
    expect(route("venue.cancelVisitBooking")?.capability).toBe("demandes");
    expect(route("venue.availability")?.capability).toBe("agenda");
    expect(methodes.get("quotes.methodeInconnue")).toBeUndefined();
  });
});

describe("⛔ R-2 — la table de l'app Pro dit ce que le serveur exige", () => {
  it("chaque ligne d'ACTION : une méthode de client qui existe, qui ÉCRIT, et la capacité de sa route est CELLE de la ligne", () => {
    const actions = IDS.filter((id) => !estEntree(id));
    expect(actions.length).toBeGreaterThanOrEqual(30);
    for (const id of actions) {
      const appel = methodes.get(id);
      expect(appel, `${id} : aucune méthode de client`).not.toBeUndefined();
      expect(appel?.startsWith("GET "), `${id} n'écrit pas`).toBe(false);
      expect(route(id)?.capability, `${id} (${appel})`).toBe(PRO_ACCESS[id].capability);
      expect(PRO_ACCESS[id].mode, id).toBe("write");
    }
  });
  it("chaque ligne d'ENTRÉE nomme la route qui la justifie, et sa capacité est CELLE de la ligne", () => {
    const entrees = IDS.filter(estEntree);
    expect(entrees.length).toBe(7);
    for (const id of entrees) {
      const ancre = PRO_ACCESS[id].route;
      expect(ancre, `${id} sans route`).not.toBeUndefined();
      expect(route(ancre as string)?.capability, `${id} (${ancre})`).toBe(PRO_ACCESS[id].capability);
    }
  });
  it("⛔ TOUTE écriture d'un client de l'app Pro a SA ligne, ou une exemption que le serveur confirme — une ligne retirée rougit ici", () => {
    const ecritures = [...methodes.entries()].filter(([, appel]) => !appel.startsWith("GET ")).map(([cle]) => cle);
    expect(ecritures.length).toBeGreaterThanOrEqual(40);
    const sans = ecritures.filter((cle) => !(cle in PRO_ACCESS) && !(cle in EXEMPTIONS));
    expect(sans).toEqual([]);
    for (const [cle, raison] of Object.entries(EXEMPTIONS)) {
      const r = route(cle);
      expect(r, cle).not.toBeUndefined();
      expect(raison(r as Route), `${cle} : l'exemption n'est plus vraie au serveur`).toBe(true);
    }
  });
  it("les capacités de la table sont des capacités du serveur", () => {
    for (const id of IDS) expect(Object.prototype.hasOwnProperty.call(STAFF_CAPABILITIES, PRO_ACCESS[id].capability), id).toBe(true);
  });
});

const sansCommentaires = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "").replace(/([^:])\/\/.*$/gm, "$1");
const lirePro = (f: string) => sansCommentaires(readFileSync(join(PRO, f), "utf8"));

describe("⛔ aucune entrée sans capacité", () => {
  it("chaque route PRO de `App.tsx` (sous `RequireProSession`) passe par `StaffScreen`, avec une entrée de la table", () => {
    const app = lirePro("App.tsx");
    const blocs = app.split("<Route").filter((b) => b.includes("<RequireProSession>"));
    expect(blocs.length).toBe(8);
    for (const bloc of blocs) {
      const entree = /<StaffScreen entry="([^"]+)">/.exec(bloc)?.[1];
      expect(entree, bloc.slice(0, 90)).not.toBeUndefined();
      expect((entree as string) in PRO_ACCESS && estEntree(entree as string), String(entree)).toBe(true);
    }
  });
  it("chaque entrée de la navigation et du panneau porte son `access`", () => {
    for (const f of ["shell/pro-nav.tsx", "dashboard/dashboard-aside.tsx"]) {
      const source = lirePro(f);
      // une ENTRÉE est un objet dont `to:` porte une adresse (un littéral ou une constante de route) — jamais le TYPE d'une entrée (`to: string`)
      const entrees = source.match(/\{\s*to:\s*(?:"|[A-Z_]+_PATH)[^}]*?label:/g) ?? [];
      expect(entrees.length, f).toBeGreaterThanOrEqual(4);
      for (const entree of entrees) expect(/access:\s*"(nav|menu)\./.test(entree), `${f} : ${entree}`).toBe(true);
    }
  });
});
