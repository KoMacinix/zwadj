import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { Client } from "pg";
import fr from "../../packages/i18n/messages/fr.json";
import { ADMIN_TEXTS } from "../../apps/pro/src/admin/admin-texts";
import { CLIENT, DATABASE_URL, PRO } from "../playwright.config";
import { accessTokenOf, apiCall, createEnrolledAdmin, createVerifiedAccount, seedReferentials, type Account } from "../fixtures/harness";
import { passerLEtapeDuCode } from "../fixtures/mfa-admin";

/**
 * RANG 72 (D370), e3-c (D-9) — UN ADMIN RÉTROGRADÉ OU SUSPENDU EN BASE, PENDANT QU'IL EST SUR `/admin`, EST REFUSÉ AU GESTE SUIVANT : LE CHEMIN RÉEL, DANS UN VRAI NAVIGATEUR.
 *
 * Le navigateur de l'ADMIN garde sa session et son jeton d'accès (valable quinze minutes) : seule la ligne `users` change, par la base e2e jetable (aucun chemin du produit ne
 * rétrograde un administrateur — c'est le geste de Ko sur sa base, écrit dans `docs/preuves/D370/scenarios-ko.md`). Avant ce lot, le geste suivant RÉUSSISSAIT ; après, il lit le
 * refus des droits (`ADMIN_TEXTS.errors.rights`), sans planter et sans jamais afficher « fait ».
 *  · E-1 : une LECTURE — l'admin passe de la file aux suppressions de compte après sa rétrogradation : l'écran dit le refus des droits, aucune donnée ;
 *  · E-2 : une ÉCRITURE — l'admin ouvre le détail d'une salle, est SUSPENDU en base, puis clique « Publier » : le refus des droits s'affiche, la salle N'EST PAS publiée (le site client la 404) ;
 *  · E-3 : le CONTRÔLE de ces deux gestes — le même parcours sans rétrogradation réussit (la salle se publie) : le refus ne vient donc que de la ligne changée, pas d'un parcours cassé.
 * ⚠ Les libellés viennent des TEXTES de l'application (`ADMIN_TEXTS`, l'autorité), jamais recopiés. Les noms sont FICTIFS. Rien n'écrit sur la base de développement de Ko (`zwadj_e2e`).
 */
const T = ADMIN_TEXTS;
const LOGIN = fr.auth.ui.login;

test.beforeAll(() => {
  seedReferentials();
});

async function changerLeCompte(email: string, colonne: "role" | "status", valeur: string): Promise<void> {
  const db = new Client({ connectionString: DATABASE_URL });
  await db.connect();
  try {
    // La colonne vient d'une liste FERMÉE de deux littéraux (jamais d'une saisie) ; la valeur est paramétrée.
    const sql = colonne === "role" ? `UPDATE users SET role = $2::"UserRole" WHERE email = $1` : `UPDATE users SET status = $2::"UserStatus" WHERE email = $1`;
    const r = await db.query(sql, [email, valeur]);
    expect(r.rowCount, "la ligne du compte n'a pas été trouvée : la mutation ne mesurerait rien").toBe(1);
  } finally {
    await db.end();
  }
}

async function compteAdmin(): Promise<Account> {
  // Rang 78 (D376, R-3) : l'API de l'e2e tourne drapeau LEVÉ — l'administrateur est inscrit à la MFA par l'assistant partagé (compte neuf par appel).
  return createEnrolledAdmin();
}

async function brouillon(pro: Account, nom: string): Promise<{ id: string; slug: string; nameFr: string }> {
  const db = new Client({ connectionString: DATABASE_URL });
  await db.connect();
  let cityId: string;
  try {
    const { rows } = await db.query<{ id: string }>(`SELECT id FROM cities ORDER BY name_fr LIMIT 1`);
    if (rows[0] === undefined) throw new Error("Aucune commune : seedReferentials() n'a pas été appelé.");
    cityId = rows[0].id;
  } finally {
    await db.end();
  }
  const token = await accessTokenOf(pro);
  const nameFr = `${nom} ${randomUUID().slice(0, 8)}`;
  const venue = await apiCall("POST", "/venues", token, { cityId, nameFr, nameAr: "قاعة", capacityMax: 400, basePriceCents: 18_000_000, bookingMode: "MULTI_SLOT" });
  expect(venue.status, venue.text).toBe(201);
  const { id, slug } = venue.json as { id: string; slug: string };
  const slot = await apiCall("POST", `/venues/${id}/slot-templates`, token, { nameFr: "Soirée", nameAr: "سهرة", startMinutes: 1200, endMinutes: 1560, basePriceCents: 18_000_000 });
  expect(slot.status, slot.text).toBe(201);
  return { id, slug, nameFr };
}

