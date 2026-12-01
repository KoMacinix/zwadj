import { expect, test, type Browser, type BrowserContext, type Page } from "@playwright/test";
import fr from "../../packages/i18n/messages/fr.json";
import { API, PRO } from "../playwright.config";
import { accessTokenOf, apiCall, createPublishedVenue, createVerifiedAccount, loginContext, seedReferentials, type Account } from "../fixtures/harness";

/**
 * RANG 64 (D362), LOT L36-4d — CE QU'UN EMPLOYÉ VOIT, DANS UN VRAI NAVIGATEUR, SUR LA BASE JETABLE `zwadj_e2e` (scénario d du cadrage de D358 ; R-5).
 *
 * L'employé est créé PAR L'API (K-14 puis K-20, le mot de passe temporaire changé : K-15 et K-18) — aucun écran ne le crée avant le lot e. Le navigateur s'ouvre avec SA session.
 *  · D-1 : il ne voit ni « Ma salle », ni « Ajouter une salle », ni « Paramètres » ; il FAIT chaque geste de ses quatre écrans (parcours sur place jusqu'à la date bloquée, accepter, refuser, annuler une visite,
 *          annuler une réservation) ; les adresses des écrans fermés montrent un refus ; **aucune réponse 401 ni 403 sur toute la visite** ;
 *  · D-2 : le Manager voit tout (cinq entrées, le menu complet) et ouvre chaque écran sans un refus.
 * ⚠ La PREMIÈRE assertion de D-1 compte le lien « Ma salle » (zéro attendu) : avant le code, il est là — le rouge est cette assertion web-first expirée (D323), pas un plantage sur un texte absent du catalogue.
 * ⚠ Les libellés viennent des CATALOGUES ; les noms et mots de passe sont des constantes de TEST jetables.
 */
const S = fr.staff.ui;
const V = fr.venue.ui;
const W = fr.venue.ui.walkin;
const MENU = fr.account.ui.menu;
const MANAGER = "Responsable e2e R64";
const EMPLOYE = "Employe e2e R64";
const SECRET_MANAGER = "Zx9-e2e-capacites-R64";
const SECRET_EMPLOYE = "Qy7-e2e-capacites-R64";
const ENTETE = "header.site-header";
/** Les textes du refus d'écran : absents du catalogue AVANT le code (les assertions qui les emploient viennent APRÈS la première). */
const REFUS = (fr.staff.ui as unknown as { denied?: { title: string; back: string } }).denied ?? { title: "(titre absent)", back: "(retour absent)" };

test.beforeAll(() => {
  seedReferentials();
});

const jour = (decalage: number): string => new Date(Date.now() + decalage * 86_400_000).toISOString().slice(0, 10);
const entetes = (jeton: string) => ({ authorization: `Bearer ${jeton}` });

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

/** Une demande EN ATTENTE posée par l'API, avec la session de l'employé (les mêmes routes que ses écrans). */
async function demandeEnAttente(p: Poste, prenom: string, decalage: number): Promise<void> {
  const salleLue = await p.contexte.request.get(`${API}/api/v1/pro/venues/${p.salle.id}`, { headers: entetes(p.jeton) });
  expect(salleLue.status(), await salleLue.text()).toBe(200);
  const creneau = ((await salleLue.json()) as { slotTemplates: Array<{ id: string }> }).slotTemplates[0]?.id;
  expect(creneau, "la salle publiée n'a aucun créneau").toBeTruthy();
  const devis = await p.contexte.request.post(`${API}/api/v1/venues/${p.salle.id}/quotes`, { headers: entetes(p.jeton), data: { eventDate: jour(decalage), slotTemplateId: creneau, guests: 120 } });
  expect(devis.status(), await devis.text()).toBe(201);
  const id = ((await devis.json()) as { id: string }).id;
  const demande = await p.contexte.request.post(`${API}/api/v1/quotes/${id}/convert`, {
    headers: entetes(p.jeton),
    data: { contactFirstName: prenom, contactLastName: "Demandeur", contactPhone: "+213550000011", paymentMethod: "CASH" }
  });
  expect(demande.status(), await demande.text()).toBeLessThan(300);
}

