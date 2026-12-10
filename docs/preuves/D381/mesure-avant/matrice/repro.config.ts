/**
 * D381 — configuration Playwright du VÉHICULE de la matrice (pièce versée, jamais promue en instrument — D291). Même patron que `docs/preuves/D343/reproduction/repro.config.ts` : UNE SEULE source pour le
 * serveur (la commande et l'environnement de l'API viennent de `e2e/playwright.config.ts`, rien n'est recopié), un seul worker, aucune nouvelle tentative (`retries: 0`, Ko 04/10/2026).
 */
import { resolve } from "node:path";
import { defineConfig } from "../../../../../e2e/node_modules/@playwright/test";
import suite from "../../../../../e2e/playwright.config";

const serveurs = Array.isArray(suite.webServer) ? suite.webServer : suite.webServer ? [suite.webServer] : [];
const api = serveurs.find((s) => String(s.command).includes("@zwadj/api"));
if (api === undefined) throw new Error("le serveur d'API est introuvable dans la configuration de la suite : la matrice ne mesurerait pas le même serveur");

export default defineConfig({
  testDir: resolve(__dirname),
  testMatch: /matrice\.repro\.ts$/,
  globalSetup: resolve(__dirname, "../../../../../e2e/global-setup.ts"),
  workers: 1,
  fullyParallel: false,
  retries: 0,
  timeout: 30 * 60_000,
  reporter: [["list"]],
  outputDir: process.env.D381_SORTIE_TEST ?? resolve(__dirname, "../../../../../e2e/test-results"),
  projects: [{ name: "repro" }],
  webServer: [{ ...api, reuseExistingServer: false }]
});
