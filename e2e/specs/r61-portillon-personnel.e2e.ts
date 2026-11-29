import { expect, test, type Browser, type Page } from "@playwright/test";
import { Client } from "pg";
import fr from "../../packages/i18n/messages/fr.json";
import { API, DATABASE_URL, PRO } from "../playwright.config";
import { accessTokenOf, apiCall, createPublishedVenue, createVerifiedAccount, loginContext, NetworkCounter, seedReferentials, type Account } from "../fixtures/harness";

/**
 * RANG 61 (D359), LOT L36-4a — LE PORTILLON DU PERSONNEL PAR MOT DE PASSE : LE CHEMIN RÉEL, DANS UN VRAI NAVIGATEUR.
 *
 * ⛔ AUCUN ÉCRAN du produit n'allume la couche dans ce lot (R-1, R-8 : l'activation est le lot c). Le seul moyen de l'allumer est l'API (`POST /pro/staff/activate`), et c'est un moyen du TEST, sur la base
 * jetable de l'e2e (`zwadj_e2e`) — jamais un moyen du produit, et jamais sur la base de développement de Ko (R-7).
 *  · E-1 : la couche allumée par l'API, un pro se connecte (compte commun) ; l'écran « Profil du personnel » s'affiche et AUCUN élément de l'application n'est monté ; le Manager s'identifie (son PIN lui a été rendu à
 *          l'activation : la connexion n'en réémet pas) ; il crée un EMPLOYÉ (K-20), « Verrouiller » remet l'identification (l'application reste masquée) ; l'employé s'identifie avec son mot de passe TEMPORAIRE, change
 *          reçoit son PIN UNE fois (un seul bouton, chiffres de gauche à droite), puis change son mot de passe (obligatoire) ; le PIN n'est plus nulle part — ni dans la page, ni après un rechargement ;
 *          « Quitter ce poste » ferme la session du personnel (la ligne de la base dit `LOGOUT`) PUIS le compte commun ;
 *  · E-2 : ME-13 — couche éteinte au départ, allumée depuis un autre poste pendant la session : l'action suivante met dehors, « Profil du personnel », jamais « indisponible » ;
 *  · E-3 : couche éteinte, l'application est celle d'hier : AUCUN écran du personnel, et K-17 n'est lu qu'une fois par montage (le double montage de `StrictMode` compris).
 * ⚠ Les libellés viennent des CATALOGUES (l'autorité), jamais recopiés. Les noms et les mots de passe sont des constantes de TEST jetables, sans rapport avec une valeur réelle.
 */
const T = fr.staff.ui;
const MEMBRE = "Caisse e2e";
const SECRET_DU_MEMBRE = "Zx9-e2e-portillon-Q4";
const EMPLOYE = "Employe e2e";
const SECRET_DE_L_EMPLOYE = "Rw7-e2e-employe-K2";
const ENTETE = "header.site-header";

test.beforeAll(() => {
  seedReferentials();
});

/** Allume la couche par l'API (le moyen du test) : le Manager est créé avec son nom de compte et son mot de passe. */
async function allumeLaCouche(pro: Account): Promise<void> {
  const token = await accessTokenOf(pro);
  const activation = await apiCall("POST", "/pro/staff/activate", token, { accountName: MEMBRE, password: SECRET_DU_MEMBRE });
  expect([200, 201], activation.text).toContain(activation.status);
}

async function pageConnectee(browser: Browser, pro: Account, chemin = "/"): Promise<{ page: Page; fermer: () => Promise<void> }> {
  const contexte = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await loginContext(contexte, pro);
  const page = await contexte.newPage();
  await page.goto(`${PRO}${chemin}`);
  return { page, fermer: () => contexte.close() };
}

async function finsDeSession(email: string): Promise<string[]> {
  const db = new Client({ connectionString: DATABASE_URL });
  await db.connect();
  try {
    const { rows } = await db.query<{ end_reason: string | null }>(
      `SELECT s.end_reason::text AS end_reason
         FROM pro_staff_sessions s
         JOIN pro_staff_members m ON m.id = s.member_id
         JOIN pro_profiles p ON p.id = m.pro_profile_id
         JOIN users u ON u.id = p.user_id
        WHERE u.email = $1 AND s.ended_at IS NOT NULL
        ORDER BY s.created_at`,
      [email]
    );
    return rows.map((r) => r.end_reason ?? "");
  } finally {
    await db.end();
  }
}

