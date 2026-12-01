import { expect, test, type Browser, type BrowserContext, type Page } from "@playwright/test";
import fr from "../../packages/i18n/messages/fr.json";
import { API, PRO } from "../playwright.config";
import { accessTokenOf, createPublishedVenue, loginContext, seedReferentials } from "../fixtures/harness";

/**
 * RANG 65 (D363) — BLOQUER UNE DATE DEPUIS LE CALENDRIER, DANS UN VRAI NAVIGATEUR, SUR LA BASE JETABLE `zwadj_e2e` (R-4 de la consigne).
 *
 * L'employé est créé PAR L'API (K-14 puis K-20, le mot de passe temporaire changé : K-15 et K-18) — le patron de `r64`. Le navigateur s'ouvre avec SA session.
 *  · D-1 : l'EMPLOYÉ choisit un jour du Calendrier, « Bloquer cette date » (le jour devient bloqué, la période est celle d'une journée entière, rendue par le serveur), puis « Débloquer » (la boîte de « Ma salle ») ; **aucune réponse 401 ni 403** ;
 *  · D-2 : le MANAGER voit la date bloquée par l'employé **dans le Calendrier ET dans « Ma salle »** (l'étape 4 de l'assistant), et le geste lui est offert aussi ;
 *  · D-3 : un jour RÉSERVÉ refuse (409, le message de « Ma salle ») et ne crée rien ; une demande en attente ne s'y oppose pas ;
 *  · D-4 : la couche ÉTEINTE (le compte commun) a le même geste.
 * ⚠ La PREMIÈRE assertion de D-1 attend le bouton « Bloquer cette date » : avant le code il n'existe pas — le rouge est cette assertion web-first expirée (D323), pas un plantage sur un texte absent du catalogue.
 * ⚠ Les libellés viennent des CATALOGUES ; les noms et mots de passe sont des constantes de TEST jetables.
 * ⚠ **MESURES NON ASSERTÉES** (`[MESURE …]` dans le journal) : l'effet de minuit (LA-11 de la lecture adverse) — une soirée de 20:00 à 02:00 est recouverte par le blocage de la journée SUIVANTE. C'est le comportement de « Ma salle » aujourd'hui ;
 * le lot ne le change pas, et la spec le RELÈVE sans l'imposer (si Ko le change, ce n'est pas ce fichier qui doit rougir).
 */
const V = fr.venue.ui;
const B = V.blocks;
const C = V.calendar;
/** Les textes NEUFS : absents du catalogue AVANT le code (les assertions qui les emploient viennent APRÈS la première, qui rougit par expiration). */
const NEUF = C as unknown as { blockDay?: string; unblockDay?: string };
const BLOQUER = NEUF.blockDay ?? "(« Bloquer cette date » absent)";
const DEBLOQUER = NEUF.unblockDay ?? "(« Débloquer » absent)";
const MANAGER = "Responsable e2e R65";
const EMPLOYE = "Employe e2e R65";
const SECRET_MANAGER = "Zx9-e2e-blocage-R65";
const SECRET_EMPLOYE = "Qy7-e2e-blocage-R65";
const ENTETE = "header.site-header";

test.beforeAll(() => {
  seedReferentials();
});

