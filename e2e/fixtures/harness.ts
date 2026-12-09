import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import type { BrowserContext, Page, Request } from "@playwright/test";
import { Client } from "pg";
import { API, DATABASE_URL } from "../playwright.config";
import { nextTotpCode, promoteWithEnrollmentCode, rememberBackupCodes, rememberFactor, takeBackupCode } from "./mfa-admin";

/**
 * Harnais partagé des specs e2e.
 *
 * ⚠ PARTI PRIS D'ASSERTION : ces tests jugent le RÉSEAU et l'URL, presque
 * jamais le DOM. Ce n'est pas de la paresse — c'est ce que A1/A2/A5 mesurent
 * réellement (« un seul appel », « pas de boucle », « même comportement à
 * froid »). Un sélecteur CSS qui change au prochain lot rendrait la suite
 * rouge sans qu'aucun de ces invariants n'ait bougé, et une suite qui crie à
 * tort finit désactivée.
 */

export interface Account {
  email: string;
  password: string;
  role: "CLIENT" | "PRO";
}

const PASSWORD = "Motdepasse1";

/**
 * ⛔ D265 — NOMMÉ PAR LA MESURE (D343), PUIS RÉPARÉ ICI. L'ancienne version de ce commentaire disait « on ne corrige pas une panne qu'on n'a pas nommée » ; elle l'est.
 *
 * LA CAUSE. Le `fetch` global (undici) garde les connexions HTTP ouvertes dans un pool. Quand la boucle d'événements du worker est BLOQUÉE — `seedReferentials()` fait un `execFileSync` de
 * quelques secondes — plus longtemps que le serveur d'API ne garde une connexion inactive, le serveur ferme ses connexions pendant le blocage (MESURÉ : l'en-tête annonce `timeout=5`, la fermeture
 * a lieu à ≈ 6,0 s) ; le client, dont la boucle est figée, ne l'apprend pas. À la reprise, le PREMIER appel prend une connexion MORTE du pool : `fetch failed` ← `ECONNRESET`, en quelques ms.
 * Il faut au moins deux connexions libres dans le pool (trois appels successifs en laissent deux ; avec une seule, undici la tient encore pour « occupée » et en ouvre une neuve — c'est pourquoi
 * les montages de D322 et de D325, qui n'en avaient qu'une, n'ont rien reproduit). Pièces : `docs/preuves/D343/reproduction/`.
 *
 * LA RÉPARATION. Les appels de PRÉPARATION n'emploient aucune connexion réutilisable : `connection: close`. Un appel qui ouvre sa propre connexion ne peut pas prendre une connexion morte.
 * Ce n'est PAS une nouvelle tentative : aucun appel n'est jamais rejoué ici, et `playwright.config.ts` garde `retries: 0` (arbitrage de Ko, 04/10/2026 : « aucune nouvelle tentative
 * automatique »). Le coût est une connexion TCP locale par appel. UNE seule fonction, `appelHttp`, fait l'appel pour `postJson` ET pour `apiCall` : deux sites qui appellent le `fetch` global
 * se seraient corrigés chacun, et auraient fini par diverger.
 *
 * ⚠ ELLE GARDE LA LISIBILITÉ DE D265 : `fetch failed` est une enveloppe, la vraie erreur est dans `.cause`. `appelHttp` déplie la chaîne, mesure la durée et pose une échéance explicite — pour
 * les DEUX fonctions (`apiCall` ne dépliait rien : un `TypeError: fetch failed` seul ne dit pas LAQUELLE des trois pannes — ECONNREFUSED, ECONNRESET / UND_ERR_SOCKET, UND_ERR_HEADERS_TIMEOUT).
 *
 * ⚠ CE QUE CETTE RÉPARATION NE COUVRE PAS : `loginContext` passe par `context.request` de Playwright, un AUTRE client HTTP, qui n'a pas été mesuré ici ; et un serveur réellement
 * indisponible reste une panne (ECONNREFUSED), qui doit rester visible. Garde : `specs/d265-socket-perimee.e2e.ts` ; mutation : `neutralisation/neutralize-r45.py`.
 */
const SANS_REUTILISATION = { connection: "close" } as const;

