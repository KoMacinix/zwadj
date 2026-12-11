// Intégration Flux E, Lot E2b — cycle de vie du devis, refondu au lot Q2.
//
// Ce qui ne se prouve QU'ICI, contre une vraie base :
//   - qu'un BROUILLON se convertit, sans remise préalable (D160) ;
//   - que la REMISE ne change aucun statut et se répète ;
//   - que l'entonnoir compte sur `sentVia` et non plus sur `sentAt` (D162) ;
//   - que le taux de transformation compte des CHAÎNES, pas des versions ;
//   - que SUPERSEDED n'est pas CANCELLED : les lignes héritées le disent encore ;
//   - que l'entonnoir compte les DEUX statuts perdus, CANCELLED et l'hérité
//     DECLINED — sans quoi il retomberait à zéro le jour du déploiement ;
//   - qu'aucun chemin du service n'écrit plus `SENT`.
import { Client } from "pg";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { QuoteConversionDTO, QuoteDTO, ServiceDTO, VenueProDTO } from "@zwadj/types";
import { createTestApp, loginAs, registerUser, truncateAll, verifyLastRegistered, type TestContext } from "./helpers";

let ctx: TestContext;
const PRO = { role: "PRO", email: "pro@example.dz", password: "Motdepasse1", businessName: "Salles Pro", phone: "+213550000009" };
const api = () => request(ctx.app.getHttpServer());
const authH = (t: string) => ({ Authorization: `Bearer ${t}` });

// ⛔ Rang 86 (D384, R-5) : la date d'un devis ne peut plus être passée. Elle est DÉRIVÉE de l'horloge (aujourd'hui à Alger + 120 jours), jamais écrite en dur : une date « dans le futur » cesse de l'être et fait rougir la suite sans qu'une ligne ait bougé (D213, D227).
const EVENT_DATE = new Date(Date.now() + 3_600_000 + 120 * 86_400_000).toISOString().slice(0, 10);
const SLOT_PRICE = 20_000_000;

interface Fixture {
  token: string;
  venue: VenueProDTO;
  slotId: string;
}

async function setup(): Promise<Fixture> {
  await registerUser(ctx, PRO);
  await verifyLastRegistered(ctx);
  const token = await loginAs(ctx, PRO.email, PRO.password);
  const wilaya = await ctx.prisma.wilaya.create({ data: { code: 16, nameFr: "Alger", nameAr: "الجزائر" } });
  const city = await ctx.prisma.city.create({
    data: { wilayaId: wilaya.id, nameFr: "Hydra", nameAr: "حيدرة", lat: 36.7, lng: 3.0 }
  });
  const created = await api()
    .post("/api/v1/venues")
    .set(authH(token))
    .send({ cityId: city.id, nameFr: "Salle El Ryad", nameAr: "قاعة", capacityMax: 400, basePriceCents: 18_000_000, bookingMode: "MULTI_SLOT" })
    .expect(201);
  const venue = created.body as VenueProDTO;
  const slot = await api()
    .post(`/api/v1/venues/${venue.id}/slot-templates`)
    .set(authH(token))
    .send({ nameFr: "Soirée", nameAr: "سهرة", startMinutes: 1200, endMinutes: 1560, basePriceCents: SLOT_PRICE })
    .expect(201);
  return { token, venue, slotId: (slot.body as { id: string }).id };
}

const makeQuote = (f: Fixture, over: Record<string, unknown> = {}) =>
  api()
    .post(`/api/v1/venues/${f.venue.id}/quotes`)
    .set(authH(f.token))
    .send({ eventDate: EVENT_DATE, slotTemplateId: f.slotId, guests: 250, ...over });

const act = (f: Fixture, id: string, action: string, body: Record<string, unknown> = {}) =>
  api().post(`/api/v1/quotes/${id}/${action}`).set(authH(f.token)).send(body);

/** Remise du devis. ⚠ Le canal est OBLIGATOIRE : une remise sans canal ne
 *  compte dans aucun entonnoir, et l'API la refuse en 400. */
const remettre = (f: Fixture, id: string, sentVia = "IN_PERSON") =>
  act(f, id, "deliver", { sentVia });

const CONTACT = {
  contactFirstName: "Amina",
  contactLastName: "Bensalem",
  contactPhone: "+213550000001",
  contactEmail: "amina@example.dz",
  paymentMethod: "CASH"
};

beforeAll(async () => {
  ctx = await createTestApp();
});
afterAll(async () => {
  await ctx.app.close();
});
beforeEach(async () => {
  await truncateAll(ctx.prisma);
});

