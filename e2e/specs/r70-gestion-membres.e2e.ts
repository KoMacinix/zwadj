import { expect, test, type Browser, type BrowserContext, type Locator, type Page } from "@playwright/test";
import { Client } from "pg";
import ar from "../../packages/i18n/messages/ar.json";
import fr from "../../packages/i18n/messages/fr.json";
import { formatInstantDate } from "../../packages/types/src/intl-locale";
import { API, DATABASE_URL, PRO } from "../playwright.config";
import { accessTokenOf, createPublishedVenue, loginContext, seedReferentials, type Account } from "../fixtures/harness";

/**
 * RANG 70 (D368), LOT L36-4e — LA GESTION DES MEMBRES, DANS UN VRAI NAVIGATEUR, SUR LA BASE JETABLE `zwadj_e2e` (scénarios e puis d du cadrage de D358 ; R-5).
 *
 * La couche est allumée par l'API (K-14, un moyen du test) ; TOUT le reste passe par les écrans.
 *  · E-1 (scénario e) : le Manager voit sa liste ; sur sa ligne, ni « Réinitialiser » ni « Désactiver » ; il crée un employé, note le temporaire et ne le revoit plus (retour, avance, rechargement, adresse, stockage) ;
 *          un nom déjà pris est refusé ; il réinitialise (boîte, nouveau temporaire) ; il désactive (boîte « définitif ») ; puis « jamais zéro Manager » : le refus du SERVEUR, obtenu par la course FORCÉE (le Manager
 *          désactivé ailleurs, écriture NON validée tenue dans la base jetable avec le verrou du profil, entre le passage du garde et le comptage — patron de `row-lock.ts`, D354), s'écrit près de la ligne ; le Manager,
 *          désactivé, est alors mis dehors. ⚠ Aucun clic d'une seule personne ne peut produire ce refus (sa propre ligne n'a pas de bouton).
 *  · E-2 (scénario d) : un employé créé PAR L'ÉCRAN s'identifie, change son mot de passe, et AUCUNE entrée de son application ne répond 403 ni 401.
 *  · E-3 (ME-8) : en arabe à 360 px, la liste (un nom de 40 caractères), le formulaire, la boîte et l'écran du temporaire ne débordent pas ; le temporaire se lit de gauche à droite.
 * ⚠ La PREMIÈRE assertion de chaque test attend le bouton « Ajouter un membre » : avant le code, son rouge est une assertion web-first expirée (D323), pas un plantage sur un texte absent du catalogue.
 * ⚠ Les libellés viennent des CATALOGUES ; les noms et mots de passe sont des constantes de TEST jetables ; les temporaires sont tirés par l'API sur la base jetable et ne sont écrits dans aucun journal par ce test.
 */
type Textes = Record<
  | "add" | "accountName" | "create" | "you" | "neverLoggedIn" | "stateMustChange" | "stateDisabled" | "reset" | "disable" | "resetTitle" | "resetBody" | "resetCta"
  | "disableTitle" | "disableBody" | "disableCta" | "secretSend" | "secretExpiry",
  string
>;
const lireTextes = (catalogue: typeof fr): Textes =>
  (catalogue.staff.ui as unknown as { members?: Textes }).members ?? (new Proxy({}, { get: (_c, cle) => `(texte absent : ${String(cle)})` }) as Textes);
const S = fr.staff.ui;
const M = lireTextes(fr);
const V = fr.venue.ui;
const MENU = fr.account.ui.menu;
const MANAGER = "Responsable e2e R70";
const EMPLOYE = "Caisse e2e R70";
const SECOND = "Second e2e R70";
const SECRET_MANAGER = "Zx9-e2e-membres-R70";
const SECRET_EMPLOYE = "Qy7-e2e-membres-R70";
const ENTETE = "header.site-header";
const TEMPORAIRE = /^[A-HJKMNP-Z2-9]{12}$/;
const avec = (modele: string, valeurs: Record<string, string>) => Object.entries(valeurs).reduce((s, [cle, v]) => s.replace(`{${cle}}`, v), modele);

test.beforeAll(() => {
  seedReferentials();
});

const entetes = (jeton: string) => ({ authorization: `Bearer ${jeton}` });

