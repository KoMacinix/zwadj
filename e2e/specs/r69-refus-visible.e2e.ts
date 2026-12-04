import { expect, test, type Page } from "@playwright/test";
import ar from "../../packages/i18n/messages/ar.json";
import fr from "../../packages/i18n/messages/fr.json";
import { PRO } from "../playwright.config";
import { accessTokenOf, apiCall, createPublishedVenue, loginContext, seedReferentials } from "../fixtures/harness";

/**
 * RANG 69 (D367, LD-13) — UN « ACCEPTER » REFUSÉ GARDE SON MESSAGE À L'ÉCRAN, DANS UN VRAI NAVIGATEUR, SUR LA BASE JETABLE `zwadj_e2e` (le geste 7 de D366, consigne du rang 69, R-4).
 *
 * Une salle « UNE RÉSERVATION PAR JOUR » à la seule « Soirée » 20:00 → 02:00. D = un jour proche ; le LENDEMAIN de D est fermé de 00:00 à 02:00 : « Accepter » la demande de D est refusé (409 `BOOKING_BLOCKED_PERIOD`).
 *  · E-1 : le message est visible PRÈS de la demande APRÈS que la relecture de la liste est appliquée, et il se lit en arabe quand on change de langue ;
 *  · E-2 : le geste suivant sur la demande (« Refuser ») réussit : le message part.
 *
 * ⛔ AUCUNE ASSERTION SUR LE MESSAGE AVANT QUE LA RELECTURE SOIT À L'ÉCRAN (LA-15) : le défaut d'avant affichait le message une fraction de seconde, qu'une assertion web-first aurait pu saisir. La relecture qui suit
 * le refus est RETENUE, une seconde demande (« Temoin ») est créée par l'API, puis la relecture part : quand « Temoin » est à l'écran, la relecture est appliquée. Aucune donnée fabriquée, aucune attente à durée fixe.
 * ⚠ Les libellés viennent des CATALOGUES ; aucune date n'est écrite à la main.
 */
const V = fr.venue.ui.requests;

test.beforeAll(() => {
  seedReferentials();
});

