// Intégration — rang 86 (D384, NB-6) : UN DEVIS DATÉ AVANT AUJOURD'HUI (HEURE D'ALGER) EST REFUSÉ, À LA CRÉATION COMME À LA RÉVISION, contre PostgreSQL réel.
//
// Les cas RÉELS d'abord (D55) : hier refusé, aujourd'hui et demain admis, de part et d'autre de minuit à Alger ET de minuit UTC. L'horloge est FIGÉE (D213, D227 : jamais une date « dans le futur »), le fuseau du processus est épinglé à l'OUEST de Greenwich.
// L'ORDRE DES REFUS est une règle (R-3) et se mesure sur des cas DOUBLEMENT fautifs : date passée ET salle d'un autre pro, ET devis clos, ET fiche d'un autre pro, ET créneau inconnu.
// Les verdicts s'écrivent par `expect` de vitest (D305) : le `.expect(<statut>)` de supertest lève une `Error`, pas une `AssertionError`.
import request from "supertest";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { QuoteDTO, VenueProDTO } from "@zwadj/types";
import { createTestApp, loginAs, registerUser, truncateAll, verifyLastRegistered, type TestContext } from "./helpers";

let ctx: TestContext;
const PRO = { role: "PRO", email: "pro@example.dz", password: "Motdepasse1", businessName: "Salles Pro", phone: "+213550000009" };
const AUTRE = { role: "PRO", email: "autre@example.dz", password: "Motdepasse1", businessName: "Autre Salle", phone: "+213550000010" };
const api = () => request(ctx.app.getHttpServer());
const authH = (t: string) => ({ Authorization: `Bearer ${t}` });
const sql = <T = Record<string, unknown>>(texte: string) => ctx.prisma.$queryRawUnsafe<T[]>(texte);

// Le 11/12/2026 à 13 h 00 à Alger. Les dates des cas sont celles de CET instant figé.
const MIDI = "2026-12-11T12:00:00.000Z";
const HIER = "2026-12-10";
const AUJOURDHUI = "2026-12-11";
const DEMAIN = "2026-12-12";
const CODE = "QUOTE_EVENT_DATE_PAST";
const CLE = "quote.errors.eventDatePast";

interface Salle {
  token: string;
  venue: VenueProDTO;
  slotId: string;
}

let tzAvant: string | undefined;
beforeAll(async () => {
  tzAvant = process.env.TZ;
  process.env.TZ = "America/Los_Angeles";
  ctx = await createTestApp();
});
afterAll(async () => {
  await ctx.app.close();
  if (tzAvant === undefined) delete process.env.TZ;
  else process.env.TZ = tzAvant;
});
beforeEach(async () => {
  await truncateAll(ctx.prisma);
});
afterEach(() => {
  vi.useRealTimers();
});

async function salleDe(compte: typeof PRO, cityId: string): Promise<Salle> {
  await registerUser(ctx, compte);
  await verifyLastRegistered(ctx);
  const token = await loginAs(ctx, compte.email, compte.password);
  const created = await api()
    .post("/api/v1/venues")
    .set(authH(token))
    .send({ cityId, nameFr: "Salle El Ryad", nameAr: "قاعة", capacityMax: 400, basePriceCents: 18_000_000, bookingMode: "MULTI_SLOT" });
  expect(created.status, JSON.stringify(created.body).slice(0, 200)).toBe(201);
  const venue = created.body as VenueProDTO;
  const slot = await api()
    .post(`/api/v1/venues/${venue.id}/slot-templates`)
    .set(authH(token))
    .send({ nameFr: "Soirée", nameAr: "سهرة", startMinutes: 1200, endMinutes: 1560, basePriceCents: 20_000_000 });
  expect(slot.status, JSON.stringify(slot.body).slice(0, 200)).toBe(201);
  return { token, venue, slotId: (slot.body as { id: string }).id };
}

async function monde(): Promise<{ a: Salle; b: Salle }> {
  const wilaya = await ctx.prisma.wilaya.create({ data: { code: 16, nameFr: "Alger", nameAr: "الجزائر" } });
  const city = await ctx.prisma.city.create({ data: { wilayaId: wilaya.id, nameFr: "Hydra", nameAr: "حيدرة", lat: 36.7, lng: 3.0 } });
  const a = await salleDe(PRO, city.id);
  const b = await salleDe(AUTRE, city.id);
  return { a, b };
}