async function allumer(browser: Browser, pro: Account, options: { viewport?: { width: number; height: number }; lang?: "ar" } = {}): Promise<{ contexte: BrowserContext; jeton: string }> {
  const contexte = await browser.newContext({ viewport: options.viewport ?? { width: 1280, height: 900 } });
  if (options.lang !== undefined) {
    await contexte.addInitScript((l) => {
      window.localStorage.setItem("zwadj.pro.lang", l);
    }, options.lang);
  }
  await loginContext(contexte, pro);
  const jeton = await accessTokenOf(pro);
  const activation = await contexte.request.post(`${API}/api/v1/pro/staff/activate`, { headers: entetes(jeton), data: { accountName: MANAGER, password: SECRET_MANAGER } });
  expect(activation.status(), await activation.text()).toBe(201);
  return { contexte, jeton };
}

const sectionEquipe = (page: Page, titre: string = S.team.title) => page.getByRole("heading", { name: titre, exact: true }).locator("xpath=ancestor::section[1]");
const ligne = (section: Locator, nom: string) => section.getByRole("listitem").filter({ hasText: nom });

/** Le secret est-il QUELQUE PART pour un lecteur de la page : texte, attribut, champ, adresse, historique, stockage, cookie ? */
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

/** Crée un membre par l'écran et rend le temporaire et son échéance, lus de la réponse et de l'écran (qui doivent s'accorder). L'écran du secret reste ouvert. */
async function creerParLEcran(page: Page, nom: string, role: string): Promise<{ temporaire: string; expire: string }> {
  const section = sectionEquipe(page);
  await section.getByRole("button", { name: M.add, exact: true }).click();
  await section.getByLabel(M.accountName, { exact: true }).fill(nom);
  await section.getByRole("radio", { name: role, exact: true }).check();
  const reponse = page.waitForResponse((r) => r.url().endsWith("/api/v1/pro/staff/members") && r.request().method() === "POST");
  await section.getByRole("button", { name: M.create, exact: true }).click();
  const r = await reponse;
  expect(r.status(), await r.text()).toBe(201);
  const corps = (await r.json()) as { temporaryPassword: string; temporaryPasswordExpiresAt: string };
  const valeur = page.locator(".staff-secret-value");
  await expect(valeur).toBeVisible({ timeout: 30_000 });
  await expect(valeur).toHaveText(corps.temporaryPassword);
  return { temporaire: corps.temporaryPassword, expire: corps.temporaryPasswordExpiresAt };
}
const noter = (page: Page) => page.getByRole("button", { name: S.secret.ack, exact: true }).click();

async function sql<T extends Record<string, unknown>>(texte: string, valeurs: unknown[] = []): Promise<T[]> {
  const db = new Client({ connectionString: DATABASE_URL });
  await db.connect();
  try {
    return (await db.query<T>(texte, valeurs)).rows;
  } finally {
    await db.end();
  }
}
const membre = async (pro: Account, nom: string) => {
  const [l] = await sql<{ id: string; profil: string; status: string }>(
    `SELECT m.id::text AS id, m.pro_profile_id::text AS profil, m.status::text AS status FROM pro_staff_members m
       JOIN pro_profiles p ON p.id = m.pro_profile_id JOIN users u ON u.id = p.user_id WHERE u.email = $1 AND m.account_name = $2`,
    [pro.email, nom]
  );
  expect(l, `membre « ${nom} » introuvable`).toBeTruthy();
  return l as { id: string; profil: string; status: string };
};

