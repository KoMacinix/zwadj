import { expect, test, type Browser, type BrowserContext, type Locator, type Page } from "@playwright/test";
import { Client } from "pg";
import fr from "../../packages/i18n/messages/fr.json";
import { API, DATABASE_URL, PRO } from "../playwright.config";
import { accessTokenOf, createPublishedVenue, loginContext, seedReferentials, type Account } from "../fixtures/harness";

/**
 * Rang 71 (D369, L36-3c) — LA FIN DE SESSION CÔTÉ SERVEUR, ET DEUX TROUS DU VERROU, DANS UN VRAI NAVIGATEUR (Chromium de Playwright ; la pile e2e : API compilée, Pro et Client en serveurs de développement ; base jetable `zwadj_e2e`).
 *
 *  · E-1 — (A), ME-15 : K-16 interrompu par le navigateur de test, « Quitter ce poste », le MÊME compte se reconnecte sur le MÊME navigateur : l'écran REDEMANDE qui l'utilise (le choix du membre et le PIN), l'application
 *          ne s'ouvre pas, K-17 ne rend aucun membre ; la réponse de la déconnexion EFFACE le cookie du membre ; la base dit `LOGOUT`. C'est le bras (a) de D361 (`docs/preuves/D361/me15/`), RENVERSÉ ;
 *  · E-2 — (C) : la boîte « Changer mon mot de passe » du MENU, ouverte, puis la session vieillie au-delà de l'inactivité et la fenêtre qui reprend le focus : l'écran de verrouillage, et la boîte n'est plus dans le
 *          document — ni après le retour du même membre ;
 *  · E-3 — (D) : le temporaire d'un membre créé par l'écran, puis « Verrouiller » sans l'avoir noté : il n'est nulle part pendant le verrou ; le MÊME responsable revient par son PIN : la phrase « non noté,
 *          réinitialisez », jamais le temporaire ;
 *  · E-4 — (D) : le même temporaire, mais l'INACTIVITÉ couvre l'écran (l'application n'est PAS remontée) : il n'est nulle part, même dans le document masqué ; au retour, la phrase.
 * ⚠ La couche est allumée par l'API (un moyen de la mesure) ; les libellés viennent des CATALOGUES (le texte neuf est lu avec un repli « texte absent » : avant le code, le rouge est une assertion) ; les noms, mots de
 * passe et PIN sont des constantes de TEST jetables ou tirés par l'API sur la base jetable, et ne sont écrits dans aucun journal par ce test.
 */
const S = fr.staff.ui;
const MENU = fr.account.ui.menu;
const MEMBRES = (fr.staff.ui as unknown as { members?: Record<string, string | undefined> }).members ?? {};
const M = new Proxy(MEMBRES, { get: (cible, cle) => cible[String(cle)] ?? `(texte absent : ${String(cle)})` }) as Record<"add" | "accountName" | "create" | "secretLost", string>;
const MANAGER = "Responsable e2e R71";
const SECRET_MANAGER = "Zx9-e2e-fin-R71";
const NOUVEAU = "Accueil e2e R71";
const ENTETE = "header.site-header";
/** Au-delà des dix minutes d'inactivité de `STAFF_LIMITS` (le patron de `r62`) : l'horodatage est reculé dans la base jetable, jamais attendu. */
const AU_DELA_DE_L_INACTIVITE = 11;
const avec = (modele: string, valeurs: Record<string, string>) => Object.entries(valeurs).reduce((s, [cle, v]) => s.replace(`{${cle}}`, v), modele);

test.beforeAll(() => {
  seedReferentials();
});

const entetes = (jeton: string) => ({ authorization: `Bearer ${jeton}` });