test("E-1 — couche allumée : identification, mot de passe à changer, PIN rendu UNE fois, « Verrouiller », « Quitter ce poste »", async ({ browser }) => {
  const pro = await createVerifiedAccount("PRO");
  await allumeLaCouche(pro);
  const { page, fermer } = await pageConnectee(browser, pro);
  try {
    // l'écran d'identification du personnel ; AUCUN élément de l'application n'est monté
    await expect(page.getByText(T.entry.title)).toBeVisible({ timeout: 30_000 });
    await expect(page.locator(ENTETE)).toHaveCount(0);

    // un mauvais mot de passe : UN message, et l'aide permanente reste là
    await page.getByLabel(T.entry.accountName).fill(MEMBRE);
    await page.getByLabel(T.entry.password).fill("mauvais-mot-de-passe-1");
    await page.getByRole("button", { name: T.entry.submit }).click();
    await expect(page.getByText(fr.staff.errors.invalidCredentials)).toBeVisible();
    await expect(page.getByText(T.entry.help)).toBeVisible();

    // le bon : le Manager a déjà son PIN (rendu une fois par l'activation, à l'appelant de l'API) — la connexion n'en réémet pas, l'application s'ouvre
    await page.getByLabel(T.entry.password).fill(SECRET_DU_MEMBRE);
    await page.getByRole("button", { name: T.entry.submit }).click();
    await expect(page.locator(ENTETE)).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText(T.secret.pinTitle)).toHaveCount(0);

    // le Manager crée un EMPLOYÉ (K-20) par la session du navigateur : le mot de passe temporaire est rendu à l'appelant, une fois
    const jeton = await accessTokenOf(pro);
    const creation = await page.context().request.post(`${API}/api/v1/pro/staff/members`, { headers: { authorization: `Bearer ${jeton}` }, data: { accountName: EMPLOYE, role: "EMPLOYEE" } });
    expect(creation.status(), await creation.text()).toBe(201);
    const temporaire = ((await creation.json()) as { temporaryPassword: string }).temporaryPassword;

    // « Verrouiller » : K-16, l'application reste dans la page, masquée ; l'identification revient
    await page.getByRole("button", { name: fr.account.ui.menu.trigger }).click();
    await page.getByRole("menuitem", { name: T.menu.lock }).click();
    // rang 62 (D360, L36-4b) : le poste est maintenant RECONNU (le Manager s'y est identifié) — l'écran de verrouillage offre le choix du membre et son PIN ; le formulaire du mot de passe est à un clic
    await expect(page.getByRole("dialog", { name: T.pin.lockedTitle })).toBeVisible();
    await expect(page.locator(ENTETE)).toBeHidden();
    await page.getByText(T.pin.usePassword).click();
    await expect(page.getByText(T.entry.title)).toBeVisible();

    // l'employé s'identifie avec son mot de passe TEMPORAIRE : le serveur lui rend son PIN (il n'en avait pas) — l'écran du secret vient AVANT le changement obligatoire (cadrage D358, P2)
    await page.getByLabel(T.entry.accountName).fill(EMPLOYE);
    await page.getByLabel(T.entry.password).fill(temporaire);
    await page.getByRole("button", { name: T.entry.submit }).click();
    await expect(page.getByText(T.secret.pinTitle)).toBeVisible();
    const valeur = page.locator(".staff-secret-value");
    const pin = ((await valeur.textContent()) ?? "").trim();
    expect(pin).toMatch(/^[0-9]{4}$/);
    expect(await valeur.getAttribute("dir")).toBe("ltr");
    await expect(page.locator("main button")).toHaveCount(1);
    await expect(page.locator(ENTETE)).toBeHidden();

    // « Je l'ai noté » : le PIN disparaît ; le changement de mot de passe est OBLIGATOIRE, l'application n'est pas atteignable
    await page.getByRole("button", { name: T.secret.ack }).click();
    await expect(page.getByRole("heading", { name: T.password.title })).toBeVisible();
    expect(await page.content()).not.toContain(pin);
    await expect(page.locator(ENTETE)).toBeHidden();
    await page.getByLabel(T.password.current, { exact: true }).fill(temporaire);
    await page.getByLabel(T.password.new, { exact: true }).fill(SECRET_DE_L_EMPLOYE);
    await page.getByLabel(T.password.confirm, { exact: true }).fill(SECRET_DE_L_EMPLOYE);
    await page.getByRole("button", { name: T.password.submit }).click();

    // le PIN est déjà valable : le changement n'en rend pas un second, l'application s'ouvre ; le PIN n'est plus nulle part
    await expect(page.locator(ENTETE)).toBeVisible();
    await expect(page.getByText(T.secret.pinTitle)).toHaveCount(0);
    expect(await page.content()).not.toContain(pin);
    expect(page.url()).not.toContain(pin);

    // un rechargement : la session du personnel est restaurée (cookie), le PIN n'est PAS rendu de nouveau
    await page.reload();
    await expect(page.locator(ENTETE)).toBeVisible({ timeout: 30_000 });
    expect(await page.content()).not.toContain(pin);
    await expect(page.getByText(T.secret.pinTitle)).toHaveCount(0);

    // « Quitter ce poste » : K-16 PUIS le compte commun
    await page.getByRole("button", { name: fr.account.ui.menu.trigger }).click();
    await page.getByRole("menuitem", { name: T.menu.leave }).click();
    await expect(page.getByLabel(fr.auth.ui.login.email)).toBeVisible({ timeout: 30_000 });
    // la session du Manager (« Verrouiller ») et celle de l'employé (« Quitter ce poste ») se sont terminées par LOGOUT
    expect((await finsDeSession(pro.email)).filter((fin) => fin === "LOGOUT").length).toBeGreaterThanOrEqual(2);
  } finally {
    await fermer();
  }
});

