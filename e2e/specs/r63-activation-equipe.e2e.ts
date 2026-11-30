import { expect, test, type Page } from "@playwright/test";
import { Client } from "pg";
import fr from "../../packages/i18n/messages/fr.json";
import { DATABASE_URL, PRO } from "../playwright.config";
import { createPublishedVenue, createVerifiedAccount, loginContext, seedReferentials } from "../fixtures/harness";
import { LOGIN_PATH } from "../../apps/pro/src/routes";

/**
 * RANG 63 (D361), LOT L36-4c — L'ACTIVATION PAR LE PROPRIÉTAIRE, LA SEULE PORTE DE LA COUCHE DU PERSONNEL : LE CHEMIN RÉEL, DANS UN VRAI NAVIGATEUR, SUR LA BASE JETABLE `zwadj_e2e`.
 *
 * ⛔ Ici, la couche s'allume par l'ÉCRAN — la section « Équipe » de la page Compte —, plus par l'API (c'était le moyen de test des lots a et b). Rien n'est écrit dans la base de développement de Ko.
 *  · E-1 (consigne, R-3) : Compte → « Équipe » → l'avertissement AVANT tout geste → le formulaire du responsable → la boîte de confirmation (qui redit l'avertissement ; AUCUN appel à K-14 avant « Confirmer ») → le PIN montré
 *          UNE fois → impossible à revoir (retour arrière, avance, rechargement, historique, stockage) → l'application ENTIÈRE pour le Manager, sans un seul refus 401 ni 403 → « Verrouiller » → le PIN → « Quitter ce
 *          poste » → la connexion du compte de la salle, puis celle du personnel par mot de passe ;
 *  · E-2 (consigne, R-3 ; LC-13) : un pro dont l'e-mail n'est PAS vérifié — la vérification retirée dans la base jetable APRÈS l'ouverture de la session, seul moyen d'y arriver (la connexion d'un PRO non vérifié est
 *          refusée) — voit une carte qui renvoie vers la section e-mail : ni formulaire, ni bouton, aucun appel à K-14.
 * ⚠ La PREMIÈRE assertion de chaque test compte les sections de la page Compte (cinq : les quatre d'hier et « Équipe », S-333) : elle ne lit aucun texte neuf, si bien que, AVANT le code, le rouge est cette assertion
 * web-first expirée (attendu 5, reçu 4) — une morsure lue (D323), pas un plantage sur un texte absent du catalogue.
 * ⚠ Les libellés viennent des CATALOGUES (l'autorité), jamais recopiés. Les noms, mots de passe et PIN sont des constantes de TEST jetables, sans rapport avec une valeur réelle.
 */
const T = fr.staff.ui;
const TEAM = fr.staff.ui.team;
const MANAGER = "Responsable e2e";
const SECRET_MANAGER = "Zx9-e2e-equipe-R63";
const ENTETE = "header.site-header";
const SECTIONS = "main.account-main > section";

test.beforeAll(() => {
  seedReferentials();
});

async function sql(texte: string, valeurs: unknown[] = []): Promise<void> {
  const db = new Client({ connectionString: DATABASE_URL });
  await db.connect();
  try {
    await db.query(texte, valeurs);
  } finally {
    await db.end();
  }
}

/** La section « Équipe » : la `<section>` qui porte son titre (aucun identifiant recopié). */
const sectionEquipe = (page: Page) => page.getByRole("heading", { name: TEAM.title, exact: true }).locator("xpath=ancestor::section[1]");

/** Le PIN est-il QUELQUE PART pour un lecteur de la page : un nœud de texte qui EST le PIN, la valeur d'un champ, l'adresse, l'état de l'historique, le stockage ? (Un nombre de quatre chiffres peut se trouver DANS un autre
 *  texte — une adresse e-mail de test porte un UUID — : on cherche un nœud dont le texte EST le PIN, la forme exacte sous laquelle l'écran du secret l'affiche.) */
async function pinQuelquePart(page: Page, pin: string): Promise<string[]> {
  return page.evaluate((p) => {
    const ou: string[] = [];
    const marcheur = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = marcheur.nextNode(); n !== null; n = marcheur.nextNode()) if (n.textContent?.trim() === p) ou.push("texte");
    for (const champ of Array.from(document.querySelectorAll("input"))) if (champ.value.includes(p)) ou.push("champ");
    if (location.href.includes(p)) ou.push("adresse");
    if (JSON.stringify(history.state ?? null).includes(p)) ou.push("historique");
    const stockage = (s: Storage) => Array.from({ length: s.length }, (_, i) => `${s.key(i)}=${s.getItem(s.key(i) ?? "")}`).join(";");
    if (stockage(localStorage).includes(p)) ou.push("localStorage");
    if (stockage(sessionStorage).includes(p)) ou.push("sessionStorage");
    return ou;
  }, pin);
}

