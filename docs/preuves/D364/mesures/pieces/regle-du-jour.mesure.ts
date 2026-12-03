import { expect, test } from "@playwright/test";
import fr from "../../../../../packages/i18n/messages/fr.json";
import { PRO } from "../../../../../e2e/playwright.config";
import { accessTokenOf, apiCall, createPublishedVenue, loginContext, seedReferentials } from "../../../../../e2e/fixtures/harness";

/**
 * D364, R-6 — LA MESURE DE LA RÈGLE « UNE JOURNÉE = SES CRÉNEAUX QUI COMMENCENT CE JOUR-LÀ », PAR LES ROUTES EXISTANTES SEULEMENT (aucune ligne d'`apps/`), sur la base jetable `zwadj_e2e`.
 *
 * Salle publiée MULTI_SLOT : « Soirée » 20:00 → 02:00 (le montage commun) et « Matin » 10:00 → 15:00. D = le jour de la soirée, D+1 le jour qu'on veut bloquer.
 * M1 à M7 : les prédictions sont écrites AVANT (docs/preuves/D364/regle-portes.md, § 2). Chaque ligne `[MESURE Mn]` imprime le MESURÉ à côté de l'ATTENDU (D290) ; la spec n'ASSERTE QUE la préparation
 * (une mesure qui contredit sa prédiction se lit, elle ne s'arrête pas). La façon (B) « côté Pro seul » n'est qu'un autre CORPS envoyé à la même route : aucune règle n'est écrite.
 */