/** LE CHEMIN RÉEL : l'ADMIN se connecte par l'écran de connexion du Pro et arrive sous `/admin`. */
async function connecterAdminParEcran(page: Page, admin: Account): Promise<void> {
  await page.goto(`${PRO}/auth/connexion`);
  await page.getByLabel(LOGIN.email).fill(admin.email);
  await page.getByLabel(LOGIN.password).fill(admin.password);
  await page.getByRole("button", { name: LOGIN.submit }).click();
  // Rang 78 (D376, R-3) : drapeau levé, l'étape du code suit le mot de passe — l'URL attendue ensuite est inchangée.
  await passerLEtapeDuCode(page, admin.email);
  await expect(page).toHaveURL(/\/admin$/, { timeout: 15_000 });
  await expect(page.getByRole("heading", { level: 1, name: T.queue.title })).toBeVisible();
}

/** Le détail d'une salle, ouvert PAR L'ADRESSE (la file est paginée et partagée avec les autres specs : on ne cherche pas la salle dans ses pages). */
async function ouvrirLeDetail(page: Page, salle: { id: string; nameFr: string }): Promise<void> {
  await page.goto(`${PRO}/admin/salles/${salle.id}`);
  await expect(page.getByRole("heading", { level: 1, name: salle.nameFr })).toBeVisible({ timeout: 15_000 });
}

test.describe("e3-c — un admin rétrogradé ou suspendu est refusé au geste suivant, dans un vrai navigateur", () => {
  test("E-1 (lecture) : rétrogradé pendant qu'il est sur la file, le geste suivant — ouvrir les suppressions de compte — lit le refus des droits, aucune donnée", async ({ browser }) => {
    const admin = await compteAdmin();
    const contexte = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await contexte.newPage();
    try {
      await connecterAdminParEcran(page, admin);
      // CONTRÔLE : avant la rétrogradation, le même geste réussit (l'écran des suppressions se charge).
      await page.getByRole("link", { name: T.shell.deletions }).click();
      await expect(page).toHaveURL(/\/admin\/suppressions$/);
      await expect(page.getByRole("heading", { level: 1, name: T.deletions.title })).toBeVisible();
      await expect(page.getByText(T.errors.rights)).toHaveCount(0);
      await page.getByRole("link", { name: T.shell.venues }).click();
      await expect(page.getByRole("heading", { level: 1, name: T.queue.title })).toBeVisible();

      // LA LIGNE CHANGE ; le navigateur garde sa session et son jeton.
      await changerLeCompte(admin.email, "role", "CLIENT");

      // LE GESTE SUIVANT : refusé.
      await page.getByRole("link", { name: T.shell.deletions }).click();
      await expect(page.getByText(T.errors.rights)).toBeVisible({ timeout: 15_000 });
      await expect(page.getByRole("heading", { level: 1, name: T.deletions.title })).toBeVisible();
      await expect(page.getByRole("button", { name: T.deletions.approve })).toHaveCount(0);
    } finally {
      await contexte.close();
    }
  });

  test("E-2 (écriture) : suspendu pendant qu'il lit le détail d'une salle, « Publier » lit le refus des droits ; la salle n'est PAS publiée", async ({ browser }) => {
    const pro = await createVerifiedAccount("PRO");
    const salle = await brouillon(pro, "Salle des Tamaris");
    const admin = await compteAdmin();
    const contexte = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await contexte.newPage();
    try {
      await connecterAdminParEcran(page, admin);
      await ouvrirLeDetail(page, salle);
      await expect(page.getByRole("button", { name: T.review.publish })).toBeVisible();

      await changerLeCompte(admin.email, "status", "SUSPENDED");

      await page.getByRole("button", { name: T.review.publish }).click();
      await expect(page.getByText(T.errors.rights)).toBeVisible({ timeout: 15_000 });
      await expect(page.getByText(T.review.published)).toHaveCount(0);

      // La salle n'est pas publiée : le site client ne la connaît pas.
      const client = await page.request.get(`${CLIENT}/fr/salles/${salle.slug}`);
      expect(client.status()).toBe(404);
    } finally {
      await contexte.close();
    }
  });

  test("E-3 (contrôle) : le MÊME parcours sans rétrogradation publie — le refus de E-2 ne vient que de la ligne changée", async ({ browser }) => {
    const pro = await createVerifiedAccount("PRO");
    const salle = await brouillon(pro, "Salle des Lauriers");
    const admin = await compteAdmin();
    const contexte = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await contexte.newPage();
    try {
      await connecterAdminParEcran(page, admin);
      await ouvrirLeDetail(page, salle);
      await page.getByRole("button", { name: T.review.publish }).click();
      await expect(page.getByText(T.review.published)).toBeVisible({ timeout: 15_000 });
      await expect(page.getByText(T.errors.rights)).toHaveCount(0);
      const client = await page.request.get(`${CLIENT}/fr/salles/${salle.slug}`);
      expect(client.status()).toBe(200);
    } finally {
      await contexte.close();
    }
  });
});
