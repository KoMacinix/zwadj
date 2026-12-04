import { expect, test, type Locator, type Page } from "@playwright/test";
import fr from "../../packages/i18n/messages/fr.json";
import { PRO } from "../playwright.config";
import { accessTokenOf, apiCall, createPublishedVenue, loginContext, seedReferentials } from "../fixtures/harness";

/**
 * RANG 68 (D366) — « ACCEPTER » JUGE LA MÊME HEURE QUE L'ÉCRAN, DANS UN VRAI NAVIGATEUR, SUR LA BASE JETABLE `zwadj_e2e` (les gestes de Ko, consigne § 4).
 *
 * Une salle « UNE RÉSERVATION PAR JOUR » à la seule « Soirée » 20:00 → 02:00, qui finit après minuit. D = un jour proche.
 *  · E-1 : le lendemain fermé de 00:00 à 02:00 (« Ma salle », à des heures) : la soirée de D s'affiche « Bloqué », et « Accepter » sa demande est REFUSÉ (409 `BOOKING_BLOCKED_PERIOD`, la demande reste) ; le blocage levé depuis le Calendrier, « Accepter » réussit ;
 *  · E-2 : le matin de D fermé de 08:00 à 09:00 : la soirée de D s'affiche libre de tout blocage, et « Accepter » réussit.
 * ⚠ Avant le code : E-1 rougit sur la réponse d'« Accepter » (201 au lieu d'un refus), E-2 sur la sienne (409 au lieu d'une acceptation). Des assertions, jamais un plantage.
 * ⛔ LE REFUS SE LIT SUR LA RÉPONSE, PAS SUR UN MESSAGE (corrigé après les rouges, D366) : la relecture de la liste EFFACE aussitôt le message d'un refus d'« Accepter » (défaut au backlog depuis D362, LD-13, hors périmètre) ;
 * attendre ce message mesurait ce défaut, pas la règle du lot.
 * ⚠ Les libellés viennent des CATALOGUES ; aucune date n'est écrite à la main. Le blocage À DES HEURES se pose par la route de « Ma salle » (le Calendrier ne bloque que des journées).
 */
const V = fr.venue.ui;
const C = V.calendar;
const B = V.blocks;

test.beforeAll(() => {
  seedReferentials();
});

