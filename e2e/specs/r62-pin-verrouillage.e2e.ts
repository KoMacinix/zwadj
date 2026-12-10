import { expect, test, type Browser, type BrowserContext, type Page } from "@playwright/test";
import { Client } from "pg";
import fr from "../../packages/i18n/messages/fr.json";
import { API, DATABASE_URL, PRO } from "../playwright.config";
import { accessTokenOf, createPublishedVenue, createVerifiedAccount, loginContext, NetworkCounter, seedReferentials, type Account } from "../fixtures/harness";
import { capturePage, endroitsOuLePinFuit } from "../fixtures/pin-fuite";

/**
 * RANG 62 (D360), LOT L36-4b — LE PIN ET LE VERROUILLAGE : LE CHEMIN RÉEL, DANS UN VRAI NAVIGATEUR, SUR LA BASE JETABLE `zwadj_e2e`.
 *
 * ⛔ AUCUN ÉCRAN du produit n'allume la couche dans ce lot (R-1, M06 : l'activation est le lot c). Le seul moyen de l'allumer est l'API (`POST /pro/staff/activate`), un moyen du TEST, sur la base jetable — jamais un
 * moyen du produit, et jamais sur la base de développement de Ko (R-6). Les membres, leur appareil et leur PIN sont préparés par l'API dans le MÊME contexte de navigateur que la page (le pot de cookies est partagé :
 * c'est ce qui fait de ce navigateur un « poste reconnu »).
 *  · E-1 : le choix du membre, le PIN tapé au clavier, trois PIN faux, l'aide permanente, le PIN juste refusé du MÊME message (verrouillé), le déblocage par le mot de passe qui rend un PIN NEUF montré UNE fois, et ce PIN neuf qui ouvre ;
 *  · E-2 : l'inactivité de dix minutes JOUÉE (l'horodatage d'activité de la session est reculé dans la base jetable) — la page se couvre à la lecture de K-17 ; la saisie d'un client est masquée et absente de l'écran de
 *          verrouillage ; le MÊME membre la retrouve, un AUTRE trouve le parcours vide ; **le délai de 30 secondes est joué par l'horloge simulée du navigateur** ;
 *  · E-3 : **la limite 2 du cadrage, jouée au lieu d'être lue** — K-17 rend le membre à neuf minutes et ne le rend plus à onze ; le plafond de douze heures de même (consigne, R-3) ;
 *  · E-4 : deux onglets (ME-4) — l'autre onglet se connecte en tant que B ; le premier, au retour de focus, se couvre sans adopter B, et A qui revient trouve un parcours vide ; ⚠ la fenêtre entre le retour de focus et la
 *          réponse n'est pas fermée (quelques centaines de millisecondes) et n'est PAS mesurée ici ;
 *  · E-5 : couche éteinte, l'horloge avancée de dix minutes : AUCUNE lecture de K-17 de plus (R-1) — le même écart d'horloge, couche allumée, en fait une par trente secondes.
 * ⚠ Les libellés viennent des CATALOGUES (l'autorité), jamais recopiés. Les noms, mots de passe et PIN sont des constantes de TEST jetables, sans rapport avec une valeur réelle.
 */
const T = fr.staff.ui;
const W = fr.venue.ui.walkin;
const MANAGER = "Manager e2e";
const SECRET_MANAGER = "Zx9-e2e-pin-lock-Q4";
const EMPLOYE = "Employe e2e";
const SECRET_EMPLOYE = "Rw7-e2e-pin-lock-K2";
const CLIENT = { chiffres: "661234567", nomLatin: "Amina Bensalem" };
const ENTETE = "header.site-header";

test.beforeAll(() => {
  seedReferentials();
});

const headers = (jeton: string) => ({ authorization: `Bearer ${jeton}` });

async function sql<T = Record<string, unknown>>(texte: string, valeurs: unknown[] = []): Promise<T[]> {
  const db = new Client({ connectionString: DATABASE_URL });
  await db.connect();
  try {
    const { rows } = await db.query(texte, valeurs);
    return rows as T[];
  } finally {
    await db.end();
  }
}

/** Fait vieillir la session VIVANTE d'un compte commun : `minutes` d'inactivité (jamais en attendant — l'horodatage est reculé dans la base jetable). */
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

interface Poste {
  contexte: BrowserContext;
  pro: Account;
  jeton: string;
  pinManager: string;
  pinEmploye: string;
}

