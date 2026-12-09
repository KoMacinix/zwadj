import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { defineConfig, devices } from "@playwright/test";

/**
 * T1 — SOCLE E2E (D118).
 *
 * Raison d'être : les six portes n'ont pas vu le double `refresh` au démarrage,
 * parce qu'il ne vit que dans l'interaction navigateur réel + montage React +
 * timing réseau. Aucune porte ne monte un composant dans un vrai moteur de
 * rendu ; aucune n'observe deux onglets. Cette suite-ci le fait.
 *
 * ⚠ SUITE À LA DEMANDE, PAS SEPTIÈME PORTE (décision Ko).
 */

/**
 * ⚠ PILE DÉDIÉE, PORTS DÉDIÉS — correction du premier lancement.
 *
 * La version précédente réutilisait les ports de dev (3000/3001/5173) avec
 * `reuseExistingServer`. Si les serveurs de dev tournaient déjà, Playwright les
 * réutilisait — et l'API parlait alors à la base `zwadj` pendant que
 * `global-setup` migrait `zwadj_e2e` et que le harnais y écrivait ses comptes.
 * Deux bases, une suite : les comptes créés n'existaient pas pour l'API.
 *
 * Le 429 a masqué ce défaut-là en tombant le premier. Des ports à part
 * suppriment la question : la pile e2e ne peut plus être confondue avec celle
 * de dev, et les deux cohabitent sans qu'on ait rien à arrêter.
 */
const API_PORT = Number(process.env.E2E_API_PORT ?? 3101);
const CLIENT_PORT = Number(process.env.E2E_CLIENT_PORT ?? 3100);
const PRO_PORT = Number(process.env.E2E_PRO_PORT ?? 5273);

const API = `http://localhost:${API_PORT}`;
const CLIENT = `http://localhost:${CLIENT_PORT}`;
const PRO = `http://localhost:${PRO_PORT}`;

/** Base DÉDIÉE. Ni `zwadj` (données de dev, que la suite effacerait), ni
 *  `zwadj_test` (celle des tests d'intégration, qui la recrée à chaque run). */
const DATABASE_URL = process.env.E2E_DATABASE_URL ?? "postgresql://zwadj:zwadj@localhost:5432/zwadj_e2e?schema=public";

/**
 * Rang 78 (D376, MFA-4, R-3) — la clé maîtresse de la MFA ADMIN de l'e2e : une valeur JETABLE (32 octets identiques), CALCULÉE ici, jamais lue d'un `.env`, jamais celle d'un poste. Elle est posée à l'API que Playwright
 * démarre ET lue par l'assistant d'administrateur de l'e2e (`fixtures/mfa-admin.ts`, qui pose le code d'inscription comme `admin:promote` le pose) : UN seul endroit, deux lecteurs.
 */
export const E2E_MFA_ENCRYPTION_KEY = Buffer.alloc(32, 0x65).toString("base64");

/**
 * ⚠ LEVIER DE THROTTLE : IL EXISTAIT DÉJÀ, JE NE L'AVAIS PAS BRANCHÉ.
 *
 * `auth.throttle.ts` lit des variables `THROTTLE_*` explicitement décrites
 * comme « levier de test uniquement », volontairement HORS du schéma env
 * validé : en production rien n'est défini et les vraies limites s'appliquent.
 * `test/int/setup-env.ts` s'en sert exactement de cette façon depuis le Lot 1.
 *
 * Il n'y a donc RIEN à changer dans le code de production. Ajouter une variable
 * dédiée à l'e2e aurait créé un second mécanisme pour le même besoin — et un
 * second endroit où se tromper sur un chemin anti-abus.
 *
 * ⚠ Ces limites ne partent QUE vers le serveur que Playwright démarre lui-même,
 * sur un port dédié. Un serveur de dev ou de prod ne les voit jamais.
 */