test("E-1 — scénario e : créer un employé, noter, ne plus revoir ; réinitialiser ; désactiver ; « jamais zéro Manager » refusé par le serveur", async ({ browser }) => {
  test.setTimeout(180_000);
  const { pro } = await createPublishedVenue();
  const { contexte } = await allumer(browser, pro);
  const page = await contexte.newPage();
  const ecritures: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("/api/v1/pro/staff/members") && r.method() !== "GET") ecritures.push(`${r.method()} ${new URL(r.url()).pathname}`);
  });
  try {
    await page.goto(`${PRO}/`);
    await expect(page.locator(ENTETE)).toBeVisible({ timeout: 30_000 });
    await page.getByRole("button", { name: MENU.trigger }).click();
    await page.getByRole("menuitem", { name: MENU.settings }).click();
    const section = sectionEquipe(page);
    await expect(section.getByRole("button", { name: M.add, exact: true })).toBeVisible({ timeout: 30_000 });

    // MA ligne : « Changer mon mot de passe », ni « Réinitialiser » ni « Désactiver »
    const moi = ligne(section, MANAGER);
    await expect(moi).toContainText(M.you);
    await expect(moi.getByRole("button", { name: S.menu.changePassword, exact: true })).toBeVisible();
    await expect(moi.getByRole("button", { name: M.reset, exact: true })).toHaveCount(0);
    await expect(moi.getByRole("button", { name: M.disable, exact: true })).toHaveCount(0);

    // créer : le temporaire UNE fois, un seul bouton, « Zwadj ne l'envoie à personne », l'échéance au fuseau d'Alger
    const premier = await creerParLEcran(page, EMPLOYE, S.pin.roleEmployee);
    expect(premier.temporaire).toMatch(TEMPORAIRE);
    await expect(page.locator(".staff-secret")).toContainText(M.secretSend);
    await expect(page.locator(".staff-secret")).toContainText(avec(M.secretExpiry, { date: formatInstantDate(premier.expire, "fr") }));
    await expect(page.locator(".staff-secret button")).toHaveCount(1);
    expect(await partout(page, premier.temporaire)).toEqual(["texte"]);
    await noter(page);
    const employe = ligne(section, EMPLOYE);
    await expect(employe).toContainText(M.stateMustChange);
    await expect(employe).toContainText(M.neverLoggedIn);
    await expect(employe).toContainText(S.pin.roleEmployee);
    expect(await partout(page, premier.temporaire)).toEqual([]);
    await page.goBack();
    await expect(page.locator(ENTETE)).toBeVisible({ timeout: 30_000 });
    expect(await partout(page, premier.temporaire)).toEqual([]);
    await page.goForward();
    await expect(ligne(sectionEquipe(page), EMPLOYE)).toBeVisible({ timeout: 30_000 });
    expect(await partout(page, premier.temporaire)).toEqual([]);
    await page.reload();
    await expect(ligne(sectionEquipe(page), EMPLOYE)).toBeVisible({ timeout: 30_000 });
    expect(await partout(page, premier.temporaire)).toEqual([]);
    await expect(page.locator(".staff-secret-value")).toHaveCount(0);

    // un nom déjà pris est refusé, au serveur
    await section.getByRole("button", { name: M.add, exact: true }).click();
    await section.getByLabel(M.accountName, { exact: true }).fill(EMPLOYE);
    await section.getByRole("radio", { name: S.pin.roleEmployee, exact: true }).check();
    await section.getByRole("button", { name: M.create, exact: true }).click();
    await expect(section.getByText(fr.staff.errors.accountNameTaken)).toBeVisible({ timeout: 30_000 });
    await section.getByRole("button", { name: S.team.cancel, exact: true }).click();

    // réinitialiser : la boîte ; « Annuler » n'appelle rien ; confirmer rend un NOUVEAU temporaire
    const avantReset = ecritures.length;
    await employe.getByRole("button", { name: M.reset, exact: true }).click();
    const boiteReset = page.getByRole("dialog", { name: avec(M.resetTitle, { name: EMPLOYE }) });
    await expect(boiteReset).toContainText(M.resetBody);
    await boiteReset.getByRole("button", { name: S.team.cancel, exact: true }).click();
    await expect(boiteReset).toHaveCount(0);
    expect(ecritures.length).toBe(avantReset);
    await employe.getByRole("button", { name: M.reset, exact: true }).click();
    await boiteReset.getByRole("button", { name: M.resetCta, exact: true }).click();
    const valeur = page.locator(".staff-secret-value");
    await expect(valeur).toBeVisible({ timeout: 30_000 });
    const second = ((await valeur.textContent()) ?? "").trim();
    expect(second).toMatch(TEMPORAIRE);
    expect(second).not.toBe(premier.temporaire);
    await noter(page);
    await expect(employe).toContainText(M.stateMustChange);
    expect(await partout(page, second)).toEqual([]);

    // désactiver : la boîte dit « définitif » ; la ligne le montre et n'offre plus rien ; la base le dit
    await employe.getByRole("button", { name: M.disable, exact: true }).click();
    const boiteDesactive = page.getByRole("dialog", { name: avec(M.disableTitle, { name: EMPLOYE }) });
    await expect(boiteDesactive).toContainText(M.disableBody);
    await boiteDesactive.getByRole("button", { name: M.disableCta, exact: true }).click();
    await expect(employe).toContainText(M.stateDisabled, { timeout: 30_000 });
    await expect(employe.getByRole("button")).toHaveCount(0);
    expect((await membre(pro, EMPLOYE)).status).toBe("DISABLED");

    // « jamais zéro Manager » : un second responsable, puis la course forcée
    await creerParLEcran(page, SECOND, S.pin.roleManager);
    await noter(page);
    const deux = ligne(section, SECOND);
    await expect(deux.getByRole("button", { name: M.disable, exact: true })).toBeVisible();
    const lui = await membre(pro, MANAGER);
    const verrou = new Client({ connectionString: DATABASE_URL });
    await verrou.connect();
    let relacher: () => void = () => undefined;
    const retenue = new Promise<void>((resolve) => (relacher = resolve));
    await page.route(/\/api\/v1\/pro\/staff\/members$/, async (route) => {
      if (route.request().method() === "GET") await retenue;
      await route.continue();
    });
    try {
      await verrou.query("BEGIN");
      await verrou.query(`SELECT id FROM pro_profiles WHERE id = $1::uuid FOR UPDATE`, [lui.profil]);
      await verrou.query(`UPDATE pro_staff_members SET status = 'DISABLED', disabled_at = now() WHERE id = $1::uuid`, [lui.id]);
      await deux.getByRole("button", { name: M.disable, exact: true }).click();
      const refus = page.waitForResponse((r) => /\/api\/v1\/pro\/staff\/members\/[^/]+\/disable$/.test(new URL(r.url()).pathname));
      await page.getByRole("dialog", { name: avec(M.disableTitle, { name: SECOND }) }).getByRole("button", { name: M.disableCta, exact: true }).click();
      // la requête a passé le garde et attend le verrou du profil : c'est là, et pas ailleurs, que « jamais zéro Manager » se juge
      await expect
        .poll(async () => (await sql<{ n: number }>(`SELECT count(*)::int AS n FROM pg_stat_activity WHERE datname = current_database() AND wait_event_type = 'Lock'`))[0]?.n ?? 0, { timeout: 20_000 })
        .toBeGreaterThanOrEqual(1);
      await verrou.query("COMMIT");
      expect((await refus).status()).toBe(409);
      await expect(deux.getByRole("alert")).toHaveText(fr.staff.errors.lastManager, { timeout: 30_000 });
    } finally {
      relacher();
      await verrou.query("ROLLBACK").catch(() => undefined);
      await verrou.end();
    }
    // le responsable, désactivé ailleurs, est mis dehors à la relecture ; le second est resté actif
    await expect(page.locator(ENTETE)).toBeHidden({ timeout: 30_000 });
    expect((await membre(pro, SECOND)).status).toBe("ACTIVE");
  } finally {
    await contexte.close();
  }
});