/** Un poste où la couche est allumée par l'API : le Manager identifié, son PIN (rendu une fois par l'activation) gardé pour déverrouiller. */
async function posteActive(browser: Browser): Promise<{ contexte: BrowserContext; pro: Account; pin: string }> {
  const { pro } = await createPublishedVenue();
  const contexte = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await loginContext(contexte, pro);
  const activation = await contexte.request.post(`${API}/api/v1/pro/staff/activate`, { headers: entetes(await accessTokenOf(pro)), data: { accountName: MANAGER, password: SECRET_MANAGER } });
  expect(activation.status(), await activation.text()).toBe(201);
  const pin = ((await activation.json()) as { pin: string }).pin;
  return { contexte, pro, pin };
}

async function sql<T extends Record<string, unknown>>(texte: string, valeurs: unknown[] = []): Promise<T[]> {
  const db = new Client({ connectionString: DATABASE_URL });
  await db.connect();
  try {
    return (await db.query<T>(texte, valeurs)).rows;
  } finally {
    await db.end();
  }
}

/** Fait vieillir les sessions OUVERTES d'un compte de `minutes` d'inactivité (le patron de `r62`). */
async function vieillitLaSession(email: string, minutes: number): Promise<number> {
  const lignes = await sql<{ id: string }>(
    `UPDATE pro_staff_sessions s SET last_activity_at = now() - ($2 || ' minutes')::interval
       FROM pro_staff_members m JOIN pro_profiles p ON p.id = m.pro_profile_id JOIN users u ON u.id = p.user_id
      WHERE s.member_id = m.id AND s.ended_at IS NULL AND u.email = $1
      RETURNING s.id::text AS id`,
    [email, String(minutes)]
  );
  return lignes.length;
}

/** K-17, lu dans le pot de cookies du navigateur : le membre identifié, ou `null`. */
async function membreSelonK17(page: Page, pro: Account): Promise<string | null> {
  const reponse = await page.context().request.get(`${API}/api/v1/pro/staff/session`, { headers: entetes(await accessTokenOf(pro)) });
  expect(reponse.status()).toBe(200);
  const etat = (await reponse.json()) as { enabled: boolean; member: { accountName: string } | null };
  expect(etat.enabled).toBe(true);
  return etat.member?.accountName ?? null;
}

const retourFocus = (page: Page) => page.evaluate(() => window.dispatchEvent(new Event("focus")));
const ecranVerrouille = (page: Page) => page.getByRole("dialog", { name: S.pin.lockedTitle });
const boiteDuMotDePasse = (page: Page) => page.getByRole("dialog", { name: S.password.title });
const sectionEquipe = (page: Page): Locator => page.getByRole("heading", { name: S.team.title, exact: true }).locator("xpath=ancestor::section[1]");

/** Le temporaire est-il QUELQUE PART pour un lecteur de la page : texte, attribut, champ, adresse, historique, stockage, cookie ? (le patron de `r70`) */
async function partout(page: Page, valeur: string): Promise<string[]> {
  return page.evaluate((v) => {
    const ou: string[] = [];
    const marcheur = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_TEXT);
    for (let n = marcheur.nextNode(); n !== null; n = marcheur.nextNode()) if (n.textContent?.includes(v)) ou.push("texte");
    for (const el of Array.from(document.querySelectorAll("*"))) {
      for (const a of Array.from(el.attributes)) if (a.value.includes(v)) ou.push(`attribut ${a.name}`);
      if ((el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) && el.value.includes(v)) ou.push("champ");
    }
    if (location.href.includes(v)) ou.push("adresse");
    if (JSON.stringify(history.state ?? null).includes(v)) ou.push("historique");
    const stockage = (s: Storage) => Array.from({ length: s.length }, (_, i) => `${s.key(i)}=${s.getItem(s.key(i) ?? "")}`).join(";");
    if (stockage(localStorage).includes(v)) ou.push("localStorage");
    if (stockage(sessionStorage).includes(v)) ou.push("sessionStorage");
    if (document.cookie.includes(v)) ou.push("cookie");
    return ou;
  }, valeur);
}