const jour = (decalage: number): string => new Date(Date.now() + decalage * 86_400_000).toISOString().slice(0, 10);
const lendemain = (date: string): string => new Date(Date.parse(`${date}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
const moisDe = (date: string): number => Number(date.slice(0, 4)) * 12 + Number(date.slice(5, 7));

async function salleUneParJour(): Promise<{ salle: Awaited<ReturnType<typeof createPublishedVenue>>; jeton: string; soiree: string }> {
  const salle = await createPublishedVenue(); // la seule « Soirée » 20:00 → 02:00
  const jeton = await accessTokenOf(salle.pro);
  const mode = await apiCall("PATCH", `/venues/${salle.id}`, jeton, { bookingMode: "SINGLE_SLOT" });
  expect(mode.status, mode.text).toBe(200);
  const lue = await apiCall("GET", `/pro/venues/${salle.id}`, jeton);
  expect(lue.status, lue.text).toBe(200);
  const corps = lue.json as { bookingMode: string; slotTemplates: Array<{ id: string; nameFr: string }> };
  expect(corps.bookingMode).toBe("SINGLE_SLOT");
  const soiree = corps.slotTemplates.find((s) => s.nameFr === "Soirée")?.id;
  expect(soiree, "la salle n'a pas de créneau « Soirée »").toBeTruthy();
  return { salle, jeton, soiree: soiree as string };
}

async function demandeSurLaSoiree(jeton: string, salleId: string, soiree: string, prenom: string, date: string): Promise<void> {
  const devis = await apiCall("POST", `/venues/${salleId}/quotes`, jeton, { eventDate: date, slotTemplateId: soiree, guests: 120 });
  expect(devis.status, devis.text).toBe(201);
  const demande = await apiCall("POST", `/quotes/${(devis.json as { id: string }).id}/convert`, jeton, { contactFirstName: prenom, contactLastName: "Demandeur", contactPhone: "+213550000011", paymentMethod: "CASH" });
  expect(demande.status, demande.text).toBeLessThan(300);
}

async function fermer(jeton: string, salleId: string, startsAt: string, endsAt: string): Promise<void> {
  const r = await apiCall("POST", `/venues/${salleId}/availability-blocks`, jeton, { startsAt, endsAt });
  expect(r.status, r.text).toBe(201);
}

const caseDe = (page: Page, date: string) => page.locator("td.cal-cell button.cal-day").filter({ has: page.locator(".cal-num", { hasText: new RegExp(`^${Number(date.slice(8, 10))}$`) }) });
/** La marque de la seule « Soirée » d'un jour. */
const marque = (page: Page, date: string): Locator => caseDe(page, date).locator(".cal-marks > .cal-chip");
const bouton = (page: Page, nom: string) => page.getByRole("button", { name: nom, exact: true });

async function ouvrirLeCalendrier(page: Page, date: string): Promise<void> {
  await page.goto(`${PRO}/calendrier`);
  await expect(page.locator("table.cal-grid")).toBeVisible({ timeout: 30_000 });
  for (let i = moisDe(jour(0)); i < moisDe(date); i += 1) {
    await bouton(page, C.next).click();
    await expect(page.locator("table.cal-grid")).toBeVisible();
  }
  await expect(caseDe(page, date)).toBeEnabled({ timeout: 30_000 });
}

const ligneDe = (page: Page, prenom: string) => page.getByRole("listitem").filter({ hasText: `${prenom} Demandeur` });

/** Clique « Accepter » dans « Demandes » et rend la RÉPONSE du serveur (statut, code métier). */
async function cliquerAccepter(page: Page, prenom: string): Promise<{ status: number; code: string | undefined }> {
  await page.goto(`${PRO}/demandes`);
  const bouton = ligneDe(page, prenom).getByRole("button", { name: V.requests.accept, exact: true });
  await expect(bouton).toBeVisible({ timeout: 30_000 });
  const reponse = page.waitForResponse((r) => r.request().method() === "POST" && /\/pro\/bookings\/[^/]+\/accept$/.test(new URL(r.url()).pathname));
  await bouton.click();
  const r = await reponse;
  const corps = (await r.json()) as { message?: { code?: string } };
  return { status: r.status(), code: corps.message?.code };
}
const ADMISE = { status: 201, code: undefined };
const acceptee = async (page: Page, prenom: string) => expect(ligneDe(page, prenom).getByRole("button", { name: V.requests.accept, exact: true })).toHaveCount(0, { timeout: 30_000 });

test("⛔ E-1 — le lendemain fermé de 00:00 à 02:00 : la soirée s'affiche « Bloqué » et « Accepter » la refuse ; levé depuis le Calendrier, « Accepter » réussit", async ({ browser }) => {
  const { salle, jeton, soiree } = await salleUneParJour();
  const D = jour(9);
  const contexte = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  try {
    await loginContext(contexte, salle.pro);
    await demandeSurLaSoiree(jeton, salle.id, soiree, "Nocturne", D);
    await fermer(jeton, salle.id, `${lendemain(D)}T00:00`, `${lendemain(D)}T02:00`);
    const page = await contexte.newPage();
    await ouvrirLeCalendrier(page, D);
    await expect(marque(page, D)).toHaveClass(/is-blocked/);
    // ⛔ « Accepter » refuse, et la demande reste en attente
    expect(await cliquerAccepter(page, "Nocturne")).toEqual({ status: 409, code: "BOOKING_BLOCKED_PERIOD" });
    await page.reload();
    await expect(ligneDe(page, "Nocturne").getByRole("button", { name: V.requests.accept, exact: true })).toHaveCount(1, { timeout: 30_000 });
    // levé depuis le Calendrier (la période est listée sous la date dont la soirée la touche)
    await ouvrirLeCalendrier(page, D);
    await caseDe(page, D).click();
    await bouton(page, C.unblockDay).click();
    await page.getByRole("dialog", { name: B.confirmTitle }).getByRole("button", { name: B.lift, exact: true }).click();
    await expect(marque(page, D)).toHaveClass(/is-requested/, { timeout: 30_000 });
    expect(await cliquerAccepter(page, "Nocturne")).toEqual(ADMISE);
    await acceptee(page, "Nocturne");
    await ouvrirLeCalendrier(page, D);
    await expect(marque(page, D)).toHaveClass(/is-booked/, { timeout: 30_000 });
  } finally {
    await contexte.close();
  }
});

test("⛔ E-2 — le matin du jour fermé de 08:00 à 09:00 : la soirée n'est pas « Bloqué » et « Accepter » réussit", async ({ browser }) => {
  const { salle, jeton, soiree } = await salleUneParJour();
  const D = jour(9);
  const contexte = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  try {
    await loginContext(contexte, salle.pro);
    await demandeSurLaSoiree(jeton, salle.id, soiree, "Matinal", D);
    await fermer(jeton, salle.id, `${D}T08:00`, `${D}T09:00`);
    const page = await contexte.newPage();
    await ouvrirLeCalendrier(page, D);
    await expect(marque(page, D)).toHaveClass(/is-requested/);
    expect(await cliquerAccepter(page, "Matinal")).toEqual(ADMISE);
    await acceptee(page, "Matinal");
    await ouvrirLeCalendrier(page, D);
    await expect(marque(page, D)).toHaveClass(/is-booked/, { timeout: 30_000 });
  } finally {
    await contexte.close();
  }
});
