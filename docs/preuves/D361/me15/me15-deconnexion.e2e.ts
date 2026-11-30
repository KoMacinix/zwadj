// D361 — MESURE DE ME-15 DANS UN VRAI NAVIGATEUR (consigne du rang 63, R-4) — PIÈCE DE PREUVE, JAMAIS PROMUE EN TEST : elle se COPIE sous `e2e/specs/` le temps d'un jeu (`jouer-me15.py`), puis se retire.
//
// CE QU'ELLE MESURE : `/auth/logout` du compte de la salle ne ferme PAS la session du personnel (lu : `auth.service.ts`, `logout`, ne touche que le jeton de rafraîchissement ; `auth.controller.ts` n'efface que son
// cookie — LC-8). « Quitter ce poste » appelle K-16 d'abord, puis la déconnexion du compte ; un échec de K-16 est IGNORÉ (S-303). Si K-16 échoue, la session du membre survit, et qui se reconnecte au MÊME compte sur le
// MÊME navigateur agit AU NOM du membre précédent, sans PIN.
// DEUX BRAS (le second est le bras négatif : un détecteur qui répondrait « ouvert » à tout échouerait ici) :
//   (a) LA FENÊTRE — K-16 interrompu par le navigateur de test (`page.route(…).abort()`), « Quitter ce poste », reconnexion du compte : PRÉDICTION, l'application s'ouvre comme le Manager, sans PIN ; K-17 rend le Manager ;
//   (b) LE TÉMOIN — le même chemin, K-16 laissé passer : PRÉDICTION, l'écran du choix du membre et du PIN ; K-17 ne rend aucun membre.
// ⛔ Elle ne corrige rien (L36-3c, côté serveur) et elle n'entre pas dans la suite : un test de la suite qui EXIGE un défaut rougirait le jour où on le corrige. La couche est allumée par l'API (un moyen de la mesure), sur la
// base jetable `zwadj_e2e` ; les noms et mots de passe sont des constantes de TEST jetables.
import { expect, test, type Browser, type Page } from "@playwright/test";
import fr from "../../packages/i18n/messages/fr.json";
import { API, PRO } from "../playwright.config";
import { accessTokenOf, createPublishedVenue, loginContext, seedReferentials, type Account } from "../fixtures/harness";

const T = fr.staff.ui;
const MANAGER = "Responsable me15";
const SECRET = "Zx9-me15-sonde-R63";
const ENTETE = "header.site-header";

test.beforeAll(() => {
  seedReferentials();
});

async function posteActive(browser: Browser) {
  const { pro } = await createPublishedVenue();
  const contexte = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await loginContext(contexte, pro);
  const activation = await contexte.request.post(`${API}/api/v1/pro/staff/activate`, {
    headers: { authorization: `Bearer ${await accessTokenOf(pro)}` },
    data: { accountName: MANAGER, password: SECRET }
  });
  expect(activation.status(), await activation.text()).toBe(201);
  return { contexte, pro };
}

/** K-17, lu dans le pot de cookies du navigateur (le cookie de session du personnel y est, ou n'y est plus). */
async function membreSelonK17(page: Page, pro: Account): Promise<string | null> {
  const reponse = await page.context().request.get(`${API}/api/v1/pro/staff/session`, { headers: { authorization: `Bearer ${await accessTokenOf(pro)}` } });
  expect(reponse.status()).toBe(200);
  const etat = (await reponse.json()) as { enabled: boolean; member: { accountName: string } | null };
  expect(etat.enabled).toBe(true);
  return etat.member?.accountName ?? null;
}

async function quitteEtReviens(page: Page, pro: Account) {
  await page.goto(`${PRO}/`);
  await expect(page.locator(ENTETE)).toBeVisible({ timeout: 30_000 });
  await page.getByRole("button", { name: fr.account.ui.menu.trigger }).click();
  await page.getByRole("menuitem", { name: T.menu.leave }).click();
  await expect(page.getByLabel(fr.auth.ui.login.email)).toBeVisible({ timeout: 30_000 });
  // le MÊME compte de la salle, sur le MÊME navigateur
  await page.getByLabel(fr.auth.ui.login.email).fill(pro.email);
  await page.getByLabel(fr.auth.ui.login.password, { exact: true }).fill(pro.password);
  await page.getByRole("button", { name: fr.auth.ui.login.submit }).click();
}

test("ME-15 (a) — LA FENÊTRE : K-16 en échec, « Quitter ce poste », reconnexion du MÊME compte : l'application s'ouvre AU NOM du Manager, SANS PIN", async ({ browser }) => {
  const { contexte, pro } = await posteActive(browser);
  const page = await contexte.newPage();
  let k16 = 0;
  await page.route("**/api/v1/pro/staff/logout", (route) => {
    k16 += 1;
    return route.abort();
  });
  try {
    await quitteEtReviens(page, pro);
    await expect(page.locator(ENTETE)).toBeVisible({ timeout: 30_000 });
    await expect(page.getByLabel(T.pin.label)).toHaveCount(0);
    await expect(page.getByText(T.pin.usePassword)).toHaveCount(0);
    await expect(page.getByText(T.entry.title)).toHaveCount(0);
    // le menu est celui d'un MEMBRE identifié (« Verrouiller ») : l'écran le tient pour actif
    await page.getByRole("button", { name: fr.account.ui.menu.trigger }).click();
    await expect(page.getByRole("menuitem", { name: T.menu.lock })).toBeVisible();
    await page.keyboard.press("Escape");
    expect(k16).toBe(1);
    expect(await membreSelonK17(page, pro)).toBe(MANAGER);
  } finally {
    await contexte.close();
  }
});

test("ME-15 (b) — LE TÉMOIN : K-16 laissé passer, « Quitter ce poste », reconnexion du MÊME compte : le choix du membre et le PIN, aucun membre selon K-17", async ({ browser }) => {
  const { contexte, pro } = await posteActive(browser);
  const page = await contexte.newPage();
  try {
    await quitteEtReviens(page, pro);
    await expect(page.getByLabel(T.pin.label)).toBeVisible({ timeout: 30_000 });
    await expect(page.locator(ENTETE)).toBeHidden();
    expect(await membreSelonK17(page, pro)).toBeNull();
  } finally {
    await contexte.close();
  }
});