async function appelHttp(url: string, init: { method: string; headers?: Record<string, string>; body?: string }): Promise<Response> {
  const debut = Date.now();
  try {
    return await fetch(url, {
      ...init,
      headers: { ...init.headers, ...SANS_REUTILISATION },
      // Sans échéance, `fetch` attend jusqu'au timeout du TEST : le message
      // parle alors de la spec et jamais de l'appel qui n'a pas fini.
      signal: AbortSignal.timeout(30_000)
    });
  } catch (erreur) {
    const causes: string[] = [];
    let courante: unknown = erreur;
    while (courante instanceof Error) {
      const code = (courante as NodeJS.ErrnoException).code;
      causes.push(`${courante.name}${code ? ` [${code}]` : ""}: ${courante.message}`);
      courante = courante.cause;
    }
    throw new Error(
      `${init.method} ${url} a échoué après ${Date.now() - debut} ms.\n` +
        `Chaîne des causes (la DERNIÈRE est la vraie) :\n  ${causes.join("\n  ")}`,
      { cause: erreur }
    );
  }
}

async function postJson(url: string, body: unknown): Promise<Response> {
  return appelHttp(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
}

/**
 * Crée un compte VÉRIFIÉ, prêt à se connecter.
 *
 * L'inscription passe par l'API réelle (le mot de passe est donc haché par le
 * vrai argon2, avec les vrais paramètres) ; seule la vérification d'email est
 * court-circuitée en base. Extraire le jeton du mail de dev marcherait aussi,
 * mais ferait dépendre chaque test d'un transport dont ce n'est pas le sujet.
 */
export async function createVerifiedAccount(role: "CLIENT" | "PRO"): Promise<Account> {
  const email = `e2e-${randomUUID()}@example.dz`;
  const payload =
    role === "PRO"
      ? { role, email, password: PASSWORD, businessName: "Salle e2e", phone: "+213550000001" }
      : { role, email, password: PASSWORD, firstName: "Aya", lastName: "Benali" };

  const res = await postJson(`${API}/api/v1/auth/register`, payload);
  if (res.status !== 201) throw new Error(`register e2e a échoué (${res.status}) : ${await res.text()}`);

  const db = new Client({ connectionString: DATABASE_URL });
  await db.connect();
  try {
    await db.query(`UPDATE users SET email_verified_at = now() WHERE email = $1`, [email]);
  } finally {
    await db.end();
  }
  return { email, password: PASSWORD, role };
}

/**
 * Connecte le CONTEXTE (pas la page) : le cookie `zwadj_rt` httpOnly est posé
 * sur le contexte, donc partagé par tous les onglets qu'on ouvrira ensuite.
 * C'est exactement la situation « deux onglets, une session » de D116.
 */
export async function loginContext(context: BrowserContext, account: Account): Promise<void> {
  const res = await context.request.post(`${API}/api/v1/auth/login`, {
    data: { email: account.email, password: account.password, rememberMe: true }
  });
  if (!res.ok()) throw new Error(`login e2e a échoué (${res.status()}) : ${await res.text()}`);
}

/** Nombre de lignes refresh encore vivantes pour ce compte — la signature
 *  d'une révocation en masse (0) ou d'une fuite d'orphelins (> 1). */
export async function liveSessionCount(email: string): Promise<number> {
  const db = new Client({ connectionString: DATABASE_URL });
  await db.connect();
  try {
    const { rows } = await db.query<{ n: string }>(
      `SELECT count(*)::text AS n
         FROM refresh_tokens t JOIN users u ON u.id = t.user_id
        WHERE u.email = $1 AND t.revoked_at IS NULL`,
      [email]
    );
    return Number(rows[0]!.n);
  } finally {
    await db.end();
  }
}

/** Invalide le cookie refresh du contexte sans toucher au serveur : on simule
 *  un cookie périmé/forgé, pas une déconnexion. */
export async function corruptRefreshCookie(context: BrowserContext): Promise<void> {
  const cookies = await context.cookies();
  const rt = cookies.find((c) => c.name === "zwadj_rt");
  if (!rt) throw new Error("Aucun cookie zwadj_rt à corrompre — la connexion a-t-elle eu lieu ?");
  await context.clearCookies();
  await context.addCookies([{ ...rt, value: `${rt.value}-invalide` }]);
}

/**
 * Compteur de requêtes réseau. Le cœur de A1 et A2 : « un seul appel » n'est
 * pas une impression, c'est un entier.
 */
export class NetworkCounter {
  private readonly seen: string[] = [];

  private constructor(private readonly pages: Page[]) {}

  static watch(...pages: Page[]): NetworkCounter {
    const counter = new NetworkCounter(pages);
    const onRequest = (req: Request) => {
      // On ignore les préflights CORS : ils doublent chaque appel cross-origin
      // et n'ont rien à voir avec le nombre d'appels APPLICATIFS.
      if (req.method() !== "OPTIONS") counter.seen.push(`${req.method()} ${req.url()}`);
    };
    for (const p of pages) p.on("request", onRequest);
    return counter;
  }

  /** Combien d'appels dont l'URL contient ce fragment. */
  count(fragment: string, method?: string): number {
    return this.seen.filter((c) => c.includes(fragment) && (!method || c.startsWith(`${method} `))).length;
  }

  /** Les chemins d'API appelés, dédoublonnés et triés — l'empreinte d'un écran.
   *  Sert à comparer navigation SPA et rechargement à froid (A5). */
  apiFootprint(): string[] {
    return [
      ...new Set(
        this.seen
          .filter((c) => c.includes("/api/v1/"))
          .map((c) => {
            const [method, url] = c.split(" ");
            const path = new URL(url!).pathname;
            // Les identifiants varient d'un run à l'autre : on les normalise
            // pour comparer des FORMES de parcours, pas des URLs littérales.
            return `${method} ${path.replace(/[0-9a-f]{8}-[0-9a-f-]{27,}/gi, ":id")}`;
          })
      )
    ].sort();
  }

  reset(): void {
    this.seen.length = 0;
  }

  dump(): string {
    return this.seen.join("\n");
  }

  dispose(): void {
    for (const p of this.pages) p.removeAllListeners("request");
  }
}

/** Laisse retomber le réseau ET les effets React déclenchés en cascade.
 *  `networkidle` seul rate un second appel parti après un `setState`. */
export async function settle(page: Page): Promise<void> {
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(400);
}

/**
 * ⚠ COMBIEN DE FOIS UN EFFET DE MONTAGE PART, EN DÉVELOPPEMENT.
 *
 * `React.StrictMode` monte DEUX fois — c'est la raison même pour laquelle cette
 * suite vise les serveurs de dev (voir `playwright.config.ts`). Un effet de
 * LECTURE part donc deux fois, et c'est correct : React vérifie ainsi qu'il
 * supporte d'être rejoué.
 *
 * ⚠ La première version exigeait 1 sur des lectures — c'est-à-dire exigeait que
 * StrictMode n'existe pas, dans l'environnement choisi précisément parce qu'il
 * existe. Exiger 2 n'est pas non plus « tester React » : ce qu'on verrouille,
 * c'est qu'il n'y en ait pas TROIS. Une cascade — un `setState` qui relance le
 * chargement — se voit immédiatement ici.
 *
 * ⚠ Les effets à EFFET DE BORD restent à 1 : deux montages ne doivent PAS
 * consommer deux jetons. Le premier vrai run l'a confirmé de la meilleure
 * façon possible — UN SEUL `POST /auth/refresh` pendant que TOUTES les lectures
 * partaient en double, dans les deux applications. C'est la preuve de bout en
 * bout que le mutex de D115 tient sous double montage réel.
 */
export const MONTAGES_PAR_RENDU = 2;

/**
 * Navigation INTERNE à la SPA, sans recharger le document.
 *
 * ⚠ POURQUOI PAS `page.goto()` : il recharge TOUJOURS le document. La première
 * version d'A5 s'en servait pour « naviguer » — elle comparait donc un
 * démarrage à froid… à un autre démarrage à froid. Les quatre tests passaient
 * sans rien mesurer.
 *
 * ⚠ POURQUOI PAS UN CLIC : il n'existe aucun lien stable entre les routes
 * protégées du Pro, et viser un libellé traduit rendrait la suite dépendante de
 * l'i18n. On pousse l'historique et on notifie le routeur, qui écoute
 * `popstate`.
 */
export async function spaNavigate(page: Page, path: string): Promise<void> {
  await page.evaluate((to) => {
    window.history.pushState({}, "", to);
    window.dispatchEvent(new PopStateEvent("popstate"));
  }, path);
}

/** Pose un témoin sur `window`. */
export async function markPage(page: Page): Promise<void> {
  await page.evaluate(() => {
    (window as unknown as Record<string, unknown>).__zwadjSpaTemoin = true;
  });
}

/**
 * Le témoin a-t-il survécu ? S'il a disparu, un document a été rechargé.
 *
 * ⚠ C'est ce qui empêche A5 de redevenir vide en silence : sans cette
 * vérification, remplacer `spaNavigate` par un `goto` rendrait les tests verts
 * ET sans objet, exactement comme avant.
 */
export async function pageStillAlive(page: Page): Promise<boolean> {
  return page.evaluate(() => (window as unknown as Record<string, unknown>).__zwadjSpaTemoin === true);
}

// ── Rang 25 (D316) — les PARCOURS ─────────────────────────────────────────────
//
// ⚠ Jusqu'ici, aucune spec n'exerçait un parcours fonctionnel : aucune ne
// chargeait la fiche salle (D315). Les trois défauts du rang 25 vivaient à côté
// d'une suite verte. Les aides ci-dessous préparent les DONNÉES d'un parcours
// par l'API réelle, comme le ferait chaque rôle ; seules deux écritures passent
// par la base, et chacune dit un état du produit : la vérification d'e-mail
// (patron de `createVerifiedAccount`) et l'élévation ADMIN — aucun chemin du
// produit ne crée un ADMIN (décision n° 4, « endpoints protégés + DBeaver »).

/** Appel d'API BRUT : statut, corps texte, corps JSON s'il en est un. Le texte
 *  est gardé tel quel — un corps VIDE n'est pas un corps `null` (D315, défaut 3). */
export async function apiCall(
  method: string,
  path: string,
  token?: string,
  body?: unknown
): Promise<{ status: number; text: string; json: unknown }> {
  const res = await appelHttp(`${API}/api/v1${path}`, {
    method,
    headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  const text = await res.text();
  let json: unknown = undefined;
  try {
    json = JSON.parse(text);
  } catch {
    /* corps non JSON : `json` reste `undefined`, `text` dit ce qui est venu */
  }
  return { status: res.status, text, json };
}

/** Jeton d'accès d'un compte, par la connexion réelle. Rang 78 (D376, R-3) : l'API de l'e2e tourne drapeau LEVÉ — un ADMIN reçoit d'abord un DÉFI, et ce jeton-ci est celui de la SECONDE étape (`POST /auth/mfa/verify`, le code
 *  TOTP du pas suivant calculé par `mfa-admin.ts`) ; un CLIENT ou un PRO ne reçoit jamais de défi, rien ne change pour eux. */
export async function accessTokenOf(account: Account): Promise<string> {
  const res = await apiCall("POST", "/auth/login", undefined, { email: account.email, password: account.password });
  if (res.status !== 200) throw new Error(`login ${account.role} e2e a échoué (${res.status}) : ${res.text}`);
  const corps = res.json as { accessToken?: string; mfaRequired?: boolean; challengeToken?: string };
  if (corps.mfaRequired === true) {
    // Un code de secours GARDÉ d'abord (aucune attente) : un pas TOTP ne sert qu'une fois (S-467), donc deux connexions du même compte dans le même pas attendraient jusqu'à 30 s — une spec qui publie cinq salles
    // par le MÊME administrateur dépassait ses 90 s (r50 M-2, mesuré, D376). Les dix codes épuisés, le TOTP reprend (`nextTotpCode` attend honnêtement le pas suivant).
    const verif = await apiCall("POST", "/auth/mfa/verify", undefined, { challengeToken: corps.challengeToken, code: takeBackupCode(account.email) ?? (await nextTotpCode(account.email)) });
    if (verif.status !== 200) throw new Error(`verify ADMIN e2e a échoué (${verif.status}) : ${verif.text}`);
    return (verif.json as { accessToken: string }).accessToken;
  }
  return corps.accessToken as string;
}

/**
 * Rang 78 (D376, R-3, MD-18) — UN ADMINISTRATEUR INSCRIT à la MFA, par les routes RÉELLES : un compte vérifié neuf, élevé à ADMIN avec son code d'inscription posé comme `admin:promote` le pose (`mfa-admin.ts`), puis le défi
 * `ENROLL` du login, `enroll/start` (la clé), `enroll/confirm` (le premier code TOTP calculé par le module pur de MFA-1) — les dix codes de secours sont gardés en mémoire du worker. Un compte par appel : le rejeu d'un pas
 * TOTP empêche deux connexions du même compte dans le même pas, et un test ne partage jamais un administrateur. Rend le compte ; `accessTokenOf` sait ensuite le connecter.
 */
export async function createEnrolledAdmin(): Promise<Account> {
  const admin = await createVerifiedAccount("CLIENT");
  const enrollmentCode = await promoteWithEnrollmentCode(admin.email);
  const login = await apiCall("POST", "/auth/login", undefined, { email: admin.email, password: admin.password });
  const defi = login.json as { mfaRequired?: boolean; purpose?: string; challengeToken?: string };
  if (login.status !== 200 || defi.mfaRequired !== true || defi.purpose !== "ENROLL") throw new Error(`login ADMIN e2e : un défi ENROLL était attendu (${login.status}) : ${login.text}`);
  const start = await apiCall("POST", "/auth/mfa/enroll/start", undefined, { challengeToken: defi.challengeToken, enrollmentCode });
  if (start.status !== 200) throw new Error(`enroll/start e2e a échoué (${start.status}) : ${start.text}`);
  rememberFactor(admin.email, (start.json as { secret: string }).secret);
  const confirm = await apiCall("POST", "/auth/mfa/enroll/confirm", undefined, { challengeToken: defi.challengeToken, code: await nextTotpCode(admin.email) });
  if (confirm.status !== 200) throw new Error(`enroll/confirm e2e a échoué (${confirm.status}) : ${confirm.text}`);
  rememberBackupCodes(admin.email, (confirm.json as { backupCodes: string[] }).backupCodes);
  return admin;
}

/** Référentiels (wilayas, communes…) par le seed de PRODUCTION, idempotent
 *  (upsert par clé naturelle) : `global-setup` recrée une base vide, et une
 *  salle exige une commune. Même geste que les captures de D315. */
export function seedReferentials(): void {
  execFileSync("pnpm", ["--filter", "@zwadj/api", "run", "db:seed"], {
    env: { ...process.env, DATABASE_URL },
    shell: process.platform === "win32", // ⚠ sans ça, `pnpm` n'est pas résolu sous Windows
    stdio: ["ignore", "pipe", "pipe"]
  });
}

/** Une salle PUBLIÉE, avec un créneau « Soirée », créée comme le feraient ses
 *  rôles : le PRO la crée, l'ADMIN la publie (la garde « au moins un créneau
 *  actif » s'applique). Formes RELEVÉES chez un appelant existant
 *  (`apps/api/test/int/bookings.int-spec.ts`, `makeVenue` et `setup`), jamais
 *  écrites de mémoire. Exige `seedReferentials()` au préalable.
 *  Rang 26 (D317) : rend AUSSI le compte PRO qui possède la salle — le parcours
 *  de réservation se joue des deux côtés, et le pro répond depuis SA salle. */
export async function createPublishedVenue(): Promise<{ id: string; slug: string; nameFr: string; pro: Account }> {
  const pro = await createVerifiedAccount("PRO");
  // Rang 78 (D376, R-3) : l'API de l'e2e tourne drapeau LEVÉ — l'administrateur est inscrit à la MFA par les routes réelles (un compte neuf par appel).
  const admin = await createEnrolledAdmin();
  const db = new Client({ connectionString: DATABASE_URL });
  await db.connect();
  let cityId: string;
  try {
    const { rows } = await db.query<{ id: string }>(`SELECT id FROM cities ORDER BY name_fr LIMIT 1`);
    if (rows[0] === undefined) throw new Error("Aucune commune : seedReferentials() n'a pas été appelé.");
    cityId = rows[0].id;
  } finally {
    await db.end();
  }
  const [tPro, tAdmin] = [await accessTokenOf(pro), await accessTokenOf(admin)];
  const nameFr = `Salle e2e ${randomUUID().slice(0, 8)}`;
  const venue = await apiCall("POST", "/venues", tPro, {
    cityId, nameFr, nameAr: "قاعة", capacityMax: 400, basePriceCents: 18_000_000, bookingMode: "MULTI_SLOT"
  });
  if (venue.status !== 201) throw new Error(`POST /venues : ${venue.status} ${venue.text}`);
  const { id, slug } = venue.json as { id: string; slug: string };
  const slot = await apiCall("POST", `/venues/${id}/slot-templates`, tPro, {
    nameFr: "Soirée", nameAr: "سهرة", startMinutes: 1200, endMinutes: 1560, basePriceCents: 18_000_000
  });
  if (slot.status !== 201) throw new Error(`POST slot-templates : ${slot.status} ${slot.text}`);
  const pub = await apiCall("POST", `/admin/venues/${id}/publish`, tAdmin);
  if (pub.status !== 200) throw new Error(`publication : ${pub.status} ${pub.text}`);
  return { id, slug, nameFr, pro };
}