/**
 * Un POSTE RECONNU, préparé par l'API dans le pot de cookies du contexte : le Manager (activation : son PIN est rendu une fois), un employé créé par lui, qui s'identifie avec son mot de passe temporaire (PIN rendu,
 * mot de passe changé), puis le Manager se reconnecte — sa session est la courante. Les DEUX membres sont reconnus sur ce navigateur ; aucun écran n'a servi.
 */
async function prepareLePoste(browser: Browser, pro: Account): Promise<Poste> {
  const contexte = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await loginContext(contexte, pro);
  const jeton = await accessTokenOf(pro);
  const req = contexte.request;
  const activation = await req.post(`${API}/api/v1/pro/staff/activate`, { headers: headers(jeton), data: { accountName: MANAGER, password: SECRET_MANAGER } });
  expect(activation.status(), await activation.text()).toBe(201);
  const pinManager = ((await activation.json()) as { pin: string }).pin;
  const creation = await req.post(`${API}/api/v1/pro/staff/members`, { headers: headers(jeton), data: { accountName: EMPLOYE, role: "EMPLOYEE" } });
  expect(creation.status(), await creation.text()).toBe(201);
  const temporaire = ((await creation.json()) as { temporaryPassword: string }).temporaryPassword;
  const entreeEmploye = await req.post(`${API}/api/v1/pro/staff/login`, { headers: headers(jeton), data: { accountName: EMPLOYE, password: temporaire } });
  expect(entreeEmploye.status(), await entreeEmploye.text()).toBe(200);
  const pinEmploye = ((await entreeEmploye.json()) as { pin: string }).pin;
  const changement = await req.post(`${API}/api/v1/pro/staff/password`, { headers: headers(jeton), data: { currentPassword: temporaire, newPassword: SECRET_EMPLOYE } });
  expect(changement.status(), await changement.text()).toBe(200);
  const retourManager = await req.post(`${API}/api/v1/pro/staff/login`, { headers: headers(jeton), data: { accountName: MANAGER, password: SECRET_MANAGER } });
  expect(retourManager.status(), await retourManager.text()).toBe(200);
  return { contexte, pro, jeton, pinManager, pinEmploye };
}

const boite = (page: Page) => page.getByRole("dialog", { name: T.pin.lockedTitle });
const champPin = (page: Page) => page.getByLabel(T.pin.label);
const question = (page: Page) => page.locator("#wk-question");
const retourFocus = (page: Page) => page.evaluate(() => window.dispatchEvent(new Event("focus")));

/** Un PIN tapé au clavier, chiffre par chiffre : le dernier envoie (S-301). */
async function tapeLePin(page: Page, pin: string) {
  const champ = champPin(page);
  await expect(champ).toBeVisible({ timeout: 30_000 });
  await champ.pressSequentially(pin);
}

async function remplitLeParcours(page: Page) {
  await expect(question(page)).toHaveText(W.qContact, { timeout: 30_000 });
  await page.getByLabel(W.phone, { exact: true }).pressSequentially(CLIENT.chiffres);
  await page.getByRole("button", { name: W.continue, exact: true }).click();
  await expect(question(page)).toHaveText(W.qClient);
  await page.getByLabel(W.nameLatin, { exact: true }).fill(CLIENT.nomLatin);
}