/** Fige l'horloge puis RELIT une session : un jeton émis à l'horloge réelle n'est pas jugé à l'horloge figée. */
async function figer(instant: string, compte: typeof PRO = PRO): Promise<string> {
  // ⚠ Un second `vi.useFakeTimers` sur une horloge DÉJÀ figée ne l'avance pas (mesuré : la campagne `neutralize-r86.py`, cible N-14, a trouvé « HORS de la règle » creux — la conversion se faisait encore le 11/12). On AVANCE par `setSystemTime`.
  if (vi.isFakeTimers()) vi.setSystemTime(new Date(instant));
  else vi.useFakeTimers({ toFake: ["Date"], now: new Date(instant) });
  return loginAs(ctx, compte.email, compte.password);
}

const creer = (s: Salle, token: string, date: string, over: Record<string, unknown> = {}, venueId = s.venue.id, slotId = s.slotId) =>
  api().post(`/api/v1/venues/${venueId}/quotes`).set(authH(token)).send({ eventDate: date, slotTemplateId: slotId, guests: 250, ...over });
const reviser = (s: Salle, token: string, quoteId: string, date: string, over: Record<string, unknown> = {}) =>
  api().post(`/api/v1/quotes/${quoteId}/revise`).set(authH(token)).send({ eventDate: date, slotTemplateId: s.slotId, guests: 300, ...over });

async function attendu(requete: PromiseLike<request.Response>, statut: number): Promise<request.Response> {
  const res = await requete;
  expect(res.status, JSON.stringify(res.body).slice(0, 240)).toBe(statut);
  return res;
}
const refuse = async (requete: PromiseLike<request.Response>): Promise<void> => {
  const res = await attendu(requete, 400);
  expect(res.body.message).toEqual({ code: CODE, message: CLE });
};
const compter = async (): Promise<{ devis: number; compteurs: string }> => ({
  devis: Number((await sql<{ n: bigint }>(`SELECT count(*) AS n FROM quotes`))[0]!.n),
  compteurs: JSON.stringify(await sql(`SELECT venue_id, year, last_number FROM quote_number_counters ORDER BY venue_id, year`))
});

describe("la création : hier refusé, aujourd'hui et demain admis (à Alger)", () => {
  it("⛔ un devis daté d'HIER : 400 `QUOTE_EVENT_DATE_PAST`, le corps est { code, message } et rien de plus", async () => {
    const { a } = await monde();
    const token = await figer(MIDI);
    await refuse(creer(a, token, HIER));
  });
  it("⛔ un devis daté d'AUJOURD'HUI (à Alger) passe ; demain passe", async () => {
    const { a } = await monde();
    const token = await figer(MIDI);
    await attendu(creer(a, token, AUJOURDHUI), 201);
    await attendu(creer(a, token, DEMAIN), 201);
  });
  it("⛔ un BROUILLON (`isOfficial: false`) daté d'hier est refusé de la même façon ; daté d'aujourd'hui, il passe", async () => {
    const { a } = await monde();
    const token = await figer(MIDI);
    await refuse(creer(a, token, HIER, { isOfficial: false }));
    await attendu(creer(a, token, AUJOURDHUI, { isOfficial: false }), 201);
  });
  it("⛔ un refus N'ÉCRIT RIEN : aucune ligne de devis, aucun compteur de numérotation avancé", async () => {
    const { a } = await monde();
    const token = await figer(MIDI);
    const avant = await compter();
    await refuse(creer(a, token, HIER));
    expect(await compter()).toEqual(avant);
  });
});

describe("⛔ minuit à Alger et minuit UTC", () => {
  it("22 h 59 min 59 s UTC (23 h 59 min 59 s à Alger) : le 10/12 est encore aujourd'hui, il passe", async () => {
    const { a } = await monde();
    const token = await figer("2026-12-10T22:59:59.000Z");
    await attendu(creer(a, token, HIER), 201);
  });
  it("23 h 00 min 00 s UTC (minuit à Alger) : le 10/12 est passé", async () => {
    const { a } = await monde();
    const token = await figer("2026-12-10T23:00:00.000Z");
    await refuse(creer(a, token, HIER));
    await attendu(creer(a, token, AUJOURDHUI), 201);
  });
  it("⛔ 23 h 30 UTC (0 h 30 à Alger le lendemain) : la date du jour UTC est DÉJÀ passée à Alger — refusée, alors qu'un calcul en UTC la laisserait passer", async () => {
    const { a } = await monde();
    const token = await figer("2026-12-10T23:30:00.000Z");
    await refuse(creer(a, token, HIER));
  });
});

