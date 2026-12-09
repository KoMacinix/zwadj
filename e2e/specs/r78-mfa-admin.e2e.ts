import { expect, test, type Browser, type BrowserContext, type Page } from "@playwright/test";
import fr from "../../packages/i18n/messages/fr.json";
import { ADMIN_TEXTS } from "../../apps/pro/src/admin/admin-texts";
import { PRO } from "../playwright.config";
import { createEnrolledAdmin, createVerifiedAccount, type Account } from "../fixtures/harness";
import { nextTotpCode, passerLEtapeDuCode, promoteWithEnrollmentCode, rememberBackupCodes, rememberFactor, takeBackupCode } from "../fixtures/mfa-admin";

/**
 * RANG 78 (D376), LOT MFA-4 — LA MFA D'UN ADMINISTRATEUR, DE BOUT EN BOUT, DANS UN VRAI NAVIGATEUR (R-3). L'API de l'e2e tourne drapeau LEVÉ : un administrateur ne reçoit JAMAIS une session du seul mot de passe.
 *  · E-1 : l'INSCRIPTION complète par l'écran — le code d'inscription (posé comme `admin:promote`), la clé, le premier code, les DIX codes de secours (R-8 : la page ne part PAS avant « Je les ai notés »), puis `/admin`, et la
 *    DÉCONNEXION ;
 *  · E-2 : la connexion avec un code TOTP (compte inscrit par les routes réelles) ;
 *  · E-3 : un code FAUX : le message de refus (qui parle des 30 s), la page ne bouge pas ; puis un code juste, sur le MÊME défi ;
 *  · E-4 : un code de SECOURS ouvre une session ; le MÊME code, une seconde fois, est refusé ; un autre code de secours passe.
 * ⚠ Les libellés viennent des TEXTES de l'application (`ADMIN_TEXTS` pour l'étape et l'administration, le catalogue pour le formulaire), jamais recopiés. Le code TOTP est calculé par le module PUR de MFA-1 (importé, jamais
 * recopié) ; un compte administrateur NEUF par test (MD-18). Serveurs de DÉVELOPPEMENT : `StrictMode` double le montage — c'est ce qui rend MF-4 mesurable. Rien n'écrit sur la base de développement de Ko (`zwadj_e2e`).
 */
const T = ADMIN_TEXTS;
const M = ADMIN_TEXTS.mfa;
const LOGIN = fr.auth.ui.login;

async function nouveauContexte(browser: Browser): Promise<{ contexte: BrowserContext; page: Page }> {
  const contexte = await browser.newContext();
  return { contexte, page: await contexte.newPage() };
}

/** Le formulaire du mot de passe, jusqu'à l'étape MFA (la suite dépend du défi : le code, ou l'inscription). */
async function motDePasse(page: Page, admin: Account): Promise<void> {
  await page.goto(`${PRO}/auth/connexion`);
  await page.getByLabel(LOGIN.email).fill(admin.email);
  await page.getByLabel(LOGIN.password).fill(admin.password);
  await page.getByRole("button", { name: LOGIN.submit }).click();
}

async function dansLAdministration(page: Page): Promise<void> {
  await expect(page).toHaveURL(/\/admin$/, { timeout: 15_000 });
  await expect(page.getByRole("heading", { level: 1, name: T.queue.title })).toBeVisible();
}

