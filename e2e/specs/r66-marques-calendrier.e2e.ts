import { expect, test, type BrowserContext, type Locator, type Page } from "@playwright/test";
import ar from "../../packages/i18n/messages/ar.json";
import fr from "../../packages/i18n/messages/fr.json";
import { API, PRO } from "../playwright.config";
import { accessTokenOf, apiCall, createPublishedVenue, loginContext, seedReferentials } from "../fixtures/harness";

/**
 * RANG 66 (D364) — CE QU'UNE CASE DU CALENDRIER MONTRE, DANS UN VRAI NAVIGATEUR, SUR LA BASE JETABLE `zwadj_e2e` (R-4 de la consigne).
 *
 * Une salle à TROIS créneaux (« Matin », « Après-midi », « Soirée », celui du montage commun), une demande ACCEPTÉE sur la soirée d'un jour :
 *  · E-1 : dans le Calendrier du MANAGER (la couche allumée par l'API, le patron de `r65`), la case du jour porte trois marques, celle de la soirée seule « réservé », les deux autres « libre », la case n'est PAS colorée en entier ;
 *    chaque marque a la couleur que le navigateur résout pour la pastille de la légende du même état, et se voit ; le détail du jour ne change pas ;
 *  · E-2 : le même jour au choix de date de « Nouvelle réservation » : les mêmes marques ;
 *  · E-3 : à 360 px, en arabe (couche éteinte) : toutes les marques de la grille restent DANS leur case, et se lisent de DROITE à gauche.
 * ⚠ La PREMIÈRE assertion de chaque test attend les marques : avant le code elles n'existent pas — le rouge est une assertion web-first expirée (D323), pas un plantage sur un texte absent du catalogue.
 * ⚠ Les libellés viennent des CATALOGUES ; les noms et mots de passe sont des constantes de TEST jetables. Aucune date n'est écrite à la main.
 */
const V = fr.venue.ui;
const C = V.calendar;
const CA = ar.venue.ui.calendar;
const MANAGER = "Responsable e2e R66";
const SECRET_MANAGER = "Zx9-e2e-marques-R66";
const NEUF = C as unknown as { slotState?: string };
const MODELE = NEUF.slotState ?? "(modèle « créneau : état » absent)";
const dit = (nom: string, etat: keyof typeof C.status) => MODELE.replace("{name}", nom).replace("{status}", C.status[etat]);

test.beforeAll(() => {
  seedReferentials();
});

const jour = (decalage: number): string => new Date(Date.now() + decalage * 86_400_000).toISOString().slice(0, 10);
const moisDe = (date: string): number => Number(date.slice(0, 4)) * 12 + Number(date.slice(5, 7));

type Salle = Awaited<ReturnType<typeof createPublishedVenue>>;

/** La salle publiée du montage commun (« Soirée » 20:00 → 02:00) plus deux créneaux de journée. */
async function salleATroisCreneaux(): Promise<{ salle: Salle; jeton: string }> {
  const salle = await createPublishedVenue();
  const jeton = await accessTokenOf(salle.pro);
  for (const [nameFr, nameAr, startMinutes, endMinutes] of [
    ["Matin", "صباح", 600, 720],
    ["Après-midi", "بعد الظهر", 780, 900]
  ] as const) {
    const r = await apiCall("POST", `/venues/${salle.id}/slot-templates`, jeton, { nameFr, nameAr, startMinutes, endMinutes, basePriceCents: 9_000_000 });
    expect(r.status, r.text).toBe(201);
  }
  return { salle, jeton };
}

/** Une demande EN ATTENTE sur le créneau NOMMÉ, posée par l'API avec la session courante du contexte. */
async function demandeSurCreneau(contexte: BrowserContext, jeton: string, salleId: string, nomCreneau: string, prenom: string, date: string): Promise<void> {
  const entetes = { authorization: `Bearer ${jeton}` };
  const lue = await contexte.request.get(`${API}/api/v1/pro/venues/${salleId}`, { headers: entetes });
  expect(lue.status(), await lue.text()).toBe(200);
  const creneau = ((await lue.json()) as { slotTemplates: Array<{ id: string; nameFr: string }> }).slotTemplates.find((s) => s.nameFr === nomCreneau)?.id;
  expect(creneau, `la salle n'a pas de créneau « ${nomCreneau} »`).toBeTruthy();
  const devis = await contexte.request.post(`${API}/api/v1/venues/${salleId}/quotes`, { headers: entetes, data: { eventDate: date, slotTemplateId: creneau, guests: 120 } });
  expect(devis.status(), await devis.text()).toBe(201);
  const id = ((await devis.json()) as { id: string }).id;
  const demande = await contexte.request.post(`${API}/api/v1/quotes/${id}/convert`, {
    headers: entetes,
    data: { contactFirstName: prenom, contactLastName: "Demandeur", contactPhone: "+213550000011", paymentMethod: "CASH" }
  });
  expect(demande.status(), await demande.text()).toBeLessThan(300);
}

