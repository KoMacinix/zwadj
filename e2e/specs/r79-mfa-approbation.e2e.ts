import { expect, test, type Page } from "@playwright/test";
import fr from "../../packages/i18n/messages/fr.json";
import { ADMIN_TEXTS } from "../../apps/pro/src/admin/admin-texts";
import { PRO } from "../playwright.config";
import { apiCall, createEnrolledAdmin, createVerifiedAccount, accessTokenOf, type Account } from "../fixtures/harness";
import { passerLEtapeDuCode, takeBackupCode } from "../fixtures/mfa-admin";

/**
 * RANG 79 (D377), LOT MFA-5 — LE CODE DE LA MFA AVANT L'APPROBATION IRRÉVERSIBLE D'UNE SUPPRESSION DE COMPTE : LE CHEMIN RÉEL, DANS UN VRAI NAVIGATEUR (modes Z5-1 à Z5-3).
 *
 * L'API de l'e2e tourne drapeau LEVÉ (D376) : l'administrateur se connecte par l'écran du code, puis, sur la page des suppressions, la boîte d'approbation demande un SECOND code. Ici, sur le serveur réel :
 *  · Z5-1 — SANS code : l'approbation est refusée, la boîte reste OUVERTE avec son champ, la demande reste en attente, le compte se connecte encore ;
 *  · Z5-3 — un code FAUX : « code refusé » (les 30 secondes), le champ est vidé, rien n'a changé ;
 *  · Z5-2 — un BON code : « approuvée » à la réponse, la demande quitte la file, le compte ne se connecte plus.
 * ⚠ Un pas TOTP ne sert qu'UNE fois (S-467) : la connexion a employé le pas suivant, le code de l'approbation est un code de SECOURS (gardé en mémoire par l'assistant, jamais dans un fichier ni une sortie).
 * ⚠ Les libellés viennent de l'AUTORITÉ (`ADMIN_TEXTS`, le catalogue de la connexion), jamais recopiés. Les comptes sont FICTIFS. Rien n'écrit sur la base de développement de Ko : pile e2e (`zwadj_e2e`).
 */
const T = ADMIN_TEXTS;
const LOGIN = fr.auth.ui.login;

async function connecterAdminParEcran(page: Page, admin: Account): Promise<void> {
  await page.goto(`${PRO}/auth/connexion`);
  await page.getByLabel(LOGIN.email).fill(admin.email);
  await page.getByLabel(LOGIN.password).fill(admin.password);
  await page.getByRole("button", { name: LOGIN.submit }).click();
  await passerLEtapeDuCode(page, admin.email);
  await expect(page).toHaveURL(/\/admin$/, { timeout: 15_000 });
}

async function demande(compte: Account): Promise<void> {
  const res = await apiCall("POST", "/me/deletion-request", await accessTokenOf(compte), {});
  expect(res.status, res.text).toBe(201);
}

const seConnecte = async (compte: Account) => (await apiCall("POST", "/auth/login", undefined, { email: compte.email, password: compte.password })).status;

test.describe("MFA-5 — le code avant l'approbation d'une suppression de compte", () => {
  test("Z5-1, Z5-3, Z5-2 : sans code (refusé), un code faux (refusé, les 30 s), puis un bon code (approuvée) — la boîte reste ouverte jusqu'à la réponse", async ({ browser }) => {
    const cible = await createVerifiedAccount("CLIENT");
    await demande(cible);
    const admin = await createEnrolledAdmin();
    const contexte = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await contexte.newPage();
    try {
      await connecterAdminParEcran(page, admin);
      await page.getByRole("link", { name: T.shell.deletions }).click();
      await expect(page.getByRole("heading", { level: 1, name: T.deletions.title })).toBeVisible();
      const carte = page.getByRole("listitem").filter({ hasText: cible.email });
      await carte.getByRole("button", { name: T.deletions.approve }).click();

      const boite = page.getByRole("dialog");
      const champ = boite.getByLabel(T.deletions.approveDialog.code.label);
      // Z5-1 — SANS code : le premier envoi part sans code ; le serveur le refuse ; le champ paraît, la boîte reste ouverte.
      await expect(champ).toHaveCount(0);
      await boite.getByRole("button", { name: T.deletions.approveDialog.confirm }).click();
      await expect(champ).toBeVisible();
      await expect(boite).toBeVisible();
      await expect(page.getByText(T.deletions.approved(cible.email))).toHaveCount(0);
      await expect(page.getByRole("listitem").filter({ hasText: cible.email })).toHaveCount(1);
      expect(await seConnecte(cible)).toBe(200);

      // Z5-3 — un code FAUX (un code de secours inconnu : jamais valide) : « code refusé », les 30 secondes, le champ est vidé.
      await champ.fill("ZZZZZ-ZZZZZ");
      await boite.getByRole("button", { name: T.deletions.approveDialog.confirm }).click();
      await expect(boite.getByRole("alert")).toHaveText(T.mfa.verify.refused);
      await expect(champ).toHaveValue("");
      await expect(boite).toBeVisible();
      expect(await seConnecte(cible)).toBe(200);

      // Z5-2 — un BON code : « approuvée » à la réponse, la demande quitte la file, le compte ne se connecte plus.
      const code = takeBackupCode(admin.email);
      expect(code, "l'assistant n'a plus de code de secours").toBeDefined();
      await champ.fill(code as string);
      await boite.getByRole("button", { name: T.deletions.approveDialog.confirm }).click();
      await expect(page.getByText(T.deletions.approved(cible.email))).toBeVisible();
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await expect(page.getByRole("listitem").filter({ hasText: cible.email })).toHaveCount(0);
      expect(await seConnecte(cible)).toBe(401);
    } finally {
      await contexte.close();
    }
  });

  test("Z5-1 (API) : une session ouverte et AUCUN code — 401 `MFA_INVALID`, rien n'est décidé ; avec un code de secours — 200, le compte est anonymisé", async () => {
    const cible = await createVerifiedAccount("CLIENT");
    await demande(cible);
    const admin = await createEnrolledAdmin();
    const jeton = await accessTokenOf(admin);
    const liste = await apiCall("GET", "/admin/deletion-requests", jeton);
    expect(liste.status, liste.text).toBe(200);
    const demandeId = (liste.json as Array<{ id: string; userEmail: string }>).find((d) => d.userEmail === cible.email)?.id;
    expect(demandeId, "la demande du compte cible est dans la file").toBeDefined();

    const sansCode = await apiCall("POST", `/admin/deletion-requests/${demandeId}/approve`, jeton, {});
    expect(sansCode.status, sansCode.text).toBe(401);
    expect((sansCode.json as { message?: { code?: string } }).message?.code).toBe("MFA_INVALID");
    expect(await seConnecte(cible)).toBe(200);

    const avecCode = await apiCall("POST", `/admin/deletion-requests/${demandeId}/approve`, jeton, { mfaCode: takeBackupCode(admin.email) });
    expect(avecCode.status, avecCode.text).toBe(200);
    expect(await seConnecte(cible)).toBe(401);
  });
});
