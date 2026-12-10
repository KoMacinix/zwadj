import type { Page } from "@playwright/test";

/**
 * RANG 81 (D379) — OÙ UN PIN POURRAIT FUIR, ET RIEN D'AUTRE.
 *
 * La spec `r62` assertait « le PIN n'est dans ni le DOM ni l'adresse » par `page.content().not.toContain(pin)` et `page.url().not.toContain(pin)`. Ces deux recherches regardent TOUT : le contenu des balises `<style>` (les `unicode-range`
 * des polices : « U+0600-06FF » contient « 0600 »), des couleurs, des tailles, et le NUMÉRO DE PORT de l'adresse (« 5273 »). MESURÉ (`docs/preuves/D379/mesure-avant/`) : sur les 9 790 PIN que `generatePin` peut tirer, 57 font rougir
 * ces deux lignes sans qu'aucune fuite n'ait eu lieu — 56 par les `<style>`, 1 par le port : une passe sur 172 environ, et non « une sur 9 790 » (D363).
 *
 * LA RÈGLE : on cherche le PIN là où il pourrait FUIR — le texte rendu, la valeur d'un champ, la valeur d'un attribut, le chemin ET la requête de l'adresse — jamais dans le contenu des balises `style`, `script`, `noscript`, `template`,
 * jamais dans l'hôte ni le port. Une fuite réelle (le PIN laissé dans le champ après l'envoi, dans un attribut, dans l'adresse) y reste vue : c'est ce que garde `neutralisation/neutralize-r62.py` (cibles X-*) et la neutralisation de R-3.
 *
 * ⛔ La décision est une FONCTION PURE (`endroitsOuLePinFuit`) : la spec l'appelle, et la mesure d'après (`docs/preuves/D379/outils/mesure-apres.ts`) l'appelle sur les 9 790 PIN — une garde qui vit dans un test seul n'est pas mesurable (D205).
 * ⚠ Elle ne dit rien d'un autre écran que celui où elle a été mesurée (le tableau de bord après « Je l'ai noté ») : un écran qui afficherait un nombre de quatre chiffres (une date, un prix) ferait rougir la recherche dans le texte
 * pour le PIN correspondant — la mesure est à refaire si la spec change d'écran.
 */
export interface CapturePage {
  /** `pathname + search` de l'adresse : jamais l'hôte, jamais le port. */
  cheminRequete: string;
  /** `textContent` du corps cloné, SANS `script`, `style`, `noscript`, `template`. */
  texte: string;
  /** La propriété `value` et l'attribut `value` de tout `input`, `textarea`, `select`. */
  champs: string[];
  /** La valeur de TOUS les attributs de tous les éléments du corps. */
  attributs: string[];
}

export async function capturePage(page: Page): Promise<CapturePage> {
  const adresse = new URL(page.url());
  const dedans = await page.evaluate(() => {
    const corps = document.body.cloneNode(true) as HTMLElement;
    corps.querySelectorAll("script, style, noscript, template").forEach((n) => n.remove());
    const champs: string[] = [];
    document.querySelectorAll("input, textarea, select").forEach((n) => {
      const el = n as HTMLInputElement;
      champs.push(el.value ?? "");
      const attr = el.getAttribute("value");
      if (attr !== null) champs.push(attr);
    });
    const attributs: string[] = [];
    document.body.querySelectorAll("*").forEach((n) => {
      for (const a of Array.from(n.attributes)) attributs.push(a.value);
    });
    return { texte: corps.textContent ?? "", champs, attributs };
  });
  return { cheminRequete: adresse.pathname + adresse.search, texte: dedans.texte, champs: dedans.champs, attributs: dedans.attributs };
}

/** Les ENDROITS où ce PIN figure dans la capture (liste vide = aucune fuite). Un nom d'endroit par périmètre, dans un ordre fixe : l'attendu et le reçu se lisent dans le message de `toEqual([])`. */
export function endroitsOuLePinFuit(capture: CapturePage, pin: string): string[] {
  const endroits: string[] = [];
  if (capture.cheminRequete.includes(pin)) endroits.push("adresse (chemin ou requête)");
  if (capture.texte.includes(pin)) endroits.push("texte rendu");
  if (capture.champs.some((v) => v.includes(pin))) endroits.push("valeur d'un champ");
  if (capture.attributs.some((v) => v.includes(pin))) endroits.push("valeur d'un attribut");
  return endroits;
}