test("E-2 — scénario d : un employé créé PAR L'ÉCRAN s'identifie, change son mot de passe, et AUCUNE entrée ne répond 401 ni 403", async ({ browser }) => {
  test.setTimeout(180_000);
  const { pro } = await createPublishedVenue();
  const { contexte } = await allumer(browser, pro);
  const page = await contexte.newPage();
  const refus: string[] = [];
  page.on("response", (r) => {
    if (r.url().includes("/api/v1/") && (r.status() === 401 || r.status() === 403)) refus.push(`${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`);
  });
  try {
    await page.goto(`${PRO}/compte`);
    await expect(sectionEquipe(page).getByRole("button", { name: M.add, exact: true })).toBeVisible({ timeout: 30_000 });
    const { temporaire } = await creerParLEcran(page, EMPLOYE, S.pin.roleEmployee);
    await noter(page);

    // le responsable verrouille ; l'employé s'identifie avec le temporaire, note son PIN, change son mot de passe
    await page.getByRole("button", { name: MENU.trigger }).click();
    await page.getByRole("menuitem", { name: S.menu.lock }).click();
    await page.getByText(S.pin.usePassword).click({ timeout: 30_000 });
    await page.getByLabel(S.entry.accountName).fill(EMPLOYE);
    await page.getByLabel(S.entry.password).fill(temporaire);
    await page.getByRole("button", { name: S.entry.submit }).click();
    await expect(page.getByText(S.secret.pinTitle)).toBeVisible({ timeout: 30_000 });
    await noter(page);
    // les champs se cherchent DANS l'écran du changement : l'application masquée peut porter les mêmes libellés (la page Compte d'un responsable)
    const changement = page.locator(".staff-card");
    await expect(changement.getByRole("heading", { name: S.password.title })).toBeVisible({ timeout: 30_000 });
    await changement.getByLabel(S.password.current, { exact: true }).fill(temporaire);
    await changement.getByLabel(S.password.new, { exact: true }).fill(SECRET_EMPLOYE);
    await changement.getByLabel(S.password.confirm, { exact: true }).fill(SECRET_EMPLOYE);
    await changement.getByRole("button", { name: S.password.submit, exact: true }).click();
    await expect(page.locator(ENTETE)).toBeVisible({ timeout: 30_000 });

    // l'application de l'employé : chaque entrée, sans un seul refus
    refus.length = 0;
    await page.goto(`${PRO}/`);
    await expect(page.locator("#wk-question")).toHaveText(V.walkin.qContact, { timeout: 30_000 });
    const nav = page.getByRole("navigation", { name: V.nav.label, exact: true });
    await expect(nav.getByRole("link")).toHaveText([V.nav.dashboard, V.nav.requests, V.nav.calendar, V.nav.bookings]);
    await nav.getByRole("link", { name: V.nav.requests, exact: true }).click();
    await expect(page.getByRole("heading", { name: V.requests.title }).first()).toBeVisible({ timeout: 30_000 });
    await nav.getByRole("link", { name: V.nav.calendar, exact: true }).click();
    await expect(page.locator("table.cal-grid")).toBeVisible({ timeout: 30_000 });
    await nav.getByRole("link", { name: V.nav.bookings, exact: true }).click();
    await expect(page.getByRole("heading", { name: V.requests.title }).first()).toBeVisible({ timeout: 30_000 });
    await nav.getByRole("link", { name: V.nav.dashboard, exact: true }).click();
    await expect(page.locator("#wk-question")).toBeVisible({ timeout: 30_000 });
    await page.getByRole("button", { name: MENU.trigger }).click();
    await expect(page.getByRole("menuitem")).toHaveText([S.menu.changePassword, S.menu.lock, S.menu.leave]);
    await page.getByRole("menuitem", { name: S.menu.changePassword }).click();
    await expect(page.getByRole("dialog", { name: S.password.title })).toBeVisible();
    await page.keyboard.press("Escape");
    await page.waitForLoadState("networkidle");
    expect(refus).toEqual([]);
  } finally {
    await contexte.close();
  }
});

