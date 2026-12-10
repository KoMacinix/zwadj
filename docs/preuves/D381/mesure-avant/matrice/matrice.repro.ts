/**
 * D381 — VÉHICULE de la matrice (pièce versée, jamais promue en instrument — D291).
 * Il ne mesure rien lui-même : il fait démarrer l'API de la suite par Playwright (configuration `repro.config.ts`), mesure la fermeture d'une connexion inactive du serveur sur une socket brute
 * (comme la spec de garde de D343), puis lance les bras de `bras.mjs`, UN PROCESSUS NEUF chacun, l'un après l'autre, et écrit leurs lignes JSON sur la sortie standard.
 * Les bras s'exécutent dans des processus enfants : bloquer leur boucle ne fige pas celle de ce worker, et leur pool d'undici n'est partagé avec aucun autre.
 */
import { execFileSync } from "node:child_process";
import net from "node:net";
import { resolve } from "node:path";
import { test } from "@playwright/test";

const API = process.env.D381_API ?? "http://localhost:3101";
const REPETITIONS = Number(process.env.D381_REPETITIONS ?? 3);

function mesurerFermetureInactive(): Promise<number> {
  const { hostname, port } = new URL(API);
  return new Promise((resoudre, rejeter) => {
    const socket = net.connect({ host: hostname, port: Number(port) });
    let tampon = "";
    let reponseVueA: number | null = null;
    const garde = setTimeout(() => {
      socket.destroy();
      rejeter(new Error("aucune fermeture en 60 s"));
    }, 60_000);
    socket.on("connect", () => socket.write(`GET /api/v1/health HTTP/1.1\r\nHost: ${hostname}:${port}\r\nConnection: keep-alive\r\n\r\n`));
    socket.on("data", (m) => {
      tampon += m.toString("latin1");
      if (reponseVueA === null && tampon.includes("\r\n\r\n")) reponseVueA = Date.now();
    });
    socket.on("end", () => {
      clearTimeout(garde);
      if (reponseVueA === null) rejeter(new Error("fermée avant toute réponse"));
      else resoudre(Date.now() - reponseVueA);
    });
    socket.on("error", (e) => {
      clearTimeout(garde);
      rejeter(e);
    });
  });
}

test("D381 — matrice méthode × corps × écart", async () => {
  test.setTimeout(30 * 60_000);
  const delai = await mesurerFermetureInactive();
  console.log(`D381 matrice — fermeture d'une connexion inactive mesurée à ${delai} ms`);
  const bras = resolve(process.env.D381_BRAS ?? "bras.mjs");
  for (const methode of ["GET", "POST"]) {
    for (const corps of ["lu", "non-lu"]) {
      for (const ecart of [0, 25]) {
        for (let r = 1; r <= REPETITIONS; r += 1) {
          const sortie = execFileSync(process.execPath, [bras, methode, corps, String(ecart), String(delai)], { encoding: "utf8", env: { ...process.env, D381_API: API } });
          console.log(`D381 bras ${methode} ${corps} écart=${ecart} rep=${r} : ${sortie.trim()}`);
        }
      }
    }
  }
});