test("E-1 — le choix du membre, le PIN, trois PIN faux, l'aide permanente, le verrou, le déblocage par le mot de passe et le PIN neuf rendu UNE fois", async ({ browser }) => {
  const pro = await createVerifiedAccount("PRO");
  const poste = await prepareLePoste(browser, pro);
  const page = await poste.contexte.newPage();
  try {
    await page.goto(`${PRO}/`);
    await expect(page.locator(ENTETE)).toBeVisible({ timeout: 30_000 });
    // « Verrouiller » : l'écran de verrouillage nomme le membre ET offre le champ du PIN, l'aide permanente et le mot de passe
    await page.getByRole("button", { name: fr.account.ui.menu.trigger }).click();
    await page.getByRole("menuitem", { name: T.menu.lock }).click();
    await expect(boite(page)).toBeVisible({ timeout: 30_000 });
    await expect(page.locator(ENTETE)).toBeHidden();
    await expect(page.getByText(T.pin.lockedBy.replace("{name}", MANAGER))).toBeVisible();
    await expect(page.getByText(T.pin.help)).toBeVisible();
    await expect(page.getByText(T.pin.usePassword)).toBeVisible();
    // un champ qui ne montre jamais les chiffres
    expect(await champPin(page).getAttribute("type")).toBe("password");

    // le bon PIN, tapé au clavier : l'application revient
    await tapeLePin(page, poste.pinManager);
    await expect(page.locator(ENTETE)).toBeVisible({ timeout: 30_000 });
    expect(await page.content()).not.toContain(`value="${poste.pinManager}"`);

    // trois PIN faux, puis le BON : le MÊME message à chaque fois, l'aide toujours là, aucun décompte
    await page.getByRole("button", { name: fr.account.ui.menu.trigger }).click();
    await page.getByRole("menuitem", { name: T.menu.lock }).click();
    await expect(boite(page)).toBeVisible({ timeout: 30_000 });
    const faux = ["1357", "2468", "9081", "7413"].filter((p) => p !== poste.pinManager).slice(0, 3);
    const vus: string[] = [];
    for (const pin of [...faux, poste.pinManager]) {
      await tapeLePin(page, pin);
      const alerte = page.getByRole("alert");
      await expect(alerte).toBeVisible({ timeout: 30_000 });
      vus.push(((await alerte.textContent()) ?? "").trim());
      await expect(page.getByText(T.pin.help)).toBeVisible();
      await expect(champPin(page)).toBeEnabled({ timeout: 30_000 });
      await expect(champPin(page)).toHaveValue("");
    }
    expect(new Set(vus).size, vus.join(" | ")).toBe(1);
    expect(vus[0]).toBe(T.pin.refused);
    expect(await page.locator("body").textContent()).not.toMatch(/restant|reste\s+\d|\d\s+essai|\d\s+tentative/i);
    await expect(page.locator(ENTETE)).toBeHidden();

    // le déblocage : le mot de passe, un PIN NEUF montré une fois (un seul bouton), puis l'application
    await page.getByText(T.pin.usePassword).click();
    await page.getByLabel(T.entry.accountName).fill(MANAGER);
    await page.getByLabel(T.entry.password).fill(SECRET_MANAGER);
    await page.getByRole("button", { name: T.entry.submit }).click();
    await expect(page.getByText(T.secret.pinTitle)).toBeVisible({ timeout: 30_000 });
    const valeur = page.locator(".staff-secret-value");
    const pinNeuf = ((await valeur.textContent()) ?? "").trim();
    expect(pinNeuf).toMatch(/^[0-9]{4}$/);
    expect(pinNeuf).not.toBe(poste.pinManager);
    await expect(page.locator("main button")).toHaveCount(1);
    await page.getByRole("button", { name: T.secret.ack }).click();
    await expect(page.locator(ENTETE)).toBeVisible({ timeout: 30_000 });
    // le PIN neuf n'est NULLE PART où il pourrait fuir : ni dans le texte rendu, ni dans un champ, ni dans un attribut, ni dans l'adresse (chemin et requête). D379 : JAMAIS dans le contenu des balises `style` ni dans le port, où un
    // nombre de quatre chiffres identique au PIN n'est pas une fuite (« 5273 », le port ; « 0600 », un `unicode-range` : 57 PIN sur 9 790). Le message de `toEqual([])` nomme l'endroit.
    expect(endroitsOuLePinFuit(await capturePage(page), pinNeuf)).toEqual([]);

    // le PIN neuf ouvre, et l'ancien (verrouillé puis remplacé) n'ouvre plus
    await page.getByRole("button", { name: fr.account.ui.menu.trigger }).click();
    await page.getByRole("menuitem", { name: T.menu.lock }).click();
    await expect(boite(page)).toBeVisible({ timeout: 30_000 });
    await tapeLePin(page, poste.pinManager);
    await expect(page.getByRole("alert")).toBeVisible({ timeout: 30_000 });
    await expect(champPin(page)).toBeEnabled({ timeout: 30_000 });
    await tapeLePin(page, pinNeuf);
    await expect(page.locator(ENTETE)).toBeVisible({ timeout: 30_000 });
  } finally {
    await poste.contexte.close();
  }
});