test("E-3 — en arabe à 360 px : la liste, le formulaire, la boîte et le temporaire ne débordent pas ; le temporaire se lit de gauche à droite", async ({ browser }) => {
  const AR = ar.staff.ui;
  const MAR = lireTextes(ar as unknown as typeof fr);
  const LONG = "W".repeat(40);
  const { pro } = await createPublishedVenue();
  const { contexte, jeton } = await allumer(browser, pro, { viewport: { width: 360, height: 780 }, lang: "ar" });
  const creation = await contexte.request.post(`${API}/api/v1/pro/staff/members`, { headers: entetes(jeton), data: { accountName: LONG, role: "EMPLOYEE" } });
  expect(creation.status(), await creation.text()).toBe(201);
  const page = await contexte.newPage();
  const deborde = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  try {
    await page.goto(`${PRO}/compte`);
    const section = sectionEquipe(page, AR.team.title);
    await expect(section.getByRole("button", { name: MAR.add, exact: true })).toBeVisible({ timeout: 30_000 });
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    const long = ligne(section, LONG);
    await expect(long).toBeVisible();
    expect(await deborde()).toBeLessThanOrEqual(0);
    await section.getByRole("button", { name: MAR.add, exact: true }).click();
    await expect(section.getByLabel(MAR.accountName, { exact: true })).toBeVisible();
    expect(await deborde()).toBeLessThanOrEqual(0);
    await section.getByRole("button", { name: AR.team.cancel, exact: true }).click();
    await long.getByRole("button", { name: MAR.reset, exact: true }).click();
    const boite = page.getByRole("dialog");
    await expect(boite).toBeVisible();
    expect(await deborde()).toBeLessThanOrEqual(0);
    await boite.getByRole("button", { name: MAR.resetCta, exact: true }).click();
    const valeur = page.locator(".staff-secret-value");
    await expect(valeur).toBeVisible({ timeout: 30_000 });
    await expect(valeur).toHaveAttribute("dir", "ltr");
    const boiteDuSecret = await valeur.boundingBox();
    expect(boiteDuSecret).not.toBeNull();
    expect((boiteDuSecret?.x ?? -1) >= 0 && (boiteDuSecret?.x ?? 0) + (boiteDuSecret?.width ?? 999) <= 360).toBe(true);
    expect(await deborde()).toBeLessThanOrEqual(0);
  } finally {
    await contexte.close();
  }
});