test("E-1 — le chemin réel : l'avertissement, la confirmation, le PIN UNE fois et nulle part ensuite, l'application entière pour le Manager, « Verrouiller », « Quitter ce poste », la reconnexion par mot de passe", async ({ browser }) => {
  const { id: salle, pro } = await createPublishedVenue();
  const contexte = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await loginContext(contexte, pro);
  const page = await contexte.newPage();
  const refus: string[] = [];
  const ecritures: string[] = [];
  page.on("response", (r) => {
    if (r.url().includes("/api/v1/") && (r.status() === 401 || r.status() === 403)) refus.push(`${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`);
  });
  page.on("request", (r) => {
    if (r.url().includes("/api/v1/pro/staff/") && r.method() !== "GET") ecritures.push(`${r.method()} ${new URL(r.url()).pathname}`);
  });
  try {
    // le tableau de bord, puis la page Compte PAR LE MENU : l'historique porte deux entrées de l'application
    await page.goto(`${PRO}/`);
    await expect(page.locator(ENTETE)).toBeVisible({ timeout: 30_000 });
    await page.getByRole("button", { name: fr.account.ui.menu.trigger }).click();
    await page.getByRole("menuitem", { name: fr.account.ui.menu.settings }).click();
    await expect(page.locator(SECTIONS)).toHaveCount(5, { timeout: 30_000 });

    // l'avertissement est lisible AVANT tout geste ; aucun champ, aucune écriture
    const section = sectionEquipe(page);
    await expect(section.getByText(TEAM.warning)).toBeVisible();
    await expect(section.getByLabel(TEAM.accountName)).toHaveCount(0);
    expect(ecritures).toEqual([]);

    // le formulaire du responsable, puis la boîte — qui redit l'avertissement et nomme le responsable ; K-14 n'est PAS appelé avant « Confirmer »
    await section.getByRole("button", { name: TEAM.start }).click();
    await section.getByLabel(TEAM.accountName).fill(MANAGER);
    await section.getByLabel(TEAM.password, { exact: true }).fill(SECRET_MANAGER);
    await section.getByLabel(TEAM.confirmation, { exact: true }).fill(SECRET_MANAGER);
    await section.getByRole("button", { name: TEAM.submit }).click();
    const boite = page.getByRole("dialog", { name: TEAM.confirmTitle });
    await expect(boite).toBeVisible();
    await expect(boite).toContainText(TEAM.warning);
    await expect(boite).toContainText(MANAGER);
    expect(ecritures).toEqual([]);
    await boite.getByRole("button", { name: TEAM.confirmCta }).click();

    // le PIN, UNE fois : quatre chiffres, un seul bouton
    const valeur = page.locator(".staff-secret-value");
    await expect(valeur).toBeVisible({ timeout: 30_000 });
    const pin = ((await valeur.textContent()) ?? "").trim();
    expect(pin).toMatch(/^\d{4}$/);
    expect(ecritures).toEqual(["POST /api/v1/pro/staff/activate"]);
    await expect(page.locator(".staff-secret button")).toHaveCount(1);
    // calibration du détecteur : il VOIT le PIN quand il est affiché, et seulement comme texte
    expect(await pinQuelquePart(page, pin)).toEqual(["texte"]);
    await page.getByRole("button", { name: T.secret.ack }).click();

    // le Manager est adopté : la section dit « équipe activée » à son nom ; le PIN n'est plus nulle part
    const actif = TEAM.activeBody.replace("{name}", MANAGER).replace("{role}", T.pin.roleManager);
    await expect(page.getByText(actif)).toBeVisible({ timeout: 30_000 });
    expect(await pinQuelquePart(page, pin)).toEqual([]);
    // retour arrière, avance, rechargement : jamais le PIN
    await page.goBack();
    await expect(page.locator(ENTETE)).toBeVisible({ timeout: 30_000 });
    expect(await pinQuelquePart(page, pin)).toEqual([]);
    await page.goForward();
    await expect(page.getByText(actif)).toBeVisible({ timeout: 30_000 });
    expect(await pinQuelquePart(page, pin)).toEqual([]);
    await page.reload();
    await expect(page.getByText(actif)).toBeVisible({ timeout: 30_000 });
    expect(await pinQuelquePart(page, pin)).toEqual([]);
    await expect(page.getByText(T.secret.pinTitle)).toHaveCount(0);

    // l'application ENTIÈRE pour le Manager : chaque écran s'ouvre, aucun écran du personnel ne s'interpose, aucun refus
    for (const chemin of ["/", "/salles", `/salles/${salle}`, "/demandes", "/calendrier", "/reservations", "/compte"]) {
      await page.goto(`${PRO}${chemin}`);
      await expect(page.locator(ENTETE), chemin).toBeVisible({ timeout: 30_000 });
      await expect(page.getByText(T.entry.title), chemin).toHaveCount(0);
      await expect(page.getByRole("dialog", { name: T.pin.lockedTitle }), chemin).toHaveCount(0);
      await expect(page.getByText(T.unknown.title), chemin).toHaveCount(0);
      await expect(page.getByText(T.errors.outage), chemin).toHaveCount(0);
    }
    expect(refus).toEqual([]);

    // « Verrouiller » → le PIN → l'application revient
    await page.getByRole("button", { name: fr.account.ui.menu.trigger }).click();
    await page.getByRole("menuitem", { name: T.menu.lock }).click();
    const verrou = page.getByRole("dialog", { name: T.pin.lockedTitle });
    await expect(verrou).toBeVisible({ timeout: 30_000 });
    await page.getByLabel(T.pin.label).pressSequentially(pin);
    await expect(verrou).toHaveCount(0, { timeout: 30_000 });
    await expect(page.locator(ENTETE)).toBeVisible();

    // « Quitter ce poste » → la connexion du compte de la salle → le poste est reconnu → « Me connecter avec mon mot de passe » → l'application.
    // ⚠ On ATTEND l'adresse de connexion, et le libellé se cherche EXACT : la page Compte, encore affichée un instant pendant K-16 et la déconnexion, porte un champ « Nouvelle adresse email » que « Email »
    // trouve en sous-chaîne (correction déclarée après le rouge : la première passe y a tapé l'e-mail, `corrections-tests-apres-rouges.txt`).
    await page.getByRole("button", { name: fr.account.ui.menu.trigger }).click();
    await page.getByRole("menuitem", { name: T.menu.leave }).click();
    await expect(page).toHaveURL(new RegExp(`${LOGIN_PATH}$`), { timeout: 30_000 });
    const courriel = page.getByLabel(fr.auth.ui.login.email, { exact: true });
    await expect(courriel).toBeVisible({ timeout: 30_000 });
    await courriel.fill(pro.email);
    await page.getByLabel(fr.auth.ui.login.password, { exact: true }).fill(pro.password);
    await page.getByRole("button", { name: fr.auth.ui.login.submit }).click();
    await expect(page.getByText(T.pin.usePassword)).toBeVisible({ timeout: 30_000 });
    await expect(page.locator(ENTETE)).toBeHidden();
    // ⚠ Sous le verrou de « Verrouiller », l'application remontée (l'époque avance, lot a) relit ses données SANS session et reçoit des 401 `STAFF_SESSION_REQUIRED` : c'est le comportement des lots a et b,
    // pas une mesure de ce lot. « Aucun refus » se mesure donc sur ce qui en dépend : l'application du Manager (plus haut) et, ici, celle qu'ouvre la connexion par mot de passe.
    refus.length = 0;
    await page.getByText(T.pin.usePassword).click();
    await page.getByLabel(T.entry.accountName).fill(MANAGER);
    await page.getByLabel(T.entry.password).fill(SECRET_MANAGER);
    await page.getByRole("button", { name: T.entry.submit }).click();
    await expect(page.locator(ENTETE)).toBeVisible({ timeout: 30_000 });
    // le PIN du Manager est encore valable : la connexion par mot de passe n'en montre pas un neuf (règle d'émission de D356)
    await expect(page.getByText(T.secret.pinTitle)).toHaveCount(0);
    expect(refus).toEqual([]);
  } finally {
    await contexte.close();
  }
});