test.describe("MFA-4 — l'inscription et la connexion d'un administrateur, le chemin réel", () => {
  test("E-1 : l'inscription par l'écran — le code d'inscription, la clé, le premier code, les dix codes de secours (la page ne part pas avant « Je les ai notés »), puis `/admin` et la déconnexion", async ({ browser }) => {
    const admin = await createVerifiedAccount("CLIENT");
    const codeDInscription = await promoteWithEnrollmentCode(admin.email);
    const { contexte, page } = await nouveauContexte(browser);
    try {
      await motDePasse(page, admin);
      await expect(page.getByRole("heading", { level: 1, name: M.enroll.codeTitle })).toBeVisible();
      // Un code d'inscription refusé : le message propre à cet écran ; l'écran de la clé n'apparaît pas.
      await page.getByLabel(M.enroll.codeLabel, { exact: true }).fill("XXXX-XXXX");
      await page.getByRole("button", { name: M.enroll.codeSubmit }).click();
      await expect(page.getByText(M.enroll.codeRefused)).toBeVisible();
      await expect(page.locator("[data-mfa-key]")).toHaveCount(0);

      await page.getByLabel(M.enroll.codeLabel, { exact: true }).fill(codeDInscription);
      await page.getByRole("button", { name: M.enroll.codeSubmit }).click();
      await expect(page.getByRole("heading", { level: 1, name: M.enroll.secretTitle })).toBeVisible();
      const cle = (await page.locator("[data-mfa-key]").textContent()) ?? "";
      expect(cle.replace(/\s+/g, "").length, "la clé est rendue, groupée par quatre").toBeGreaterThanOrEqual(16);
      rememberFactor(admin.email, cle);

      await page.getByLabel(M.enroll.firstCodeLabel, { exact: true }).fill(await nextTotpCode(admin.email));
      await page.getByRole("button", { name: M.enroll.confirmSubmit }).click();

      // R-8 : les dix codes sont à l'écran, la page de connexion n'est PAS partie, et la clé a disparu.
      await expect(page.getByRole("heading", { level: 1, name: M.codes.title })).toBeVisible();
      const codes = await page.locator(".mfa-codes-list li").allTextContents();
      expect(codes).toHaveLength(10);
      expect(new Set(codes).size, "dix codes DISTINCTS").toBe(10);
      await expect(page).toHaveURL(/\/auth\/connexion$/);
      await expect(page.locator("[data-mfa-key]")).toHaveCount(0);
      await expect(page.getByText(M.codes.nextCodeNote)).toBeVisible();
      rememberBackupCodes(admin.email, codes);

      await page.getByRole("button", { name: M.codes.acknowledge }).click();
      await dansLAdministration(page);
      // Les codes ne sont plus nulle part du document, ni de l'adresse, ni du stockage (MF-5).
      const restant = await page.evaluate(() => `${document.body.innerHTML}|${window.location.href}|${JSON.stringify({ ...window.localStorage })}|${JSON.stringify({ ...window.sessionStorage })}`);
      for (const code of codes) expect(restant.includes(code), "un code de secours est resté").toBe(false);

      // La déconnexion : retour au formulaire de connexion.
      await page.getByRole("button", { name: T.shell.logout }).click();
      await expect(page).toHaveURL(/\/auth\/connexion$/, { timeout: 15_000 });
    } finally {
      await contexte.close();
    }
  });

  test("E-2 : la connexion avec un code — le mot de passe, puis le code de l'application, puis `/admin`", async ({ browser }) => {
    const admin = await createEnrolledAdmin();
    const { contexte, page } = await nouveauContexte(browser);
    try {
      await motDePasse(page, admin);
      await expect(page.getByRole("heading", { level: 1, name: M.verify.title })).toBeVisible();
      // Le formulaire du mot de passe a disparu : l'étape le remplace (le mot de passe n'est plus tenu).
      await expect(page.getByLabel(LOGIN.password)).toHaveCount(0);
      await passerLEtapeDuCode(page, admin.email);
      await dansLAdministration(page);
    } finally {
      await contexte.close();
    }
  });

  test("E-3 : un code faux — le message de refus (il parle des 30 secondes), la page ne bouge pas, le champ est vidé ; puis un code juste sur le MÊME défi", async ({ browser }) => {
    const admin = await createEnrolledAdmin();
    const { contexte, page } = await nouveauContexte(browser);
    try {
      await motDePasse(page, admin);
      const champ = page.getByLabel(M.verify.codeLabel, { exact: true });
      await champ.fill("000000");
      await page.getByRole("button", { name: M.verify.submit }).click();
      await expect(page.getByText(M.verify.refused)).toBeVisible();
      await expect(page).toHaveURL(/\/auth\/connexion$/);
      await expect(champ).toHaveValue("");
      await passerLEtapeDuCode(page, admin.email);
      await dansLAdministration(page);
    } finally {
      await contexte.close();
    }
  });

  test("E-4 : un code de secours ouvre une session ; le MÊME code, une seconde fois, est refusé ; un autre code de secours passe", async ({ browser }) => {
    const admin = await createEnrolledAdmin();
    const premier = takeBackupCode(admin.email) as string;
    const second = takeBackupCode(admin.email) as string;
    expect(premier, "l'assistant a gardé dix codes de secours").toBeTruthy();
    const { contexte, page } = await nouveauContexte(browser);
    try {
      await motDePasse(page, admin);
      await page.getByLabel(M.verify.codeLabel, { exact: true }).fill(premier);
      await page.getByRole("button", { name: M.verify.submit }).click();
      await dansLAdministration(page);
      await page.getByRole("button", { name: T.shell.logout }).click();
      await expect(page).toHaveURL(/\/auth\/connexion$/, { timeout: 15_000 });

      // Le même code de secours, une seconde fois : refusé.
      await motDePasse(page, admin);
      await page.getByLabel(M.verify.codeLabel, { exact: true }).fill(premier);
      await page.getByRole("button", { name: M.verify.submit }).click();
      await expect(page.getByText(M.verify.refused)).toBeVisible();
      await expect(page).toHaveURL(/\/auth\/connexion$/);

      // Un AUTRE code de secours passe, sur le même défi.
      await page.getByLabel(M.verify.codeLabel, { exact: true }).fill(second);
      await page.getByRole("button", { name: M.verify.submit }).click();
      await dansLAdministration(page);
    } finally {
      await contexte.close();
    }
  });
});
