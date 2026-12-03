import { expect, test, type Locator, type Page } from "@playwright/test";
import fr from "../../packages/i18n/messages/fr.json";
import { CLIENT, PRO } from "../playwright.config";
import { accessTokenOf, apiCall, createPublishedVenue, loginContext, seedReferentials } from "../fixtures/harness";

/**
 * RANG 67 (D365) — LA RÈGLE DU JOUR, DANS UN VRAI NAVIGATEUR, SUR LA BASE JETABLE `zwadj_e2e` (R-6 de la consigne).
 *
 * Une salle « plusieurs réservations par jour » à deux créneaux : « Matin » 10:00 → 15:00 et « Soirée » 20:00 → 02:00 (celle du montage commun). D = un jour proche, D+1 le lendemain (même mois : une seule grille à lire).
 *  · E-1 : la soirée de D acceptée par « Demandes », « Bloquer cette date » le D+1 depuis le Calendrier RÉUSSIT ; le D+1 est « Bloqué » ; la soirée de D reste « Réservé » et son matin « Disponible » ; le panneau du jour D ne liste PAS le blocage de
 *    D+1 ; la fiche du SITE CLIENT dit la même chose (D choisissable, « Soirée » « Réservé » ; D+1 sans prix, non choisissable) ;
 *  · E-2 : une soirée de D encore EN ATTENTE, D+1 bloqué : la soirée de D reste « Demande en cours », et « Accepter » réussit.
 * ⚠ Avant le code : E-1 rougit sur « Débloquer » (la pose est refusée : la soirée acceptée finit après minuit), E-2 sur la marque de la soirée (« Bloqué »). Deux assertions web-first expirées (D323), jamais un plantage.
 * ⚠ Les libellés viennent des CATALOGUES ; aucune date n'est écrite à la main.
 */
const V = fr.venue.ui;
const C = V.calendar;
const B = V.blocks;
const SITE = fr.venueDetail.calendar;

test.beforeAll(() => {
  seedReferentials();
});