describe("Création et chaîne de versions", () => {
  it("un devis naît en DRAFT, v1, sa propre racine de chaîne", async () => {
    const f = await setup();
    const q = (await makeQuote(f).expect(201)).body as QuoteDTO;
    expect(q.status).toBe("DRAFT");
    expect(q.version).toBe(1);
    expect(q.chainId).toBe(q.id);
    expect(q.parentQuoteId).toBeNull();
    expect(q.totalCents).toBe(SLOT_PRICE);
    // Rang 39 (D333, K-6) — la référence naît avec le devis : `DEVIS-<année>-<salle>-<devis> v1`, quatre chiffres au moins ; le détail (valeurs, concurrence, année)
    // est mesuré par `quote-numbering.int-spec.ts`.
    expect(q.reference).toMatch(/^DEVIS-\d{4}-\d{4,}-0001 v1$/u);
    // Q2 — ni remis, ni horodaté : les deux vont ensemble.
    expect(q.sentVia).toBeNull();
    expect(q.sentAt).toBeNull();
  });

  it("⚠ `validUntil` n'est PLUS accepté : le schéma est strict (D160)", async () => {
    // 400 et non « ignoré en silence » : `.strict()` refuse la clé inconnue.
    // Sans cette assertion, un écran resté sur l'ancien contrat enverrait une
    // date que plus rien ne lit, et personne ne le saurait.
    const f = await setup();
    await makeQuote(f, { validUntil: "2027-09-01" }).expect(400);
  });

  it("le devis existe SANS client : le pro le tape pour quelqu'un qui hésite", async () => {
    const f = await setup();
    const q = (await makeQuote(f).expect(201)).body as QuoteDTO;
    expect(q.clientId).toBeNull();
  });

  it("une révision crée la v2 de la MÊME chaîne, en DRAFT, sans rien remplacer", async () => {
    const f = await setup();
    const v1 = (await makeQuote(f).expect(201)).body as QuoteDTO;
    await remettre(f, v1.id).expect(201);
    const v2 = (
      await api()
        .post(`/api/v1/quotes/${v1.id}/revise`)
        .set(authH(f.token))
        .send({ eventDate: EVENT_DATE, slotTemplateId: f.slotId, guests: 300 })
        .expect(201)
    ).body as QuoteDTO;

    expect(v2.version).toBe(2);
    expect(v2.chainId).toBe(v1.chainId);
    expect(v2.parentQuoteId).toBe(v1.id);
    expect(v2.status).toBe("DRAFT");
    // ⚠ LA v1 NE CHANGE PLUS D'ÉTAT, et c'est le cœur de Q2. Elle restait
    // « active » en `SENT` ; elle reste désormais `DRAFT` — remettre un devis
    // n'a jamais été une transition, c'est le code qui prétendait le contraire.
    // Sa REMISE, elle, est conservée : le client a bien reçu quelque chose.
    const list = (await api().get(`/api/v1/pro/venues/${f.venue.id}/quotes`).set(authH(f.token)).expect(200))
      .body as QuoteDTO[];
    const v1Relue = list.find((q) => q.id === v1.id);
    expect(v1Relue?.status).toBe("DRAFT");
    expect(v1Relue?.sentVia).toBe("IN_PERSON");
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Q2 — LA REMISE. Ce que ce bloc mesure et qui n'existait pas : que remettre un
// devis n'ouvre ni ne ferme rien.
// ─────────────────────────────────────────────────────────────────────────────
describe("Remise du devis (D160)", () => {
  it("enregistre le canal et l'horodatage SANS changer le statut", async () => {
    const f = await setup();
    const q = (await makeQuote(f).expect(201)).body as QuoteDTO;
    const remis = (await remettre(f, q.id, "PRINT").expect(201)).body as QuoteDTO;

    // ⚠ L'ASSERTION QUI PORTE TOUT LE LOT. `send()` écrivait `SENT` ici.
    expect(remis.status).toBe("DRAFT");
    expect(remis.sentVia).toBe("PRINT");
    expect(remis.sentAt).not.toBeNull();
  });

  it("est RÉPÉTABLE : imprimer puis envoyer par SMS sont deux remises", async () => {
    const f = await setup();
    const q = (await makeQuote(f).expect(201)).body as QuoteDTO;
    const premier = (await remettre(f, q.id, "PRINT").expect(201)).body as QuoteDTO;
    const second = (await remettre(f, q.id, "SMS").expect(201)).body as QuoteDTO;

    // ⚠ Aucun 409 : ce n'est pas une transition. Le dernier canal gagne, et
    // l'entonnoir compte la chaîne UNE fois de toute façon.
    expect(second.sentVia).toBe("SMS");
    expect(Date.parse(second.sentAt as string)).toBeGreaterThanOrEqual(Date.parse(premier.sentAt as string));
  });

  it("refuse un canal HORS LISTE — le jeu de valeurs a une seule autorité", async () => {
    const f = await setup();
    const q = (await makeQuote(f).expect(201)).body as QuoteDTO;
    await act(f, q.id, "deliver", { sentVia: "PIGEON" }).expect(400);
    // Et une remise SANS canal ne compte dans aucun entonnoir : elle est
    // refusée plutôt qu'enregistrée à vide.
    await act(f, q.id, "deliver", {}).expect(400);
  });

  it("⚠ un devis REFUSÉ ne se remet plus au client", async () => {
    // L'écart qui prouve que le check-and-set porte sur les statuts ouverts, et
    // pas sur « n'importe quel devis ». Remettre un devis refusé le ferait
    // rentrer dans l'entonnoir après coup.
    const f = await setup();
    const q = (await makeQuote(f).expect(201)).body as QuoteDTO;
    await act(f, q.id, "cancel").expect(201);
    const res = await remettre(f, q.id).expect(409);
    expect(res.body.message.code).toBe("QUOTE_STATUS_CONFLICT");
  });

  it("deux remises SIMULTANÉES ne rendent jamais 500", async () => {
    const f = await setup();
    const q = (await makeQuote(f).expect(201)).body as QuoteDTO;
    const results = await Promise.all([remettre(f, q.id, "PRINT"), remettre(f, q.id, "SMS")]);
    const detail = results.map((r) => `${r.status} ${JSON.stringify(r.body)}`).join("\n");
    // ⚠ Les DEUX aboutissent, et c'est voulu : une remise n'est pas une
    // transition, donc rien n'a à être sérialisé. Ce test fige ce choix — le
    // voir rougir signifierait qu'un 409 est réapparu sur un geste répétable.
    expect(results.filter((r) => r.status >= 500), detail).toHaveLength(0);
    expect(results.filter((r) => r.status < 400), detail).toHaveLength(2);
  });
});

// ⚠ AUCUN CHEMIN DU SERVICE N'ÉCRIT PLUS `SENT`. C'est la garde qui empêche le
// piège n°1 de revenir : `supersedeActive()` a disparu parce que sa cible
// n'était plus écrite ; si un lot futur réintroduisait une écriture de `SENT`,
// il réintroduirait un statut que plus aucun écran ne sait traiter.
describe("Q2 — les statuts LEGACY ne sont plus écrits", () => {
  it("le parcours complet ne laisse aucun SENT ni SUPERSEDED en base", async () => {
    const f = await setup();
    const v1 = (await makeQuote(f).expect(201)).body as QuoteDTO;
    await remettre(f, v1.id).expect(201);
    const v2 = (await act(f, v1.id, "revise", { eventDate: EVENT_DATE, slotTemplateId: f.slotId, guests: 300 }).expect(201))
      .body as QuoteDTO;
    await remettre(f, v2.id, "SMS").expect(201);
    await act(f, v2.id, "convert", CONTACT).expect(201);

    const chain = await ctx.prisma.quote.findMany({ where: { chainId: v1.chainId } });
    expect(chain.length).toBeGreaterThan(1);
    const ecrits = [...new Set(chain.map((r) => r.status))].sort();
    // ⚠ On assertit sur l'ENSEMBLE des statuts rencontrés, pas sur « aucun
    // SENT » : une liste blanche voit aussi un statut inattendu qu'on n'aurait
    // pas pensé à interdire.
    expect(ecrits).toEqual(["DRAFT"]);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// ⚠ CE BLOC A CHANGÉ D'OBJET, IL N'A PAS ÉTÉ AFFAIBLI.
//
// Il prouvait « au plus UNE version active par chaîne », garanti par les deux
// index partiels et par l'ordre rétrograder-puis-activer. Il n'y a plus d'état
// ACTIF : `supersedeActive()` a été retirée (piège n°1), rien n'écrit plus
// `SENT` ni `SUPERSEDED`. Garder ces trois cas tels quels aurait produit trois
// tests qui échouent pour la bonne raison — ou pire, qu'on aurait « réparés »
// en réintroduisant la supersession.
//
// Ce qui RESTE vrai et doit être mesuré : les index n'ont pas disparu de la base
// (ils ne tombent qu'en Q4, D165), et les lignes déjà remplacées restent
// lisibles avec leur statut d'origine.
// ─────────────────────────────────────────────────────────────────────────────
describe("Statuts hérités — lisibles, jamais réécrits", () => {
  it("l'index partiel des SENT est TOUJOURS EN BASE, et mord encore", async () => {
    // ⚠ Il est INERTE côté service, pas supprimé. Le voir tomber signalerait
    // qu'un `prisma migrate dev` est passé — c'est-à-dire que l'anti-double-
    // booking et la FK composite B2 ont sauté avec lui.
    const f = await setup();
    const v1 = (await makeQuote(f).expect(201)).body as QuoteDTO;
    // Écriture DIRECTE, en contournant le service : c'est la BASE qu'on teste.
    // Rang 39 (D333) : une version de la chaîne porte l'année et le numéro de sa TÊTE (clé étrangère composite) — lus en base, jamais recopiés d'une valeur écrite ici.
    const tete = await ctx.prisma.quote.findUniqueOrThrow({ where: { id: v1.id } });
    const legacy = {
      referenceYear: tete.referenceYear,
      referenceNumber: tete.referenceNumber,
      venueId: f.venue.id,
      chainId: v1.chainId,
      status: "SENT" as const,
      sentAt: new Date(),
      eventDate: new Date(`${EVENT_DATE}T00:00:00Z`),
      guests: 250,
      basePriceCents: 1,
      servicesTotalCents: 0,
      totalCents: 1,
      depositCents: 1,
      lines: []
    };
    await ctx.prisma.quote.create({ data: { ...legacy, version: 98, parentQuoteId: v1.id } });
    await expect(
      ctx.prisma.quote.create({ data: { ...legacy, version: 99, parentQuoteId: v1.id } })
    ).rejects.toThrow();
  });

  it("un devis LEGACY en SENT reste LISIBLE et manipulable", async () => {
    // D166 : les `SENT` convertis n'ont pas été ramenés en DRAFT. Ils existent
    // encore, et le service doit les accepter — sans quoi la migration aurait
    // retiré des lignes de l'écran du pro.
    const f = await setup();
    const q = (await makeQuote(f).expect(201)).body as QuoteDTO;
    await ctx.prisma.quote.update({ where: { id: q.id }, data: { status: "SENT", sentAt: new Date() } });

    const list = (await api().get(`/api/v1/pro/venues/${f.venue.id}/quotes`).set(authH(f.token)).expect(200))
      .body as QuoteDTO[];
    expect(list.find((row) => row.id === q.id)?.status).toBe("SENT");
    // Et il se clôt encore : la clôture vise les statuts OUVERTS, qui incluent
    // le `SENT` hérité. Sans cela elle aurait cessé de fonctionner en silence sur
    // ces lignes-là.
    const clos = (await act(f, q.id, "cancel").expect(201)).body as QuoteDTO;
    expect(clos.status).toBe("CANCELLED");
  });

  it("SUPERSEDED reste distinct de CANCELLED, et le versionnement est CONSERVÉ", async () => {
    // ⚠ Cette distinction-là NE disparaît PAS avec Q3a, contrairement à
    // refusé/annulé. « Remplacé par une version plus récente » n'est pas
    // « l'affaire est perdue » : la première est une étape de négociation, la
    // seconde une fin. Et la décision A garde le versionnement, donc c'est la
    // SEULE chose qui protège encore la traçabilité — aucune garde en base n'a
    // été posée, puisqu'il n'y a pas d'écrasement à empêcher.
    const f = await setup();
    const q = (await makeQuote(f).expect(201)).body as QuoteDTO;
    // ⚠ `sentAt` EST OBLIGATOIRE ICI, et ce n'est pas un détail de fixture.
    // `quotes_sent_at_coherent` impose « DRAFT, ou bien envoyé ». Un SUPERSEDED
    // sans `sent_at` est un état que la production ne peut pas produire — un
    // devis remplacé est forcément passé par une remise. La fixture fabriquait
    // donc un impossible, et la base avait raison de le refuser (lot R4).
    await ctx.prisma.quote.update({
      where: { id: q.id },
      data: { status: "SUPERSEDED", sentAt: new Date() }
    });

    const list = (await api().get(`/api/v1/pro/venues/${f.venue.id}/quotes`).set(authH(f.token)).expect(200))
      .body as QuoteDTO[];
    expect(list.find((row) => row.id === q.id)?.status).toBe("SUPERSEDED");
    // Une chaîne close ne se rouvre pas : ni remise, ni conversion.
    await remettre(f, q.id).expect(409);
    await act(f, q.id, "convert", CONTACT).expect(409);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// CONCURRENCE (D117, D121) — CE QUI A CHANGÉ D'OBJET, ET CE QUI RESTE.
//
// ⚠ LE CAS « DEUX ENVOIS SIMULTANÉS » A DISPARU, ET CE N'EST PAS UN
// AFFAIBLISSEMENT. Il figeait ceci : « `sentAt` est la date que le client voit
// sur son devis ; sans relecture sous verrou, le second envoi l'écrasait par
// une valeur que personne n'a reçue. » Cette phrase supposait un envoi UNIQUE et
// irréversible. Une REMISE ne l'est pas : imprimer puis envoyer par SMS sont
// deux gestes réels, et réécrire `sentAt` est désormais le comportement
// ATTENDU. La garde n'a pas été retirée par négligence — son objet n'existe
// plus. Le cas qui la remplace est « deux remises simultanées ne rendent jamais
// 500 », et il assertit DEUX succès là où l'autre en exigeait un seul.
//
// Ce qui RESTE, et qui n'a pas bougé : le statut qui autorise une écriture se
// lit DANS la transaction, par check-and-set. `decline` et `convert` le
// prouvent ci-dessous.
// ─────────────────────────────────────────────────────────────────────────────
describe("Concurrence (D121)", () => {
  it("D121 — deux REFUS simultanés du même devis : un seul aboutit, jamais 500", async () => {
    // Même famille que `decline`/`cancel` côté demandes : `assertStatus` lu hors
    // transaction, puis un `update` inconditionnel.
    const f = await setup();
    const q = (await makeQuote(f).expect(201)).body as QuoteDTO;
    await remettre(f, q.id).expect(201);

    const results = await Promise.all([act(f, q.id, "cancel"), act(f, q.id, "cancel")]);

    const detail = results.map((r) => `${r.status} ${JSON.stringify(r.body)}`).join("\n");
    expect(results.filter((r) => r.status >= 500), detail).toHaveLength(0);
    expect(results.filter((r) => r.status < 400), detail).toHaveLength(1);
  });

  it("D121 — deux CONVERSIONS simultanées du même devis : une seule demande créée, jamais 500", async () => {
    // ⚠ Ici la BASE est déjà l'autorité : `bookings.quote_id` est UNIQUE. La
    // question n'est donc pas « deux demandes ? » mais « le second appelant
    // reçoit-il un 409 lisible, ou une violation de contrainte en 500 ? ».
    const f = await setup();
    const q = (await makeQuote(f).expect(201)).body as QuoteDTO;

    const results = await Promise.all([act(f, q.id, "convert", CONTACT), act(f, q.id, "convert", CONTACT)]);

    const detail = results.map((r) => `${r.status} ${JSON.stringify(r.body)}`).join("\n");
    expect(results.filter((r) => r.status >= 500), detail).toHaveLength(0);
    expect(results.filter((r) => r.status < 400), detail).toHaveLength(1);

    const bookings = await ctx.prisma.booking.findMany({ where: { quoteId: q.id } });
    expect(bookings, detail).toHaveLength(1);
  });

  it("deux RÉVISIONS simultanées de la même chaîne : aucun doublon de version", async () => {
    // ⚠ POURQUOI `lockChain()` SURVIT À LA DISPARITION DE `supersedeActive()`.
    // `revise()` lit le `MAX(version)` puis écrit `version + 1` :
    // `quotes_chain_version_unique` refuserait la seconde de deux révisions
    // simultanées, en 500. Le verrou les sérialise. Le retirer en même temps
    // que la supersession aurait été le geste facile — et faux.
    const f = await setup();
    const v1 = (await makeQuote(f).expect(201)).body as QuoteDTO;
    const corps = { eventDate: EVENT_DATE, slotTemplateId: f.slotId, guests: 300 };

    const results = await Promise.all([act(f, v1.id, "revise", corps), act(f, v1.id, "revise", corps)]);
    const detail = results.map((r) => `${r.status} ${JSON.stringify(r.body)}`).join("\n");
    expect(results.filter((r) => r.status >= 500), detail).toHaveLength(0);

    const chain = await ctx.prisma.quote.findMany({ where: { chainId: v1.chainId } });
    const versions = chain.map((r) => r.version).sort((a, b) => a - b);
    // Trois lignes, trois versions DISTINCTES : c'est le verrou qui le garantit.
    expect(new Set(versions).size, detail).toBe(versions.length);
  });
});

describe("Conversion — la chaîne complète, dans l'ordre", () => {
  /** ⚠ CE CAS EST L'EXACT INVERSE DE CE QU'IL MESURAIT, ET C'EST TOUT LE LOT.
   *  Il exigeait un 409 : « un DRAFT ne se convertit pas, personne d'autre que
   *  le pro ne l'a vu ». Cette justification décrivait un parcours à distance
   *  qui n'existe pas ici — au comptoir, le client a le montant sous les yeux
   *  pendant que le pro le tape. La règle rendait donc le clic « Envoyer »
   *  obligatoire, donc systématique, donc muet : c'est elle qui a faussé
   *  l'entonnoir, pas son absence. */
  it("⚠ un BROUILLON SE CONVERTIT, sans remise préalable (D160)", async () => {
    const f = await setup();
    const q = (await makeQuote(f).expect(201)).body as QuoteDTO;
    const after = (await act(f, q.id, "convert", CONTACT).expect(201)).body as QuoteDTO;
    expect(after.bookingId).not.toBeNull();
    // ⚠ Et il n'a reçu AUCUN canal au passage : convertir n'est pas remettre.
    // Sans cette assertion, une conversion qui poserait `sentVia` en douce
    // ferait entrer dans l'entonnoir des devis que personne n'a reçus — et
    // l'indicateur mentirait dans le sens flatteur.
    expect(after.sentVia).toBeNull();
  });

  it("⚠ D135 — un client SANS e-mail se convertit : la borne Zod était plus stricte que la base", async () => {
    // ⚠ Le cas réel que la validation refusait, et il n'a rien d'un cas limite :
    // c'est le client au comptoir en Algérie, qui donne un numéro et pas une
    // adresse. `bookings.contact_email` est `String?` depuis toujours ; seule la
    // borne applicative interdisait de l'omettre, et elle rendait le parcours
    // « client sur place » inachevable. D55, cinquième occurrence.
    const f = await setup();
    const q = (await makeQuote(f).expect(201)).body as QuoteDTO;

    const { contactEmail: _omis, ...sansEmail } = CONTACT;
    const after = (await act(f, q.id, "convert", sansEmail).expect(201)).body as QuoteDTO;

    const booking = await ctx.prisma.booking.findUniqueOrThrow({ where: { id: after.bookingId as string } });
    expect(booking.contactEmail).toBeNull();
    // Le TÉLÉPHONE, lui, est bien là : c'est le canal de rappel du pro.
    expect(booking.contactPhone).toBe("+213550000001");
  });

  // ⛔ L36-1 (D337) — « le téléphone reste EXIGÉ » (D135) ne tient plus : Q2 de Ko (22/10/2026), une réservation est possible avec une adresse e-mail uniquement.
  // L'exigence devient « un numéro OU un e-mail » ; ce qu'il faut encore prouver, c'est que l'assouplissement n'a pas emporté LES DEUX (ML-1) et que le numéro, quand il
  // est donné, reste exigé VALIDE (ML-8). ML-2 : la ligne née porte `contact_phone` NULL.
  const lireContact = async (bookingId: string) =>
    (await ctx.prisma.$queryRaw<{ contact_phone: string | null; contact_email: string | null }[]>`SELECT contact_phone, contact_email FROM bookings WHERE id = ${bookingId}::uuid`)[0];

  it("⛔ L36-1, ML-2 — un client avec un E-MAIL SEUL se convertit : la réservation née a `contact_phone` NULL et garde l'e-mail", async () => {
    const f = await setup();
    const q = (await makeQuote(f).expect(201)).body as QuoteDTO;
    const { contactPhone: _sansTel, ...sansPhone } = CONTACT;
    const after = (await act(f, q.id, "convert", sansPhone).expect(201)).body as QuoteDTO;
    expect(await lireContact(after.bookingId as string)).toEqual({ contact_phone: null, contact_email: "amina@example.dz" });
  });

  it("⛔ L36-1, ML-1 — NI numéro NI e-mail : 400 avec la clé du message neuf, aucune réservation n'est créée, le devis reste convertible", async () => {
    const f = await setup();
    const q = (await makeQuote(f).expect(201)).body as QuoteDTO;
    const { contactPhone: _sansTel, contactEmail: _sansMail, ...ni } = CONTACT;
    const res = await act(f, q.id, "convert", ni);
    expect(res.status).toBe(400);
    expect(JSON.stringify(res.body)).toContain("quote.validation.contactChannelRequired");
    expect(await ctx.prisma.booking.count()).toBe(0);
    await act(f, q.id, "convert", CONTACT).expect(201);
  });

  it("⛔ L36-1, ML-8 et ML-9 — un numéro SAISI reste exigé valide, même avec un e-mail valide : invalide, vide ou null ⇒ 400, aucune réservation", async () => {
    const f = await setup();
    const q = (await makeQuote(f).expect(201)).body as QuoteDTO;
    for (const contactPhone of ["021234567", "", null]) {
      const res = await act(f, q.id, "convert", { ...CONTACT, contactPhone });
      expect(res.status, JSON.stringify(contactPhone)).toBe(400);
    }
    expect(await ctx.prisma.booking.count()).toBe(0);
  });

  it("ML-16 — un devis SANS fiche (tous ceux d'avant le rang 41) se convertit avec un numéro comme avant : les deux colonnes sont écrites", async () => {
    const f = await setup();
    const q = (await makeQuote(f).expect(201)).body as QuoteDTO;
    const after = (await act(f, q.id, "convert", CONTACT).expect(201)).body as QuoteDTO;
    expect(await lireContact(after.bookingId as string)).toEqual({ contact_phone: "+213550000001", contact_email: "amina@example.dz" });
  });

  it("convertir crée une demande PENDING, et le devis NE BOUGE PAS", async () => {
    const f = await setup();
    const q = (await makeQuote(f).expect(201)).body as QuoteDTO;
    await remettre(f, q.id).expect(201);
    const after = (await act(f, q.id, "convert", CONTACT).expect(201)).body as QuoteDTO;

    // ⚠ Le devis n'est PAS accepté : il attend l'acompte. La bascule appartient
    // à E3, dans la MÊME transaction que le passage en CONFIRMED.
    expect(after.status).toBe("DRAFT");
    // Et sa remise est intacte : convertir n'efface pas ce qui a eu lieu.
    expect(after.sentVia).toBe("IN_PERSON");
    expect(after.acceptedAt).toBeNull();
    expect(after.bookingId).not.toBeNull();

    const booking = await ctx.prisma.booking.findUniqueOrThrow({ where: { id: after.bookingId as string } });
    // PENDING : c'est le pro qui accepte la date ensuite, comme pour toute
    // demande venue du site. Aucun chemin séparé.
    //
    // ⛔ CE LITTÉRAL EST DÉLIBÉRÉ — c'est le TÉMOIN INDÉPENDANT (D268). NE PAS
    // le remplacer par `BookingStatus.PENDING` : une garde de source, dans
    // `quote-store.prisma.spec.ts`, EXIGE sa présence ici et rougira.
    // ⚠ D263 demandait que les trois sites dérivent de l'énuméré. Appliqué aux
    // trois, cela ne supprimait pas le défaut — ils s'accorderaient encore et se
    // tromperaient encore ensemble (D241). Ici, l'autorité n'est PAS l'énuméré
    // TypeScript : c'est PostgreSQL. Cette ligne relit la colonne réelle et la
    // confronte à une chaîne qui ne vient pas de notre code. C'est aussi le seul
    // garde-fou côté TS pour les prédicats écrits en SQL BRUT dans les
    // migrations — `status IN ('ACCEPTED','CONFIRMED')` de l'EXCLUDE GiST —
    // qu'aucun typecheck ne relie à l'énuméré.
    expect(booking.status).toBe("PENDING");
    expect(booking.quoteId).toBe(q.id);
    expect(booking.source).toBe("WALK_IN");
  });

  it("une PENDING ne verrouille rien : deux devis peuvent viser la MÊME date", async () => {
    const f = await setup();
    const a = (await makeQuote(f).expect(201)).body as QuoteDTO;
    await remettre(f, a.id).expect(201);
    await act(f, a.id, "convert", CONTACT).expect(201);

    const b = (await makeQuote(f).expect(201)).body as QuoteDTO;
    await remettre(f, b.id).expect(201);
    // Aucun 409 : le verrou n'existe qu'à l'acceptation du pro.
    await act(f, b.id, "convert", CONTACT).expect(201);
  });

  it("un devis ne se convertit qu'UNE fois : réviser, pas reconvertir", async () => {
    const f = await setup();
    const q = (await makeQuote(f).expect(201)).body as QuoteDTO;
    await remettre(f, q.id).expect(201);
    await act(f, q.id, "convert", CONTACT).expect(201);
    const res = await act(f, q.id, "convert", CONTACT).expect(409);
    expect(res.body.message.code).toBe("QUOTE_ALREADY_CONVERTED");
  });

  it("les LIGNES du devis deviennent les lignes de la demande", async () => {
    const f = await setup();
    const svc = (
      await api()
        .post(`/api/v1/venues/${f.venue.id}/services`)
        .set(authH(f.token))
        .send({ pricingType: "PER_GUEST", nameFr: "Traiteur", nameAr: "تموين", perGuestPriceCents: 200_000 })
        .expect(201)
    ).body as ServiceDTO;

    const q = (await makeQuote(f, { services: [{ serviceId: svc.id }] }).expect(201)).body as QuoteDTO;
    expect(q.servicesTotalCents).toBe(200_000 * 250);
    await remettre(f, q.id).expect(201);
    const after = (await act(f, q.id, "convert", CONTACT).expect(201)).body as QuoteDTO;

    const lines = await ctx.prisma.bookingService.findMany({ where: { bookingId: after.bookingId as string } });
    expect(lines).toHaveLength(1);
    expect(lines[0]?.quantity).toBe(250);
  });

  it("une CLÔTURE n'est pas une supersession", async () => {
    const f = await setup();
    const q = (await makeQuote(f).expect(201)).body as QuoteDTO;
    await remettre(f, q.id).expect(201);
    const clos = (await act(f, q.id, "cancel").expect(201)).body as QuoteDTO;
    expect(clos.status).toBe("CANCELLED");
  });

  /** ⚠ LE CAS QUI REND L'ABSORPTION SÛRE, ET LE SEUL QUI LA MESURE.
   *
   *  Aucune reprise de données : le jour du déploiement, toutes les affaires
   *  perdues de l'historique sont en `DECLINED`. Un entonnoir qui ne compterait
   *  que `CANCELLED` afficherait « 0 perdus » sur une salle qui en a trente —
   *  sans erreur, sans test rouge, et faux dans le sens flatteur.
   *
   *  Sans ce cas, un `conversion()` resté sur `=== CANCELLED` passerait tous les
   *  autres tests du fichier, puisqu'ils partent tous de devis récents. */
  it("⚠ l'entonnoir compte les DEUX statuts perdus, CANCELLED et l'hérité DECLINED", async () => {
    const f = await setup();

    const neuf = (await makeQuote(f).expect(201)).body as QuoteDTO;
    await remettre(f, neuf.id).expect(201);
    await act(f, neuf.id, "cancel").expect(201);

    const ancien = (await makeQuote(f).expect(201)).body as QuoteDTO;
    await remettre(f, ancien.id).expect(201);
    // Écriture DIRECTE : c'est l'état d'une ligne ANCIENNE. Aucun chemin de
    // l'API ne peut plus produire ce statut.
    await ctx.prisma.quote.update({ where: { id: ancien.id }, data: { status: "DECLINED" } });

    const res = (
      await api().get(`/api/v1/pro/venues/${f.venue.id}/quotes/conversion`).set(authH(f.token)).expect(200)
    ).body as QuoteConversionDTO;
    expect(res.cancelled, "l'entonnoir ignore les DECLINED hérités").toBe(2);
  });

  it("une chaîne CLOSE ne se révise plus", async () => {
    const f = await setup();
    const q = (await makeQuote(f).expect(201)).body as QuoteDTO;
    await remettre(f, q.id).expect(201);
    await act(f, q.id, "cancel").expect(201);
    await api()
      .post(`/api/v1/quotes/${q.id}/revise`)
      .set(authH(f.token))
      .send({ eventDate: EVENT_DATE, slotTemplateId: f.slotId, guests: 300 })
      .expect(409);
  });
});

// ⚠ L'EXPIRATION A DISPARU (D160), PUIS SA COLONNE (Q4).
// Ce bloc prouvait qu'`EXPIRED` était DÉRIVÉ et jamais stocké — juste, et bonne
// leçon (D80). Puis il a mesuré que `valid_until` était devenue INERTE : deux
// cas écrivaient une date passée EN BASE et vérifiaient qu'elle n'empêchait plus
// rien.
//
// ⚠ CES DEUX CAS NE PEUVENT PLUS EXISTER, et c'est le signe que Q4 a fait son
// travail : on ne peut pas écrire dans une colonne supprimée. Les remplacer par
// des tests « équivalents » qui n'écrivent plus rien aurait produit deux tests
// verts qui ne mesurent rien. Ce qui reste vérifiable, c'est l'ABSENCE — en
// base, et sur le fil.
describe("Expiration — la colonne a été SUPPRIMÉE (Q4)", () => {
  it("⚠ `valid_until` n'existe plus dans la table", async () => {
    // La sonde porte sur le catalogue, pas sur Prisma : le client généré ne
    // saurait pas décrire une colonne qu'il ignore, donc il ne peut pas
    // témoigner de son absence.
    const colonne = await ctx.prisma.$queryRaw<{ column_name: string }[]>`
      SELECT column_name FROM information_schema.columns
       WHERE table_name = 'quotes' AND column_name = 'valid_until'
    `;
    expect(colonne, "la colonne survit : la migration Q4 n'est pas appliquée").toHaveLength(0);
  });

  it("⚠ les DEUX index partiels, eux, sont TOUJOURS là", async () => {
    // Q4 ne les emporte pas, et l'assertion le fige.
    // `quotes_one_sent_per_chain` est inerte mais contraint encore les lignes
    // héritées de D166 — et sert de témoin : le voir disparaître signale un
    // `prisma migrate dev` égaré, lequel emporterait aussi l'anti-double-booking.
    // `quotes_one_accepted_per_chain` va REDEVENIR actif avec E3.
    const idx = await ctx.prisma.$queryRaw<{ indexname: string }[]>`
      SELECT indexname FROM pg_indexes
       WHERE indexname IN ('quotes_one_sent_per_chain', 'quotes_one_accepted_per_chain')
    `;
    expect(idx.map((r) => r.indexname).sort()).toEqual([
      "quotes_one_accepted_per_chain",
      "quotes_one_sent_per_chain"
    ]);
  });

  it("le DTO ne porte ni `isExpired` ni `validUntil`", async () => {
    const f = await setup();
    const q = (await makeQuote(f).expect(201)).body as QuoteDTO;

    const list = (await api().get(`/api/v1/pro/venues/${f.venue.id}/quotes`).set(authH(f.token)).expect(200))
      .body as QuoteDTO[];
    const found = list.find((row) => row.id === q.id) as unknown as Record<string, unknown>;
    // ⚠ Sur le FIL, pas sur le type : TypeScript ne voit pas ce qu'un `select`
    // Prisma élargi expédierait réellement au navigateur.
    expect(found).not.toHaveProperty("isExpired");
    expect(found).not.toHaveProperty("validUntil");
  });

  it("une conversion aboutit, sans qu'aucune date de validité n'intervienne", async () => {
    // L'écart avec l'avant : ce cas rendait 409 `QUOTE_EXPIRED`.
    const f = await setup();
    const q = (await makeQuote(f).expect(201)).body as QuoteDTO;
    const after = (await act(f, q.id, "convert", CONTACT).expect(201)).body as QuoteDTO;
    expect(after.bookingId).not.toBeNull();
  });
});

describe("Taux de transformation — la raison d'être de la table", () => {
  it("compte des CHAÎNES, pas des versions : trois révisions sont UNE affaire", async () => {
    const f = await setup();
    const v1 = (await makeQuote(f).expect(201)).body as QuoteDTO;
    await remettre(f, v1.id).expect(201);
    const v2 = (
      await api()
        .post(`/api/v1/quotes/${v1.id}/revise`)
        .set(authH(f.token))
        .send({ eventDate: EVENT_DATE, slotTemplateId: f.slotId, guests: 300 })
        .expect(201)
    ).body as QuoteDTO;
    await remettre(f, v2.id).expect(201);
    await act(f, v2.id, "convert", CONTACT).expect(201);

    const res = (
      await api().get(`/api/v1/pro/venues/${f.venue.id}/quotes/conversion`).set(authH(f.token)).expect(200)
    ).body as QuoteConversionDTO;
    // UNE affaire, malgré deux versions remises.
    expect(res.delivered).toBe(1);
    // ⚠ Pas encore ACCEPTED : le devis attend l'acompte. Ce compteur ne bougera
    // qu'avec E3 — et c'est exactement ce qu'il doit dire.
    expect(res.accepted).toBe(0);
  });

  it("un devis qui n'aboutit PAS existe quand même — c'était impossible avant", async () => {
    const f = await setup();
    const q = (await makeQuote(f).expect(201)).body as QuoteDTO;
    await remettre(f, q.id).expect(201);
    await act(f, q.id, "cancel").expect(201);

    const res = (
      await api().get(`/api/v1/pro/venues/${f.venue.id}/quotes/conversion`).set(authH(f.token)).expect(200)
    ).body as QuoteConversionDTO;
    expect(res.delivered).toBe(1);
    expect(res.cancelled).toBe(1);
    expect(res.accepted).toBe(0);
  });

  it("un devis jamais REMIS ne compte pas", async () => {
    const f = await setup();
    await makeQuote(f).expect(201);
    const res = (
      await api().get(`/api/v1/pro/venues/${f.venue.id}/quotes/conversion`).set(authH(f.token)).expect(200)
    ).body as QuoteConversionDTO;
    expect(res.delivered).toBe(0);
  });

  /** ⚠ LE CAS QUI PROUVE QUE LE DÉNOMINATEUR A VRAIMENT CHANGÉ (D162).
   *
   *  Un devis CONVERTI mais jamais remis porte un `bookingId`, et — avant Q2 —
   *  aurait porté un `sentAt` non nul, donc serait entré dans l'entonnoir. Il
   *  n'y entre plus : personne ne lui a remis quoi que ce soit.
   *
   *  Sans ce cas, un `conversion()` resté sur `sentAt: { not: null }` passerait
   *  TOUS les autres tests de ce bloc — puisque `deliver()` écrit les deux
   *  colonnes. C'est le seul endroit où les deux critères divergent. */
  it("⚠ un devis converti SANS remise n'entre PAS dans l'entonnoir", async () => {
    const f = await setup();
    const q = (await makeQuote(f).expect(201)).body as QuoteDTO;
    await act(f, q.id, "convert", CONTACT).expect(201);

    const res = (
      await api().get(`/api/v1/pro/venues/${f.venue.id}/quotes/conversion`).set(authH(f.token)).expect(200)
    ).body as QuoteConversionDTO;
    expect(res.delivered, "l'entonnoir compte encore sur sentAt").toBe(0);
  });

  /** ⚠ Et le versant « données anciennes » : une ligne avec `sent_at` posé mais
   *  `sent_via` nul — exactement ce que la migration a laissé — ne compte pas.
   *  L'entonnoir REPART DE ZÉRO, et c'est la conséquence assumée de D168. */
  it("⚠ une ligne HÉRITÉE (sentAt posé, sentVia nul) sort du dénominateur", async () => {
    const f = await setup();
    const q = (await makeQuote(f).expect(201)).body as QuoteDTO;
    await ctx.prisma.quote.update({ where: { id: q.id }, data: { sentAt: new Date() } });

    const res = (
      await api().get(`/api/v1/pro/venues/${f.venue.id}/quotes/conversion`).set(authH(f.token)).expect(200)
    ).body as QuoteConversionDTO;
    expect(res.delivered).toBe(0);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// ⛔ RANG 41 (D336, L35-4 amendé) — LA FICHE ET LE NOM SUR LE DEVIS (K-4, K-5). Modes de défaillance : `docs/preuves/D336/modes-de-defaillance.md`.
// Les verdicts de ce bloc s'écrivent par `expect` de vitest (D305) : `.expect(<statut>)` de supertest lève une `Error`, pas une `AssertionError`.
// ─────────────────────────────────────────────────────────────────────────────
describe("⛔ D336 — K-4 : le devis porte la fiche et la COPIE du nom (DB-15, DB-17, R8)", () => {
  const AUTRE_PRO = { role: "PRO", email: "autre-pro@example.dz", password: "Motdepasse1", businessName: "Autre Salle", phone: "+213550000008" };
  const CLIENT = { role: "CLIENT", email: "yasmine@example.dz", password: "Motdepasse1", firstName: "Yasmine", lastName: "Belkacem", locale: "fr" };

  async function ficheDe(token: string, corps: Record<string, unknown>): Promise<{ id: string }> {
    const res = await api().post("/api/v1/pro/clients").set(authH(token)).send(corps);
    expect(res.status, JSON.stringify(res.body)).toBe(200);
    return res.body.record as { id: string };
  }
  const copie = async (id: string) =>
    ctx.prisma.$queryRaw<{ client_record_id: string | null; client_name_ar: string | null; client_name_latin: string | null; client_id: string | null }[]>`
      SELECT client_record_id::text, client_name_ar, client_name_latin, client_id::text FROM quotes WHERE id = ${id}::uuid`.then((r) => r[0] ?? null);
  const nombreDeDevis = async () => ctx.prisma.quote.count();

  it("⛔ DB-15 — `clientId` est RETIRÉ du contrat : le schéma strict le refuse (400) et n'écrit aucun devis", async () => {
    const f = await setup();
    const pro = await ctx.prisma.user.findUniqueOrThrow({ where: { email: PRO.email }, select: { id: true } });
    const res = await makeQuote(f, { clientId: pro.id });
    expect(res.status).toBe(400);
    expect(await nombreDeDevis()).toBe(0);
  });

  it("un devis SANS fiche se crée comme aujourd'hui : la fiche et les deux copies sont nulles", async () => {
    const f = await setup();
    const res = await makeQuote(f);
    expect(res.status).toBe(201);
    const q = res.body as QuoteDTO;
    expect({ clientRecordId: q.clientRecordId, clientNameAr: q.clientNameAr, clientNameLatin: q.clientNameLatin }).toEqual({
      clientRecordId: null,
      clientNameAr: null,
      clientNameLatin: null
    });
  });

  it("le devis porte la fiche et la copie du nom TELLE QUE SAISIE pour ce devis (DB-17), rognée — dans la réponse ET en base", async () => {
    const f = await setup();
    const fiche = await ficheDe(f.token, { phone: "0555123456", nameLatin: "Amina Bensalem" });
    const res = await makeQuote(f, { clientRecordId: fiche.id, clientNameLatin: "  Amina Bensalem-Haddad ", clientNameAr: "آمنة" });
    expect(res.status, JSON.stringify(res.body)).toBe(201);
    const q = res.body as QuoteDTO;
    expect({ clientRecordId: q.clientRecordId, clientNameAr: q.clientNameAr, clientNameLatin: q.clientNameLatin }).toEqual({
      clientRecordId: fiche.id,
      clientNameAr: "آمنة",
      clientNameLatin: "Amina Bensalem-Haddad"
    });
    expect(await copie(q.id)).toEqual({ client_record_id: fiche.id, client_name_ar: "آمنة", client_name_latin: "Amina Bensalem-Haddad", client_id: null });
  });

  it("⛔ MD-15 — des noms SANS fiche, une fiche SANS nom, un nom invalide : 400, aucun devis écrit", async () => {
    const f = await setup();
    const fiche = await ficheDe(f.token, { phone: "0555123456", nameLatin: "Amina Bensalem" });
    for (const corps of [
      { clientNameLatin: "Amina Bensalem" },
      { clientNameAr: "آمنة" },
      { clientRecordId: fiche.id },
      { clientRecordId: fiche.id, clientNameLatin: "Amina123" },
      { clientRecordId: "pas-un-uuid", clientNameLatin: "Amina" }
    ]) {
      expect((await makeQuote(f, corps)).status, JSON.stringify(corps)).toBe(400);
    }
    expect(await nombreDeDevis()).toBe(0);
  });

  it("⛔ MD-11 — la fiche d'un AUTRE pro : 404 CLIENT_RECORD_NOT_FOUND, indistinct d'une fiche inexistante, et aucun devis écrit", async () => {
    const f = await setup();
    await registerUser(ctx, AUTRE_PRO);
    await verifyLastRegistered(ctx);
    const tokenB = await loginAs(ctx, AUTRE_PRO.email, AUTRE_PRO.password);
    const deB = await ficheDe(tokenB, { phone: "0555123456", nameLatin: "Amina Bensalem" });
    for (const id of [deB.id, "018f0000-0000-7000-8000-00000000abcd"]) {
      const res = await makeQuote(f, { clientRecordId: id, clientNameLatin: "Amina Bensalem" });
      expect(res.status, id).toBe(404);
      expect(res.body.message, id).toEqual({ code: "CLIENT_RECORD_NOT_FOUND", message: "clientRecord.errors.notFound" });
    }
    expect(await nombreDeDevis()).toBe(0);
  });

  it("⛔ MD-6 — une fiche LIÉE : un nom DIFFÉRENT de la fiche est refusé (409 CLIENT_RECORD_LINKED) ; les noms de la fiche passent", async () => {
    const f = await setup();
    await registerUser(ctx, CLIENT);
    const fiche = await ficheDe(f.token, { phone: "0555123456", nameAr: "آمنة بن سالم", nameLatin: "Amina Bensalem" });
    const compte = await ctx.prisma.user.findUniqueOrThrow({ where: { email: CLIENT.email }, select: { id: true } });
    await ctx.prisma.$executeRaw`UPDATE pro_client_records SET linked_user_id = ${compte.id}::uuid, linked_at = now() WHERE id = ${fiche.id}::uuid`;

    const different = await makeQuote(f, { clientRecordId: fiche.id, clientNameLatin: "Autre Nom" });
    expect(different.status).toBe(409);
    expect(different.body.message.code).toBe("CLIENT_RECORD_LINKED");
    expect(await nombreDeDevis()).toBe(0);

    const memes = await makeQuote(f, { clientRecordId: fiche.id, clientNameAr: "آمنة بن سالم", clientNameLatin: "Amina Bensalem" });
    expect(memes.status).toBe(201);
    expect((memes.body as QuoteDTO).clientNameLatin).toBe("Amina Bensalem");
  });

  it("⛔ MD-16 — une RÉVISION porte la copie FOURNIE (celle du devis précédent), jamais la fiche vivante — et la v1 garde la sienne", async () => {
    const f = await setup();
    const fiche = await ficheDe(f.token, { phone: "0555123456", nameLatin: "Amina Bensalem" });
    const v1 = (await makeQuote(f, { clientRecordId: fiche.id, clientNameLatin: "Amina Bensalem" })).body as QuoteDTO;
    const modifiee = await api().patch(`/api/v1/pro/clients/${fiche.id}`).set(authH(f.token)).send({ nameLatin: "Nom Changé" });
    expect(modifiee.status).toBe(200);
    const res = await api()
      .post(`/api/v1/quotes/${v1.id}/revise`)
      .set(authH(f.token))
      .send({ eventDate: EVENT_DATE, slotTemplateId: f.slotId, guests: 300, clientRecordId: fiche.id, clientNameLatin: "Amina Bensalem" });
    expect(res.status, JSON.stringify(res.body)).toBe(201);
    expect((res.body as QuoteDTO).clientNameLatin).toBe("Amina Bensalem");
    expect((await copie(v1.id))?.client_name_latin).toBe("Amina Bensalem");
  });

  it("⛔ MD-7 (R8) — MODIFIER la fiche (K-3b) ne touche AUCUNE copie déjà faite : le devis garde son nom", async () => {
    const f = await setup();
    const fiche = await ficheDe(f.token, { phone: "0555123456", nameLatin: "Amina Bensalem" });
    const q = (await makeQuote(f, { clientRecordId: fiche.id, clientNameLatin: "Amina Bensalem" })).body as QuoteDTO;
    expect((await api().patch(`/api/v1/pro/clients/${fiche.id}`).set(authH(f.token)).send({ nameLatin: "Nom Changé", nameAr: "اسم" })).status).toBe(200);
    const relu = ((await api().get(`/api/v1/pro/venues/${f.venue.id}/quotes`).set(authH(f.token))).body as QuoteDTO[]).find((d) => d.id === q.id);
    expect({ latin: relu?.clientNameLatin, ar: relu?.clientNameAr }).toEqual({ latin: "Amina Bensalem", ar: null });
  });
});

describe("⛔ D336 — K-5 : la boîte de langue COMPLÈTE la copie du nom, jamais ne la remplace ; la fiche seulement sous C-C3", () => {
  const CLIENT = { role: "CLIENT", email: "yasmine@example.dz", password: "Motdepasse1", firstName: "Yasmine", lastName: "Belkacem", locale: "fr" };
  const completerNom = (f: Fixture, id: string, corps: Record<string, unknown>) => api().post(`/api/v1/quotes/${id}/client-name`).set(authH(f.token)).send(corps);
  async function ficheDe(f: Fixture, corps: Record<string, unknown>): Promise<{ id: string }> {
    const res = await api().post("/api/v1/pro/clients").set(authH(f.token)).send(corps);
    expect(res.status, JSON.stringify(res.body)).toBe(200);
    return res.body.record as { id: string };
  }
  const ficheEnBase = async (id: string) =>
    ctx.prisma.$queryRaw<{ name_ar: string | null; name_latin: string | null }[]>`SELECT name_ar, name_latin FROM pro_client_records WHERE id = ${id}::uuid`.then((r) => r[0] ?? null);
  const copieEnBase = async (id: string) =>
    ctx.prisma.$queryRaw<{ client_name_ar: string | null; client_name_latin: string | null }[]>`SELECT client_name_ar, client_name_latin FROM quotes WHERE id = ${id}::uuid`.then((r) => r[0] ?? null);

  it("complète la copie MANQUANTE de la langue demandée : « ar » écrit le nom arabe, « fr » le nom latin — 201 et le devis rendu la porte", async () => {
    const f = await setup();
    const fiche = await ficheDe(f, { phone: "0555123456", nameLatin: "Amina Bensalem" });
    const q = (await makeQuote(f, { clientRecordId: fiche.id, clientNameLatin: "Amina Bensalem" })).body as QuoteDTO;
    const res = await completerNom(f, q.id, { locale: "ar", name: " آمنة بن سالم " });
    expect(res.status, JSON.stringify(res.body)).toBe(201);
    expect((res.body as QuoteDTO).clientNameAr).toBe("آمنة بن سالم");
    expect(await copieEnBase(q.id)).toEqual({ client_name_ar: "آمنة بن سالم", client_name_latin: "Amina Bensalem" });

    const surPlace = (await makeQuote(f)).body as QuoteDTO;
    const latin = await completerNom(f, surPlace.id, { locale: "fr", name: "Karim Haddad" });
    expect(latin.status).toBe(201);
    expect(await copieEnBase(surPlace.id)).toEqual({ client_name_ar: null, client_name_latin: "Karim Haddad" });
  });

  it("⛔ MD-7 (M-6) — une copie PRÉSENTE n'est JAMAIS remplacée : 409 QUOTE_CLIENT_NAME_ALREADY_SET, la copie intacte", async () => {
    const f = await setup();
    const fiche = await ficheDe(f, { phone: "0555123456", nameLatin: "Amina Bensalem" });
    const q = (await makeQuote(f, { clientRecordId: fiche.id, clientNameLatin: "Amina Bensalem" })).body as QuoteDTO;
    const res = await completerNom(f, q.id, { locale: "fr", name: "Autre Nom" });
    expect(res.status).toBe(409);
    expect(res.body.message.code).toBe("QUOTE_CLIENT_NAME_ALREADY_SET");
    expect(await copieEnBase(q.id)).toEqual({ client_name_ar: null, client_name_latin: "Amina Bensalem" });
  });

  it("⛔ MD-7 — deux compléments SIMULTANÉS de la même langue : un seul gagne, l'autre est refusé, et la base porte le nom du gagnant", async () => {
    const f = await setup();
    const fiche = await ficheDe(f, { phone: "0555123456", nameLatin: "Amina Bensalem" });
    const q = (await makeQuote(f, { clientRecordId: fiche.id, clientNameLatin: "Amina Bensalem" })).body as QuoteDTO;
    const [a, b] = await Promise.all([completerNom(f, q.id, { locale: "ar", name: "آمنة" }), completerNom(f, q.id, { locale: "ar", name: "أمينة" })]);
    expect([a.status, b.status].sort()).toEqual([201, 409]);
    const gagnant = a.status === 201 ? "آمنة" : "أمينة";
    expect((await copieEnBase(q.id))?.client_name_ar).toBe(gagnant);
  });

  it("⛔ MD-8 (C-C3), branche 1 — le nom de l'AUTRE écriture est le MÊME sur le devis et sur la fiche : la fiche est complétée AUSSI", async () => {
    const f = await setup();
    const fiche = await ficheDe(f, { phone: "0555123456", nameLatin: "Amina Bensalem" });
    const q = (await makeQuote(f, { clientRecordId: fiche.id, clientNameLatin: "Amina Bensalem" })).body as QuoteDTO;
    expect((await completerNom(f, q.id, { locale: "ar", name: "آمنة بن سالم" })).status).toBe(201);
    expect(await ficheEnBase(fiche.id)).toEqual({ name_ar: "آمنة بن سالم", name_latin: "Amina Bensalem" });
  });

  it("⛔ MD-8 (C-C3), branche 2 — il DIFFÈRE (deux personnes, un numéro : M-24) : la fiche reste INTACTE, seule la copie est complétée", async () => {
    const f = await setup();
    const fiche = await ficheDe(f, { phone: "0555123456", nameLatin: "Amina Bensalem" });
    const q = (await makeQuote(f, { clientRecordId: fiche.id, clientNameLatin: "Yacine Bensalem" })).body as QuoteDTO;
    expect((await completerNom(f, q.id, { locale: "ar", name: "ياسين بن سالم" })).status).toBe(201);
    expect(await ficheEnBase(fiche.id)).toEqual({ name_ar: null, name_latin: "Amina Bensalem" });
    expect(await copieEnBase(q.id)).toEqual({ client_name_ar: "ياسين بن سالم", client_name_latin: "Yacine Bensalem" });
  });

  it("⛔ MD-8 — la fiche a DÉJÀ un nom dans cette langue : la copie se complète, la fiche n'est jamais remplacée", async () => {
    const f = await setup();
    const fiche = await ficheDe(f, { phone: "0555123456", nameAr: "آمنة", nameLatin: "Amina Bensalem" });
    const q = (await makeQuote(f, { clientRecordId: fiche.id, clientNameLatin: "Amina Bensalem" })).body as QuoteDTO;
    expect((await completerNom(f, q.id, { locale: "ar", name: "آمنة بن سالم" })).status).toBe(201);
    expect(await ficheEnBase(fiche.id)).toEqual({ name_ar: "آمنة", name_latin: "Amina Bensalem" });
  });

  it("⛔ MD-6 — une fiche LIÉE n'est jamais complétée par la boîte : seule la copie du devis l'est", async () => {
    const f = await setup();
    await registerUser(ctx, CLIENT);
    const fiche = await ficheDe(f, { phone: "0555123456", nameLatin: "Amina Bensalem" });
    const compte = await ctx.prisma.user.findUniqueOrThrow({ where: { email: CLIENT.email }, select: { id: true } });
    await ctx.prisma.$executeRaw`UPDATE pro_client_records SET linked_user_id = ${compte.id}::uuid, linked_at = now() WHERE id = ${fiche.id}::uuid`;
    const q = (await makeQuote(f, { clientRecordId: fiche.id, clientNameLatin: "Amina Bensalem" })).body as QuoteDTO;
    expect((await completerNom(f, q.id, { locale: "ar", name: "آمنة بن سالم" })).status).toBe(201);
    expect(await ficheEnBase(fiche.id)).toEqual({ name_ar: null, name_latin: "Amina Bensalem" });
    expect((await copieEnBase(q.id))?.client_name_ar).toBe("آمنة بن سالم");
  });

  it("le devis d'un AUTRE pro, ou inexistant : 404 QUOTE_NOT_FOUND ; un corps invalide : 400", async () => {
    const f = await setup();
    const q = (await makeQuote(f)).body as QuoteDTO;
    await registerUser(ctx, { role: "PRO", email: "autre-pro@example.dz", password: "Motdepasse1", businessName: "Autre Salle", phone: "+213550000008" });
    await verifyLastRegistered(ctx);
    const tokenB = await loginAs(ctx, "autre-pro@example.dz", "Motdepasse1");
    const chezB = await api().post(`/api/v1/quotes/${q.id}/client-name`).set(authH(tokenB)).send({ locale: "fr", name: "Amina" });
    expect(chezB.status).toBe(404);
    expect(chezB.body.message.code).toBe("QUOTE_NOT_FOUND");
    for (const corps of [{ locale: "en", name: "Amina" }, { locale: "fr", name: "" }, { locale: "fr", name: "Amina123" }, { locale: "fr" }, { locale: "fr", name: "Amina", extra: 1 }]) {
      expect((await completerNom(f, q.id, corps)).status, JSON.stringify(corps)).toBe(400);
    }
    expect(await copieEnBase(q.id)).toEqual({ client_name_ar: null, client_name_latin: null });
  });
});

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// L36-2 (D339) — LE DEVIS BROUILLON NON OFFICIEL, contre PostgreSQL réel. Modes de défaillance : `docs/preuves/D339/cadrage-complement.md` (D-1 à D-12, D-15 à D-18).
// Réponses de Ko : Q1 (a), Q2 (a), Q3 (a), Q4 (a), Q5 (b) ; décisions du relecteur R-1 à R-4.
//
// ⚠ Les verdicts passent par `expect` de vitest, jamais par `.expect(<statut>)` de supertest : celui-ci lève une `Error`, pas une `AssertionError` (D305, relevé par `neutralize-r33.py`) ;
// la lecture d'un échec exigée sur le chemin de l'argent ne la compte pas comme une morsure. Les gardes de la BASE se mesurent par une connexion `pg` BRUTE : le SQLSTATE et le nom
// de la contrainte sont lus sur l'erreur du pilote, pas devinés dans le message d'un client.
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
/** Le statut d'une réponse, jugé par `expect` de vitest. */
const statutEst = (attendu: number) => (res: request.Response) => {
  expect(res.status, JSON.stringify(res.body)).toBe(attendu);
};

/** Une requête SQL sur une connexion `pg` BRUTE, fermée dans un `finally` (une fuite de connexion se voit dans le test SUIVANT). L'erreur du pilote porte `code` (SQLSTATE) et `constraint`. */
async function sqlBrut<T extends Record<string, unknown> = Record<string, unknown>>(texte: string, valeurs: unknown[] = []): Promise<T[]> {
  const c = new Client({ connectionString: process.env.DATABASE_URL });
  await c.connect();
  try {
    return (await c.query(texte, valeurs)).rows as T[];
  } finally {
    await c.end();
  }
}

/** Le refus d'une écriture par la base : le SQLSTATE `23514` (violation de contrainte) et le nom de la contrainte ou du déclencheur. */
async function refuseParLaBase(promesse: Promise<unknown>, contrainte: string): Promise<void> {
  try {
    await promesse;
  } catch (e) {
    expect((e as { code?: string }).code, `SQLSTATE : ${String(e)}`).toBe("23514");
    expect(`${(e as { constraint?: string }).constraint ?? ""} ${(e as Error).message}`, "le nom de la contrainte").toContain(contrainte);
    return;
  }
  expect.unreachable(`la base devait refuser (${contrainte})`);
}

/** Une fiche client du pro, par la VRAIE route (K-2). */
async function ficheDe(token: string, corps: Record<string, unknown>): Promise<{ id: string }> {
  const res = await api().post("/api/v1/pro/clients").set(authH(token)).send(corps);
  expect(res.status, JSON.stringify(res.body)).toBe(200);
  return res.body.record as { id: string };
}

const brouillon = async (f: Fixture, over: Record<string, unknown> = {}): Promise<QuoteDTO> => {
  const res = await makeQuote(f, { isOfficial: false, ...over });
  expect(res.status, JSON.stringify(res.body)).toBe(201);
  return res.body as QuoteDTO;
};
const promouvoir = (f: Fixture, id: string, corps: Record<string, unknown>) => act(f, id, "promote", corps);
const NOM = { clientNameLatin: "Amina Bensalem", clientNameAr: "آمنة بن سالم" };
const compte = async (table: "quotes" | "bookings" | "audit_logs"): Promise<number> => Number((await sqlBrut<{ n: string }>(`SELECT count(*)::text AS n FROM ${table}`))[0]!.n);
// ⛔ D355 (rang 57, R-2) — la création d'une fiche (K-2, `ficheDe`) écrit désormais sa propre ligne `client_record.create` : le setup de ces tests en écrit une. Ce que les assertions ci-dessous gardent est « la promotion n'a écrit AUCUNE
// autre ligne » : on écarte les lignes de FICHE (`client_record.%`), toute AUTRE ligne d'audit reste comptée (une promotion refusée qui écrirait n'importe quelle autre ligne rougit toujours).
const compteHorsFiches = async (): Promise<number> => Number((await sqlBrut<{ n: string }>(`SELECT count(*)::text AS n FROM audit_logs WHERE action NOT LIKE 'client_record.%'`))[0]!.n);

describe("⛔ Q1, Q2 — la CRÉATION d'un brouillon : `isOfficial: false`, sans fiche ni nom", () => {
  it("un brouillon naît en DRAFT, v1, `isOfficial: false`, référence `BROUILLON-…`, sans fiche ni nom, jamais remis — et la ligne en base le dit", async () => {
    const f = await setup();
    const q = await brouillon(f);
    expect(q.isOfficial).toBe(false);
    expect(q.status).toBe("DRAFT");
    expect(q.version).toBe(1);
    expect(q.reference).toMatch(/^BROUILLON-\d{4}-\d{4,}-0001 v1$/u);
    expect(q.clientRecordId).toBeNull();
    expect(q.clientNameAr).toBeNull();
    expect(q.clientNameLatin).toBeNull();
    expect(q.sentVia).toBeNull();
    const ligne = (await sqlBrut<{ is_official: boolean }>(`SELECT is_official FROM quotes WHERE id = $1`, [q.id]))[0];
    expect(ligne).toEqual({ is_official: false });
  });

  it("⛔ D-13 — SANS le champ le devis est OFFICIEL, comme avant (`isOfficial: true`, `DEVIS-…`), fiche facultative : l'API garde le devis officiel sans fiche (Q4 (a))", async () => {
    const f = await setup();
    const q = (await makeQuote(f).expect(statutEst(201))).body as QuoteDTO;
    expect(q.isOfficial).toBe(true);
    expect(q.reference).toMatch(/^DEVIS-\d{4}-\d{4,}-0001 v1$/u);
    expect(q.clientRecordId).toBeNull();
  });

  it("⛔ D-13 — `isOfficial: true` est REFUSÉ (400) : il n'y a qu'une façon de dire « officiel », omettre le champ — et rien n'est écrit", async () => {
    const f = await setup();
    const res = await makeQuote(f, { isOfficial: true });
    expect(res.status, JSON.stringify(res.body)).toBe(400);
    expect(JSON.stringify(res.body)).toContain("quote.validation.isOfficialInvalid");
    expect(await compte("quotes")).toBe(0);
  });

  it("⛔ D-16 (R-2) — un brouillon AVEC une fiche, ou AVEC un nom : 400 `draftHasNoClient`, et rien n'est écrit", async () => {
    const f = await setup();
    const fiche = await ficheDe(f.token, { phone: "+213550000011", nameLatin: "Amina Bensalem" });
    for (const corps of [{ clientRecordId: fiche.id, clientNameLatin: "Amina Bensalem" }, { clientNameLatin: "Amina Bensalem" }, { clientNameAr: "آمنة بن سالم" }]) {
      const res = await makeQuote(f, { isOfficial: false, ...corps });
      expect(res.status, JSON.stringify(corps)).toBe(400);
      expect(JSON.stringify(res.body)).toContain("quote.validation.draftHasNoClient");
    }
    expect(await compte("quotes")).toBe(0);
  });

  it("⛔ D-8 — UN SEUL compteur : brouillon, officiel, brouillon ⇒ 0001, 0002, 0003 ; annuler le premier et promouvoir le troisième ne sautent ni ne réutilisent aucun numéro", async () => {
    const f = await setup();
    const fiche = await ficheDe(f.token, { phone: "+213550000011", nameLatin: "Amina Bensalem" });
    const un = await brouillon(f);
    const deux = (await makeQuote(f).expect(statutEst(201))).body as QuoteDTO;
    const trois = await brouillon(f);
    expect([un, deux, trois].map((q) => q.reference.split("-")[3]!.split(" ")[0])).toEqual(["0001", "0002", "0003"]);
    await act(f, un.id, "cancel").expect(statutEst(201));
    const promu = (await promouvoir(f, trois.id, { clientRecordId: fiche.id, ...NOM }).expect(statutEst(201))).body as QuoteDTO;
    expect(promu.reference).toBe(trois.reference.replace("BROUILLON-", "DEVIS-"));
    const quatre = (await makeQuote(f).expect(statutEst(201))).body as QuoteDTO;
    expect(quatre.reference.split("-")[3]!.split(" ")[0], "le numéro du devis annulé n'est pas réutilisé").toBe("0004");
    const numeros = await sqlBrut<{ reference_number: number }>(`SELECT reference_number FROM quotes ORDER BY reference_number`);
    expect(numeros.map((n) => n.reference_number)).toEqual([1, 2, 3, 4]);
  });
});

describe("⛔ D-1, D-2, D-12 — un brouillon n'est NI remis, NI converti ; il s'annule, et il ne compte pas dans l'entonnoir", () => {
  it("⛔ D-1 — la REMISE d'un brouillon : 409 `QUOTE_NOT_OFFICIAL`, et `sent_via` et `sent_at` restent NULL", async () => {
    const f = await setup();
    const q = await brouillon(f);
    const res = await remettre(f, q.id, "PRINT");
    expect(res.status, JSON.stringify(res.body)).toBe(409);
    expect(res.body.message.code).toBe("QUOTE_NOT_OFFICIAL");
    const ligne = (await sqlBrut<{ sent_via: string | null; sent_at: Date | null }>(`SELECT sent_via, sent_at FROM quotes WHERE id = $1`, [q.id]))[0];
    expect(ligne).toEqual({ sent_via: null, sent_at: null });
  });

  it("⛔ D-2 — la CONVERSION d'un brouillon : 409 `QUOTE_NOT_OFFICIAL`, et AUCUNE ligne `bookings`", async () => {
    const f = await setup();
    const q = await brouillon(f);
    const res = await act(f, q.id, "convert", CONTACT);
    expect(res.status, JSON.stringify(res.body)).toBe(409);
    expect(res.body.message.code).toBe("QUOTE_NOT_OFFICIAL");
    expect(await compte("bookings")).toBe(0);
  });

  it("⛔ L'ORDRE, sur un cas doublement fautif : un brouillon ANNULÉ répond « statut » (clos), pas « pas officiel » — à la remise comme à la conversion", async () => {
    const f = await setup();
    const q = await brouillon(f);
    await act(f, q.id, "cancel").expect(statutEst(201));
    const remise = await remettre(f, q.id, "PRINT");
    expect(remise.status).toBe(409);
    expect(remise.body.message.code).toBe("QUOTE_STATUS_CONFLICT");
    expect(remise.body.message.status).toBe("CANCELLED");
    const conversion = await act(f, q.id, "convert", CONTACT);
    expect(conversion.body.message.code).toBe("QUOTE_STATUS_CONFLICT");
  });

  it("⛔ D-12 — l'ANNULATION d'un brouillon est permise ; le brouillon n'entre JAMAIS dans l'entonnoir (`sent_via` reste NULL)", async () => {
    const f = await setup();
    const q = await brouillon(f);
    const clos = (await act(f, q.id, "cancel").expect(statutEst(201))).body as QuoteDTO;
    expect(clos.status).toBe("CANCELLED");
    expect(clos.isOfficial).toBe(false);
    const entonnoir = (await api().get(`/api/v1/pro/venues/${f.venue.id}/quotes/conversion`).set(authH(f.token)).expect(statutEst(200))).body as QuoteConversionDTO;
    expect(entonnoir).toEqual({ delivered: 0, accepted: 0, cancelled: 0 });
  });

  it("D-14 — le PDF d'un brouillon annulé est refusé comme celui de tout devis clos (non-régression), celui d'un brouillon ouvert est servi", async () => {
    const f = await setup();
    const ouvert = await brouillon(f);
    const clos = await brouillon(f);
    await act(f, clos.id, "cancel").expect(statutEst(201));
    const ok = await api().get(`/api/v1/quotes/${ouvert.id}/document`).query({ locale: "fr" }).set(authH(f.token));
    expect(ok.status).not.toBe(409);
    const refuse = await api().get(`/api/v1/quotes/${clos.id}/document`).query({ locale: "fr" }).set(authH(f.token));
    expect(refuse.status).toBe(409);
    expect(refuse.body.message.code).toBe("QUOTE_STATUS_CONFLICT");
  });

  it("la liste des devis d'une salle rend le drapeau de CHAQUE ligne", async () => {
    const f = await setup();
    const b = await brouillon(f);
    const o = (await makeQuote(f).expect(statutEst(201))).body as QuoteDTO;
    const liste = (await api().get(`/api/v1/pro/venues/${f.venue.id}/quotes`).set(authH(f.token)).expect(statutEst(200))).body as QuoteDTO[];
    expect(Object.fromEntries(liste.map((q) => [q.id, q.isOfficial]))).toEqual({ [b.id]: false, [o.id]: true });
  });
});

describe("⛔ D-15 (R-1, Q3) — la RÉVISION d'un brouillon reste un brouillon ; elle ne choisit pas son drapeau et ne porte ni fiche ni nom", () => {
  const corps = (f: Fixture, over: Record<string, unknown> = {}) => ({ eventDate: EVENT_DATE, slotTemplateId: f.slotId, guests: 300, ...over });

  it("⛔ v1 brouillon ⇒ v2 BROUILLON, même numéro, même chaîne : `BROUILLON-…-0001 v2`", async () => {
    const f = await setup();
    const v1 = await brouillon(f);
    const v2 = (await act(f, v1.id, "revise", corps(f)).expect(statutEst(201))).body as QuoteDTO;
    expect(v2.isOfficial).toBe(false);
    expect(v2.version).toBe(2);
    expect(v2.chainId).toBe(v1.chainId);
    expect(v2.reference).toBe(v1.reference.replace(" v1", " v2"));
  });

  it("⛔ la révision ne choisit PAS son drapeau : `isOfficial` (vrai ou faux) est une clé inconnue — 400 — et aucune version n'est écrite", async () => {
    const f = await setup();
    const v1 = await brouillon(f);
    for (const isOfficial of [true, false]) {
      const res = await act(f, v1.id, "revise", corps(f, { isOfficial }));
      expect(res.status, JSON.stringify({ isOfficial })).toBe(400);
    }
    expect(await compte("quotes")).toBe(1);
  });

  it("⛔ une révision d'un brouillon qui porte une FICHE ou un NOM : 409 `QUOTE_DRAFT_HAS_NO_CLIENT` et AUCUNE ligne écrite (le geste est la promotion)", async () => {
    const f = await setup();
    const fiche = await ficheDe(f.token, { phone: "+213550000011", nameLatin: "Amina Bensalem" });
    const v1 = await brouillon(f);
    const res = await act(f, v1.id, "revise", corps(f, { clientRecordId: fiche.id, clientNameLatin: "Amina Bensalem" }));
    expect(res.status, JSON.stringify(res.body)).toBe(409);
    expect(res.body.message.code).toBe("QUOTE_DRAFT_HAS_NO_CLIENT");
    expect(await compte("quotes"), "le nombre de versions n'a pas bougé").toBe(1);
  });

  it("⛔ v1 brouillon, v2 PROMUE : réviser la v1 (une ANCIENNE version) HÉRITE de la v2 — la v3 est OFFICIELLE (le drapeau est lu sur la plus haute version, pas sur la parente)", async () => {
    const f = await setup();
    const fiche = await ficheDe(f.token, { phone: "+213550000011", nameLatin: "Amina Bensalem" });
    const v1 = await brouillon(f);
    const v2 = (await act(f, v1.id, "revise", corps(f)).expect(statutEst(201))).body as QuoteDTO;
    await promouvoir(f, v2.id, { clientRecordId: fiche.id, ...NOM }).expect(statutEst(201));
    const v3 = (await act(f, v1.id, "revise", corps(f, { guests: 320, clientRecordId: fiche.id, clientNameLatin: "Amina Bensalem" })).expect(statutEst(201))).body as QuoteDTO;
    expect(v3.version).toBe(3);
    expect(v3.isOfficial, "la v3 hérite de la v2 officielle").toBe(true);
    expect(v3.reference).toMatch(/^DEVIS-/u);
    expect(v3.clientRecordId).toBe(fiche.id);
  });

  it("D-15 en base — un brouillon qui porterait une fiche, un nom arabe ou un nom latin est refusé par la CHECK (SQLSTATE 23514), CHAQUE colonne seule", async () => {
    const f = await setup();
    const fiche = await ficheDe(f.token, { phone: "+213550000011", nameLatin: "Amina Bensalem" });
    const q = await brouillon(f);
    await refuseParLaBase(sqlBrut(`UPDATE quotes SET client_record_id = $2::uuid WHERE id = $1`, [q.id, fiche.id]), "quotes_unofficial_inert");
    await refuseParLaBase(sqlBrut(`UPDATE quotes SET client_name_ar = 'آمنة' WHERE id = $1`, [q.id]), "quotes_unofficial_inert");
    await refuseParLaBase(sqlBrut(`UPDATE quotes SET client_name_latin = 'Amina' WHERE id = $1`, [q.id]), "quotes_unofficial_inert");
    const intact = (await sqlBrut(`SELECT client_record_id, client_name_ar, client_name_latin FROM quotes WHERE id = $1`, [q.id]))[0];
    expect(intact).toEqual({ client_record_id: null, client_name_ar: null, client_name_latin: null });
  });
});

describe("⛔ D-4, D-5, D-6, D-11 — la PROMOTION : la même ligne, le même numéro, UNE ligne d'audit", () => {
  it("⛔ la promotion rend le devis OFFICIEL : même identifiant, même numéro (`DEVIS-…` à la place de `BROUILLON-…`), la fiche et les DEUX copies du nom inscrites, les montants INCHANGÉS, rien remis", async () => {
    const f = await setup();
    const fiche = await ficheDe(f.token, { phone: "+213550000011", nameLatin: "Amina Bensalem" });
    const b = await brouillon(f);
    const res = await promouvoir(f, b.id, { clientRecordId: fiche.id, ...NOM });
    expect(res.status, JSON.stringify(res.body)).toBe(201);
    const p = res.body as QuoteDTO;
    expect(p.id).toBe(b.id);
    expect(p.isOfficial).toBe(true);
    expect(p.reference).toBe(b.reference.replace("BROUILLON-", "DEVIS-"));
    expect(p.status).toBe("DRAFT");
    expect(p.clientRecordId).toBe(fiche.id);
    expect(p.clientNameLatin).toBe(NOM.clientNameLatin);
    expect(p.clientNameAr).toBe(NOM.clientNameAr);
    expect({ base: p.basePriceCents, services: p.servicesTotalCents, total: p.totalCents, acompte: p.depositCents }).toEqual({
      base: b.basePriceCents,
      services: b.servicesTotalCents,
      total: b.totalCents,
      acompte: b.depositCents
    });
    expect(p.sentVia).toBeNull();
    expect(await compte("quotes")).toBe(1);
  });

  it("⛔ D-11 — UNE ligne d'audit : `quote.promote`, l'entité, l'identifiant, l'acteur ET son rôle, le drapeau et l'identifiant de fiche — et AUCUN nom, AUCUN numéro, AUCUN e-mail", async () => {
    const f = await setup();
    const fiche = await ficheDe(f.token, { phone: "+213550000011", email: "amina.bensalem@example.dz", nameLatin: "Amina Bensalem" });
    const b = await brouillon(f);
    await promouvoir(f, b.id, { clientRecordId: fiche.id, ...NOM }).expect(statutEst(201));
    const lignes = await ctx.prisma.auditLog.findMany({ where: { NOT: { action: { startsWith: "client_record." } } } });
    expect(lignes).toHaveLength(1);
    const a = lignes[0]!;
    const pro = await ctx.prisma.user.findFirstOrThrow({ where: { email: PRO.email } });
    expect({ action: a.action, entityType: a.entityType, entityId: a.entityId, actorId: a.actorId, actorRole: a.actorRole }).toEqual({
      action: "quote.promote",
      entityType: "quote",
      entityId: b.id,
      actorId: pro.id,
      actorRole: "PRO"
    });
    expect(a.before).toEqual({ isOfficial: false, clientRecordId: null });
    expect(a.after).toEqual({ isOfficial: true, clientRecordId: fiche.id });
    const ecrit = JSON.stringify(a);
    for (const interdit of ["Amina", "Bensalem", "آمنة", "+213", "550000011", "@", "example.dz"]) expect(ecrit.includes(interdit), `« ${interdit} » dans ${ecrit}`).toBe(false);
  });

  it("⛔ D-5 — deux promotions : la seconde est un 409 `QUOTE_ALREADY_OFFICIAL`, et il n'y a TOUJOURS qu'une ligne d'audit", async () => {
    const f = await setup();
    const fiche = await ficheDe(f.token, { phone: "+213550000011", nameLatin: "Amina Bensalem" });
    const b = await brouillon(f);
    await promouvoir(f, b.id, { clientRecordId: fiche.id, ...NOM }).expect(statutEst(201));
    const encore = await promouvoir(f, b.id, { clientRecordId: fiche.id, ...NOM });
    expect(encore.status).toBe(409);
    expect(encore.body.message.code).toBe("QUOTE_ALREADY_OFFICIAL");
    expect(await compteHorsFiches()).toBe(1);
  });

  it("⛔ D-5 — CINQ promotions SIMULTANÉES de la même demande : EXACTEMENT un 201, quatre 409 `QUOTE_ALREADY_OFFICIAL`, EXACTEMENT une ligne d'audit", async () => {
    const f = await setup();
    const fiche = await ficheDe(f.token, { phone: "+213550000011", nameLatin: "Amina Bensalem" });
    const b = await brouillon(f);
    const reponses = await Promise.all(Array.from({ length: 5 }, () => promouvoir(f, b.id, { clientRecordId: fiche.id, ...NOM })));
    expect(reponses.map((r) => r.status).sort()).toEqual([201, 409, 409, 409, 409]);
    for (const r of reponses.filter((x) => x.status === 409)) expect(r.body.message.code).toBe("QUOTE_ALREADY_OFFICIAL");
    expect(await compteHorsFiches()).toBe(1);
  });

  it("⛔ D-6 — v1 et v2 brouillons : promouvoir la v1 (ancienne) ⇒ 409 `QUOTE_VERSION_NOT_ACTIVE` avec `latestVersion`, et RIEN n'est écrit ; la v2 se promeut", async () => {
    const f = await setup();
    const fiche = await ficheDe(f.token, { phone: "+213550000011", nameLatin: "Amina Bensalem" });
    const v1 = await brouillon(f);
    const v2 = (await act(f, v1.id, "revise", { eventDate: EVENT_DATE, slotTemplateId: f.slotId, guests: 300 }).expect(statutEst(201))).body as QuoteDTO;
    const refus = await promouvoir(f, v1.id, { clientRecordId: fiche.id, ...NOM });
    expect(refus.status).toBe(409);
    expect(refus.body.message.code).toBe("QUOTE_VERSION_NOT_ACTIVE");
    expect(refus.body.message.latestVersion).toBe(2);
    expect(await compteHorsFiches()).toBe(0);
    const ok = (await promouvoir(f, v2.id, { clientRecordId: fiche.id, ...NOM }).expect(statutEst(201))).body as QuoteDTO;
    expect(ok.reference).toMatch(/^DEVIS-\d{4}-\d{4,}-0001 v2$/u);
    const v1Apres = (await sqlBrut<{ is_official: boolean }>(`SELECT is_official FROM quotes WHERE id = $1`, [v1.id]))[0];
    expect(v1Apres, "la v1 reste le brouillon qui a été remis au client").toEqual({ is_official: false });
  });

  it("⛔ D-6 — promotion ‖ révision SIMULTANÉES : le verrou de la chaîne les sérialise ; l'issue est toujours cohérente (la chaîne n'a jamais deux têtes de nature différente)", async () => {
    const f = await setup();
    const fiche = await ficheDe(f.token, { phone: "+213550000011", nameLatin: "Amina Bensalem" });
    const v1 = await brouillon(f);
    const [promotion, revision] = await Promise.all([
      promouvoir(f, v1.id, { clientRecordId: fiche.id, ...NOM }),
      act(f, v1.id, "revise", { eventDate: EVENT_DATE, slotTemplateId: f.slotId, guests: 300 })
    ]);
    const lignes = await sqlBrut<{ version: number; is_official: boolean }>(`SELECT version, is_official FROM quotes ORDER BY version`);
    if (promotion.status === 201) {
      // La promotion a gagné : la v1 est officielle, et la révision (si elle est passée après) HÉRITE — officielle aussi.
      expect(revision.status).toBe(201);
      expect(lignes).toEqual([{ version: 1, is_official: true }, { version: 2, is_official: true }]);
    } else {
      // La révision a gagné : la v1 n'est plus la dernière ; la promotion de la v1 est refusée.
      expect(promotion.status).toBe(409);
      expect(promotion.body.message.code).toBe("QUOTE_VERSION_NOT_ACTIVE");
      expect(revision.status).toBe(201);
      expect(lignes).toEqual([{ version: 1, is_official: false }, { version: 2, is_official: false }]);
    }
  });

  it("⛔ D-6 — promouvoir un brouillon ANNULÉ : 409 « statut » (clos) ; promouvoir un devis OFFICIEL annulé : 409 « déjà officiel » — l'ordre se mesure sur des cas doublement fautifs", async () => {
    const f = await setup();
    const fiche = await ficheDe(f.token, { phone: "+213550000011", nameLatin: "Amina Bensalem" });
    const brouillonClos = await brouillon(f);
    await act(f, brouillonClos.id, "cancel").expect(statutEst(201));
    const a = await promouvoir(f, brouillonClos.id, { clientRecordId: fiche.id, ...NOM });
    expect(a.status).toBe(409);
    expect(a.body.message.code).toBe("QUOTE_STATUS_CONFLICT");
    expect(a.body.message.status).toBe("CANCELLED");
    const officielClos = (await makeQuote(f).expect(statutEst(201))).body as QuoteDTO;
    await act(f, officielClos.id, "cancel").expect(statutEst(201));
    const b = await promouvoir(f, officielClos.id, { clientRecordId: fiche.id, ...NOM });
    expect(b.status).toBe(409);
    expect(b.body.message.code).toBe("QUOTE_ALREADY_OFFICIAL");
    expect(await compteHorsFiches()).toBe(0);
  });

  it("⛔ D-4 — la fiche d'un AUTRE pro : 404 `CLIENT_RECORD_NOT_FOUND` indistinct ; le devis d'un autre pro : 404 `QUOTE_NOT_FOUND` ; sans fiche ou sans nom : 400 — jamais d'écriture", async () => {
    const f = await setup();
    const autre = { ...PRO, email: "autre-pro@example.dz", businessName: "Autre Salle", phone: "+213550000008" };
    await registerUser(ctx, autre);
    await verifyLastRegistered(ctx);
    const tokenAutre = await loginAs(ctx, autre.email, autre.password);
    const ficheAutre = await ficheDe(tokenAutre, { phone: "+213550000099", nameLatin: "Yacine Benali" });
    const maFiche = await ficheDe(f.token, { phone: "+213550000011", nameLatin: "Amina Bensalem" });
    const b = await brouillon(f);

    const etrangere = await promouvoir(f, b.id, { clientRecordId: ficheAutre.id, ...NOM });
    expect(etrangere.status).toBe(404);
    expect(etrangere.body.message.code).toBe("CLIENT_RECORD_NOT_FOUND");
    const pasLeMien = await api().post(`/api/v1/quotes/${b.id}/promote`).set(authH(tokenAutre)).send({ clientRecordId: ficheAutre.id, clientNameLatin: "Yacine Benali" });
    expect(pasLeMien.status).toBe(404);
    expect(pasLeMien.body.message.code).toBe("QUOTE_NOT_FOUND");
    expect((await promouvoir(f, b.id, { ...NOM })).status, "sans fiche").toBe(400);
    expect((await promouvoir(f, b.id, { clientRecordId: maFiche.id })).status, "sans nom").toBe(400);
    expect((await promouvoir(f, b.id, { clientRecordId: maFiche.id, ...NOM, isOfficial: true })).status, "clé inconnue").toBe(400);
    expect(await compteHorsFiches()).toBe(0);
    expect((await sqlBrut<{ is_official: boolean }>(`SELECT is_official FROM quotes WHERE id = $1`, [b.id]))[0]).toEqual({ is_official: false });
  });

  it("⛔ une fiche LIÉE à un compte et un nom DIFFÉRENT : 409 `CLIENT_RECORD_LINKED`, et le brouillon reste un brouillon", async () => {
    const f = await setup();
    const fiche = await ficheDe(f.token, { phone: "+213550000011", nameLatin: "Amina Bensalem" });
    const compteClient = { role: "CLIENT", email: "amina.client@example.dz", password: "Motdepasse1", firstName: "Amina", lastName: "Bensalem" };
    await registerUser(ctx, compteClient);
    await verifyLastRegistered(ctx);
    const client = await ctx.prisma.user.findFirstOrThrow({ where: { email: compteClient.email } });
    await sqlBrut(`UPDATE pro_client_records SET linked_user_id = $2::uuid, linked_at = now() WHERE id = $1::uuid`, [fiche.id, client.id]);
    const b = await brouillon(f);
    const res = await promouvoir(f, b.id, { clientRecordId: fiche.id, clientNameLatin: "Autre Nom" });
    expect(res.status, JSON.stringify(res.body)).toBe(409);
    expect(res.body.message.code).toBe("CLIENT_RECORD_LINKED");
    expect((await sqlBrut<{ is_official: boolean }>(`SELECT is_official FROM quotes WHERE id = $1`, [b.id]))[0]).toEqual({ is_official: false });
    expect(await compteHorsFiches()).toBe(0);
  });

  it("⛔ après la promotion, le devis est REMIS puis CONVERTI comme tout devis officiel (la chaîne complète du comptoir : brouillon, refusé à la remise, promu, puis remis)", async () => {
    const f = await setup();
    const fiche = await ficheDe(f.token, { phone: "+213550000011", nameLatin: "Amina Bensalem" });
    const b = await brouillon(f);
    expect((await remettre(f, b.id, "PRINT")).status, "refusé à la remise tant qu'il est brouillon").toBe(409);
    await promouvoir(f, b.id, { clientRecordId: fiche.id, ...NOM }).expect(statutEst(201));
    const remis = (await remettre(f, b.id, "PRINT").expect(statutEst(201))).body as QuoteDTO;
    expect(remis.sentVia).toBe("PRINT");
    const converti = (await act(f, b.id, "convert", CONTACT).expect(statutEst(201))).body as QuoteDTO;
    expect(converti.bookingId).not.toBeNull();
    expect(await compte("bookings")).toBe(1);
  });
});

describe("⛔ D-17 (R-3) — K-5 sur un brouillon : 409, AUCUNE copie écrite ; sur le devis promu il fonctionne comme avant", () => {
  it("⛔ la boîte de langue ne pose pas de nom sur un brouillon : 409 `QUOTE_DRAFT_HAS_NO_CLIENT`, les deux colonnes restent NULL", async () => {
    const f = await setup();
    const b = await brouillon(f);
    for (const locale of ["fr", "ar"]) {
      const res = await act(f, b.id, "client-name", { locale, name: locale === "fr" ? "Amina Bensalem" : "آمنة بن سالم" });
      expect(res.status, JSON.stringify(res.body)).toBe(409);
      expect(res.body.message.code).toBe("QUOTE_DRAFT_HAS_NO_CLIENT");
    }
    const ligne = (await sqlBrut(`SELECT client_name_ar, client_name_latin FROM quotes WHERE id = $1`, [b.id]))[0];
    expect(ligne).toEqual({ client_name_ar: null, client_name_latin: null });
  });

  it("⚠ une fois promu avec UN nom, K-5 complète l'AUTRE écriture (la copie présente n'est jamais remplacée)", async () => {
    const f = await setup();
    const fiche = await ficheDe(f.token, { phone: "+213550000011", nameLatin: "Amina Bensalem" });
    const b = await brouillon(f);
    await promouvoir(f, b.id, { clientRecordId: fiche.id, clientNameLatin: "Amina Bensalem" }).expect(statutEst(201));
    const ok = (await act(f, b.id, "client-name", { locale: "ar", name: "آمنة بن سالم" }).expect(statutEst(201))).body as QuoteDTO;
    expect(ok.clientNameAr).toBe("آمنة بن سالم");
    const encore = await act(f, b.id, "client-name", { locale: "fr", name: "Autre" });
    expect(encore.status).toBe(409);
    expect(encore.body.message.code).toBe("QUOTE_CLIENT_NAME_ALREADY_SET");
  });
});

describe("⛔ D-1, D-3 en base — la CHECK `quotes_unofficial_inert` : un brouillon n'est ni remis, ni accepté ; un devis OFFICIEL n'est pas gêné", () => {
  it("⛔ `sent_via`, `sent_at`, le statut ACCEPTED (avec `accepted_at`) et les statuts hérités sont REFUSÉS sur un brouillon (SQLSTATE 23514, `quotes_unofficial_inert`)", async () => {
    const f = await setup();
    const q = await brouillon(f);
    await refuseParLaBase(sqlBrut(`UPDATE quotes SET sent_via = 'PRINT', sent_at = now() WHERE id = $1`, [q.id]), "quotes_unofficial_inert");
    await refuseParLaBase(sqlBrut(`UPDATE quotes SET status = 'ACCEPTED', accepted_at = now(), sent_at = now() WHERE id = $1`, [q.id]), "quotes_unofficial_inert");
    await refuseParLaBase(sqlBrut(`UPDATE quotes SET status = 'SENT', sent_at = now() WHERE id = $1`, [q.id]), "quotes_unofficial_inert");
    const intact = (await sqlBrut(`SELECT status, sent_via, sent_at, accepted_at FROM quotes WHERE id = $1`, [q.id]))[0];
    expect(intact).toEqual({ status: "DRAFT", sent_via: null, sent_at: null, accepted_at: null });
  });

  it("⚠ ce que la CHECK AUTORISE : annuler un brouillon (CANCELLED), et un devis OFFICIEL peut tout porter (canal, fiche, noms)", async () => {
    const f = await setup();
    const fiche = await ficheDe(f.token, { phone: "+213550000011", nameLatin: "Amina Bensalem" });
    const b = await brouillon(f);
    await sqlBrut(`UPDATE quotes SET status = 'CANCELLED' WHERE id = $1`, [b.id]);
    const o = (await makeQuote(f).expect(statutEst(201))).body as QuoteDTO;
    await sqlBrut(`UPDATE quotes SET sent_via = 'PRINT', sent_at = now(), client_record_id = $2::uuid, client_name_latin = 'Amina' WHERE id = $1`, [o.id, fiche.id]);
    expect((await sqlBrut(`SELECT sent_via FROM quotes WHERE id = $1`, [o.id]))[0]).toEqual({ sent_via: "PRINT" });
  });
});

describe("⛔ D-18 (Q5 (b), R-4) — le DÉCLENCHEUR : aucune réservation n'est rattachée à un brouillon, ni à l'INSERT ni par un UPDATE de `quote_id`", () => {
  const inserer = (quoteId: string | null, jour: number) =>
    sqlBrut(
      `INSERT INTO bookings (id, venue_id, quote_id, source, status, payment_method, event_date, starts_at, ends_at, guests,
                             base_price_cents, services_total_cents, total_cents, deposit_cents,
                             contact_first_name, contact_last_name, contact_phone, contact_email, created_at, updated_at)
       SELECT uuidv7(), v.id, $1::uuid, 'WALK_IN', 'PENDING', 'CASH', current_date + $2::int, (current_date + $2::int)::timestamptz,
              (current_date + $2::int)::timestamptz + interval '6 hours', 100, 1500000, 0, 1500000, 450000,
              'Amina', 'Bensalem', '+213550000011', NULL, now(), now()
         FROM venues v LIMIT 1`,
      [quoteId, jour]
    );

  it("⛔ un INSERT direct sur un brouillon est REFUSÉ (23514, `bookings_quote_must_be_official`), et aucune ligne n'est écrite", async () => {
    const f = await setup();
    const b = await brouillon(f);
    await refuseParLaBase(inserer(b.id, 40), "bookings_quote_must_be_official");
    expect(await compte("bookings")).toBe(0);
  });

  it("⛔ R-4 — un UPDATE de `quote_id` vers un brouillon est REFUSÉ aussi, et la réservation est INCHANGÉE", async () => {
    const f = await setup();
    const b = await brouillon(f);
    await inserer(null, 41);
    const avant = await sqlBrut(`SELECT id, quote_id FROM bookings`);
    expect(avant).toHaveLength(1);
    await refuseParLaBase(sqlBrut(`UPDATE bookings SET quote_id = $1::uuid WHERE id = $2::uuid`, [b.id, avant[0]!.id]), "bookings_quote_must_be_official");
    expect(await sqlBrut(`SELECT id, quote_id FROM bookings`)).toEqual(avant);
  });

  it("⚠ ce que le déclencheur LAISSE PASSER : une réservation SANS devis, une réservation sur un devis OFFICIEL, et un UPDATE d'une AUTRE colonne", async () => {
    const f = await setup();
    const o = (await makeQuote(f).expect(statutEst(201))).body as QuoteDTO;
    await inserer(null, 42);
    await inserer(o.id, 43);
    expect(await compte("bookings")).toBe(2);
    await sqlBrut(`UPDATE bookings SET guests = 120 WHERE quote_id = $1::uuid`, [o.id]);
    expect((await sqlBrut(`SELECT guests FROM bookings WHERE quote_id = $1::uuid`, [o.id]))[0]).toEqual({ guests: 120 });
  });
});