/** La demande est ACCEPTÉE par l'écran des demandes, comme le fait le pro. */
async function accepter(page: Page, prenom: string): Promise<void> {
  await page.goto(`${PRO}/demandes`);
  const ligne = page.getByRole("listitem").filter({ hasText: `${prenom} Demandeur` });
  await ligne.getByRole("button", { name: V.requests.accept, exact: true }).click();
  await expect(ligne.getByRole("button", { name: V.requests.accept, exact: true })).toHaveCount(0, { timeout: 30_000 });
}

const caseDe = (page: Page, date: string) => page.locator("td.cal-cell button.cal-day").filter({ has: page.locator(".cal-num", { hasText: new RegExp(`^${Number(date.slice(8, 10))}$`) }) });
const marquesDe = (c: Locator) => c.locator(".cal-marks > .cal-chip");

/** Sur la grille affichée, avance jusqu'au mois de la date (on prend des dates proches : le mois suivant au plus tard). */
async function allerAuMois(page: Page, date: string, suivant: string): Promise<void> {
  await expect(page.locator("table.cal-grid")).toBeVisible({ timeout: 30_000 });
  for (let i = moisDe(jour(0)); i < moisDe(date); i += 1) {
    await page.getByRole("button", { name: suivant, exact: true }).click();
    await expect(page.locator("table.cal-grid")).toBeVisible();
  }
}

/** Les trois marques du jour réservé en partie, et sa case : la même attente sur les DEUX usages de la grille. */
async function attendrePartiellementReserve(page: Page, date: string): Promise<Locator> {
  const c = caseDe(page, date);
  const marques = marquesDe(c);
  await expect(marques).toHaveCount(3, { timeout: 30_000 });
  await expect(marques.nth(0)).toHaveClass(/is-available/);
  await expect(marques.nth(1)).toHaveClass(/is-available/);
  await expect(marques.nth(2)).toHaveClass(/is-booked/);
  await expect(c).toHaveClass(/is-mixed/);
  await expect(c).not.toHaveClass(/is-booked/);
  await expect(c).toContainText(dit("Matin", "AVAILABLE"));
  await expect(c).toContainText(dit("Soirée", "BOOKED"));
  return c;
}

const fond = (l: Locator) => l.evaluate((el) => getComputedStyle(el).backgroundColor);

test("E-1, E-2 — une soirée acceptée parmi trois créneaux : la marque de ce créneau seul est « réservé », la case reste claire, dans le Calendrier du Manager ET au choix de date de « Nouvelle réservation »", async ({ browser }) => {
  const { salle, jeton } = await salleATroisCreneaux();
  const contexte = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  try {
    await loginContext(contexte, salle.pro);
    const activation = await contexte.request.post(`${API}/api/v1/pro/staff/activate`, { headers: { authorization: `Bearer ${jeton}` }, data: { accountName: MANAGER, password: SECRET_MANAGER } });
    expect(activation.status(), await activation.text()).toBe(201);
    const date = jour(9);
    await demandeSurCreneau(contexte, jeton, salle.id, "Soirée", "Partielle", date);
    const page = await contexte.newPage();
    await accepter(page, "Partielle");

    // ── Le Calendrier du Manager.
    await page.goto(`${PRO}/calendrier`);
    await allerAuMois(page, date, C.next);
    const c = await attendrePartiellementReserve(page, date);
    // Les couleurs sont celles de la LÉGENDE, résolues par le navigateur ; le libre et le réservé ne sont pas la même couleur.
    const legende = (etat: string) => page.locator(`.cal-legend .cal-chip.is-${etat}`);
    expect(await fond(marquesDe(c).nth(0))).toBe(await fond(legende("available")));
    expect(await fond(marquesDe(c).nth(2))).toBe(await fond(legende("booked")));
    expect(await fond(marquesDe(c).nth(0))).not.toBe(await fond(marquesDe(c).nth(2)));
    // Chaque marque se VOIT (une surface non nulle) et reste dans sa case.
    const boite = (await c.boundingBox()) as { x: number; y: number; width: number; height: number };
    for (let i = 0; i < 3; i += 1) {
      const m = (await marquesDe(c).nth(i).boundingBox()) as { x: number; y: number; width: number; height: number };
      expect(m.width, `marque ${i}`).toBeGreaterThanOrEqual(6);
      expect(m.height, `marque ${i}`).toBeGreaterThanOrEqual(6);
      expect(m.x).toBeGreaterThanOrEqual(boite.x);
      expect(m.x + m.width).toBeLessThanOrEqual(boite.x + boite.width + 0.5);
      expect(m.y + m.height).toBeLessThanOrEqual(boite.y + boite.height + 0.5);
    }
    // Le DÉTAIL du jour ne change pas.
    await c.click();
    const lignes = page.locator("section.cal-slots li");
    await expect(lignes).toHaveCount(3);
    await expect(lignes.nth(2)).toHaveClass(/is-booked/);
    await expect(lignes.nth(2)).toContainText(C.status.BOOKED);
    await expect(lignes.nth(0)).toHaveClass(/is-available/);

    // ── Le choix de date de « Nouvelle réservation » : la même grille, les mêmes marques.
    await page.goto(`${PRO}/`);
    const W = V.walkin;
    await page.getByLabel(W.phone, { exact: true }).pressSequentially("661234567");
    await page.getByRole("button", { name: W.continue, exact: true }).click();
    await page.getByLabel(W.nameLatin, { exact: true }).fill("Amina Bensalem");
    await page.getByLabel(W.guests, { exact: true }).fill("150");
    await page.getByRole("button", { name: W.continue, exact: true }).click();
    await allerAuMois(page, date, C.next);
    await attendrePartiellementReserve(page, date);
    await expect(page.locator("section.cal-slots")).toHaveCount(0);
  } finally {
    await contexte.close();
  }
});