/** Un rendez-vous de visite pris par un client (route publique), à partir d'une plage posée AVANT la couche. */
async function visitePrise(salle: Poste["salle"], client: Account): Promise<void> {
  const creneaux = (await apiCall("GET", `/venues/${salle.slug}/visit-slots?from=${jour(2)}&to=${jour(20)}`)).json as { slots: Array<{ date: string; startMinutes: number; taken: boolean }> };
  const libre = creneaux.slots.find((c) => !c.taken);
  expect(libre, "aucun créneau de visite libre").toBeTruthy();
  const reservation = await apiCall("POST", `/venues/${salle.slug}/visit-bookings`, await accessTokenOf(client), { date: libre?.date, startMinutes: libre?.startMinutes });
  expect(reservation.status, reservation.text).toBeLessThan(300);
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
const question = (page: Page) => page.locator("#wk-question");

/** Le parcours sur place, jusqu'à la DATE BLOQUÉE (tous les gestes qui écrivent sur le tableau de bord, sauf le brouillon). */
async function parcoursSurPlace(page: Page): Promise<void> {
  await expect(question(page)).toHaveText(W.qContact, { timeout: 30_000 });
  await page.getByLabel(W.phone, { exact: true }).pressSequentially("661234567");
  await page.getByRole("button", { name: W.continue, exact: true }).click();
  await expect(question(page)).toHaveText(W.qClient);
  await page.getByLabel(W.nameLatin, { exact: true }).fill("Amina Bensalem");
  await page.getByLabel(W.guests, { exact: true }).fill("150");
  await page.getByRole("button", { name: W.continue, exact: true }).click();
  await expect(question(page)).toHaveText(W.qDate);
  const libre = page.locator("td.cal-cell button.cal-day.is-available:not([disabled])").first();
  await expect(libre, "le calendrier ne propose aucun jour libre").toBeEnabled();
  await libre.click();
  const creneau = page.locator("button.cal-slot-pick:not([disabled])").first();
  await expect(creneau).toBeEnabled();
  await creneau.click();
  await page.getByRole("button", { name: W.seeQuote, exact: true }).click();
  await page.getByRole("button", { name: W.compute, exact: true }).click();
  await expect(page.locator(".wk-reference")).toBeVisible({ timeout: 30_000 });
  await page.getByRole("button", { name: V.quotes.sv_IN_PERSON, exact: true }).click();
  await page.getByRole("dialog", { name: W.langDialogTitle }).locator('button[lang="fr"]').click();
  const fermer = page.getByRole("button", { name: W.doneDialogClose, exact: true });
  await expect(fermer).toBeVisible({ timeout: 30_000 });
  await fermer.click();
  await page.getByRole("button", { name: W.lockDate, exact: true }).click();
  await expect(page.getByRole("dialog", { name: W.doneTitleLocked })).toBeVisible({ timeout: 30_000 });
  await page.getByRole("button", { name: W.doneDialogClose, exact: true }).click();
}

test("D-1 — l'EMPLOYÉ : ni « Ma salle », ni « Ajouter une salle », ni « Paramètres » ; chaque geste de ses écrans marche ; les écrans fermés refusent ; aucun 401 ni 403", async ({ browser }) => {
  const salle = await createPublishedVenue();
  const jetonDuPro = await accessTokenOf(salle.pro);
  for (let d = 0; d <= 6; d += 1) {
    const plage = await apiCall("POST", `/venues/${salle.id}/visit-availabilities`, jetonDuPro, { dayOfWeek: d, startMinutes: 600, endMinutes: 720 });
    expect(plage.status, plage.text).toBe(201);
  }
  const client = await createVerifiedAccount("CLIENT");
  const poste = await allumer(browser, salle);
  try {
    await devenirEmploye(poste);
    await demandeEnAttente(poste, "Acceptee", 60);
    await demandeEnAttente(poste, "Refusee", 61);
    await visitePrise(salle, client);

    const page = await poste.contexte.newPage();
    const trafic = observer(page);
    await page.goto(`${PRO}/`);
    await expect(page.locator(ENTETE)).toBeVisible({ timeout: 30_000 });
    // ⛔ la première assertion : « Ma salle » n'est PAS rendue (ni en haut, ni dans le panneau)
    await expect(page.getByRole("link", { name: V.nav.myVenue, exact: true })).toHaveCount(0);
    await expect(liens(page, V.nav.label)).toHaveText([V.nav.dashboard, V.nav.requests, V.nav.calendar, V.nav.bookings]);
    await expect(liens(page, V.aside.navLabel)).toHaveText([V.nav.requests, V.nav.calendar, V.nav.bookings]);
    await page.getByRole("button", { name: MENU.trigger }).click();
    await expect(page.getByRole("menuitem")).toHaveText([S.menu.changePassword, S.menu.lock, S.menu.leave]);
    await page.keyboard.press("Escape");

    // 1. le tableau de bord : le parcours sur place, jusqu'à la date bloquée
    await parcoursSurPlace(page);

    // 2. les demandes : accepter, refuser, annuler une visite
    await liens(page, V.nav.label).filter({ hasText: V.nav.requests }).click();
    const aAccepter = page.getByRole("listitem").filter({ hasText: "Acceptee Demandeur" });
    await aAccepter.getByRole("button", { name: V.requests.accept, exact: true }).click();
    await expect(aAccepter).toHaveCount(0, { timeout: 30_000 });
    const aRefuser = page.getByRole("listitem").filter({ hasText: "Refusee Demandeur" });
    await aRefuser.getByRole("button", { name: V.requests.decline, exact: true }).click();
    await expect(aRefuser.getByRole("button", { name: V.requests.decline, exact: true })).toHaveCount(0, { timeout: 30_000 });
    const visite = page.getByRole("listitem").filter({ has: page.getByRole("button", { name: V.visits.cancel, exact: true }) });
    await visite.getByRole("button", { name: V.visits.cancel, exact: true }).click();
    await expect(page.getByText(V.visits.cancelled, { exact: true })).toBeVisible({ timeout: 30_000 });

    // 3. le calendrier : lecture
    await liens(page, V.nav.label).filter({ hasText: V.nav.calendar }).click();
    await expect(page.locator("table.cal-grid")).toBeVisible({ timeout: 30_000 });

    // 4. les réservations : annuler une date verrouillée
    await liens(page, V.nav.label).filter({ hasText: V.nav.bookings }).click();
    const verrouillee = page.getByRole("listitem").filter({ hasText: "Acceptee Demandeur" });
    await verrouillee.getByRole("button", { name: V.requests.cancel, exact: true }).click();
    await expect(verrouillee).toHaveCount(0, { timeout: 30_000 });

    // 5. les écrans fermés, par leur adresse : un refus, la page non montée
    for (const chemin of ["/salles", "/salles/nouvelle", `/salles/${salle.id}`, "/compte"]) {
      await page.goto(`${PRO}${chemin}`);
      await expect(page.getByRole("heading", { name: REFUS.title }), chemin).toBeVisible({ timeout: 30_000 });
      await expect(page.getByRole("link", { name: REFUS.back }), chemin).toBeVisible();
    }

    // ⛔ R-5 : aucune action n'a rencontré de refus — et les écritures attendues ont bien eu lieu (le détecteur n'est pas aveugle)
    expect(trafic.refus).toEqual([]);
    for (const attendu of [
      /^POST \/api\/v1\/pro\/clients\/lookup$/,
      /^POST \/api\/v1\/pro\/clients$/,
      /^POST \/api\/v1\/venues\/[^/]+\/quotes$/,
      /^POST \/api\/v1\/quotes\/[^/]+\/deliver$/,
      /^POST \/api\/v1\/quotes\/[^/]+\/convert$/,
      /^POST \/api\/v1\/pro\/bookings\/[^/]+\/accept$/,
      /^POST \/api\/v1\/pro\/bookings\/[^/]+\/decline$/,
      /^DELETE \/api\/v1\/pro\/venues\/[^/]+\/visit-bookings\/[^/]+$/,
      /^POST \/api\/v1\/pro\/bookings\/[^/]+\/cancel$/
    ]) {
      expect(trafic.ecritures.some((e) => attendu.test(e)), `écriture attendue ${attendu} ; observées : ${trafic.ecritures.join(" · ")}`).toBe(true);
    }
  } finally {
    await poste.contexte.close();
  }
});

test("D-2 — le MANAGER voit tout : cinq entrées, le menu complet, chaque écran s'ouvre sans un refus", async ({ browser }) => {
  const salle = await createPublishedVenue();
  const poste = await allumer(browser, salle);
  try {
    const page = await poste.contexte.newPage();
    const trafic = observer(page);
    await page.goto(`${PRO}/`);
    await expect(page.locator(ENTETE)).toBeVisible({ timeout: 30_000 });
    await expect(liens(page, V.nav.label)).toHaveText([V.nav.dashboard, V.nav.myVenue, V.nav.requests, V.nav.calendar, V.nav.bookings]);
    await page.getByRole("button", { name: MENU.trigger }).click();
    await expect(page.getByRole("menuitem")).toHaveText([V.list.new, MENU.settings, S.menu.changePassword, S.menu.lock, S.menu.leave]);
    await page.keyboard.press("Escape");
    for (const chemin of ["/salles", "/salles/nouvelle", `/salles/${salle.id}`, "/demandes", "/calendrier", "/reservations", "/compte"]) {
      await page.goto(`${PRO}${chemin}`);
      await expect(page.locator(ENTETE), chemin).toBeVisible({ timeout: 30_000 });
      await expect(page.getByRole("heading", { name: REFUS.title }), chemin).toHaveCount(0);
    }
    expect(trafic.refus).toEqual([]);
  } finally {
    await poste.contexte.close();
  }
});
