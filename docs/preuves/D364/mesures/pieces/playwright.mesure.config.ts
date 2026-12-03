/**
 * D364 — CONFIGURATION DE LA MESURE R-6 (pièce versée, hors de la suite : le patron de `docs/preuves/D325/navigateur/`).
 *
 * Elle REPREND `e2e/playwright.config.ts` à l'identique — mêmes ports dédiés (3100, 3101, 5273), même base jetable `zwadj_e2e`, mêmes serveurs de développement, même `globalSetup` — et ne change que ce qu'elle joue : ce dossier,
 * fichiers `*.mesure.ts`. Une mesure n'est pas une porte.
 *
 * Usage, depuis la racine : pnpm --filter @zwadj/e2e exec playwright test --config ../docs/preuves/D364/mesures/pieces/playwright.mesure.config.ts
 */
import { resolve } from "node:path";
import base from "../../../../../e2e/playwright.config";

const e2e = resolve(__dirname, "../../../../../e2e");

export default {
  ...base,
  testDir: __dirname,
  testMatch: /.*\.mesure\.ts/,
  globalSetup: resolve(e2e, "global-setup.ts"),
  projects: [{ name: "chromium", use: { ...(base.projects?.find((p) => p.name === "chromium")?.use ?? {}) } }],
  reporter: [["list"]],
  outputDir: resolve(__dirname, "../../../../../e2e/test-results/mesure-d364"),
  timeout: 180_000
};