const jour = (decalage: number): string => new Date(Date.now() + decalage * 86_400_000).toISOString().slice(0, 10);
const lendemain = (date: string): string => new Date(Date.parse(`${date}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
const moisDe = (date: string): number => Number(date.slice(0, 4)) * 12 + Number(date.slice(5, 7));
/** Le premier jour, à partir de J+9, dont le lendemain est dans le MÊME mois. */
function deuxJoursDuMemeMois(): [string, string] {
  let d = 9;
  while (moisDe(jour(d)) !== moisDe(jour(d + 1))) d += 1;
  return [jour(d), lendemain(jour(d))];
}

type Salle = Awaited<ReturnType<typeof createPublishedVenue>>;

async function salleADeuxCreneaux(): Promise<{ salle: Salle; jeton: string; soiree: string }> {
  const salle = await createPublishedVenue();
  const jeton = await accessTokenOf(salle.pro);
  const matin = await apiCall("POST", `/venues/${salle.id}/slot-templates`, jeton, { nameFr: "Matin", nameAr: "صباح", startMinutes: 600, endMinutes: 900, basePriceCents: 9_000_000 });
  expect(matin.status, matin.text).toBe(201);
  const lue = await apiCall("GET", `/pro/venues/${salle.id}`, jeton);
  expect(lue.status, lue.text).toBe(200);
  const soiree = (lue.json as { slotTemplates: Array<{ id: string; nameFr: string }> }).slotTemplates.find((s) => s.nameFr === "Soirée")?.id;
  expect(soiree, "la salle n'a pas de créneau « Soirée »").toBeTruthy();
  return { salle, jeton, soiree: soiree as string };
}

async function demandeSurLaSoiree(jeton: string, salleId: string, soiree: string, prenom: string, date: string): Promise<void> {
  const devis = await apiCall("POST", `/venues/${salleId}/quotes`, jeton, { eventDate: date, slotTemplateId: soiree, guests: 120 });
  expect(devis.status, devis.text).toBe(201);
  const demande = await apiCall("POST", `/quotes/${(devis.json as { id: string }).id}/convert`, jeton, { contactFirstName: prenom, contactLastName: "Demandeur", contactPhone: "+213550000011", paymentMethod: "CASH" });
  expect(demande.status, demande.text).toBeLessThan(300);
}

const caseDe = (page: Page, date: string) => page.locator("td.cal-cell button.cal-day").filter({ has: page.locator(".cal-num", { hasText: new RegExp(`^${Number(date.slice(8, 10))}$`) }) });
/** Les marques d'un jour, dans l'ordre des créneaux : [matin, soirée]. */
const marques = (page: Page, date: string): Locator => caseDe(page, date).locator(".cal-marks > .cal-chip");
const bouton = (page: Page, nom: string) => page.getByRole("button", { name: nom, exact: true });
const panneau = (page: Page) => page.getByRole("region", { name: B.section, exact: true });

async function ouvrirLeCalendrier(page: Page, date: string): Promise<void> {
  await page.goto(`${PRO}/calendrier`);
  await expect(page.locator("table.cal-grid")).toBeVisible({ timeout: 30_000 });
  for (let i = moisDe(jour(0)); i < moisDe(date); i += 1) {
    await bouton(page, C.next).click();
    await expect(page.locator("table.cal-grid")).toBeVisible();
  }
  await expect(caseDe(page, date)).toBeEnabled({ timeout: 30_000 });
}

async function choisir(page: Page, date: string): Promise<void> {
  await caseDe(page, date).click();
  await expect(page.getByRole("heading", { name: C.dayDetail.replace("{date}", date) })).toBeVisible();
}

async function accepter(page: Page, prenom: string): Promise<void> {
  await page.goto(`${PRO}/demandes`);
  const ligne = page.getByRole("listitem").filter({ hasText: `${prenom} Demandeur` });
  await ligne.getByRole("button", { name: V.requests.accept, exact: true }).click();
  await expect(ligne.getByRole("button", { name: V.requests.accept, exact: true })).toHaveCount(0, { timeout: 30_000 });
}

test("⛔ E-1 — la soirée du 12 acceptée, le 13 se bloque depuis le Calendrier ; la soirée du 12 reste réservée, le 13 est bloqué, dans le Pro ET sur le site client", async ({ browser }) => {
  const { salle, jeton, soiree } = await salleADeuxCreneaux();
  const [D, D1] = deuxJoursDuMemeMois();
  const contexte = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const visiteur = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  try {
    await loginContext(contexte, salle.pro);
    await demandeSurLaSoiree(jeton, salle.id, soiree, "Douzieme", D);
    const page = await contexte.newPage();
    await accepter(page, "Douzieme");

    await ouvrirLeCalendrier(page, D1);
    await choisir(page, D1);
    await expect(bouton(page, C.blockDay)).toBeVisible({ timeout: 30_000 });
    await bouton(page, C.blockDay).click();
    // ⛔ la pose RÉUSSIT : « Débloquer » remplace « Bloquer cette date »
    await expect(bouton(page, C.unblockDay)).toBeVisible({ timeout: 30_000 });
    await expect(caseDe(page, D1)).toHaveClass(/is-blocked/);
    await expect(marques(page, D)).toHaveCount(2);
    await expect(marques(page, D).nth(0)).toHaveClass(/is-available/);
    await expect(marques(page, D).nth(1)).toHaveClass(/is-booked/);
    await expect(caseDe(page, D)).not.toHaveClass(/is-blocked/);
    // le panneau du jour D ne liste pas le blocage de D+1
    await choisir(page, D);
    await expect(panneau(page).getByText(C.noBlock, { exact: true })).toBeVisible({ timeout: 30_000 });
    await expect(bouton(page, C.unblockDay)).toHaveCount(0);

    // ── le SITE CLIENT : la même chose, par le même moteur
    const fiche = await visiteur.newPage();
    await fiche.goto(`${CLIENT}/fr/salles/${salle.slug}`);
    const dispo = fiche.getByRole("region", { name: SITE.title, exact: true });
    await expect(dispo).toBeVisible({ timeout: 30_000 });
    for (let i = moisDe(jour(0)); i < moisDe(D); i += 1) await dispo.getByRole("button", { name: SITE.next, exact: true }).click();
    const jourDuSite = (date: string) => dispo.locator("td.cal-cell button.cal-day").filter({ has: fiche.locator(".cal-num", { hasText: new RegExp(`^${Number(date.slice(8, 10))}$`) }) });
    await expect(jourDuSite(D)).toBeEnabled({ timeout: 30_000 });
    await expect(jourDuSite(D1)).toBeDisabled();
    await expect(jourDuSite(D1).locator(".cal-price")).toHaveCount(0);
    await jourDuSite(D).click();
    const lignes = dispo.locator(".cal-slots li");
    await expect(lignes).toHaveCount(2);
    await expect(lignes.filter({ hasText: "Soirée" })).toHaveClass(/is-booked/);
    await expect(lignes.filter({ hasText: "Soirée" })).toContainText(SITE.status.BOOKED);
    await expect(lignes.filter({ hasText: "Matin" })).toHaveClass(/is-available/);
    const api = await apiCall("GET", `/venues/${salle.slug}/availability?from=${D}&to=${D1}`);
    expect(api.status, api.text).toBe(200);
    const corps = api.json as { days: Array<{ date: string; slots: Array<{ status: string }> }> };
    expect(corps.days.find((j) => j.date === D1)?.slots.map((s) => s.status)).toEqual(["BLOCKED", "BLOCKED"]);
  } finally {
    await contexte.close();
    await visiteur.close();
  }
});

test("⛔ E-2 — le 13 bloqué depuis le Calendrier, une soirée du 12 encore en attente reste « Demande en cours » et s'accepte", async ({ browser }) => {
  const { salle, jeton, soiree } = await salleADeuxCreneaux();
  const [D, D1] = deuxJoursDuMemeMois();
  const contexte = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  try {
    await loginContext(contexte, salle.pro);
    await demandeSurLaSoiree(jeton, salle.id, soiree, "Attente", D);
    const page = await contexte.newPage();
    await ouvrirLeCalendrier(page, D1);
    await choisir(page, D1);
    await bouton(page, C.blockDay).click();
    await expect(bouton(page, C.unblockDay)).toBeVisible({ timeout: 30_000 });
    await expect(caseDe(page, D1)).toHaveClass(/is-blocked/);
    // ⛔ la soirée de D n'est pas fermée par la journée de D+1
    await expect(marques(page, D).nth(1)).toHaveClass(/is-requested/);
    await accepter(page, "Attente");
    await expect(page.getByText(fr.booking.errors.blockedPeriod, { exact: true })).toHaveCount(0);
    await ouvrirLeCalendrier(page, D);
    await expect(marques(page, D).nth(1)).toHaveClass(/is-booked/, { timeout: 30_000 });
    await expect(caseDe(page, D1)).toHaveClass(/is-blocked/);
  } finally {
    await contexte.close();
  }
});
