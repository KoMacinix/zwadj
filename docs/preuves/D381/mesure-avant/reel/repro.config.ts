/**
 * D381 — configuration Playwright de l'ÉPREUVE sur le vrai harnais (pièce versée, jamais promue en instrument — D291). Même patron que `docs/preuves/D381/mesure-avant/matrice/repro.config.ts` : UNE source pour
 * le serveur (celui de `e2e/playwright.config.ts`), un worker, `retries: 0`.
 */
import { resolve } from "node:path";
import { defineConfig } from "../../../../../e2e/node_modules/@playwright/test";
import suite from "../../../../../e2e/playwright.config";

const serveurs = Array.isArray(suite.webServer) ? suite.webServer : suite.webServer ? [suite.webServer] : [];
const api = serveurs.find((s) => String(s.command).includes("@zwadj/api"));
if (api === undefined) throw new Error("le serveur d'API est introuvable dans la configuration de la suite");

export default defineConfig({
  testDir: resolve(__dirname),
  testMatch: /reel\.repro\.ts$/,
  globalSetup: resolve(__dirname, "../../../../../e2e/global-setup.ts"),
  workers: 1,
  fullyParallel: false,
  retries: 0,
  timeout: 5 * 60_000,
  reporter: [["list"]],
  outputDir: process.env.D381_SORTIE_TEST ?? resolve(__dirname, "../../../../../e2e/test-results"),
  projects: [{ name: "repro" }],
  webServer: [{ ...api, reuseExistingServer: false }]
});