const THROTTLE_OFF = {
  // ⚠ D128 — le limiteur PAR DÉFAUT (100/60 s, TOUTES les routes hors /auth)
  // était codé en dur dans `app.module.ts` et échappait donc à ce levier.
  // Mesuré avant élargissement : 51 refus en 429 sur 150 lectures d'une route
  // publique. Une suite qui grossit échoue alors par grappes, sur des tests
  // qui n'ont aucun rapport avec ce qu'ils mesurent.
  THROTTLE_DEFAULT_LIMIT: "1000000",
  THROTTLE_REGISTER_LIMIT: "10000",
  THROTTLE_VERIFY_LIMIT: "10000",
  THROTTLE_RESEND_LIMIT: "10000",
  THROTTLE_LOGIN_LIMIT: "10000",
  THROTTLE_REFRESH_LIMIT: "10000",
  THROTTLE_LOGOUT_LIMIT: "10000",
  THROTTLE_FORGOT_LIMIT: "10000",
  THROTTLE_RESET_LIMIT: "10000",
  THROTTLE_GOOGLE_LIMIT: "10000",
  THROTTLE_CHANGE_PASSWORD_LIMIT: "10000",
  THROTTLE_CHANGE_EMAIL_LIMIT: "10000",
  // ⚠ Rang 78 (D376, MF-26) — les deux limites de la MFA (vérification et inscription, 10 par fenêtre et par adresse) : le MÊME levier que les autres (D128). Le drapeau levé, chaque administrateur de l'e2e passe par
  // `start`, `confirm` puis `verify` depuis UNE adresse : sans elles, la suite rendrait 429 par grappes, sur des specs qui ne parlent pas de limite. Rien ne change en production (aucune variable n'y est définie).
  THROTTLE_MFA_VERIFY_LIMIT: "10000",
  THROTTLE_MFA_ENROLL_LIMIT: "10000",
  // ⚠ Rang 62 (D360) — les trois limites du PERSONNEL (activation 5, connexion 10, PIN 60 par fenêtre et par adresse) : chaque spec du personnel active la couche pour un compte NEUF, et la sixième activation de la
  // suite rendait 429. Le MÊME levier que les autres (D128) — et les trois mêmes variables que `apps/api/test/int/setup-env.ts` pour l'intégration. Le verrou du PIN au troisième échec, lui, est en base : il n'est pas touché.
  THROTTLE_STAFF_ACTIVATE_LIMIT: "10000",
  THROTTLE_STAFF_LOGIN_LIMIT: "10000",
  THROTTLE_STAFF_PIN_LIMIT: "10000"
};