test("E-2 — ME-13 : couche allumée depuis un autre poste PENDANT la session — l'action suivante met dehors, jamais « indisponible »", async ({ browser }) => {
  const { pro } = await createPublishedVenue();
  const { page, fermer } = await pageConnectee(browser, pro);
  try {
    await expect(page.locator(ENTETE)).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText(T.entry.title)).toHaveCount(0);
    // l'autre poste allume la couche
    await allumeLaCouche(pro);
    // le prochain appel protégé de cette fenêtre est REFUSÉ : l'onglet « Demandes » lit ses demandes
    await page.getByLabel(fr.venue.ui.nav.label).getByRole("link", { name: fr.venue.ui.nav.requests }).click();
    await expect(page.getByText(T.entry.title)).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText(T.unknown.title)).toHaveCount(0);
    await expect(page.getByText(T.errors.outage)).toHaveCount(0);
    // l'application reste dans la page, masquée : aucun de ses éléments n'est visible
    await expect(page.locator(ENTETE)).toBeHidden();
  } finally {
    await fermer();
  }
});

test("E-3 — couche éteinte : aucun écran du personnel, K-17 lu une fois par montage, l'application d'hier", async ({ browser }) => {
  const pro = await createVerifiedAccount("PRO");
  const contexte = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  try {
    await loginContext(contexte, pro);
    const page = await contexte.newPage();
    const reseau = NetworkCounter.watch(page);
    await page.goto(`${PRO}/`);
    await expect(page.locator(ENTETE)).toBeVisible({ timeout: 30_000 });
    await page.waitForLoadState("networkidle");
    // `StrictMode` double le montage des effets en développement : au plus DEUX lectures, jamais une par rendu
    const lectures = reseau.count("/api/v1/pro/staff/session");
    expect(lectures, `appels observés :\n${reseau.dump()}`).toBeGreaterThanOrEqual(1);
    expect(lectures, `appels observés :\n${reseau.dump()}`).toBeLessThanOrEqual(2);
    // aucune autre route du personnel n'est appelée
    expect(reseau.apiFootprint().filter((c) => c.includes("/pro/staff/") && !c.includes("/pro/staff/session"))).toEqual([]);
    await expect(page.getByText(T.entry.title)).toHaveCount(0);
    await expect(page.getByText(T.unknown.title)).toHaveCount(0);
    reseau.dispose();
  } finally {
    await contexte.close();
  }
});
