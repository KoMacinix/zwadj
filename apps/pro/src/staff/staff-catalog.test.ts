// Rang 61 (D359, L36-4a) — LES TEXTES DU PORTILLON : FR ET AR, SOUS LA PORTE DE PARITÉ (R-6).
//
// ⛔ Les clés se DÉRIVENT des sources (jamais recopiées ici) : chaque clé `staff.ui.*` qu'un fichier de production écrit existe dans les DEUX catalogues, et chaque clé du catalogue est utilisée — une clé morte se
// découvre au prochain lot, pas dans un an. ⚠ Les textes ARABES neufs n'ont été relus par AUCUN arabophone (R-6) : ce fichier mesure leur PRÉSENCE, leur script et leurs paramètres, pas leur justesse — la relecture humaine
// est une entrée du backlog (`docs/preuves/D359/arabe-a-relire.md` liste les clés).
import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { messages } from "@zwadj/i18n";

const SRC = resolve(__dirname, "..");
const sansCommentaires = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "").replace(/([^:])\/\/.*$/gm, "$1");

/** Les fichiers de PRODUCTION qui peuvent écrire une clé du portillon : le dossier du personnel (hors tests) et les deux fichiers de la coquille qu'il modifie. */
function sourcesDeProduction(): { chemin: string; texte: string }[] {
  const dossier = resolve(SRC, "staff");
  const fichiers = readdirSync(dossier)
    .filter((f) => /\.(ts|tsx)$/.test(f) && !/\.test\.(ts|tsx)$/.test(f))
    .map((f) => resolve(dossier, f));
  // rang 64 (D362) : le panneau du tableau de bord écrit aussi une clé du portillon (`staff.ui.denied.short`, un compteur refusé)
  fichiers.push(resolve(SRC, "shell/pro-header.tsx"), resolve(SRC, "auth/require-pro.tsx"), resolve(SRC, "dashboard/dashboard-aside.tsx"));
  return fichiers.map((chemin) => ({ chemin, texte: sansCommentaires(readFileSync(chemin, "utf8")) }));
}

function aplatit(arbre: unknown, prefixe: string): Map<string, string> {
  const sortie = new Map<string, string>();
  const visite = (noeud: unknown, chemin: string) => {
    if (typeof noeud === "string") sortie.set(chemin, noeud);
    else if (noeud && typeof noeud === "object") for (const [k, v] of Object.entries(noeud)) visite(v, `${chemin}.${k}`);
  };
  visite(arbre, prefixe);
  return sortie;
}

const sources = sourcesDeProduction();
const utilisees = new Set(sources.flatMap((s) => [...s.texte.matchAll(/["'`](staff\.ui\.[A-Za-z0-9_.]+)["'`]/g)].map((m) => m[1]!)));
const fr = aplatit(messages.fr.staff.ui, "staff.ui");
const ar = aplatit(messages.ar.staff.ui, "staff.ui");

/** Chaque garde ci-dessous commence par là : une itération sur zéro clé ne mesure rien (D290) — sans cette ligne, elles passeraient À VIDE avant que le catalogue existe. */
function nonVide(): void {
  expect(utilisees.size).toBeGreaterThanOrEqual(25);
  expect(fr.size).toBeGreaterThanOrEqual(25);
  expect(ar.size).toBeGreaterThanOrEqual(25);
}

describe("les clés du portillon, dérivées des sources", () => {
  it("les sources écrivent des clés (le détecteur voit quelque chose : un « 0 » sur zéro fichier parcouru ne mesure rien, D290)", () => {
    expect(sources.length).toBeGreaterThanOrEqual(8);
    expect(utilisees.size).toBeGreaterThanOrEqual(25);
    // les deux catalogues ne sont pas vides : les gardes qui suivent itèrent dessus, et une itération sur zéro clé ne mesure rien (D290)
    expect(fr.size).toBeGreaterThanOrEqual(25);
    expect(ar.size).toBeGreaterThanOrEqual(25);
  });
  it("chaque clé écrite dans une source existe en FRANÇAIS et en ARABE", () => {
    nonVide();
    const manquantes = [...utilisees].filter((k) => !fr.has(k) || !ar.has(k));
    expect(manquantes).toEqual([]);
  });
  it("⛔ chaque clé du catalogue est UTILISÉE par une source (aucune clé morte)", () => {
    nonVide();
    const mortes = [...fr.keys()].filter((k) => !utilisees.has(k));
    expect(mortes).toEqual([]);
  });
  it("les deux catalogues portent EXACTEMENT les mêmes clés (parité)", () => {
    nonVide();
    expect([...ar.keys()].sort()).toEqual([...fr.keys()].sort());
  });
});

describe("la forme des textes", () => {
  it("aucun texte vide ; aucun texte arabe identique au français (une copie non traduite)", () => {
    nonVide();
    for (const [k, v] of fr) {
      expect(v.trim().length > 0).toBe(true);
      expect(ar.get(k)?.trim().length ?? 0).toBeGreaterThan(0);
      expect(ar.get(k)).not.toBe(v);
    }
  });
  it("chaque texte arabe est écrit en lettres arabes", () => {
    nonVide();
    for (const [k, v] of ar) {
      expect(/[؀-ۿ]/.test(v), k).toBe(true);
    }
  });
  it("les paramètres `{…}` sont les mêmes des deux côtés", () => {
    nonVide();
    const params = (t: string) => [...t.matchAll(/\{[a-zA-Z]+\}/g)].map((m) => m[0]).sort();
    for (const [k, v] of fr) expect(params(ar.get(k) ?? "")).toEqual(params(v));
  });
  it("aucun texte du portillon ne dit la longueur du PIN ni un nombre d'essais restants (l'écran ne peut pas les connaître, S-302)", () => {
    nonVide();
    for (const [, v] of fr) {
      expect(/essais? restants?|il vous reste/i.test(v)).toBe(false);
    }
    for (const [, v] of ar) {
      expect(/المحاولات المتبقية/.test(v)).toBe(false);
    }
  });
});