export default defineConfig({
  testDir: "./specs",
  testMatch: /.*\.e2e\.ts/,
  globalSetup: "./global-setup.ts",
  workers: process.env.CI ? 1 : 2,
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0, // ⚠ VOLONTAIREMENT ZÉRO : un test de concurrence qui passe « à la
  // deuxième tentative » ne prouve rien. Une instabilité ici est un résultat.
  reporter: [["list"], ["html", { open: "never", outputFolder: "playwright-report" }]],
  /**
   * ⚠ 45 s SUFFISAIENT À 15 TESTS, PLUS À 33.
   *
   * Le premier vrai lancement de T4 a produit un `Test timeout exceeded` sur un
   * `page.goto` vers `/fr/salles` — pas une assertion, une navigation qui n'a
   * pas fini. Deux causes cumulées, toutes deux d'environnement :
   *   1. Next et Vite compilent une route à la PREMIÈRE demande, et deux
   *      workers peuvent la demander en même temps ;
   *   2. la suite fait tourner deux navigateurs, deux serveurs de dev, une API
   *      et PostgreSQL sur la même machine — 5,1 minutes de charge continue.
   *
   * Le projet `warmup` paie la compilation en dehors de toute mesure ; ce
   * plafond-ci couvre ce qui reste : la contention.
   *
   * ⚠ Ce n'est PAS une invitation à monter le chiffre à chaque échec. Un
   * timeout qui revient APRÈS le préchauffage n'est plus de la lenteur — c'est
   * quelque chose qui bloque, et il faut le lire.
   */
  timeout: 90_000,
  expect: { timeout: 7_000 },

  use: {
    // Une navigation qui n'aboutit pas doit échouer AVANT le test entier, sinon
    // le message dit « timeout » sans dire QUELLE étape n'a pas fini.
    navigationTimeout: 60_000,
    actionTimeout: 15_000,
    trace: "retain-on-failure",
    video: "off",
    screenshot: "only-on-failure",
    ...devices["Desktop Chrome"]
  },

  projects: [
    /**
     * ⚠ PROJET DE PRÉCHAUFFAGE — s'exécute avant tout le reste (D127).
     *
     * Il vit dans un PROJET et non dans `globalSetup` parce que `globalSetup`
     * ne garantit pas que les serveurs soient déjà debout : un préchauffage qui
     * s'exécute trop tôt échoue en silence et ne préchauffe rien, tout en
     * donnant l'impression que le problème est traité. Un projet avec
     * `dependencies` s'exécute forcément après le `webServer`.
     */
    { name: "warmup", testMatch: /warmup\.setup\.ts/ },
    { name: "chromium", use: { ...devices["Desktop Chrome"] }, dependencies: ["warmup"] }
  ],

  /**
   * ⚠ SERVEURS DE DÉVELOPPEMENT, ET C'EST DÉLIBÉRÉ.
   *
   * L'usage veut qu'on teste le build de production. Ici ce serait passer à
   * côté de la cible : `React.StrictMode` ne double le montage QUE dans un
   * build de développement, et c'est ce double montage qui a révélé D115.
   * Contre un build de prod, tous les tests A2 seraient verts sans rien
   * garantir. Un second projet « prod » a sa place plus tard pour A5.
   *
   * ⚠ `reuseExistingServer: false` PARTOUT — voir la note des ports. Sur des
   * ports dédiés, refuser la réutilisation ne gêne personne et supprime toute
   * ambiguïté sur QUI répond et sur QUELLE base.
   */
  webServer: [
    {
      /**
       * ⚠ RANG 26 (D317) — L'API NE TOURNE PLUS EN SURVEILLANCE. Elle tournait par
       * `run dev`, soit `nest start --watch` : TOUTE écriture d'un fichier de son
       * programme — `apps/api/src`, `packages/types/src`, et les messages de
       * `packages/i18n` — la recompilait et la REDÉMARRAIT en pleine suite.
       * Mesuré sur ce serveur même : une écriture ⇒ « File change detected » une
       * seconde après, puis ~2 s de `ECONNREFUSED` ; une lecture, rien. D316 en a
       * payé une cible jugée muette à tort (`beforeAll` en `ECONNREFUSED`).
       * Une suite n'a rien à recharger pendant qu'elle tourne : `nest start`
       * compile UNE fois, au lancement — ce qui est muté AVANT (harnais `--e2e`)
       * est donc bien servi. Le double montage de `StrictMode`, raison d'être des
       * serveurs de développement (ci-dessus), vit côté client et pro : intact.
       */
      command: "pnpm --filter @zwadj/api exec nest start",
      url: `${API}/api/v1/health`,
      reuseExistingServer: false,
      timeout: 180_000,
      stdout: "pipe",
      stderr: "pipe",
      env: {
        ...THROTTLE_OFF,
        DATABASE_URL,
        PORT: String(API_PORT),
        CORS_ORIGINS: `${CLIENT},${PRO}`,
        CLIENT_URL: CLIENT,
        PRO_URL: PRO,
        // Rang 58 (D356, R-2) — le secret du HMAC du PIN : une valeur JETABLE posée par la configuration de l'e2e elle-même (jamais lue d'un `.env`, jamais la valeur d'un poste). L'API REFUSE de démarrer sans
        // elle (variable obligatoire partout, ≥ 32 caractères, sans défaut) : c'est la seule chose neuve que cette porte voit du PIN.
        STAFF_PIN_HMAC_SECRET: "secret-jetable-de-le2e-sans-valeur-0123456789-abcdefghij",
        // Rang 74 (D372, R-1) — la clé maîtresse de la MFA ADMIN : même règle, une valeur JETABLE (32 octets identiques), CALCULÉE ici ; l'API refuse de démarrer sans elle.
        MFA_ENCRYPTION_KEY: E2E_MFA_ENCRYPTION_KEY,
        // Rang 78 (D376, MFA-4, R-3) — l'API de l'e2e tourne drapeau LEVÉ, comme la production : un administrateur ne reçoit JAMAIS une session du seul mot de passe. Les specs qui connectent un ADMIN passent par l'assistant
        // partagé (`fixtures/mfa-admin.ts`). Le drapeau se lève par l'ENVIRONNEMENT de ce serveur seul : la constante `ADMIN_MFA_ENFORCEMENT_AVAILABLE` le permet depuis MFA-4.
        ADMIN_MFA_ENFORCED: "true",
        // Les uploads e2e écriraient de VRAIS fichiers : racine jetable hors
        // du dépôt, jamais le `var/media` du poste de dev (même règle qu'en
        // intégration).
        MEDIA_DISK_ROOT: mkdtempSync(join(tmpdir(), "zwadj-media-e2e-"))
      }
    },
    {
      command: `pnpm --filter @zwadj/client exec next dev --port ${CLIENT_PORT}`,
      url: CLIENT,
      reuseExistingServer: false,
      timeout: 180_000,
      env: { NEXT_PUBLIC_API_URL: API, NEXT_PUBLIC_PRO_URL: PRO }
    },
    {
      command: `pnpm --filter @zwadj/pro exec vite --port ${PRO_PORT} --strictPort`,
      url: PRO,
      reuseExistingServer: false,
      timeout: 180_000,
      env: { VITE_API_URL: API, VITE_CLIENT_URL: CLIENT }
    }
  ]
});

export { API, CLIENT, PRO, DATABASE_URL };
