import { resolve } from "node:path";
import { expect, test } from "@playwright/test";
import ar from "../../../../packages/i18n/messages/ar.json";
import fr from "../../../../packages/i18n/messages/fr.json";
import { PRO } from "../../../../e2e/playwright.config";
import { accessTokenOf, apiCall, createPublishedVenue, loginContext, seedReferentials } from "../../../../e2e/fixtures/harness";

/**
 * D364 — CAPTURES DES MARQUES (pièce jetable, versée avec ce qu'elle a produit) : la grille du Calendrier d'une salle à trois créneaux, avec un jour en partie réservé, un jour entièrement bloqué, un jour en partie bloqué,
 * un week-end en partie réservé et une demande en attente — en français à 1280, en arabe à 360 px, et en thème sombre. Une capture n'est pas une porte : elle montre ce que la spec r66 mesure ; le regard est celui de Ko.
 */
const SORTIE = resolve(__dirname);
const jour = (n: number): string => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);
const jourDeSemaine = (d: string) => new Date(`${d}T00:00:00Z`).getUTCDay();
const ecrites: string[] = [];

test.beforeAll(() => seedReferentials());

test("captures des marques", async ({ browser }) => {
  const salle = await createPublishedVenue();
  const jeton = await accessTokenOf(salle.pro);
  for (const [nameFr, nameAr, startMinutes, endMinutes] of [["Matin", "صباح", 600, 720], ["Après-midi", "بعد الظهر", 780, 900]] as const) {
    const r = await apiCall("POST", `/venues/${salle.id}/slot-templates`, jeton, { nameFr, nameAr, startMinutes, endMinutes, basePriceCents: 9_000_000 });
    expect(r.status, r.text).toBe(201);
  }
  const lue = await apiCall("GET", `/pro/venues/${salle.id}`, jeton);
  const creneaux = (lue.json as { slotTemplates: Array<{ id: string; nameFr: string }> }).slotTemplates;
  const id = (nom: string) => creneaux.find((s) => s.nameFr === nom)!.id;
  // Des dates proches : le premier vendredi à venir (≥ 3 jours) et des jours qui le suivent.
  let vendredi = jour(3);
  for (let n = 3; jourDeSemaine(vendredi) !== 5; n += 1) vendredi = jour(n + 1);
  const plus = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
  const demande = async (date: string, nom: string, accepter: boolean) => {
    const devis = await apiCall("POST", `/venues/${salle.id}/quotes`, jeton, { eventDate: date, slotTemplateId: id(nom), guests: 120 });
    expect(devis.status, devis.text).toBe(201);
    const c = await apiCall("POST", `/quotes/${(devis.json as { id: string }).id}/convert`, jeton, { contactFirstName: "Capture", contactLastName: "Marques", contactPhone: "+213550000011", paymentMethod: "CASH" });
    expect(c.status, c.text).toBeLessThan(300);
    if (accepter) {
      const a = await apiCall("POST", `/pro/bookings/${(c.json as { bookingId: string }).bookingId}/accept`, jeton);
      expect(a.status, a.text).toBeLessThan(300);
    }
  };
  await demande(vendredi, "Soirée", true); // un week-end en partie réservé
  await demande(plus(vendredi, 3), "Après-midi", true); // un jour de semaine en partie réservé
  await demande(plus(vendredi, 4), "Matin", false); // en partie demandé
  const bloquer = async (debut: string, fin: string) => {
    const b = await apiCall("POST", `/venues/${salle.id}/availability-blocks`, jeton, { startsAt: debut, endsAt: fin });
    expect(b.status, b.text).toBe(201);
  };
  await bloquer(`${plus(vendredi, 5)}T00:00`, `${plus(vendredi, 6)}T00:00`); // un jour entièrement bloqué (et la soirée de la veille)
  await bloquer(`${plus(vendredi, 9)}T09:00`, `${plus(vendredi, 9)}T13:00`); // en partie bloqué

  for (const [nom, langue, largeur, sombre] of [["calendrier-fr-1280", "fr", 1280, false], ["calendrier-ar-360", "ar", 360, false], ["calendrier-fr-1280-sombre", "fr", 1280, true]] as const) {
    const contexte = await browser.newContext({ viewport: { width: largeur, height: 900 } });
    await contexte.addInitScript((l) => { try { window.localStorage.setItem("zwadj.pro.lang", l); } catch { /* indisponible */ } }, langue);
    await loginContext(contexte, salle.pro);
    const page = await contexte.newPage();
    await page.goto(`${PRO}/calendrier`);
    const C = (langue === "fr" ? fr : ar).venue.ui.calendar;
    await expect(page.locator("table.cal-grid .cal-marks").first()).toBeVisible({ timeout: 30_000 });
    const moisDe = (d: string) => Number(d.slice(0, 4)) * 12 + Number(d.slice(5, 7));
    for (let i = moisDe(jour(0)); i < moisDe(vendredi); i += 1) {
      await page.getByRole("button", { name: C.next, exact: true }).click();
      await expect(page.locator("table.cal-grid .cal-marks").first()).toBeVisible();
    }
    if (sombre) await page.evaluate(() => document.documentElement.setAttribute("data-theme", "dark"));
    const fichier = resolve(SORTIE, `${nom}.png`);
    await page.locator("main").screenshot({ path: fichier });
    ecrites.push(nom);
    console.log(`CAPTURE ${nom}.png (vendredi pris : ${vendredi})`);
    await contexte.close();
  }
  expect(ecrites.length).toBe(3);
});