const jour = (decalage: number): string => new Date(Date.now() + decalage * 86_400_000).toISOString().slice(0, 10);
const lendemain = (date: string): string => new Date(Date.parse(`${date}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);

async function demandeSurLaSoiree(jeton: string, salleId: string, soiree: string, prenom: string, date: string): Promise<void> {
  const devis = await apiCall("POST", `/venues/${salleId}/quotes`, jeton, { eventDate: date, slotTemplateId: soiree, guests: 120 });
  expect(devis.status, devis.text).toBe(201);
  const demande = await apiCall("POST", `/quotes/${(devis.json as { id: string }).id}/convert`, jeton, { contactFirstName: prenom, contactLastName: "Demandeur", contactPhone: "+213550000011", paymentMethod: "CASH" });
  expect(demande.status, demande.text).toBeLessThan(300);
}

/** La salle « une réservation par jour », la demande « Nocturne » de la soirée de D, le lendemain fermé de 00:00 à 02:00. */
async function montage() {
  const salle = await createPublishedVenue(); // la seule « Soirée » 20:00 → 02:00
  const jeton = await accessTokenOf(salle.pro);
  const mode = await apiCall("PATCH", `/venues/${salle.id}`, jeton, { bookingMode: "SINGLE_SLOT" });
  expect(mode.status, mode.text).toBe(200);
  const lue = await apiCall("GET", `/pro/venues/${salle.id}`, jeton);
  expect(lue.status, lue.text).toBe(200);
  const soiree = (lue.json as { slotTemplates: Array<{ id: string; nameFr: string }> }).slotTemplates.find((s) => s.nameFr === "Soirée")?.id;
  expect(soiree, "la salle n'a pas de créneau « Soirée »").toBeTruthy();
  const D = jour(9);
  await demandeSurLaSoiree(jeton, salle.id, soiree as string, "Nocturne", D);
  const blocage = await apiCall("POST", `/venues/${salle.id}/availability-blocks`, jeton, { startsAt: `${lendemain(D)}T00:00`, endsAt: `${lendemain(D)}T02:00` });
  expect(blocage.status, blocage.text).toBe(201);
  return { salle, jeton, soiree: soiree as string };
}

const ligneDe = (page: Page, prenom: string) => page.getByRole("listitem").filter({ hasText: `${prenom} Demandeur` });
const boutonDe = (page: Page, prenom: string, nom: string) => ligneDe(page, prenom).getByRole("button", { name: nom, exact: true });

/** Ouvre « Demandes », clique « Accepter » sur « Nocturne », et rend la main quand la RELECTURE qui suit le refus est appliquée à l'écran (le témoin, créé pendant qu'elle est retenue, est visible). */
async function accepterEtAttendreLaRelecture(page: Page, m: Awaited<ReturnType<typeof montage>>): Promise<void> {
  await page.goto(`${PRO}/demandes`);
  await expect(boutonDe(page, "Nocturne", V.accept)).toBeVisible({ timeout: 30_000 });
  let temoin = false;
  await page.route(`**/pro/venues/${m.salle.id}/bookings`, async (route) => {
    if (route.request().method() === "GET" && !temoin) {
      temoin = true;
      await demandeSurLaSoiree(m.jeton, m.salle.id, m.soiree, "Temoin", jour(14));
    }
    await route.continue();
  });
  const reponse = page.waitForResponse((r) => r.request().method() === "POST" && /\/pro\/bookings\/[^/]+\/accept$/.test(new URL(r.url()).pathname));
  await boutonDe(page, "Nocturne", V.accept).click();
  const r = await reponse;
  expect({ status: r.status(), code: ((await r.json()) as { message?: { code?: string } }).message?.code }).toEqual({ status: 409, code: "BOOKING_BLOCKED_PERIOD" });
  await expect(ligneDe(page, "Temoin")).toBeVisible({ timeout: 30_000 });
}

test("⛔ E-1 — « Accepter » refusé : le message reste près de la demande après la relecture, et se lit en arabe", async ({ browser }) => {
  const m = await montage();
  const contexte = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  try {
    await loginContext(contexte, m.salle.pro);
    const page = await contexte.newPage();
    await accepterEtAttendreLaRelecture(page, m);
    await expect(page.getByText(fr.booking.errors.blockedPeriod)).toBeVisible();
    await expect(ligneDe(page, "Nocturne").getByRole("alert")).toHaveText(fr.booking.errors.blockedPeriod);
    await expect(ligneDe(page, "Temoin").getByRole("alert")).toHaveCount(0);
    // la demande reste « En attente » : ses deux réponses sont toujours là
    await expect(boutonDe(page, "Nocturne", V.accept)).toBeEnabled();
    // en arabe, sans refaire le geste : le même refus, dans la langue de l'écran
    await page.getByRole("button", { name: fr.auth.ui.pro.language, exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(ligneDe(page, "Nocturne").getByRole("alert")).toHaveText(ar.booking.errors.blockedPeriod);
  } finally {
    await contexte.close();
  }
});

test("⛔ E-2 — le geste suivant sur la demande (« Refuser ») réussit : le message part", async ({ browser }) => {
  const m = await montage();
  const contexte = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  try {
    await loginContext(contexte, m.salle.pro);
    const page = await contexte.newPage();
    await accepterEtAttendreLaRelecture(page, m);
    await expect(ligneDe(page, "Nocturne").getByRole("alert")).toHaveText(fr.booking.errors.blockedPeriod);
    await boutonDe(page, "Nocturne", V.decline).click();
    await expect(ligneDe(page, "Nocturne")).toContainText(V.st_DECLINED, { timeout: 30_000 });
    await expect(page.getByRole("alert")).toHaveCount(0);
  } finally {
    await contexte.close();
  }
});
