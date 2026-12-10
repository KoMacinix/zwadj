// D379 — SONDE de mesure (R-1). COPIÉE TEMPORAIREMENT sous e2e/specs/ le temps d'une mesure, jamais commitée à cet endroit.
// Elle rejoue le parcours de l'E-1 de `r62-pin-verrouillage.e2e.ts` jusqu'au point de `:168` (« Je l'ai noté » acquitté, application revenue) SANS rien asserter de nouveau,
// et relève, à deux moments sur la MÊME page (AVANT = juste après le premier déverrouillage par PIN, APRÈS = au point de `:168`), tout ce où un PIN pourrait être cherché.
// Le PIN réel d'un compte jetable est enregistré comme PRÉSENCE (booléens) puis MASQUÉ (« <PIN> ») avant l'écriture : aucun PIN n'entre dans la pièce.
import { writeFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import fr from "../../packages/i18n/messages/fr.json";
import { API, PRO } from "../playwright.config";
import { accessTokenOf, createVerifiedAccount, loginContext, seedReferentials } from "../fixtures/harness";

const T = fr.staff.ui;
const MANAGER = "Manager e2e";
const SECRET_MANAGER = "Zx9-e2e-pin-lock-Q4";
const ENTETE = "header.site-header";
const SORTIE = process.env.D379_SORTIE ?? "";

test.beforeAll(() => {
  seedReferentials();
});

interface Capture {
  html: string;
  url: string;
  cheminRequete: string;
  texte: string;
  champs: string[];
  attributs: string[];
  stockages: { local: Record<string, string>; session: Record<string, string>; historique: number };
}

async function capture(page: Page): Promise<Capture> {
  const url = page.url();
  const u = new URL(url);
  const dedans = await page.evaluate(() => {
    const corps = document.body.cloneNode(true) as HTMLElement;
    corps.querySelectorAll("script, style, noscript, template").forEach((n) => n.remove());
    const champs: string[] = [];
    document.querySelectorAll("input, textarea, select").forEach((n) => {
      const el = n as HTMLInputElement;
      champs.push(el.value ?? "");
      const attr = el.getAttribute("value");
      if (attr !== null) champs.push(attr);
    });
    const attributs: string[] = [];
    document.body.querySelectorAll("*").forEach((n) => {
      for (const a of Array.from(n.attributes)) attributs.push(a.value);
    });
    const dump = (s: Storage) => Object.fromEntries(Array.from({ length: s.length }, (_, i) => [s.key(i) as string, s.getItem(s.key(i) as string) ?? ""]));
    return { texte: corps.textContent ?? "", champs, attributs, local: dump(localStorage), session: dump(sessionStorage), historique: history.length };
  });
  return {
    html: await page.content(),
    url,
    cheminRequete: u.pathname + u.search,
    texte: dedans.texte,
    champs: dedans.champs,
    attributs: dedans.attributs,
    stockages: { local: dedans.local, session: dedans.session, historique: dedans.historique }
  };
}

test("SONDE D379 — le parcours de l'E-1 jusqu'à :168, les deux captures", async ({ browser }) => {
  expect(SORTIE, "D379_SORTIE doit nommer le fichier de sortie").not.toBe("");
  const pro = await createVerifiedAccount("PRO");
  const contexte = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  try {
    await loginContext(contexte, pro);
    const jeton = await accessTokenOf(pro);
    const h = { authorization: `Bearer ${jeton}` };
    const activation = await contexte.request.post(`${API}/api/v1/pro/staff/activate`, { headers: h, data: { accountName: MANAGER, password: SECRET_MANAGER } });
    expect(activation.status()).toBe(201);
    const pinManager = ((await activation.json()) as { pin: string }).pin;
    const page = await contexte.newPage();
    await page.goto(`${PRO}/`);
    await expect(page.locator(ENTETE)).toBeVisible({ timeout: 30_000 });
    await page.getByRole("button", { name: fr.account.ui.menu.trigger }).click();
    await page.getByRole("menuitem", { name: T.menu.lock }).click();
    await expect(page.getByRole("dialog", { name: T.pin.lockedTitle })).toBeVisible({ timeout: 30_000 });
    await page.getByLabel(T.pin.label).pressSequentially(pinManager);
    await expect(page.locator(ENTETE)).toBeVisible({ timeout: 30_000 });
    const avant = await capture(page); // :133-134 — le PIN neuf n'existe pas encore

    // un PIN NEUF : verrouiller, trois PIN faux, le mot de passe (comme l'E-1)
    await page.getByRole("button", { name: fr.account.ui.menu.trigger }).click();
    await page.getByRole("menuitem", { name: T.menu.lock }).click();
    await expect(page.getByRole("dialog", { name: T.pin.lockedTitle })).toBeVisible({ timeout: 30_000 });
    const faux = ["1357", "2468", "9081", "7413"].filter((p) => p !== pinManager).slice(0, 3);
    for (const pin of faux) {
      await page.getByLabel(T.pin.label).pressSequentially(pin);
      await expect(page.getByRole("alert")).toBeVisible({ timeout: 30_000 });
      await expect(page.getByLabel(T.pin.label)).toBeEnabled({ timeout: 30_000 });
    }
    await page.getByLabel(T.pin.label).pressSequentially(pinManager);
    await expect(page.getByRole("alert")).toBeVisible({ timeout: 30_000 });
    await page.getByText(T.pin.usePassword).click();
    await page.getByLabel(T.entry.accountName).fill(MANAGER);
    await page.getByLabel(T.entry.password).fill(SECRET_MANAGER);
    await page.getByRole("button", { name: T.entry.submit }).click();
    await expect(page.getByText(T.secret.pinTitle)).toBeVisible({ timeout: 30_000 });
    const pinNeuf = ((await page.locator(".staff-secret-value").textContent()) ?? "").trim();
    expect(pinNeuf).toMatch(/^[0-9]{4}$/);
    await page.getByRole("button", { name: T.secret.ack }).click();
    await expect(page.locator(ENTETE)).toBeVisible({ timeout: 30_000 });
    const apres = await capture(page); // :168-170

    const presence = (c: Capture, p: string) => ({
      html: c.html.includes(p),
      url: c.url.includes(p),
      cheminRequete: c.cheminRequete.includes(p),
      texte: c.texte.includes(p),
      champs: c.champs.some((v) => v.includes(p)),
      attributs: c.attributs.some((v) => v.includes(p)),
      stockages: JSON.stringify(c.stockages).includes(p),
      valueAttr: c.html.includes(`value="${p}"`)
    });
    const masque = (c: Capture, p: string): Capture => JSON.parse(JSON.stringify(c).split(p).join("<PIN>")) as Capture;
    const sortie = {
      presenceDuPinNeufApres: presence(apres, pinNeuf),
      presenceDuPinManagerAvant: presence(avant, pinManager),
      presenceDuPinManagerApres: presence(apres, pinManager),
      avant: masque(masque(avant, pinNeuf), pinManager),
      apres: masque(masque(apres, pinNeuf), pinManager)
    };
    writeFileSync(SORTIE, JSON.stringify(sortie, null, 1), "utf8");
  } finally {
    await contexte.close();
  }
});
