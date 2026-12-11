// Intégration du DOCUMENT du devis (PDF) — rang 33 (D326). Méthode : normale, AVEC la règle des montants (décision du relecteur de D325, décision 4 de D326).
//
// Ce qui ne se prouve QU'ICI, contre une vraie base et la vraie route :
//   - le propriétaire de la salle du devis, et lui seul, télécharge (un autre pro, un client, un anonyme : refusés) ;
//   - le PDF d'une version qui n'est plus active est REFUSÉ ; le serveur ne sert ni l'ancienne valeur ni une autre version à sa place ;
//   - ⛔ LE MONTANT IMPRIMÉ EST LA VALEUR STOCKÉE : une ligne dont `deposit_cents` n'est PAS 30 % du total (écriture directe, comme l'état d'une ligne
//     ancienne) s'imprime telle quelle ; et ⛔ UN CHANGEMENT DES RÈGLES DE PRIX APRÈS LE DEVIS NE CHANGE PAS LE MONTANT IMPRIMÉ ;
//   - la langue : celle que le pro DEMANDE à ce téléchargement (rang 38, décision A de Ko) — jamais celle du compte du client ;
//   - rang 38 (L35-2) : le détail des lignes selon DB-9 (le TYPE de tarification), et le nom du palier lu sur la LIGNE stockée (renommer le palier après le devis ne change pas le PDF) ;
//   - la route n'écrit RIEN (la ligne du devis est identique avant et après) ;
//   - le canal « e-mail » est ÉCRIT en base puis relu — la base n'en liste pas les valeurs (`quotes_sent_via_not_blank`), l'énuméré de `@zwadj/types` est seule autorité.
//
// ⚠ COMMENT LE MONTANT IMPRIMÉ SE LIT : le texte d'un PDF de Chromium est écrit en glyphes (identifiants de police) — il ne se relit pas sans un extracteur qu'on n'a pas. Le test observe
// donc le HTML que la vraie route CONFIE au moteur (espion sur `PlaywrightPdfRenderer.prototype.render`) : c'est lui qui porte les montants ; le moteur, lui, est mesuré par
// `pdf-renderer.int-spec.ts` (script inerte, réseau muet, police embarquée) et par la preuve de l'arabe (les pages rastérisées).
import request from "supertest";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import arMessages from "@zwadj/i18n/messages/ar.json";
import frMessages from "@zwadj/i18n/messages/fr.json";
import { formatDZD, QUOTE_SENT_VIA_ORDER, QuoteErrorCode, ServicePricingType, type QuoteConversionDTO, type QuoteDTO, type ServiceDTO, type VenueProDTO } from "@zwadj/types";
import { PlaywrightPdfRenderer } from "../../src/documents/playwright-pdf.renderer";
import { DRAFT_WATERMARK_RGB, buildQuoteDocumentHtml } from "../../src/documents/quote-document";
import { loadDocumentFontCss } from "../../src/documents/quote-document-fonts";
import type { QuoteDocumentRecord } from "../../src/documents/quote-document-source";
import { createTestApp, loginAs, registerUser, truncateAll, verifyLastRegistered, type TestContext } from "./helpers";
import { pdfColorOperatorCount, pdfFonts, pdfPageCount } from "./pdf-inspect";

let ctx: TestContext;
const PRO = { role: "PRO", email: "pro@example.dz", password: "Motdepasse1", businessName: "Salles Pro", phone: "+213550000009" };
const AUTRE_PRO = { role: "PRO", email: "autre-pro@example.dz", password: "Motdepasse1", businessName: "Autre Salle", phone: "+213550000008" };
const CLIENT_AR = { role: "CLIENT", email: "amina@example.dz", password: "Motdepasse1", firstName: "آمنة", lastName: "بن سالم", locale: "ar" };
const CLIENT_FR = { role: "CLIENT", email: "yacine@example.dz", password: "Motdepasse1", firstName: "Yacine", lastName: "Benali", locale: "fr" };
const api = () => request(ctx.app.getHttpServer());
const authH = (t: string) => ({ Authorization: `Bearer ${t}` });
/** `.expect(<statut>)` de supertest lève une `Error`, PAS une `AssertionError` (D305, mesuré par `neutralize-r33.py`) : un verdict s'écrit par `expect` de vitest. Une assertion-fonction de
 *  supertest laisse remonter ce que `expect` lève — le statut reçu s'imprime « expected 200 to be 404 ». */
const statut = (attendu: number) => (res: request.Response) => {
  expect(res.status).toBe(attendu);
};

// ⛔ Rang 86 (D384, R-5) : la date d'un devis ne peut plus être passée. Elle est DÉRIVÉE de l'horloge (aujourd'hui à Alger + 120 jours), jamais écrite en dur : une date « dans le futur » cesse de l'être et fait rougir la suite sans qu'une ligne ait bougé (D213, D227).
const EVENT_DATE = new Date(Date.now() + 3_600_000 + 120 * 86_400_000).toISOString().slice(0, 10);
const SLOT_PRICE = 20_000_000;
/** Rang 41 (D336) — les libellés du document, lus dans les catalogues : le champ « Client » se retrouve par SON libellé, jamais par une position. */
const LIBELLES = { fr: frMessages.quote.document, ar: arMessages.quote.document } as const;

/** Rang 41 (D336) — une fiche client du pro, par la VRAIE route (K-2). */
async function ficheDe(token: string, corps: Record<string, unknown>): Promise<{ id: string }> {
  const res = await api().post("/api/v1/pro/clients").set(authH(token)).send(corps);
  expect(res.status, JSON.stringify(res.body)).toBe(200);
  return res.body.record as { id: string };
}

interface Fixture {
  token: string;
  venue: VenueProDTO;
  slotId: string;
}