test("E-2 — dix minutes d'inactivité JOUÉES : l'écran se couvre à la lecture de K-17 ; la saisie est masquée et absente de l'écran de verrouillage ; le MÊME membre la retrouve, un AUTRE trouve le parcours vide", async ({ browser }) => {
  const { pro } = await createPublishedVenue();
  const poste = await prepareLePoste(browser, pro);
  const page = await poste.contexte.newPage();
  try {
    await page.clock.install();
    await page.goto(`${PRO}/`);
    await expect(page.locator(ENTETE)).toBeVisible({ timeout: 30_000 });
    await remplitLeParcours(page);

    // la session du serveur vieillit de onze minutes ; l'horloge du navigateur avance de trente secondes : la lecture périodique part, K-17 ne rend plus personne
    expect(await vieillitLaSession(pro.email, 11)).toBeGreaterThanOrEqual(1);
    await page.clock.fastForward(30_000);
    await expect(boite(page)).toBeVisible({ timeout: 30_000 });
    await expect(page.getByLabel(W.nameLatin, { exact: true })).toBeHidden();
    expect(await boite(page).textContent()).not.toContain(CLIENT.nomLatin);
    expect(await boite(page).textContent()).not.toContain(CLIENT.chiffres);

    // le MÊME membre : le PIN du Manager, l'application revient comme elle était
    await tapeLePin(page, poste.pinManager);
    await expect(page.locator(ENTETE)).toBeVisible({ timeout: 30_000 });
    await expect(page.getByLabel(W.nameLatin, { exact: true })).toHaveValue(CLIENT.nomLatin);

    // de nouveau onze minutes : un AUTRE membre déverrouille, et le parcours du premier a disparu
    expect(await vieillitLaSession(pro.email, 11)).toBeGreaterThanOrEqual(1);
    await page.clock.fastForward(30_000);
    await expect(boite(page)).toBeVisible({ timeout: 30_000 });
    await page.getByText(T.pin.chooseOther).click();
    await page.getByText(EMPLOYE, { exact: true }).click();
    await tapeLePin(page, poste.pinEmploye);
    await expect(page.locator(ENTETE)).toBeVisible({ timeout: 30_000 });
    await expect(question(page)).toHaveText(W.qContact);
    await expect(page.getByLabel(W.phone, { exact: true })).toHaveValue("");
  } finally {
    await poste.contexte.close();
  }
});

test("E-3 — LA LIMITE 2 DU CADRAGE, JOUÉE (R-3) : K-17 rend le membre à neuf minutes et ne le rend PLUS à onze ; le plafond de douze heures de même", async ({ browser }) => {
  const pro = await createVerifiedAccount("PRO");
  const poste = await prepareLePoste(browser, pro);
  try {
    const lire = async () => {
      const res = await poste.contexte.request.get(`${API}/api/v1/pro/staff/session`, { headers: headers(poste.jeton) });
      expect(res.status()).toBe(200);
      return (await res.json()) as { enabled: boolean; member: { accountName: string } | null; knownMembers: unknown[] };
    };
    // le bras de base : une session vivante, le membre est rendu
    expect((await lire()).member?.accountName).toBe(MANAGER);
    // le bras NÉGATIF : neuf minutes d'inactivité, le membre est ENCORE rendu (un détecteur qui répondrait « personne » à tout échouerait ici)
    expect(await vieillitLaSession(pro.email, 9)).toBeGreaterThanOrEqual(1);
    expect((await lire()).member?.accountName).toBe(MANAGER);
    // le bras POSITIF : onze minutes, plus personne — et les membres reconnus restent là (c'est ce qui permet l'écran de verrouillage)
    expect(await vieillitLaSession(pro.email, 11)).toBeGreaterThanOrEqual(1);
    const apres = await lire();
    expect(apres.member).toBeNull();
    expect(apres.enabled).toBe(true);
    expect(apres.knownMembers.length).toBe(2);
    // K-17 ne PROLONGE rien : relu, l'état est le même (une lecture qui prolongerait ferait revenir le membre)
    expect((await lire()).member).toBeNull();

    // le plafond de douze heures : une session neuve, son échéance reculée dans le passé (la base exige `expires_at > created_at` : la création est reculée avec elle)
    const neuve = await poste.contexte.request.post(`${API}/api/v1/pro/staff/login`, { headers: headers(poste.jeton), data: { accountName: MANAGER, password: SECRET_MANAGER } });
    expect(neuve.status()).toBe(200);
    expect((await lire()).member?.accountName).toBe(MANAGER);
    const plafonnees = await sql<{ id: string }>(
      `UPDATE pro_staff_sessions s SET created_at = now() - interval '13 hours', expires_at = now() - interval '1 hour'
         FROM pro_staff_members m JOIN pro_profiles p ON p.id = m.pro_profile_id JOIN users u ON u.id = p.user_id
        WHERE s.member_id = m.id AND s.ended_at IS NULL AND u.email = $1
        RETURNING s.id::text AS id`,
      [pro.email]
    );
    expect(plafonnees.length).toBeGreaterThanOrEqual(1);
    expect((await lire()).member).toBeNull();
  } finally {
    await poste.contexte.close();
  }
});

