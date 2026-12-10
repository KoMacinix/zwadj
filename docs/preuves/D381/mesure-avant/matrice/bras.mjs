// D381 — UN BRAS de la matrice (pièce versée, jamais promue en instrument — D291).
// Usage : node bras.mjs <GET|POST> <lu|non-lu> <ecartMs> <delaiServeurMs>
// Reproduit la spec de garde de D343 sur le `fetch` GLOBAL, SANS aucun en-tête `connection: close` (l'état sous les mutations R45-1 et R45-2) :
// trois appels, un blocage synchrone de (fermeture serveur + 1000 ms), un quatrième appel. Écrit UNE ligne JSON : l'issue du quatrième appel (null = réussi, sinon la chaîne des causes).
// UN processus Node frais par bras et par répétition : le pool d'undici est global au processus, il ne doit rien hériter d'un autre bras.
import { randomUUID } from "node:crypto";

const [methode, corps, ecartMsTexte, delaiTexte] = process.argv.slice(2);
if (!["GET", "POST"].includes(methode) || !["lu", "non-lu"].includes(corps)) throw new Error("usage: bras.mjs <GET|POST> <lu|non-lu> <ecartMs> <delaiServeurMs>");
const ecartMs = Number(ecartMsTexte);
const delaiServeurMs = Number(delaiTexte);
if (!(delaiServeurMs > 1000)) throw new Error("le délai de fermeture serveur doit être > 1000 ms");
const API = process.env.D381_API ?? "http://localhost:3101";

function chaine(erreur) {
  const parts = [];
  for (let c = erreur; c instanceof Error; c = c.cause) parts.push(`${c.name}${c.code ? ` [${c.code}]` : ""}: ${String(c.message).split("\n")[0]}`);
  return parts.join(" <- ");
}

async function appel() {
  const init = { signal: AbortSignal.timeout(30_000) };
  let url = `${API}/api/v1/health`;
  if (methode === "POST") {
    url = `${API}/api/v1/auth/register`;
    init.method = "POST";
    init.headers = { "content-type": "application/json" };
    init.body = JSON.stringify({ role: "CLIENT", email: `d381-${randomUUID()}@example.dz`, password: "Motdepasse1", firstName: "Aya", lastName: "Benali" });
  }
  const res = await fetch(url, init);
  const attendu = methode === "POST" ? 201 : 200;
  if (res.status !== attendu) throw new Error(`statut ${res.status} (attendu ${attendu})`);
  if (corps === "lu") await res.text();
}

const pause = (ms) => new Promise((r) => setTimeout(r, ms));
for (let i = 0; i < 3; i += 1) {
  await appel();
  if (ecartMs > 0) await pause(ecartMs);
}
Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, delaiServeurMs + 1000);
let issue = null;
try {
  await appel();
} catch (e) {
  issue = chaine(e);
}
console.log(JSON.stringify({ methode, corps, ecartMs, delaiServeurMs, issue }));
process.exit(0);