async function seedGeographie() {
  const wilaya = await ctx.prisma.wilaya.create({ data: { code: 16, nameFr: "Alger", nameAr: "الجزائر" } });
  return ctx.prisma.city.create({ data: { wilayaId: wilaya.id, nameFr: "Hydra", nameAr: "حيدرة", lat: 36.7, lng: 3.0 } });
}

async function pro(compte: typeof PRO, cityId: string, nameAr = "قاعة الياسمين للأفراح"): Promise<Fixture> {
  await registerUser(ctx, compte);
  await verifyLastRegistered(ctx);
  const token = await loginAs(ctx, compte.email, compte.password);
  const created = await api()
    .post("/api/v1/venues")
    .set(authH(token))
    .send({ cityId, nameFr: `Salle ${compte.businessName}`, nameAr, capacityMax: 400, basePriceCents: 18_000_000, bookingMode: "MULTI_SLOT" })
    .expect(statut(201));
  const venue = created.body as VenueProDTO;
  const slot = await api()
    .post(`/api/v1/venues/${venue.id}/slot-templates`)
    .set(authH(token))
    .send({ nameFr: "Soirée", nameAr: "سهرة", startMinutes: 1200, endMinutes: 1560, basePriceCents: SLOT_PRICE })
    .expect(statut(201));
  return { token, venue, slotId: (slot.body as { id: string }).id };
}

const makeQuote = (f: Fixture, over: Record<string, unknown> = {}) =>
  api().post(`/api/v1/venues/${f.venue.id}/quotes`).set(authH(f.token)).send({ eventDate: EVENT_DATE, slotTemplateId: f.slotId, guests: 250, ...over });

/** Les octets d'un PDF restent des octets ; une ERREUR (JSON) se lit comme du JSON — sans cela, les corps des 4xx arrivent en `Buffer` et aucune assertion sur leur code ne voit rien. */
const binaire = (res: request.Response, done: (err: Error | null, body: unknown) => void) => {
  const morceaux: Buffer[] = [];
  res.on("data", (c: Buffer) => morceaux.push(c));
  res.on("end", () => {
    const octets = Buffer.concat(morceaux);
    done(null, String(res.headers["content-type"] ?? "").includes("json") ? (JSON.parse(octets.toString("utf8")) as unknown) : octets);
  });
};
const documentDe = (token: string, id: string, query: Record<string, string> = { locale: "fr" }) =>
  api().get(`/api/v1/quotes/${id}/document`).query(query).set(authH(token)).buffer(true).parse(binaire);

/** Espion du moteur : la route est la VRAIE (rôles, propriété, politique, modèle) ; seul le rendu est remplacé — sauf `reel`, qui le laisse passer en l'enregistrant. */
function espionner(reel = false) {
  // Sans implémentation de remplacement, l'espion appelle l'ORIGINAL et enregistre ses arguments.
  const spy = vi.spyOn(PlaywrightPdfRenderer.prototype, "render");
  if (!reel) spy.mockImplementation(async () => Buffer.from("%PDF-1.4\n%%EOF\n"));
  return { vus: () => spy.mock.calls.map((c) => c[0]) };
}