/** Crée un membre par l'écran ; rend le temporaire lu dans la réponse ET à l'écran (qui doivent s'accorder). L'écran du secret reste ouvert. */
async function creerParLEcran(page: Page): Promise<string> {
  const section = sectionEquipe(page);
  await section.getByRole("button", { name: M.add, exact: true }).click();
  await section.getByLabel(M.accountName, { exact: true }).fill(NOUVEAU);
  await section.getByRole("radio", { name: S.pin.roleEmployee, exact: true }).check();
  const reponse = page.waitForResponse((r) => r.url().endsWith("/api/v1/pro/staff/members") && r.request().method() === "POST");
  await section.getByRole("button", { name: M.create, exact: true }).click();
  const r = await reponse;
  expect(r.status(), await r.text()).toBe(201);
  const temporaire = ((await r.json()) as { temporaryPassword: string }).temporaryPassword;
  await expect(page.locator(".staff-secret-value")).toHaveText(temporaire, { timeout: 30_000 });
  return temporaire;
}

/** Le PIN du Manager, tapé dans l'écran de verrouillage : le dernier chiffre envoie (S-301). */
async function deverrouille(page: Page, pin: string) {
  const champ = page.getByLabel(S.pin.label);
  await expect(champ).toBeVisible({ timeout: 30_000 });
  await champ.pressSequentially(pin);
  await expect(page.locator(ENTETE)).toBeVisible({ timeout: 30_000 });
}

test("E-1 — (A) ME-15 : K-16 en échec, « Quitter ce poste », reconnexion du MÊME compte sur le MÊME navigateur : l'écran REDEMANDE le membre, K-17 ne rend personne, la déconnexion a effacé le cookie du membre, la base dit LOGOUT", async ({ browser }) => {
  test.setTimeout(120_000);
  const { contexte, pro } = await posteActive(browser);
  const page = await contexte.newPage();
  let k16 = 0;
  await page.route("**/api/v1/pro/staff/logout", (route) => {
    k16 += 1;
    return route.abort();
  });
  try {
    await page.goto(`${PRO}/`);
    await expect(page.locator(ENTETE)).toBeVisible({ timeout: 30_000 });
    const deconnexion = page.waitForResponse((r) => new URL(r.url()).pathname === "/api/v1/auth/logout");
    await page.getByRole("button", { name: MENU.trigger }).click();
    await page.getByRole("menuitem", { name: S.menu.leave }).click();
    const reponse = await deconnexion;
    expect(reponse.status()).toBe(200);
    const poses = (await reponse.headersArray()).filter((h) => h.name.toLowerCase() === "set-cookie").map((h) => h.value);
    expect(poses.some((v) => /^zwadj_ss=;/.test(v)), "la réponse de la déconnexion du compte EFFACE le cookie du membre").toBe(true);
    // le MÊME compte de la salle, sur le MÊME navigateur
    const courriel = page.getByLabel(fr.auth.ui.login.email, { exact: true });
    await expect(courriel).toBeVisible({ timeout: 30_000 });
    await courriel.fill(pro.email);
    await page.getByLabel(fr.auth.ui.login.password, { exact: true }).fill(pro.password);
    await page.getByRole("button", { name: fr.auth.ui.login.submit }).click();
    await expect(page.getByLabel(S.pin.label)).toBeVisible({ timeout: 30_000 });
    await expect(page.locator(ENTETE)).toBeHidden();
    expect(k16, "K-16 a été tenté, et interrompu").toBe(1);
    expect(await membreSelonK17(page, pro), "le compte reconnecté n'agit au nom de personne").toBeNull();
    const fins = await sql<{ end_reason: string | null }>(
      `SELECT s.end_reason::text AS end_reason FROM pro_staff_sessions s JOIN pro_staff_members m ON m.id = s.member_id JOIN pro_profiles p ON p.id = m.pro_profile_id JOIN users u ON u.id = p.user_id
        WHERE u.email = $1 ORDER BY s.created_at`,
      [pro.email]
    );
    expect(fins.map((f) => f.end_reason), "la session du Manager est terminée par la déconnexion du compte").toEqual(["LOGOUT"]);
  } finally {
    await contexte.close();
  }
});