const jour = (decalage: number): string => new Date(Date.now() + decalage * 86_400_000).toISOString().slice(0, 10);
const veille = (date: string): string => new Date(Date.parse(`${date}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
const lendemain = (date: string): string => new Date(Date.parse(`${date}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
const entetes = (jeton: string) => ({ authorization: `Bearer ${jeton}` });
const moisDe = (date: string): number => Number(date.slice(0, 4)) * 12 + Number(date.slice(5, 7));

interface Poste {
  contexte: BrowserContext;
  salle: Awaited<ReturnType<typeof createPublishedVenue>>;
  jeton: string;
}

/** La couche allumée par l'API dans le pot de cookies du contexte : la session courante est celle du Manager (K-14). */
async function allumer(browser: Browser, salle: Poste["salle"]): Promise<Poste> {
  const contexte = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await loginContext(contexte, salle.pro);
  const jeton = await accessTokenOf(salle.pro);
  const activation = await contexte.request.post(`${API}/api/v1/pro/staff/activate`, { headers: entetes(jeton), data: { accountName: MANAGER, password: SECRET_MANAGER } });
  expect(activation.status(), await activation.text()).toBe(201);
  return { contexte, salle, jeton };
}

/** Un employé créé par le Manager (K-20), connecté avec son mot de passe temporaire (K-15) puis changé (K-18) : la session courante devient la SIENNE. */
async function devenirEmploye(p: Poste): Promise<void> {
  const creation = await p.contexte.request.post(`${API}/api/v1/pro/staff/members`, { headers: entetes(p.jeton), data: { accountName: EMPLOYE, role: "EMPLOYEE" } });
  expect(creation.status(), await creation.text()).toBe(201);
  const temporaire = ((await creation.json()) as { temporaryPassword: string }).temporaryPassword;
  const entree = await p.contexte.request.post(`${API}/api/v1/pro/staff/login`, { headers: entetes(p.jeton), data: { accountName: EMPLOYE, password: temporaire } });
  expect(entree.status(), await entree.text()).toBe(200);
  const changement = await p.contexte.request.post(`${API}/api/v1/pro/staff/password`, { headers: entetes(p.jeton), data: { currentPassword: temporaire, newPassword: SECRET_EMPLOYE } });
  expect(changement.status(), await changement.text()).toBe(200);
}

/** Le Manager reprend la main sur le même poste : la session courante redevient la SIENNE (K-15, son mot de passe). */
async function redevenirManager(p: Poste): Promise<void> {
  const entree = await p.contexte.request.post(`${API}/api/v1/pro/staff/login`, { headers: entetes(p.jeton), data: { accountName: MANAGER, password: SECRET_MANAGER } });
  expect(entree.status(), await entree.text()).toBe(200);
}

/** Une demande EN ATTENTE posée par l'API, avec la session courante (les mêmes routes que les écrans). */
async function demandeEnAttente(p: Poste, prenom: string, date: string): Promise<void> {
  const salleLue = await p.contexte.request.get(`${API}/api/v1/pro/venues/${p.salle.id}`, { headers: entetes(p.jeton) });
  expect(salleLue.status(), await salleLue.text()).toBe(200);
  const creneau = ((await salleLue.json()) as { slotTemplates: Array<{ id: string }> }).slotTemplates[0]?.id;
  expect(creneau, "la salle publiée n'a aucun créneau").toBeTruthy();
  const devis = await p.contexte.request.post(`${API}/api/v1/venues/${p.salle.id}/quotes`, { headers: entetes(p.jeton), data: { eventDate: date, slotTemplateId: creneau, guests: 120 } });
  expect(devis.status(), await devis.text()).toBe(201);
  const id = ((await devis.json()) as { id: string }).id;
  const demande = await p.contexte.request.post(`${API}/api/v1/quotes/${id}/convert`, {
    headers: entetes(p.jeton),
    data: { contactFirstName: prenom, contactLastName: "Demandeur", contactPhone: "+213550000011", paymentMethod: "CASH" }
  });
  expect(demande.status(), await demande.text()).toBeLessThan(300);
}

/** Les blocages de la salle, tels que le SERVEUR les rend, sur une fenêtre (la session courante du contexte). */
async function blocagesDuServeur(p: { contexte: BrowserContext; jeton: string; salle: { id: string } }, de: string, a: string): Promise<Array<{ startsAt: string; endsAt: string }>> {
  const r = await p.contexte.request.get(`${API}/api/v1/pro/venues/${p.salle.id}/availability-blocks?from=${de}&to=${a}`, { headers: entetes(p.jeton) });
  expect(r.status(), await r.text()).toBe(200);
  return (await r.json()) as Array<{ startsAt: string; endsAt: string }>;
}

/** Le statut du créneau de chaque jour d'une fenêtre, rendu par le serveur (la même route que le Calendrier). */
async function statutsDuServeur(p: { contexte: BrowserContext; jeton: string; salle: { id: string } }, de: string, a: string): Promise<Record<string, string>> {
  const r = await p.contexte.request.get(`${API}/api/v1/pro/venues/${p.salle.id}/availability?from=${de}&to=${a}`, { headers: entetes(p.jeton) });
  expect(r.status(), await r.text()).toBe(200);
  const corps = (await r.json()) as { days: Array<{ date: string; slots: Array<{ status: string }> }> };
  return Object.fromEntries(corps.days.map((d) => [d.date, d.slots.map((s) => s.status).join("+")]));
}

function observer(page: Page): { refus: string[]; ecritures: string[] } {
  const refus: string[] = [];
  const ecritures: string[] = [];
  page.on("response", (r) => {
    if (!r.url().includes("/api/v1/")) return;
    const trace = `${r.request().method()} ${new URL(r.url()).pathname}`;
    if (r.status() === 401 || r.status() === 403) refus.push(`${r.status()} ${trace}`);
    if (!["GET", "OPTIONS"].includes(r.request().method()) && r.status() < 400) ecritures.push(trace);
  });
  return { refus, ecritures };
}

const liens = (page: Page, nom: string) => page.getByRole("navigation", { name: nom, exact: true }).getByRole("link");
const bouton = (page: Page, nom: string) => page.getByRole("button", { name: nom, exact: true });
const panneau = (page: Page) => page.getByRole("region", { name: B.section, exact: true });
/** La case d'un jour dans la grille du Calendrier (son numéro), avec son statut en classe. */
const cellule = (page: Page, date: string) => page.locator("td.cal-cell button.cal-day").filter({ has: page.locator(".cal-num", { hasText: new RegExp(`^${Number(date.slice(8, 10))}$`) }) });

/** Ouvre le Calendrier, va au mois de la date (le mois suivant au plus tard : on prend des dates proches) et CHOISIT le jour. */
async function choisirLeJour(page: Page, date: string): Promise<void> {
  await page.goto(`${PRO}/calendrier`);
  await expect(page.locator("table.cal-grid")).toBeVisible({ timeout: 30_000 });
  const maintenant = jour(0);
  for (let i = moisDe(maintenant); i < moisDe(date); i += 1) {
    await page.getByRole("button", { name: C.next, exact: true }).click();
    await expect(page.locator("table.cal-grid")).toBeVisible();
  }
  const case_ = cellule(page, date);
  await expect(case_).toBeEnabled({ timeout: 30_000 });
  await case_.click();
  await expect(page.getByRole("heading", { name: C.dayDetail.replace("{date}", date) })).toBeVisible();
}

/** Bloquer puis débloquer : le geste de Ko, joué par l'écran. `lire` rend les blocages du serveur à l'instant. */
async function bloquerPuisDebloquer(page: Page, date: string, lire: () => Promise<Array<{ startsAt: string; endsAt: string }>>): Promise<void> {
  await choisirLeJour(page, date);
  // ⛔ la première assertion : le geste est OFFERT sous « Périodes bloquées » (avant le code, il n'existe pas)
  await expect(bouton(page, BLOQUER)).toBeVisible({ timeout: 30_000 });
  await expect(panneau(page)).toBeVisible();
  expect(await lire()).toEqual([]);
  await bouton(page, BLOQUER).click();
  // le jour est bloqué : « Débloquer » remplace « Bloquer cette date », la case porte le statut rendu par le serveur
  await expect(bouton(page, DEBLOQUER)).toBeVisible({ timeout: 30_000 });
  await expect(bouton(page, BLOQUER)).toHaveCount(0);
  await expect(cellule(page, date)).toHaveClass(/is-blocked/);
  await expect(page.getByRole("heading", { name: C.dayDetail.replace("{date}", date) })).toBeVisible();
  expect(await lire()).toEqual([expect.objectContaining({ startsAt: `${date}T00:00`, endsAt: `${lendemain(date)}T00:00` })]);
  // « Débloquer » : la boîte de « Ma salle », puis le jour est libre
  await bouton(page, DEBLOQUER).click();
  const boite = page.getByRole("dialog", { name: B.confirmTitle });
  await expect(boite).toBeVisible();
  await boite.getByRole("button", { name: B.lift, exact: true }).click();
  await expect(bouton(page, BLOQUER)).toBeVisible({ timeout: 30_000 });
  await expect(bouton(page, DEBLOQUER)).toHaveCount(0);
  await expect(cellule(page, date)).not.toHaveClass(/is-blocked/);
  expect(await lire()).toEqual([]);
}

test("D-1 — l'EMPLOYÉ bloque puis débloque une date depuis le Calendrier ; aucune réponse 401 ni 403", async ({ browser }) => {
  const salle = await createPublishedVenue();
  const poste = await allumer(browser, salle);
  try {
    await devenirEmploye(poste);
    const page = await poste.contexte.newPage();
    const trafic = observer(page);
    const date = jour(9);
    await page.goto(`${PRO}/`);
    await expect(page.locator(ENTETE)).toBeVisible({ timeout: 30_000 });
    await expect(liens(page, V.nav.label)).toHaveText([V.nav.dashboard, V.nav.requests, V.nav.calendar, V.nav.bookings]);
    await bloquerPuisDebloquer(page, date, () => blocagesDuServeur(poste, date, date));

    // MESURE (non assertée) : l'effet de minuit — le créneau du jour d'avant (20:00 → 02:00) est recouvert par le blocage de la journée. Relevé pendant que le blocage existe.
    await bouton(page, BLOQUER).click();
    await expect(bouton(page, DEBLOQUER)).toBeVisible({ timeout: 30_000 });
    const statuts = await statutsDuServeur(poste, veille(date), lendemain(date));
    console.log(`[MESURE minuit] salle MULTI_SLOT, créneau 20:00 → 02:00 ; blocage de ${date} ; statuts rendus par le serveur : ${JSON.stringify(statuts)}`);
    await bouton(page, DEBLOQUER).click();
    await page.getByRole("dialog", { name: B.confirmTitle }).getByRole("button", { name: B.lift, exact: true }).click();
    await expect(bouton(page, BLOQUER)).toBeVisible({ timeout: 30_000 });

    // ⛔ aucune action n'a rencontré de refus — et les écritures attendues ont bien eu lieu (le détecteur n'est pas aveugle)
    expect(trafic.refus).toEqual([]);
    for (const attendu of [/^POST \/api\/v1\/venues\/[^/]+\/availability-blocks$/, /^DELETE \/api\/v1\/venues\/[^/]+\/availability-blocks\/[^/]+$/]) {
      expect(trafic.ecritures.some((e) => attendu.test(e)), `écriture attendue ${attendu} ; observées : ${trafic.ecritures.join(" · ")}`).toBe(true);
    }
  } finally {
    await poste.contexte.close();
  }
});

test("D-2 — le MANAGER voit la date bloquée par l'employé : dans le Calendrier ET dans « Ma salle » ; le geste lui est offert aussi", async ({ browser }) => {
  const salle = await createPublishedVenue();
  const poste = await allumer(browser, salle);
  try {
    await devenirEmploye(poste);
    const date = jour(8);
    const pageEmploye = await poste.contexte.newPage();
    await choisirLeJour(pageEmploye, date);
    await expect(bouton(pageEmploye, BLOQUER)).toBeVisible({ timeout: 30_000 });
    await bouton(pageEmploye, BLOQUER).click();
    await expect(bouton(pageEmploye, DEBLOQUER)).toBeVisible({ timeout: 30_000 });
    await pageEmploye.close();

    await redevenirManager(poste);
    const page = await poste.contexte.newPage();
    const trafic = observer(page);
    // dans le Calendrier : le jour est bloqué, le Manager peut le débloquer
    await choisirLeJour(page, date);
    await expect(cellule(page, date)).toHaveClass(/is-blocked/);
    await expect(bouton(page, DEBLOQUER)).toBeVisible({ timeout: 30_000 });
    await expect(bouton(page, BLOQUER)).toHaveCount(0);
    // dans « Ma salle » : l'étape 4 de l'assistant, « Périodes bloquées »
    await page.goto(`${PRO}/salles/${salle.id}?etape=4`);
    const volet = panneau(page);
    await expect(volet).toBeVisible({ timeout: 30_000 });
    await expect(volet.getByRole("list", { name: B.section })).toContainText(date, { timeout: 30_000 });
    // le Manager débloque depuis « Ma salle » : le Calendrier de l'employé le voit libre — même effet, mêmes routes
    await volet.getByRole("button", { name: B.lift, exact: true }).click();
    await page.getByRole("dialog", { name: B.confirmTitle }).getByRole("button", { name: B.lift, exact: true }).click();
    await expect(volet.getByText(B.empty)).toBeVisible({ timeout: 30_000 });
    expect(await blocagesDuServeur(poste, date, date)).toEqual([]);
    expect(trafic.refus).toEqual([]);
  } finally {
    await poste.contexte.close();
  }
});

test("D-3 — un jour RÉSERVÉ refuse (le message de « Ma salle ») et ne crée rien ; une demande EN ATTENTE ne s'y oppose pas", async ({ browser }) => {
  const salle = await createPublishedVenue();
  const poste = await allumer(browser, salle);
  try {
    await devenirEmploye(poste);
    const reservee = jour(11);
    const enAttente = jour(13);
    await demandeEnAttente(poste, "Reservee", reservee);
    await demandeEnAttente(poste, "Attendue", enAttente);

    const page = await poste.contexte.newPage();
    const trafic = observer(page);
    // la première demande est ACCEPTÉE par l'écran des demandes : la date devient réservée
    await page.goto(`${PRO}/demandes`);
    const aAccepter = page.getByRole("listitem").filter({ hasText: "Reservee Demandeur" });
    await aAccepter.getByRole("button", { name: V.requests.accept, exact: true }).click();
    await expect(aAccepter.getByRole("button", { name: V.requests.accept, exact: true })).toHaveCount(0, { timeout: 30_000 });

    // le jour réservé : « Réservé » dans la grille, « Bloquer cette date » REFUSÉ, rien n'est créé
    await choisirLeJour(page, reservee);
    await expect(cellule(page, reservee)).toHaveClass(/is-booked/);
    await expect(bouton(page, BLOQUER)).toBeVisible({ timeout: 30_000 });
    await bouton(page, BLOQUER).click();
    await expect(page.getByText(fr.venue.errors.blockConflict, { exact: true })).toBeVisible({ timeout: 30_000 });
    await expect(bouton(page, DEBLOQUER)).toHaveCount(0);
    await expect(bouton(page, BLOQUER)).toBeVisible();
    expect(await blocagesDuServeur(poste, reservee, reservee)).toEqual([]);

    // MESURE (non assertée) : la journée d'APRÈS la soirée réservée (qui finit à 02:00) — le même refus, alors que la journée est libre à l'écran
    await choisirLeJour(page, lendemain(reservee));
    await expect(bouton(page, BLOQUER)).toBeVisible({ timeout: 30_000 });
    await bouton(page, BLOQUER).click();
    const refuse = await page.getByText(fr.venue.errors.blockConflict, { exact: true }).waitFor({ timeout: 8_000 }).then(() => true, () => false);
    console.log(`[MESURE minuit] soirée acceptée le ${reservee} (20:00 → 02:00) ; « Bloquer cette date » le ${lendemain(reservee)} refusé : ${refuse}`);
    if (!refuse) await expect(bouton(page, DEBLOQUER)).toBeVisible({ timeout: 30_000 });

    // une demande EN ATTENTE ne s'y oppose pas : le blocage est posé, la demande reste dans « Demandes »
    await choisirLeJour(page, enAttente);
    await expect(cellule(page, enAttente)).toHaveClass(/is-requested/);
    await bouton(page, BLOQUER).click();
    await expect(bouton(page, DEBLOQUER)).toBeVisible({ timeout: 30_000 });
    await expect(cellule(page, enAttente)).toHaveClass(/is-blocked/);
    expect((await blocagesDuServeur(poste, enAttente, enAttente)).length).toBe(1);
    await page.goto(`${PRO}/demandes`);
    await expect(page.getByRole("listitem").filter({ hasText: "Attendue Demandeur" }).getByRole("button", { name: V.requests.accept, exact: true })).toBeVisible({ timeout: 30_000 });

    // le refus 409 n'est ni un 401 ni un 403 : aucun refus de CAPACITÉ sur toute la visite de l'employé
    expect(trafic.refus).toEqual([]);
  } finally {
    await poste.contexte.close();
  }
});

test("D-4 — la couche ÉTEINTE (le compte commun) a le même geste", async ({ browser }) => {
  const salle = await createPublishedVenue();
  const contexte = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  try {
    await loginContext(contexte, salle.pro);
    const jeton = await accessTokenOf(salle.pro);
    const page = await contexte.newPage();
    const trafic = observer(page);
    await page.goto(`${PRO}/`);
    await expect(page.locator(ENTETE)).toBeVisible({ timeout: 30_000 });
    const date = jour(10);
    await bloquerPuisDebloquer(page, date, () => blocagesDuServeur({ contexte, jeton, salle }, date, date));
    expect(trafic.refus).toEqual([]);
  } finally {
    await contexte.close();
  }
});