beforeAll(async () => {
  ctx = await createTestApp();
});
afterAll(async () => {
  await ctx.app.close();
});
beforeEach(async () => {
  await truncateAll(ctx.prisma);
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("La route — rôles, propriété, contrat (décision 4)", () => {
  it("le propriétaire télécharge : application/pdf, pièce jointe, non mise en cache, langue appliquée — et la ligne du devis est INCHANGÉE (la route n'écrit rien)", async () => {
    const city = await seedGeographie();
    const f = await pro(PRO, city.id);
    const q = (await makeQuote(f).expect(statut(201))).body as QuoteDTO;
    const avant = await ctx.prisma.quote.findUniqueOrThrow({ where: { id: q.id } });
    const { vus } = espionner();

    const res = await documentDe(f.token, q.id, { locale: "ar" }).expect(statut(200));
    expect(res.headers["content-type"]).toMatch(/^application\/pdf/);
    // Rang 39 (D333, K-7) : le nom du fichier est la référence du devis, la langue DEMANDÉE et la version — construit ici par de simples chaînes, sans la fonction testée.
    expect(q.reference).toMatch(/^DEVIS-\d{4}-\d{4,}-\d{4,} v1$/u);
    expect(res.headers["content-disposition"]).toBe(`attachment; filename="${q.reference.replace(" v1", "_ar_v1")}.pdf"`);
    expect(res.headers["cache-control"]).toBe("private, no-store");
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["content-language"]).toBe("ar");
    expect(vus()).toHaveLength(1);
    // Rang 39 : la référence imprimée dans le document est CELLE du devis (celle du DTO, bâtie sur la ligne stockée), dans le document confié au moteur.
    expect(vus()[0]).toContain(q.reference);

    const apres = await ctx.prisma.quote.findUniqueOrThrow({ where: { id: q.id } });
    expect(apres).toEqual(avant);
    // Aucun devis de plus, aucune autre ligne : le document se GÉNÈRE, il ne se stocke pas (Ko : « je ne veux stocker que les données structurées »).
    expect(await ctx.prisma.quote.count()).toBe(1);
  });

  it("le VRAI moteur : un PDF valide, la police du dépôt embarquée et seule", async () => {
    const city = await seedGeographie();
    const f = await pro(PRO, city.id);
    const q = (await makeQuote(f).expect(statut(201))).body as QuoteDTO;
    espionner(true);

    const res = await documentDe(f.token, q.id, { locale: "ar" }).expect(statut(200));
    const pdf = res.body as Buffer;
    expect(pdf.subarray(0, 5).toString("latin1")).toBe("%PDF-");
    const polices = pdfFonts(pdf);
    expect(polices.length).toBeGreaterThan(0);
    expect(polices.filter((p) => !p.embedded || !/ReadexPro/.test(p.name))).toEqual([]);
  }, 90_000);

  it("⛔ un AUTRE pro est refusé en 404 indistinct — rien n'est rendu : un identifiant deviné ne livre pas les données d'un client", async () => {
    const city = await seedGeographie();
    const f = await pro(PRO, city.id);
    const autre = await pro(AUTRE_PRO, city.id);
    const q = (await makeQuote(f).expect(statut(201))).body as QuoteDTO;
    const { vus } = espionner();

    const res = await documentDe(autre.token, q.id).expect(statut(404));
    const inexistant = await documentDe(autre.token, "01a10f0a-0000-7000-8000-000000000000").expect(statut(404));
    const malForme = await documentDe(autre.token, "pas-un-uuid").expect(statut(404));
    expect((res.body as { code?: string }).code ?? (res.body as { message?: { code?: string } }).message?.code).toBe(QuoteErrorCode.QUOTE_NOT_FOUND);
    // Les trois refus sont INDISCERNABLES : on ne peut pas sonder l'existence d'un devis.
    // L'enveloppe porte aussi `path` et `timestamp` (posés par le filtre d'exceptions, différents par construction) : ce qui doit être identique est le statut et le MESSAGE.
    const lisible = (b: unknown) => ({ statusCode: (b as { statusCode: number }).statusCode, message: (b as { message: unknown }).message });
    expect(lisible(res.body)).toEqual(lisible(inexistant.body));
    expect(lisible(res.body)).toEqual(lisible(malForme.body));
    expect(vus()).toHaveLength(0);
  });

  it("un CLIENT est refusé (403), un anonyme aussi (401), une salle SUPPRIMÉE rend le même 404", async () => {
    const city = await seedGeographie();
    const f = await pro(PRO, city.id);
    const q = (await makeQuote(f).expect(statut(201))).body as QuoteDTO;
    await registerUser(ctx, CLIENT_FR);
    await verifyLastRegistered(ctx);
    const tClient = await loginAs(ctx, CLIENT_FR.email, CLIENT_FR.password);
    const { vus } = espionner();

    await documentDe(tClient, q.id).expect(statut(403));
    await api().get(`/api/v1/quotes/${q.id}/document`).query({ locale: "fr" }).expect(statut(401));
    await ctx.prisma.venue.update({ where: { id: f.venue.id }, data: { deletedAt: new Date() } });
    await documentDe(f.token, q.id).expect(statut(404));
    expect(vus()).toHaveLength(0);
  });

  it("la langue de repli est OBLIGATOIRE et se limite à fr / ar : absente ou autre, 400", async () => {
    const city = await seedGeographie();
    const f = await pro(PRO, city.id);
    const q = (await makeQuote(f).expect(statut(201))).body as QuoteDTO;
    const { vus } = espionner();
    await documentDe(f.token, q.id, {}).expect(statut(400));
    await documentDe(f.token, q.id, { locale: "en" }).expect(statut(400));
    await documentDe(f.token, q.id, { locale: "AR" }).expect(statut(400));
    await documentDe(f.token, q.id, { locale: "fr", autre: "x" }).expect(statut(400));
    expect(vus()).toHaveLength(0);
  });
});

describe("⛔ La VERSION ACTIVE (décision 1) — le serveur ne sert ni l'ancienne valeur ni une autre version à sa place", () => {
  it("après une révision, le PDF de la v1 est REFUSÉ (409, `latestVersion` 2) et celui de la v2 est servi", async () => {
    const city = await seedGeographie();
    const f = await pro(PRO, city.id);
    const v1 = (await makeQuote(f).expect(statut(201))).body as QuoteDTO;
    const v2 = (
      await api().post(`/api/v1/quotes/${v1.id}/revise`).set(authH(f.token)).send({ eventDate: EVENT_DATE, slotTemplateId: f.slotId, guests: 120 }).expect(statut(201))
    ).body as QuoteDTO;
    expect(v2.version).toBe(2);
    const { vus } = espionner();

    const refus = await documentDe(f.token, v1.id).expect(statut(409));
    const corps = refus.body as { message?: { code?: string; latestVersion?: number } };
    expect(corps.message?.code ?? (refus.body as { code?: string }).code).toBe(QuoteErrorCode.QUOTE_VERSION_NOT_ACTIVE);
    expect(corps.message?.latestVersion ?? (refus.body as { latestVersion?: number }).latestVersion).toBe(2);
    expect(vus()).toHaveLength(0); // rien n'a été rendu : ni l'ancienne valeur, ni la v2 à la place

    await documentDe(f.token, v2.id).expect(statut(200));
    expect(vus()).toHaveLength(1);
  });

  it("une chaîne dont la dernière version est ANNULÉE rend le 409 de statut ; une ANCIENNE version annulée reste « pas la version active » (ordre des refus)", async () => {
    const city = await seedGeographie();
    const f = await pro(PRO, city.id);
    const v1 = (await makeQuote(f).expect(statut(201))).body as QuoteDTO;
    const v2 = (await api().post(`/api/v1/quotes/${v1.id}/revise`).set(authH(f.token)).send({ eventDate: EVENT_DATE, slotTemplateId: f.slotId, guests: 120 }).expect(statut(201)))
      .body as QuoteDTO;
    await api().post(`/api/v1/quotes/${v1.id}/cancel`).set(authH(f.token)).send({}).expect(statut(201));
    espionner();

    // v1 : annulée ET plus ancienne ⇒ « pas la version active » (l'information utile).
    const ancienne = await documentDe(f.token, v1.id).expect(statut(409));
    expect(JSON.stringify(ancienne.body)).toContain(QuoteErrorCode.QUOTE_VERSION_NOT_ACTIVE);
    expect(JSON.stringify(ancienne.body)).not.toContain(QuoteErrorCode.QUOTE_STATUS_CONFLICT);
    // v2 annulée à son tour : la chaîne n'a plus de version active, le statut RÉEL parle.
    await api().post(`/api/v1/quotes/${v2.id}/cancel`).set(authH(f.token)).send({}).expect(statut(201));
    const close = await documentDe(f.token, v2.id).expect(statut(409));
    expect(JSON.stringify(close.body)).toContain(QuoteErrorCode.QUOTE_STATUS_CONFLICT);
  });
});

describe("⛔ LA RÈGLE DES MONTANTS — le PDF imprime la valeur STOCKÉE, jamais un recalcul (précision de Ko, décision 1)", () => {
  it("test 1 — l'acompte stocké, qui n'est PAS 30 % du total, s'imprime tel quel", async () => {
    const city = await seedGeographie();
    const f = await pro(PRO, city.id);
    const q = (await makeQuote(f).expect(statut(201))).body as QuoteDTO;
    // Écriture DIRECTE : l'état d'une ligne dont l'acompte a été fixé autrement. Aucun chemin de l'API ne sait plus le produire — c'est précisément le cas
    // qu'un `Math.round(total * 0.3)` côté PDF ne saurait pas imprimer.
    const STOCKE = 12_345_000;
    await ctx.prisma.quote.update({ where: { id: q.id }, data: { depositCents: STOCKE } });
    expect(STOCKE).not.toBe(Math.round(q.totalCents * 0.3));
    const { vus } = espionner();

    await documentDe(f.token, q.id).expect(statut(200));
    const html = vus()[0] as string;
    expect(html).toContain(formatDZD(STOCKE));
    expect(html).not.toContain(formatDZD(Math.round(q.totalCents * 0.3)));
    expect(html).not.toContain(formatDZD(q.depositCents));
  });

  it("test 2 — un changement des RÈGLES DE PRIX APRÈS le devis ne change PAS le montant imprimé (et un NOUVEAU devis, lui, suit les nouvelles règles)", async () => {
    const city = await seedGeographie();
    const f = await pro(PRO, city.id);
    const ancien = (await makeQuote(f).expect(statut(201))).body as QuoteDTO;

    // Les règles changent : le prix du créneau monte ET une règle de saison couvre le mois de l'événement.
    await api().patch(`/api/v1/venues/${f.venue.id}/slot-templates/${f.slotId}`).set(authH(f.token)).send({ basePriceCents: 30_000_000 }).expect(statut(200));
    await api()
      .post(`/api/v1/venues/${f.venue.id}/slot-templates/${f.slotId}/pricing-rules`)
      .set(authH(f.token))
      // ⛔ Rang 86 (D384, R-5) : la date du devis est dérivée de l'horloge, donc son MOIS aussi — la règle de saison couvre le mois de CETTE date, plus un « septembre » écrit en dur (qui ne couvrait la date que tant qu'elle était en septembre).
      .send({ ruleType: "SEASON", label: "Mois de l'événement", priceCents: 35_000_000, startMonth: Number(EVENT_DATE.slice(5, 7)), endMonth: Number(EVENT_DATE.slice(5, 7)) })
      .expect(statut(201));

    // Le test ne prouve quelque chose QUE si les règles ont bel et bien changé : un devis neuf, sur les mêmes conditions, coûte autre chose.
    const neuf = (await makeQuote(f).expect(statut(201))).body as QuoteDTO;
    expect(neuf.totalCents).not.toBe(ancien.totalCents);
    expect(neuf.basePriceCents).toBe(35_000_000);

    const { vus } = espionner();
    await documentDe(f.token, ancien.id).expect(statut(200));
    const html = vus()[0] as string;
    expect(html).toContain(formatDZD(ancien.basePriceCents));
    expect(html).toContain(formatDZD(ancien.totalCents));
    expect(html).toContain(formatDZD(ancien.depositCents));
    expect(html).not.toContain(formatDZD(neuf.basePriceCents));
    expect(html).not.toContain(formatDZD(neuf.depositCents));
  });
});

describe("La langue du PDF (rang 38, décision A de Ko) — celle que le pro DEMANDE à ce téléchargement, jamais celle du compte du client", () => {
  it("dans les deux sens, avec ou sans fiche : `Content-Language` et la langue du HTML sont la langue DEMANDÉE", async () => {
    const city = await seedGeographie();
    const f = await pro(PRO, city.id);
    const fiche = await ficheDe(f.token, { phone: "0555123456", nameAr: "آمنة بن سالم", nameLatin: "Amina Bensalem" });
    const avecFiche = (await makeQuote(f, { clientRecordId: fiche.id, clientNameAr: "آمنة بن سالم", clientNameLatin: "Amina Bensalem" }).expect(statut(201))).body as QuoteDTO;
    const surPlace = (await makeQuote(f).expect(statut(201))).body as QuoteDTO;
    const { vus } = espionner();

    for (const devis of [avecFiche, surPlace]) {
      for (const demandee of ["fr", "ar"] as const) {
        expect((await documentDe(f.token, devis.id, { locale: demandee }).expect(statut(200))).headers["content-language"]).toBe(demandee);
      }
    }
    expect(vus().map((h) => /<html lang="(fr|ar)"/.exec(h as string)?.[1])).toEqual(["fr", "ar", "fr", "ar"]);
  });
});

describe("⛔ D336 (M-7, S-52) — le PDF imprime la COPIE du nom du devis, celle de la LANGUE DU DOCUMENT, et rien d'autre", () => {
  /** Le contenu du champ « Client » du document confié au moteur — lu par son libellé, dans la langue du document. */
  const champClient = (html: string, locale: "fr" | "ar") => {
    const libelle = LIBELLES[locale].client;
    const m = new RegExp(`<div class="champ"><small>${libelle}</small>([^<]*)</div>`, "u").exec(html);
    expect(m, `aucun champ « ${libelle} » dans le document`).not.toBeNull();
    return m![1];
  };

  it("la copie LATINE en français, la copie ARABE en arabe — jamais l'autre écriture", async () => {
    const city = await seedGeographie();
    const f = await pro(PRO, city.id);
    const fiche = await ficheDe(f.token, { phone: "0555123456", nameAr: "آمنة بن سالم", nameLatin: "Amina Bensalem" });
    const q = (await makeQuote(f, { clientRecordId: fiche.id, clientNameAr: "آمنة بن سالم", clientNameLatin: "Amina Bensalem" }).expect(statut(201))).body as QuoteDTO;
    const { vus } = espionner();
    await documentDe(f.token, q.id, { locale: "fr" }).expect(statut(200));
    await documentDe(f.token, q.id, { locale: "ar" }).expect(statut(200));
    const [fr, ar] = vus() as string[];
    expect(champClient(fr!, "fr")).toBe("Amina Bensalem");
    expect(fr).not.toContain("آمنة بن سالم");
    expect(champClient(ar!, "ar")).toBe("آمنة بن سالم");
    expect(ar).not.toContain("Amina Bensalem");
  });

  it("⛔ S-52 — une copie ABSENTE dans la langue du document s'imprime « — », jamais l'AUTRE écriture en repli", async () => {
    const city = await seedGeographie();
    const f = await pro(PRO, city.id);
    const fiche = await ficheDe(f.token, { phone: "0555123456", nameLatin: "Amina Bensalem" });
    const q = (await makeQuote(f, { clientRecordId: fiche.id, clientNameLatin: "Amina Bensalem" }).expect(statut(201))).body as QuoteDTO;
    const { vus } = espionner();
    await documentDe(f.token, q.id, { locale: "ar" }).expect(statut(200));
    const ar = vus()[0] as string;
    expect(champClient(ar, "ar")).toBe("—");
    expect(ar).not.toContain("Amina Bensalem");
  });

  it("⛔ MD-12 — la fiche MODIFIÉE après la création du devis ne change pas le PDF : il imprime la copie STOCKÉE", async () => {
    const city = await seedGeographie();
    const f = await pro(PRO, city.id);
    const fiche = await ficheDe(f.token, { phone: "0555123456", nameLatin: "Amina Bensalem" });
    const q = (await makeQuote(f, { clientRecordId: fiche.id, clientNameLatin: "Amina Bensalem" }).expect(statut(201))).body as QuoteDTO;
    const modifiee = await api().patch(`/api/v1/pro/clients/${fiche.id}`).set(authH(f.token)).send({ nameLatin: "Nom Changé" });
    expect(modifiee.status).toBe(200);
    const { vus } = espionner();
    await documentDe(f.token, q.id, { locale: "fr" }).expect(statut(200));
    const fr = vus()[0] as string;
    expect(champClient(fr, "fr")).toBe("Amina Bensalem");
    expect(fr).not.toContain("Nom Changé");
  });

  it("⛔ M-7 — le COMPTE n'est plus lu : un devis hérité lié à un compte (`client_id` posé en base) et SANS copie imprime « — », jamais le nom du compte", async () => {
    const city = await seedGeographie();
    const f = await pro(PRO, city.id);
    await registerUser(ctx, CLIENT_AR);
    await verifyLastRegistered(ctx);
    const compte = await ctx.prisma.user.findUniqueOrThrow({ where: { email: CLIENT_AR.email }, select: { id: true } });
    const q = (await makeQuote(f).expect(statut(201))).body as QuoteDTO;
    // L'état d'un devis HÉRITÉ (avant D336, `clientId` était accepté à la création) : posé en base, comme une ligne ancienne.
    await ctx.prisma.$executeRaw`UPDATE quotes SET client_id = ${compte.id}::uuid WHERE id = ${q.id}::uuid`;
    const { vus } = espionner();
    await documentDe(f.token, q.id, { locale: "ar" }).expect(statut(200));
    await documentDe(f.token, q.id, { locale: "fr" }).expect(statut(200));
    const [ar, fr] = vus() as string[];
    expect(champClient(ar!, "ar")).toBe("—");
    expect(champClient(fr!, "fr")).toBe("—");
    for (const html of [ar!, fr!]) {
      expect(html).not.toContain(CLIENT_AR.firstName);
      expect(html).not.toContain(CLIENT_AR.lastName);
    }
  });

  it("la copie complétée par la boîte de langue (K-5) est celle que le PDF imprime ensuite", async () => {
    const city = await seedGeographie();
    const f = await pro(PRO, city.id);
    const fiche = await ficheDe(f.token, { phone: "0555123456", nameLatin: "Amina Bensalem" });
    const q = (await makeQuote(f, { clientRecordId: fiche.id, clientNameLatin: "Amina Bensalem" }).expect(statut(201))).body as QuoteDTO;
    const complete = await api().post(`/api/v1/quotes/${q.id}/client-name`).set(authH(f.token)).send({ locale: "ar", name: "آمنة بن سالم" });
    expect(complete.status).toBe(201);
    const { vus } = espionner();
    await documentDe(f.token, q.id, { locale: "ar" }).expect(statut(200));
    expect(champClient(vus()[0] as string, "ar")).toBe("آمنة بن سالم");
  });
});

describe("rang 38 (L35-2) — le PDF d'un devis à prestations de chaque type : DB-9, la valeur STOCKÉE, le nom du palier de la LIGNE", () => {
  /** Une salle, quatre prestations (une de chaque type de tarification) et un devis qui les choisit toutes ; chaque ligne rendue par le serveur est lue dans la réponse du devis. */
  async function devisAQuatreTypes() {
    const city = await seedGeographie();
    const f = await pro(PRO, city.id);
    const creer = async (corps: Record<string, unknown>) =>
      (await api().post(`/api/v1/venues/${f.venue.id}/services`).set(authH(f.token)).send(corps).expect(statut(201))).body as ServiceDTO;
    const fixe = await creer({ pricingType: "FIXED", nameFr: "Décoration", nameAr: "زينة", fixedPriceCents: 5_000_000 });
    const parInvite = await creer({ pricingType: "PER_GUEST", nameFr: "Traiteur", nameAr: "تموين", perGuestPriceCents: 200_000 });
    const parUnite = await creer({ pricingType: "PER_UNIT", nameFr: "Tables", nameAr: "طاولات", perUnitPriceCents: 300_000, unitNameFr: "table", unitNameAr: "طاولة", minUnits: 1, maxUnits: 50 });
    const palier = await creer({
      pricingType: "TIERED",
      nameFr: "Gâteau",
      nameAr: "كعكة",
      tiers: [
        { labelFr: "Standard", labelAr: "عادي", priceCents: 800_000 },
        { labelFr: "Premium", labelAr: "ممتاز", priceCents: 1_200_000 }
      ]
    });
    const premium = palier.tiers.find((t) => t.labelFr === "Premium") as ServiceDTO["tiers"][number];
    const q = (
      await makeQuote(f, {
        guests: 120,
        services: [{ serviceId: fixe.id }, { serviceId: parInvite.id }, { serviceId: parUnite.id, quantity: 6 }, { serviceId: palier.id, tierId: premium.id }]
      }).expect(statut(201))
    ).body as QuoteDTO;
    return { f, q, premium };
  }
  const ligneDe = (html: string, nom: string) => html.slice(html.indexOf("<tbody>"), html.indexOf("</tbody>")).split("<tr").find((l) => l.includes(nom)) ?? "";

  it("le détail suit le TYPE : « par invité » et « à l'unité » la quantité stockée, « à paliers » le nom du palier choisi (FR et AR), « fixe » rien — et chaque montant est celui du devis", async () => {
    const { f, q } = await devisAQuatreTypes();
    const { vus } = espionner();

    await documentDe(f.token, q.id, { locale: "fr" }).expect(statut(200));
    await documentDe(f.token, q.id, { locale: "ar" }).expect(statut(200));
    const [fr, ar] = vus() as [string, string];

    expect((fr.match(/<th\b/g) ?? []).length).toBe(3);
    expect(ligneDe(fr, "Décoration")).not.toMatch(/×|Premium/);
    expect(ligneDe(fr, "Traiteur")).toContain("× 120");
    expect(ligneDe(fr, "Tables")).toContain("× 6");
    expect(ligneDe(fr, "Gâteau")).toContain("Premium");
    expect(ligneDe(ar, "كعكة")).toContain("ممتاز");
    expect(ar).not.toContain("Premium");
    // Les montants de ligne sont ceux que le serveur a ÉCRITS dans le devis (la réponse de création les rend tels que stockés), jamais un produit recalculé.
    for (const l of q.lines) expect(fr).toContain(formatDZD(l.lineTotalCents));
  });

  it("⛔ le nom du palier est celui de la LIGNE stockée : renommer le palier dans le catalogue APRÈS le devis ne change PAS le PDF (P-3)", async () => {
    const { f, q, premium } = await devisAQuatreTypes();
    await ctx.prisma.serviceTier.update({ where: { id: premium.id }, data: { labelFr: "Renommé après le devis", labelAr: "أُعيدت تسميته" } });
    const { vus } = espionner();

    await documentDe(f.token, q.id, { locale: "fr" }).expect(statut(200));
    await documentDe(f.token, q.id, { locale: "ar" }).expect(statut(200));
    const [fr, ar] = vus() as [string, string];
    expect(ligneDe(fr, "Gâteau")).toContain("Premium");
    expect(fr).not.toContain("Renommé après le devis");
    expect(ligneDe(ar, "كعكة")).toContain("ممتاز");
    expect(ar).not.toContain("أُعيدت تسميته");
  });

  it("le VRAI moteur rend ce devis dans les deux langues : un PDF valide, la police du dépôt embarquée et seule", async () => {
    const { f, q } = await devisAQuatreTypes();
    espionner(true);

    for (const langue of ["fr", "ar"] as const) {
      const pdf = (await documentDe(f.token, q.id, { locale: langue }).expect(statut(200))).body as Buffer;
      expect(pdf.subarray(0, 5).toString("latin1")).toBe("%PDF-");
      expect(pdfFonts(pdf).filter((p) => !p.embedded || !/ReadexPro/.test(p.name))).toEqual([]);
    }
  }, 120_000);
});

describe("Le canal « e-mail » (décision 8) — réellement ÉCRIT en base, libellé mesuré, compté par l'entonnoir", () => {
  it("chaque canal de la liste d'autorité est accepté ET relu en base : un canal accepté par le type mais refusé par la base casserait ici", async () => {
    const city = await seedGeographie();
    const f = await pro(PRO, city.id);
    for (const canal of QUOTE_SENT_VIA_ORDER) {
      const q = (await makeQuote(f).expect(statut(201))).body as QuoteDTO;
      const res = await api().post(`/api/v1/quotes/${q.id}/deliver`).set(authH(f.token)).send({ sentVia: canal }).expect(statut(201));
      expect((res.body as QuoteDTO).sentVia).toBe(canal);
      const ligne = await ctx.prisma.quote.findUniqueOrThrow({ where: { id: q.id } });
      expect(ligne.sentVia).toBe(canal);
      expect(ligne.sentAt).not.toBeNull();
    }
    // Et la base n'a PAS de liste : le blanc seul est interdit — c'est pourquoi aucune migration n'a été écrite.
    const q = (await makeQuote(f).expect(statut(201))).body as QuoteDTO;
    await expect(ctx.prisma.quote.update({ where: { id: q.id }, data: { sentVia: "  " } })).rejects.toThrow();
    await api().post(`/api/v1/quotes/${q.id}/deliver`).set(authH(f.token)).send({ sentVia: "FAX" }).expect(statut(400));
  });

  it("l'entonnoir COMPTE le canal e-mail : un devis remis par e-mail entre dans `delivered`", async () => {
    const city = await seedGeographie();
    const f = await pro(PRO, city.id);
    const q = (await makeQuote(f).expect(statut(201))).body as QuoteDTO;
    const avant = (await api().get(`/api/v1/pro/venues/${f.venue.id}/quotes/conversion`).set(authH(f.token)).expect(statut(200))).body as QuoteConversionDTO;
    await api().post(`/api/v1/quotes/${q.id}/deliver`).set(authH(f.token)).send({ sentVia: "EMAIL" }).expect(statut(201));
    const apres = (await api().get(`/api/v1/pro/venues/${f.venue.id}/quotes/conversion`).set(authH(f.token)).expect(statut(200))).body as QuoteConversionDTO;
    expect(apres.delivered).toBe(avant.delivered + 1);
  });
});

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// L36-2 (D339) — LE FILIGRANE D'UN BROUILLON, rendu par le VRAI Chromium. Modes de défaillance : `docs/preuves/D339/cadrage-complement.md` (D-19, R-5).
//
// Ce qui ne se prouve QU'ICI : que le filigrane se répète sur CHAQUE page d'un document de plusieurs pages (le spike de D338 l'a mesuré avec 1, 4 et 7 pages), et — R-5 — qu'il ne CHANGE PAS la
// mise en page : le même devis a le même nombre de pages avec et sans filigrane, en français et en arabe (la mutation `absolute` fait passer le document de 4 à 3 pages). La LISIBILITÉ du
// filigrane sur les montants ne se mesure pas : Ko regarde un brouillon de plusieurs pages (S-82).
//
// ⚠ Le décompte lit la pose de la couleur PROPRE au filigrane dans les flux décompressés (`rg`, l'opérateur de couleur de remplissage) ; le lecteur est CALIBRÉ à deux bras, sur le vrai
// Chromium, avant toute mesure du lot : une couleur posée par un élément témoin ⇒ comptée ; le même document sans l'élément ⇒ zéro.
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
describe("⛔ D-19 (R-5) — le filigrane, mesuré dans le PDF que Chromium écrit", () => {
  const RENDU = 120_000;
  const moteur = new PlaywrightPdfRenderer();
  // ⚠ paresseuse : évaluée DANS les tests, pas à la collecte — une autorité absente ferait tomber le fichier entier, y compris ses tests d'avant.
  const couleur = () => `rgb(${DRAFT_WATERMARK_RGB.join(", ")})`;

  /** Un devis de `n` prestations (d'autant de pages que de lignes l'exigent) : stocké, jamais recalculé. */
  const enregistrement = (n: number, over: Partial<QuoteDocumentRecord> = {}): QuoteDocumentRecord => ({
    id: "01a10f0a-5931-7a99-b800-a2cac272855a",
    reference: "DEVIS-2026-0001-0089 v1",
    version: 1,
    latestVersion: 1,
    status: "DRAFT",
    isOfficial: true,
    eventDate: "2026-12-04",
    guests: 300,
    basePriceCents: 18_900_000,
    servicesTotalCents: n * 100_000,
    totalCents: 18_900_000 + n * 100_000,
    depositCents: 5_670_000,
    lines: Array.from({ length: n }, (_, i) => ({
      nameFr: `Prestation ${i + 1}`,
      nameAr: `خدمة ${i + 1}`,
      pricingType: ServicePricingType.FIXED,
      quantity: 1,
      tierLabelFr: null,
      tierLabelAr: null,
      lineTotalCents: 100_000
    })),
    venue: { nameFr: "Salle des Jasmins", nameAr: "قاعة الياسمين للأفراح" },
    slot: null,
    clientNameAr: null,
    clientNameLatin: null,
    ...over
  });
  const html = (record: QuoteDocumentRecord, locale: "fr" | "ar") => buildQuoteDocumentHtml({ record, locale, issuedOn: "2026-10-28", fontCss: loadDocumentFontCss() });
  const brouillon = (n: number) => enregistrement(n, { isOfficial: false, reference: "BROUILLON-2026-0001-0089 v1" });

  it("⛔ CALIBRATION à deux bras, sur le vrai Chromium : la couleur du filigrane posée par un élément témoin est COMPTÉE, le même document sans lui rend ZÉRO", async () => {
    const sans = "<!doctype html><html><body><p>un devis</p></body></html>";
    const avec = `<!doctype html><html><body><p>un devis</p><div style="color: ${couleur()}">témoin</div></body></html>`;
    expect(pdfColorOperatorCount(await moteur.render(avec), DRAFT_WATERMARK_RGB), "bras positif").toBeGreaterThanOrEqual(1);
    expect(pdfColorOperatorCount(await moteur.render(sans), DRAFT_WATERMARK_RGB), "bras négatif").toBe(0);
  }, RENDU);

  it("⛔ le lecteur de couleur ne se laisse pas tromper par un AUTRE bleu : une couleur voisine n'est pas comptée", async () => {
    const voisine = `<!doctype html><html><body><div style="color: rgb(31, 127, 202)">autre bleu</div></body></html>`;
    expect(pdfColorOperatorCount(await moteur.render(voisine), DRAFT_WATERMARK_RGB)).toBe(0);
  }, RENDU);

  it.each(["fr", "ar"] as const)("⛔ (%s) UN devis de 70 prestations, officiel puis brouillon : le MÊME nombre de pages, plusieurs pages ; le brouillon pose le filigrane sur CHAQUE page, l'officiel nulle part", async (locale) => {
    const officiel = await moteur.render(html(enregistrement(70), locale));
    const filigrane = await moteur.render(html(brouillon(70), locale));
    const pages = pdfPageCount(officiel);
    expect(pages, "un devis de 70 lignes tient sur plusieurs pages : sans cela le test ne mesurerait rien").toBeGreaterThan(1);
    expect(pdfPageCount(filigrane), "R-5 : le filigrane ne change PAS le nombre de pages").toBe(pages);
    expect(pdfColorOperatorCount(officiel, DRAFT_WATERMARK_RGB), "un devis officiel n'a AUCUN filigrane").toBe(0);
    expect(pdfColorOperatorCount(filigrane, DRAFT_WATERMARK_RGB), "autant de poses du filigrane que de pages").toBe(pages);
  }, RENDU);

  it("⛔ un brouillon d'UNE page : une page, un filigrane — et le même nombre de pages que le même devis officiel", async () => {
    const officiel = await moteur.render(html(enregistrement(3), "fr"));
    const filigrane = await moteur.render(html(brouillon(3), "fr"));
    expect(pdfPageCount(officiel)).toBe(1);
    expect(pdfPageCount(filigrane)).toBe(1);
    expect(pdfColorOperatorCount(filigrane, DRAFT_WATERMARK_RGB)).toBe(1);
  }, RENDU);

  it("⛔ la mutation `absolute` (le bras FAUX) est vue : un filigrane `absolute` ne se pose pas sur chaque page — le test ne serait pas vert pour toute position", async () => {
    const faux = html(brouillon(70), "fr").replace("position: fixed", "position: absolute");
    const pdf = await moteur.render(faux);
    expect(pdfColorOperatorCount(pdf, DRAFT_WATERMARK_RGB), "le filigrane `absolute` n'est posé que sur une page").not.toBe(pdfPageCount(pdf));
  }, RENDU);

  it("⛔ le PDF d'un brouillon porte toujours la police du DÉPÔT, embarquée, comme celui d'un devis officiel (le filigrane arabe ne retombe pas sur une police système)", async () => {
    const pdf = await moteur.render(html(brouillon(3), "ar"));
    const polices = pdfFonts(pdf);
    expect(polices.length).toBeGreaterThan(0);
    expect(polices.every((p) => p.embedded)).toBe(true);
  }, RENDU);
});

async function seed(): Promise<Fixture> {
  const city = await seedGeographie();
  return pro(PRO, city.id);
}

describe("⛔ L36-2 (D339) — par la VRAIE route : le PDF d'un brouillon, avec son nom de fichier ; promu, il perd son filigrane et sa référence change de préfixe", () => {
  it("⛔ le brouillon est servi : `BROUILLON-…_fr_v1.pdf`, et le HTML confié au moteur porte le filigrane ; le même devis PROMU : `DEVIS-…`, aucun filigrane", async () => {
    const f = await seed();
    const b = (await makeQuote(f, { isOfficial: false }).expect(statut(201))).body as QuoteDTO;
    const espion = espionner();
    const res = await documentDe(f.token, b.id, { locale: "fr" });
    expect(res.status).toBe(200);
    expect(String(res.headers["content-disposition"])).toContain(`${b.reference.split(" ")[0]}_fr_v1.pdf`);
    expect(String(res.headers["content-disposition"])).toContain("BROUILLON-");
    expect(espion.vus()[0]).toContain('class="filigrane"');
    expect(espion.vus()[0]).toContain(b.reference);

    const fiche = await ficheDe(f.token, { phone: "+213550000011", nameLatin: "Amina Bensalem" });
    const promu = (await api().post(`/api/v1/quotes/${b.id}/promote`).set(authH(f.token)).send({ clientRecordId: fiche.id, clientNameLatin: "Amina Bensalem" }).expect(statut(201))).body as QuoteDTO;
    const apres = await documentDe(f.token, b.id, { locale: "fr" });
    expect(apres.status).toBe(200);
    expect(String(apres.headers["content-disposition"])).toContain("DEVIS-");
    expect(String(apres.headers["content-disposition"])).not.toContain("BROUILLON");
    expect(promu.reference).toBe(b.reference.replace("BROUILLON-", "DEVIS-"));
    expect(espion.vus()[1]).not.toContain("filigrane");
    expect(espion.vus()[1]).toContain("Amina Bensalem");
  });

  it("⛔ Q2 — le HTML d'un brouillon imprime « — » dans le champ « Client », dans les DEUX langues", async () => {
    const f = await seed();
    const b = (await makeQuote(f, { isOfficial: false }).expect(statut(201))).body as QuoteDTO;
    const espion = espionner();
    await documentDe(f.token, b.id, { locale: "fr" });
    await documentDe(f.token, b.id, { locale: "ar" });
    expect(espion.vus()[0]).toContain(`<small>${LIBELLES.fr.client}</small>—`);
    expect(espion.vus()[1]).toContain(`<small>${LIBELLES.ar.client}</small>—`);
  });

  it("⛔ la route n'ÉCRIT rien pour un brouillon non plus : la ligne est identique avant et après le téléchargement, `sent_via` reste NULL", async () => {
    const f = await seed();
    const b = (await makeQuote(f, { isOfficial: false }).expect(statut(201))).body as QuoteDTO;
    const avant = await ctx.prisma.quote.findUniqueOrThrow({ where: { id: b.id } });
    espionner();
    await documentDe(f.token, b.id, { locale: "fr" });
    const apres = await ctx.prisma.quote.findUniqueOrThrow({ where: { id: b.id } });
    expect(apres).toEqual(avant);
    expect(apres.sentVia).toBeNull();
    expect(apres.isOfficial).toBe(false);
  });
});