test("E-2 — (C) la boîte « Changer mon mot de passe » du MENU, ouverte : l'inactivité couvre l'écran — la boîte n'est plus dans le document, ni après le retour du même membre", async ({ browser }) => {
  test.setTimeout(120_000);
  const { contexte, pro, pin } = await posteActive(browser);
  const page = await contexte.newPage();
  try {
    await page.goto(`${PRO}/`);
    await expect(page.locator(ENTETE)).toBeVisible({ timeout: 30_000 });
    await page.getByRole("button", { name: MENU.trigger }).click();
    await page.getByRole("menuitem", { name: S.menu.changePassword }).click();
    await expect(boiteDuMotDePasse(page)).toBeVisible({ timeout: 30_000 });
    expect(await vieillitLaSession(pro.email, AU_DELA_DE_L_INACTIVITE)).toBeGreaterThanOrEqual(1);
    await retourFocus(page);
    await expect(ecranVerrouille(page)).toBeVisible({ timeout: 30_000 });
    await expect(boiteDuMotDePasse(page)).toHaveCount(0);
    await deverrouille(page, pin);
    await expect(boiteDuMotDePasse(page)).toHaveCount(0);
  } finally {
    await contexte.close();
  }
});

test("E-3 — (D) « Verrouiller » avant d'avoir noté le temporaire d'un membre créé par l'écran : il n'est NULLE PART pendant le verrou ; le MÊME responsable revient : la phrase « non noté, réinitialisez », jamais le temporaire", async ({ browser }) => {
  test.setTimeout(120_000);
  const { contexte, pin } = await posteActive(browser);
  const page = await contexte.newPage();
  try {
    await page.goto(`${PRO}/compte`);
    await expect(sectionEquipe(page).getByRole("button", { name: M.add, exact: true })).toBeVisible({ timeout: 30_000 });
    const temporaire = await creerParLEcran(page);
    await page.getByRole("button", { name: MENU.trigger }).click();
    await page.getByRole("menuitem", { name: S.menu.lock }).click();
    await expect(ecranVerrouille(page)).toBeVisible({ timeout: 30_000 });
    expect(await partout(page, temporaire)).toEqual([]);
    await deverrouille(page, pin);
    await expect(sectionEquipe(page).getByText(avec(M.secretLost, { name: NOUVEAU }))).toBeVisible({ timeout: 30_000 });
    expect(await partout(page, temporaire)).toEqual([]);
  } finally {
    await contexte.close();
  }
});

test("E-4 — (D) l'INACTIVITÉ couvre l'écran (l'application n'est pas remontée) pendant que le temporaire est affiché : il n'est nulle part, même dans le document masqué ; au retour, la phrase", async ({ browser }) => {
  test.setTimeout(120_000);
  const { contexte, pro, pin } = await posteActive(browser);
  const page = await contexte.newPage();
  try {
    await page.goto(`${PRO}/compte`);
    await expect(sectionEquipe(page).getByRole("button", { name: M.add, exact: true })).toBeVisible({ timeout: 30_000 });
    const temporaire = await creerParLEcran(page);
    expect(await vieillitLaSession(pro.email, AU_DELA_DE_L_INACTIVITE)).toBeGreaterThanOrEqual(1);
    await retourFocus(page);
    await expect(ecranVerrouille(page)).toBeVisible({ timeout: 30_000 });
    await expect.poll(() => partout(page, temporaire), { timeout: 10_000 }).toEqual([]);
    expect((await page.content()).includes(temporaire), "le document entier, masqué compris").toBe(false);
    await deverrouille(page, pin);
    await expect(sectionEquipe(page).getByText(avec(M.secretLost, { name: NOUVEAU }))).toBeVisible({ timeout: 30_000 });
    expect(await partout(page, temporaire), "le temporaire ne revient pas au même responsable").toEqual([]);
  } finally {
    await contexte.close();
  }
});