test("E-4 — ME-4, deux onglets sur un même navigateur : l'autre onglet se connecte en tant que B ; le premier, au retour de focus, se couvre sans adopter B, et A qui revient trouve un parcours VIDE", async ({ browser }) => {
  const { pro } = await createPublishedVenue();
  const poste = await prepareLePoste(browser, pro);
  const premier = await poste.contexte.newPage();
  const second = await poste.contexte.newPage();
  try {
    await premier.goto(`${PRO}/`);
    await expect(premier.locator(ENTETE)).toBeVisible({ timeout: 30_000 });
    await remplitLeParcours(premier);

    // l'autre onglet : « Verrouiller », puis le PIN de B (l'employé)
    await second.goto(`${PRO}/`);
    await expect(second.locator(ENTETE)).toBeVisible({ timeout: 30_000 });
    await second.getByRole("button", { name: fr.account.ui.menu.trigger }).click();
    await second.getByRole("menuitem", { name: T.menu.lock }).click();
    await expect(boite(second)).toBeVisible({ timeout: 30_000 });
    await second.getByText(T.pin.chooseOther).click();
    await second.getByText(EMPLOYE, { exact: true }).click();
    await tapeLePin(second, poste.pinEmploye);
    await expect(second.locator(ENTETE)).toBeVisible({ timeout: 30_000 });

    // le premier onglet revient au premier plan : K-17 rend B — il se couvre, il n'adopte pas B
    await premier.bringToFront();
    await retourFocus(premier);
    await expect(boite(premier)).toBeVisible({ timeout: 30_000 });
    await expect(premier.getByLabel(W.nameLatin, { exact: true })).toBeHidden();
    // A revient par son PIN : le parcours est VIDE (il avait été saisi avant que B ne se connecte ailleurs)
    await premier.getByText(T.pin.chooseOther).click();
    await premier.getByText(MANAGER, { exact: true }).click();
    await tapeLePin(premier, poste.pinManager);
    await expect(premier.locator(ENTETE)).toBeVisible({ timeout: 30_000 });
    await expect(question(premier)).toHaveText(W.qContact);
    await expect(premier.getByLabel(W.phone, { exact: true })).toHaveValue("");
  } finally {
    await poste.contexte.close();
  }
});

test("E-5 — R-1 : couche ÉTEINTE, dix minutes d'horloge n'ajoutent AUCUNE lecture de K-17 ; couche allumée, les mêmes minutes en font une par trente secondes", async ({ browser }) => {
  // couche éteinte
  const eteint = await createVerifiedAccount("PRO");
  const ctxEteint = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  try {
    await loginContext(ctxEteint, eteint);
    const page = await ctxEteint.newPage();
    await page.clock.install();
    const reseau = NetworkCounter.watch(page);
    await page.goto(`${PRO}/`);
    await expect(page.locator(ENTETE)).toBeVisible({ timeout: 30_000 });
    await page.waitForLoadState("networkidle");
    const avant = reseau.count("/api/v1/pro/staff/session");
    expect(avant).toBeGreaterThanOrEqual(1);
    await page.clock.fastForward(600_000);
    await page.evaluate(() => window.dispatchEvent(new Event("focus")));
    await page.waitForTimeout(500);
    expect(reseau.count("/api/v1/pro/staff/session"), `appels observés :\n${reseau.dump()}`).toBe(avant);
    reseau.dispose();
  } finally {
    await ctxEteint.close();
  }
  // couche allumée : un membre identifié — une lecture par trente secondes
  const allume = await createVerifiedAccount("PRO");
  const poste = await prepareLePoste(browser, allume);
  try {
    const page = await poste.contexte.newPage();
    await page.clock.install();
    const reseau = NetworkCounter.watch(page);
    await page.goto(`${PRO}/`);
    await expect(page.locator(ENTETE)).toBeVisible({ timeout: 30_000 });
    await page.waitForLoadState("networkidle");
    const avant = reseau.count("/api/v1/pro/staff/session");
    await page.clock.fastForward(30_000);
    await page.waitForTimeout(500);
    await expect.poll(() => reseau.count("/api/v1/pro/staff/session"), { timeout: 15_000 }).toBeGreaterThan(avant);
    reseau.dispose();
  } finally {
    await poste.contexte.close();
  }
});