test("E-3 — à 360 px, en ARABE (couche éteinte) : les marques restent dans leur case et se lisent de droite à gauche", async ({ browser }) => {
  const { salle, jeton } = await salleATroisCreneaux();
  const contexte = await browser.newContext({ viewport: { width: 360, height: 780 } });
  try {
    await contexte.addInitScript(() => {
      try {
        window.localStorage.setItem("zwadj.pro.lang", "ar");
      } catch {
        /* stockage indisponible : la page reste en français */
      }
    });
    await loginContext(contexte, salle.pro);
    const date = jour(9);
    await demandeSurCreneau(contexte, jeton, salle.id, "Soirée", "Arabe", date);
    const page = await contexte.newPage();
    await page.goto(`${PRO}/demandes`);
    const ligne = page.getByRole("listitem").filter({ hasText: "Arabe Demandeur" });
    await ligne.getByRole("button", { name: ar.venue.ui.requests.accept, exact: true }).click();
    await expect(ligne.getByRole("button", { name: ar.venue.ui.requests.accept, exact: true })).toHaveCount(0, { timeout: 30_000 });
    await page.goto(`${PRO}/calendrier`);
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await allerAuMois(page, date, CA.next);
    const c = caseDe(page, date);
    await expect(marquesDe(c)).toHaveCount(3, { timeout: 30_000 });
    await expect(marquesDe(c).nth(2)).toHaveClass(/is-booked/);
    // Droite à gauche : la première marque (le matin) est à DROITE de la dernière (la soirée), à la même hauteur.
    const premiere = (await marquesDe(c).nth(0).boundingBox()) as { x: number; y: number };
    const derniere = (await marquesDe(c).nth(2).boundingBox()) as { x: number; y: number };
    expect(premiere.y).toBe(derniere.y);
    expect(premiere.x).toBeGreaterThan(derniere.x);
    // TOUTES les marques de la grille restent dans leur case, trois créneaux par jour, à 360 px.
    const debords = await page.evaluate(() => {
      const sortie: string[] = [];
      let examinees = 0;
      for (const b of Array.from(document.querySelectorAll("td.cal-cell button.cal-day"))) {
        const cb = b.getBoundingClientRect();
        for (const m of Array.from(b.querySelectorAll(".cal-marks > .cal-chip"))) {
          examinees += 1;
          const r = m.getBoundingClientRect();
          if (r.width < 4 || r.left < cb.left - 0.5 || r.right > cb.right + 0.5 || r.bottom > cb.bottom + 0.5) sortie.push(`${b.querySelector(".cal-num")?.textContent} : ${r.left}-${r.right} dans ${cb.left}-${cb.right}`);
        }
      }
      return { sortie, examinees };
    });
    expect(debords.examinees, "aucune marque examinée : la mesure ne dirait rien").toBeGreaterThanOrEqual(30);
    expect(debords.sortie).toEqual([]);
  } finally {
    await contexte.close();
  }
});