test("E-2 — un pro dont l'e-mail n'est PAS vérifié : la carte renvoie vers la section e-mail ; ni formulaire, ni bouton de mise en place, aucun appel à K-14", async ({ browser }) => {
  const pro = await createVerifiedAccount("PRO");
  const contexte = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await loginContext(contexte, pro);
  // LC-13 : seul moyen d'y arriver — la session est ouverte, PUIS la vérification est retirée (la base jetable ; `/auth/me` la relit, le rafraîchissement non)
  await sql(`UPDATE users SET email_verified_at = NULL WHERE email = $1`, [pro.email]);
  const page = await contexte.newPage();
  const ecritures: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("/api/v1/pro/staff/") && r.method() !== "GET") ecritures.push(`${r.method()} ${new URL(r.url()).pathname}`);
  });
  try {
    await page.goto(`${PRO}/compte`);
    await expect(page.locator(SECTIONS)).toHaveCount(5, { timeout: 30_000 });
    const section = sectionEquipe(page);
    await expect(section.getByText(TEAM.emailRequired)).toBeVisible();
    await expect(section.getByRole("button", { name: TEAM.start })).toHaveCount(0);
    await expect(section.getByLabel(TEAM.accountName)).toHaveCount(0);
    await expect(section.getByText(TEAM.warning)).toHaveCount(0);
    const lien = section.getByRole("link", { name: TEAM.emailLink.replace("{section}", fr.account.ui.email.title) });
    const cible = (await lien.getAttribute("href")) ?? "";
    expect(cible.startsWith("#")).toBe(true);
    // l'ancre vise une section qui EXISTE et qui porte le titre de la section e-mail
    await expect(page.locator(cible).getByRole("heading", { name: fr.account.ui.email.title, exact: true })).toHaveCount(1);
    await lien.click();
    await expect(page).toHaveURL(new RegExp(`${cible}$`));
    await expect(page.locator(cible)).toBeInViewport();
    expect(ecritures).toEqual([]);
  } finally {
    await contexte.close();
  }
});
