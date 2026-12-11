/**
 * D381 — ÉPREUVE sur le VRAI harnais (pièce versée, jamais promue en instrument — D291). Une arme par exécution (`D381_ARME`), jamais deux dans le même processus : le pool d'undici est global au worker.
 *   simultane : `createVerifiedAccount` ×3 en `Promise.all`   ·   successif : `createVerifiedAccount` ×3 l'un après l'autre   ·   apicall : `apiCall("GET", "/health")` ×3 sans pause (le témoin).
 * Après l'échauffement : on RELÈVE le nombre de sockets TCP établies de CE processus vers le port de l'API (l'OS, pas undici), on bloque la boucle (fermeture serveur mesurée + 1 000 ms), on fait un quatrième
 * appel de la même fonction et on imprime son issue. Le harnais est IMPORTÉ, jamais recopié ; sa mutation éventuelle est posée par le lanceur.
 */
import { execFileSync } from "node:child_process";
import net from "node:net";
import { test } from "@playwright/test";
import { apiCall, createVerifiedAccount } from "../../../../../e2e/fixtures/harness";

const API = process.env.D381_API ?? "http://localhost:3101";
const ARME = process.env.D381_ARME ?? "";

function bloquer(ms: number): void {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

function chaine(erreur: unknown): string {
  const parts: string[] = [];
  for (let c: unknown = erreur; c instanceof Error; c = c.cause) {
    const code = (c as NodeJS.ErrnoException).code;
    parts.push(`${c.name}${code ? ` [${code}]` : ""}: ${c.message.split("\n")[0]}`);
  }
  return parts.join(" <- ");
}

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

/** Sockets TCP ÉTABLIES de ce processus vers le port de l'API, relevées par l'OS. */
function socketsEtablies(): number {
  const port = new URL(API).port;
  const sortie = execFileSync(
    "powershell.exe",
    ["-NoProfile", "-Command", `(@(Get-NetTCPConnection -RemotePort ${port} -State Established -OwningProcess ${process.pid} -ErrorAction SilentlyContinue)).Count`],
    { encoding: "utf8" }
  );
  return Number(sortie.trim());
}

test(`D381 réel — arme « ${ARME} »`, async () => {
  test.setTimeout(5 * 60_000);
  if (!["simultane", "successif", "apicall"].includes(ARME)) throw new Error("D381_ARME doit valoir simultane, successif ou apicall");
  const delai = await mesurerFermetureInactive();
  const appel = ARME === "apicall" ? () => apiCall("GET", "/health") : () => createVerifiedAccount("CLIENT");
  if (ARME === "simultane") await Promise.all([appel(), appel(), appel()]);
  else for (let i = 0; i < 3; i += 1) await appel();
  const sockets = socketsEtablies();
  bloquer(delai + 1000);
  let issue: string | null = null;
  try {
    await appel();
  } catch (e) {
    issue = chaine(e);
  }
  console.log(`D381 réel arme=${ARME} : fermeture serveur ${delai} ms ; sockets établies avant le blocage ${sockets} ; issue du 4e appel : ${issue ?? "réussi"}`);
});