describe("la révision : le même refus, la même borne", () => {
  it("⛔ réviser avec une date d'hier : 400 `QUOTE_EVENT_DATE_PAST` ; avec la date d'aujourd'hui : 201 (la version suivante)", async () => {
    const { a } = await monde();
    const token = await figer(MIDI);
    const v1 = (await attendu(creer(a, token, DEMAIN), 201)).body as QuoteDTO;
    await refuse(reviser(a, token, v1.id, HIER));
    const v2 = (await attendu(reviser(a, token, v1.id, AUJOURDHUI), 201)).body as QuoteDTO;
    expect(v2.version).toBe(2);
  });
  it("⛔ la révision d'un BROUILLON daté d'hier est refusée aussi", async () => {
    const { a } = await monde();
    const token = await figer(MIDI);
    const brouillon = (await attendu(creer(a, token, DEMAIN, { isOfficial: false }), 201)).body as QuoteDTO;
    await refuse(reviser(a, token, brouillon.id, HIER));
  });
  it("⛔ un refus de révision N'ÉCRIT RIEN", async () => {
    const { a } = await monde();
    const token = await figer(MIDI);
    const v1 = (await attendu(creer(a, token, DEMAIN), 201)).body as QuoteDTO;
    const avant = await compter();
    await refuse(reviser(a, token, v1.id, HIER));
    expect(await compter()).toEqual(avant);
  });
});

describe("⛔ L'ORDRE DES REFUS (R-3), mesuré sur des cas doublement fautifs", () => {
  it("création — date passée ET salle d'un AUTRE pro : 404 (la propriété passe avant la date : on ne révèle rien d'une salle d'autrui)", async () => {
    const { a, b } = await monde();
    const token = await figer(MIDI);
    const res = await attendu(creer(a, token, HIER, {}, b.venue.id, b.slotId), 404);
    expect(res.body.message.code).toBe("QUOTE_NOT_FOUND");
  });
  it("création — date passée ET créneau inconnu : 400 date (la date passe avant tout chiffrage, donc avant la lecture du créneau)", async () => {
    const { a } = await monde();
    const token = await figer(MIDI);
    await refuse(creer(a, token, HIER, {}, a.venue.id, "018f0000-0000-7000-8000-0000000000aa"));
  });
  it("création — date passée ET fiche d'un AUTRE pro : 400 date (la date passe avant la fiche)", async () => {
    const { a, b } = await monde();
    const tokenB = await figer(MIDI, AUTRE);
    const fiche = await api().post("/api/v1/pro/clients").set(authH(tokenB)).send({ phone: "0555 12 34 56", nameLatin: "Amina Bensalem" });
    expect(fiche.status, JSON.stringify(fiche.body).slice(0, 200)).toBe(200);
    const ficheId = (fiche.body as { record: { id: string } }).record.id;
    const tokenA = await loginAs(ctx, PRO.email, PRO.password);
    void b;
    await refuse(creer(a, tokenA, HIER, { clientRecordId: ficheId, clientNameLatin: "Amina Bensalem" }));
  });
  it("révision — date passée ET devis clos (annulé) : 409 `QUOTE_STATUS_CONFLICT` (le statut passe avant la date)", async () => {
    const { a } = await monde();
    const token = await figer(MIDI);
    const v1 = (await attendu(creer(a, token, DEMAIN), 201)).body as QuoteDTO;
    await attendu(api().post(`/api/v1/quotes/${v1.id}/cancel`).set(authH(token)).send({}), 201);
    const res = await attendu(reviser(a, token, v1.id, HIER), 409);
    expect(res.body.message.code).toBe("QUOTE_STATUS_CONFLICT");
  });
  it("révision — date passée ET devis d'un AUTRE pro : 404", async () => {
    const { a, b } = await monde();
    const tokenA = await figer(MIDI);
    const v1 = (await attendu(creer(a, tokenA, DEMAIN), 201)).body as QuoteDTO;
    const tokenB = await loginAs(ctx, AUTRE.email, AUTRE.password);
    const res = await attendu(reviser(b, tokenB, v1.id, HIER), 404);
    expect(res.body.message.code).toBe("QUOTE_NOT_FOUND");
  });
});

describe("⛔ HORS de la règle : un devis déjà en base dont la date est devenue passée ne change pas (remise, conversion)", () => {
  it("créé le 11/12 pour le 12/12 ; le 20/12 il est remis au client puis converti en demande : 201 et 201", async () => {
    const { a } = await monde();
    const token = await figer(MIDI);
    const q = (await attendu(creer(a, token, DEMAIN), 201)).body as QuoteDTO;
    const plusTard = await figer("2026-12-20T12:00:00.000Z");
    await attendu(api().post(`/api/v1/quotes/${q.id}/deliver`).set(authH(plusTard)).send({ sentVia: "IN_PERSON" }), 201);
    await attendu(
      api().post(`/api/v1/quotes/${q.id}/convert`).set(authH(plusTard)).send({ contactFirstName: "Amina", contactLastName: "Bensalem", contactPhone: "+213550000001", contactEmail: "amina@example.dz", paymentMethod: "CASH" }),
      201
    );
  });
});