const jour = (decalage: number): string => new Date(Date.now() + decalage * 86_400_000).toISOString().slice(0, 10);
const plus = (date: string, n: number): string => new Date(Date.parse(`${date}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const moisDe = (date: string): number => Number(date.slice(0, 4)) * 12 + Number(date.slice(5, 7));
const dit = (n: string, mesure: unknown, attendu: unknown) => console.log(`[MESURE ${n}] mesuré : ${JSON.stringify(mesure)} · attendu : ${JSON.stringify(attendu)}`);

test.beforeAll(() => seedReferentials());

test("R-6 — la règle du jour, mesurée par les routes existantes", async ({ browser }) => {
  const salle = await createPublishedVenue();
  const jeton = await accessTokenOf(salle.pro);
  const matin = await apiCall("POST", `/venues/${salle.id}/slot-templates`, jeton, { nameFr: "Matin", nameAr: "صباح", startMinutes: 600, endMinutes: 900, basePriceCents: 9_000_000 });
  expect(matin.status, matin.text).toBe(201);
  const D = jour(12);
  const D1 = plus(D, 1);
  const D2 = plus(D, 2);

  const lireSalle = await apiCall("GET", `/pro/venues/${salle.id}`, jeton);
  expect(lireSalle.status, lireSalle.text).toBe(200);
  const creneaux = (lireSalle.json as { slotTemplates: Array<{ id: string; nameFr: string }> }).slotTemplates;
  const soiree = creneaux.find((s) => s.nameFr === "Soirée")!.id;

  const statuts = async (route: "pro" | "public") => {
    const r = route === "pro" ? await apiCall("GET", `/pro/venues/${salle.id}/availability?from=${D}&to=${D2}`, jeton) : await apiCall("GET", `/venues/${salle.slug}/availability?from=${D}&to=${D2}`);
    expect(r.status, r.text).toBe(200);
    const corps = r.json as { slots: Array<{ id: string; nameFr: string }>; days: Array<{ date: string; slots: Array<{ slotTemplateId: string; status: string }> }> };
    const nom = new Map(corps.slots.map((s) => [s.id, s.nameFr]));
    return Object.fromEntries(corps.days.map((d) => [d.date, d.slots.map((s) => `${nom.get(s.slotTemplateId)}=${s.status}`).join(", ")]));
  };
  const bloquer = (startsAt: string, endsAt: string) => apiCall("POST", `/venues/${salle.id}/availability-blocks`, jeton, { startsAt, endsAt });
  const lever = async (id: string) => {
    const r = await apiCall("DELETE", `/venues/${salle.id}/availability-blocks/${id}`, jeton);
    expect(r.status, r.text).toBeLessThan(300);
  };
  const demandeSoiree = async (prenom: string) => {
    const devis = await apiCall("POST", `/venues/${salle.id}/quotes`, jeton, { eventDate: D, slotTemplateId: soiree, guests: 120 });
    expect(devis.status, devis.text).toBe(201);
    const demande = await apiCall("POST", `/quotes/${(devis.json as { id: string }).id}/convert`, jeton, { contactFirstName: prenom, contactLastName: "Mesure", contactPhone: "+213550000011", paymentMethod: "CASH" });
    expect(demande.status, demande.text).toBeLessThan(300);
    return (demande.json as { bookingId: string }).bookingId;
  };
  const accepter = (id: string) => apiCall("POST", `/pro/bookings/${id}/accept`, jeton);
  /** Le statut et le corps BRUT (tronqué) : le code d'erreur se lit dans la réponse, jamais de mémoire (D219). */
  const issue = (r: { status: number; text: string }) => ({ http: r.status, corps: r.status < 300 ? "(accepté)" : r.text.slice(0, 220) });

  console.log(`[MESURE] D = ${D}, D+1 = ${D1}, D+2 = ${D2} ; salle MULTI_SLOT, Matin 10:00–15:00, Soirée 20:00–02:00`);
  dit("M0", await statuts("pro"), "tout disponible (calibration)");
  const premiere = await demandeSoiree("Premiere");
  const seconde = await demandeSoiree("Seconde");
  expect(premiere).toBeTruthy();
  expect(seconde).toBeTruthy();

  // M1 — la règle d'aujourd'hui : D+1 de minuit à minuit.
  const b1 = await bloquer(`${D1}T00:00`, `${D2}T00:00`);
  dit("M1", { creation: issue(b1), pro: await statuts("pro"), public: await statuts("public") }, "201 ; D : Soirée BLOCKED (REQUESTED recouvert), Matin AVAILABLE ; D+1 : BLOCKED ; D+2 : AVAILABLE ; public = pro");
  // M2 — accepter une soirée de D pendant ce blocage.
  dit("M2", issue(await accepter(premiere)), "409 BOOKING_BLOCKED_PERIOD");
  await lever((b1.json as { id: string }).id);
  const ok = await accepter(premiere);
  expect(ok.status, ok.text).toBeLessThan(300);
  // M3 — la soirée de D acceptée, bloquer D+1 de minuit à minuit.
  const b3 = await bloquer(`${D1}T00:00`, `${D2}T00:00`);
  dit("M3", issue(b3), "409 AVAILABILITY_BLOCK_CONFLICT");
  if (b3.status < 300) await lever((b3.json as { id: string }).id);
  // M7 — la garantie entre deux réservations (aucun blocage posé).
  dit("M7", issue(await accepter(seconde)), "409 BOOKING_SLOT_TAKEN (l'EXCLUDE de la base)");
  // M4 — façon (B) : la plage qui ENVELOPPE les créneaux de D+1.
  const b4 = await bloquer(`${D1}T10:00`, `${D2}T02:00`);
  dit("M4", { creation: issue(b4), pro: await statuts("pro"), public: await statuts("public") }, "201 ; D : Matin AVAILABLE, Soirée BOOKED ; D+1 : tout BLOCKED ; D+2 : tout AVAILABLE ; public = pro");

  // M6 — relire la plage de (B) à l'écran : le Calendrier de D+1 et « Ma salle ».
  const contexte = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  try {
    await loginContext(contexte, salle.pro);
    const page = await contexte.newPage();
    const C = fr.venue.ui.calendar;
    const B = fr.venue.ui.blocks;
    await page.goto(`${PRO}/calendrier`);
    await expect(page.locator("table.cal-grid")).toBeVisible({ timeout: 30_000 });
    for (let i = moisDe(jour(0)); i < moisDe(D1); i += 1) await page.getByRole("button", { name: C.next, exact: true }).click();
    await page.locator("td.cal-cell button.cal-day").filter({ has: page.locator(".cal-num", { hasText: new RegExp(`^${Number(D1.slice(8, 10))}$`) }) }).click();
    const panneau = page.getByRole("region", { name: B.section, exact: true });
    await expect(panneau.getByRole("button", { name: C.unblockDay, exact: true })).toBeVisible({ timeout: 30_000 });
    const calendrier = { periodes: await panneau.getByRole("listitem").allInnerTexts(), bloquerOffert: await page.getByRole("button", { name: C.blockDay, exact: true }).count() };
    await page.goto(`${PRO}/salles/${salle.id}?etape=4`);
    const volet = page.getByRole("region", { name: B.section, exact: true });
    await expect(volet.getByRole("listitem").first()).toBeVisible({ timeout: 30_000 });
    dit("M6", { calendrier, maSalle: await volet.getByRole("listitem").allInnerTexts() }, "la période lue avec ses HEURES (D+1 10:00 → D+2 02:00), et « Bloquer cette date » encore offert (1)");
  } finally {
    await contexte.close();
  }

  // M5 — façon (B) : un créneau AJOUTÉ après le blocage, hors de l'enveloppe.
  const tot = await apiCall("POST", `/venues/${salle.id}/slot-templates`, jeton, { nameFr: "Tôt", nameAr: "باكرا", startMinutes: 420, endMinutes: 540, basePriceCents: 5_000_000 });
  expect(tot.status, tot.text).toBe(201);
  dit("M5", await statuts("pro"), `${D1} : le créneau « Tôt » (07:00–09:00) AVAILABLE — non fermé`);
});
