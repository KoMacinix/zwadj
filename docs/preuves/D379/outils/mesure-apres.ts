// D379 — la MESURE D'APRÈS (R-4) : la probabilité de faux rouge de la spec CORRIGÉE, sur l'ensemble EXACT des PIN tirables, en appelant la VRAIE fonction de la spec (`endroitsOuLePinFuit`, e2e/fixtures/pin-fuite.ts).
// Usage (depuis apps/api, où `tsx` existe) : npx tsx ../../docs/preuves/D379/outils/mesure-apres.ts <pins.txt> <capture.json> [...]
// Chaque capture porte { avant, apres } (masquées) ; seule la capture « apres » (le point de :168) est jugée, comme dans la spec.
// Se calibre sur deux bras à chaque lancement (D286) ; un cas manqué ABANDONNE (code 2). Imprime ce qu'il a parcouru et l'attendu (D290).
import { readFileSync } from "node:fs";
import { endroitsOuLePinFuit, type CapturePage } from "../../../../e2e/fixtures/pin-fuite";

const vide: CapturePage = { cheminRequete: "/", texte: "", champs: [], attributs: [] };
const calibration: Array<[string, boolean]> = [
  ["(−) une page réaliste SANS le PIN (adresse « / », texte, champ vide, attributs) ne rend rien pour « 5273 » (le port) ni « 0600 » (un unicode-range) : ils ne sont plus relevés", endroitsOuLePinFuit({ cheminRequete: "/", texte: "Manager e2e Nouvelle réservation", champs: [""], attributs: ["site-header", "/", "Menu du compte"] }, "5273").length === 0 && endroitsOuLePinFuit({ cheminRequete: "/", texte: "Manager e2e Nouvelle réservation", champs: [""], attributs: ["site-header", "/", "Menu du compte"] }, "0600").length === 0],
  ["(+) le PIN dans le texte rendu est vu", endroitsOuLePinFuit({ ...vide, texte: "Votre PIN : 4821." }, "4821").join() === "texte rendu"],
  ["(+) le PIN dans la valeur d'un champ est vu", endroitsOuLePinFuit({ ...vide, champs: ["4821"] }, "4821").join() === "valeur d'un champ"],
  ["(+) le PIN dans un attribut est vu", endroitsOuLePinFuit({ ...vide, attributs: ["x", "pin-4821"] }, "4821").join() === "valeur d'un attribut"],
  ["(+) le PIN dans la requête de l'adresse est vu", endroitsOuLePinFuit({ ...vide, cheminRequete: "/?pin=4821" }, "4821").join() === "adresse (chemin ou requête)"],
  ["(−) un autre PIN n'est pas vu", endroitsOuLePinFuit({ ...vide, texte: "Votre PIN : 4821.", champs: ["4821"], attributs: ["4821"], cheminRequete: "/?pin=4821" }, "4822").length === 0]
];
const manques = calibration.filter(([, ok]) => !ok);
for (const [nom, ok] of calibration) process.stdout.write(`${ok ? "✓" : "✗"} calibration ${nom}\n`);
if (manques.length) {
  process.stdout.write("✗ CALIBRATION MANQUÉE — le compteur ne juge pas\n");
  process.exit(2);
}

const [, , fichierPins, ...captures] = process.argv;
const pins = readFileSync(fichierPins!, "utf8").split(/\r?\n/).filter(Boolean);
process.stdout.write(`PIN examinés : ${pins.length} (attendu 9790)\n`);
let rouge = false;
for (const chemin of captures) {
  const c = JSON.parse(readFileSync(chemin, "utf8")) as { apres: CapturePage };
  const parcouru = c.apres.cheminRequete.length + c.apres.texte.length + c.apres.champs.join("").length + c.apres.attributs.join("").length;
  const fautifs = pins.filter((p) => endroitsOuLePinFuit(c.apres, p).length > 0);
  process.stdout.write(`${chemin} : chaînes parcourues (chemin 1, texte 1, champs ${c.apres.champs.length}, attributs ${c.apres.attributs.length} ; ${parcouru} caractères) · PIN qui feraient rougir la spec corrigée : ${fautifs.length} sur ${pins.length} (attendu 0) · probabilité de faux rouge par passe = ${fautifs.length}/${pins.length}${fautifs.length ? ` : ${fautifs.slice(0, 12).join(", ")}` : ""}\n`);
  if (fautifs.length) rouge = true;
}
process.exit(rouge ? 1 : 0);
