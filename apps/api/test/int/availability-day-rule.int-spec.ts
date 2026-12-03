// Intégration, rang 67 (D365) — LA RÈGLE DU JOUR, contre une vraie base : ce que le moteur affiche, ce que la POSE d'un blocage refuse, ce que l'ACCEPTATION d'une demande refuse. Un blocage de JOURNÉES ENTIÈRES (00:00 → 00:00 d'un jour
// suivant, heure d'Alger) ne vise que ce qui COMMENCE ces jours-là ; un blocage « à des heures » garde le recouvrement. Modes de défaillance : `docs/preuves/D365/modes-de-defaillance.md`.
//
// ⛔ Les dates sont DÉRIVÉES de l'horloge d'Alger (D213, D227), jamais un littéral de calendrier ; les instants semés viennent de D48 (UTC+1), écrits ici.
// ⛔ Les statuts attendus viennent de la RÈGLE écrite, jamais d'un appel au moteur.
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { AvailabilityBlockDTO, BookingDTO, VenueAvailabilityResponse, VenueProDTO } from "@zwadj/types";
import { createTestApp, loginAs, registerUser, truncateAll, verifyLastRegistered, type TestContext } from "./helpers";
import { civilTodayAt, formatCivilDate } from "../../src/venues/availability-time";

let ctx: TestContext;

const PRO = { role: "PRO", email: "pro@example.dz", password: "Motdepasse1", businessName: "Salles Pro", phone: "+213550000009" };
const ADMIN = { role: "CLIENT", email: "admin@example.dz", password: "Motdepasse1", firstName: "Adm", lastName: "In" };
const CLIENT = { role: "CLIENT", email: "client@example.dz", password: "Motdepasse1", firstName: "Amina", lastName: "Bensalem" };

const api = () => request(ctx.app.getHttpServer());
const authH = (token: string) => ({ Authorization: `Bearer ${token}` });
const PRIX = 20_000_000;

const JOUR = 86_400_000;
const aujourdhui = (): string => formatCivilDate(civilTodayAt(Date.now()));
const plus = (date: string, n: number): string => new Date(Date.parse(`${date}T00:00:00Z`) + n * JOUR).toISOString().slice(0, 10);
/** Un jour loin des échéances, dans l'horizon des 18 mois. */
const jour = (n: number): string => plus(aujourdhui(), n);
/** Instant UTC d'une heure LOCALE d'Alger (UTC+1, D48). */
const aAlger = (date: string, heure: number, minute = 0): Date => new Date(Date.parse(`${date}T00:00:00Z`) + (heure * 60 + minute - 60) * 60_000);
const journees = (date: string, n = 1) => ({ startsAt: `${date}T00:00`, endsAt: `${plus(date, n)}T00:00` });

type Mode = "SINGLE_SLOT" | "MULTI_SLOT";
interface Salle {
  pro: string;
  client: string;
  venue: VenueProDTO;
  soir: string;
  matin: string;
}

async function creerCreneau(pro: string, venueId: string, nameFr: string, startMinutes: number, endMinutes: number): Promise<string> {
  const res = await api().post(`/api/v1/venues/${venueId}/slot-templates`).set(authH(pro)).send({ nameFr, nameAr: "فترة", startMinutes, endMinutes, basePriceCents: PRIX }).expect(201);
  return (res.body as { id: string }).id;
}

/** ⛔ Deux règles de la base bornent ce montage : une salle « une réservation par jour » n'a qu'UN créneau actif, et deux créneaux actifs ne se chevauchent pas — `avecSoiree: false` laisse la nuit libre pour un autre créneau. */
async function salle(mode: Mode = "MULTI_SLOT", avecSoiree = true): Promise<Salle> {
  await registerUser(ctx, PRO);
  await verifyLastRegistered(ctx);
  const pro = await loginAs(ctx, PRO.email, PRO.password);
  const wilaya = await ctx.prisma.wilaya.create({ data: { code: 16, nameFr: "Alger", nameAr: "الجزائر" } });
  const city = await ctx.prisma.city.create({ data: { wilayaId: wilaya.id, nameFr: "Hydra", nameAr: "حيدرة", lat: 36.7453, lng: 3.0319 } });
  const cree = await api()
    .post("/api/v1/venues")
    .set(authH(pro))
    .send({ cityId: city.id, nameFr: "Salle El Ferdous", nameAr: "قاعة الفردوس", capacityMax: 450, basePriceCents: 18_000_000, bookingMode: mode })
    .expect(201);
  const venue = cree.body as VenueProDTO;
  const soir = avecSoiree ? await creerCreneau(pro, venue.id, "Soirée", 1200, 1560) : ""; // 20:00 → 02:00
  const matin = mode === "MULTI_SLOT" ? await creerCreneau(pro, venue.id, "Matin", 600, 900) : ""; // 10:00 → 15:00
  await registerUser(ctx, ADMIN);
  await verifyLastRegistered(ctx);
  await ctx.prisma.user.update({ where: { email: ADMIN.email }, data: { role: "ADMIN" } });
  const admin = await loginAs(ctx, ADMIN.email, ADMIN.password);
  await api().post(`/api/v1/admin/venues/${venue.id}/publish`).set(authH(admin)).expect(200);
  await registerUser(ctx, CLIENT);
  await verifyLastRegistered(ctx);
  const client = await loginAs(ctx, CLIENT.email, CLIENT.password);
  return { pro, client, venue, soir, matin };
}

/** date → créneau → statut, tel que le SITE PUBLIC le lit. */
async function statutsPublics(s: Salle, de: string, a: string): Promise<Record<string, Record<string, string>>> {
  const res = await api().get(`/api/v1/venues/${s.venue.slug}/availability`).query({ from: de, to: a }).expect(200);
  const corps = res.body as VenueAvailabilityResponse;
  return Object.fromEntries(corps.days.map((d) => [d.date, Object.fromEntries(d.slots.map((e) => [e.slotTemplateId, e.status]))]));
}
async function statutsPro(s: Salle, de: string, a: string): Promise<Record<string, Record<string, string>>> {
  const res = await api().get(`/api/v1/pro/venues/${s.venue.id}/availability`).query({ from: de, to: a }).set(authH(s.pro)).expect(200);
  const corps = res.body as VenueAvailabilityResponse;
  return Object.fromEntries(corps.days.map((d) => [d.date, Object.fromEntries(d.slots.map((e) => [e.slotTemplateId, e.status]))]));
}
const statut = (x: Record<string, Record<string, string>>, date: string, creneau: string): string | undefined => x[date]?.[creneau];

const poser = (s: Salle, corps: { startsAt: string; endsAt: string }) => api().post(`/api/v1/venues/${s.venue.id}/availability-blocks`).set(authH(s.pro)).send(corps);
async function bloquer(s: Salle, corps: { startsAt: string; endsAt: string }): Promise<string> {
  const res = await poser(s, corps);
  expect(res.status, JSON.stringify(res.body)).toBe(201);
  return (res.body as AvailabilityBlockDTO).id;
}

async function demande(s: Salle, date: string, creneau: string): Promise<string> {
  const res = await api()
    .post(`/api/v1/venues/${s.venue.slug}/bookings`)
    .set(authH(s.client))
    .send({ eventDate: date, slotTemplateId: creneau, guests: 200, paymentMethod: "ONLINE", contactFirstName: "Amina", contactLastName: "Bensalem", contactPhone: "+213550000001", expectedTotalCents: PRIX, expectedDepositCents: PRIX * 0.3 });
  expect(res.status, JSON.stringify(res.body)).toBe(201);
  return (res.body as BookingDTO).id;
}

/** Une réservation sur place SANS créneau, écrite en base : ses bornes sont libres (la règle se juge sur son DÉBUT). */
async function surPlace(s: Salle, debut: Date, fin: Date, status: "PENDING" | "ACCEPTED"): Promise<string> {
  const ligne = await ctx.prisma.booking.create({
    data: {
      venueId: s.venue.id,
      slotTemplateId: null,
      source: "WALK_IN",
      status,
      eventDate: new Date(`${new Date(debut.getTime() + 3_600_000).toISOString().slice(0, 10)}T00:00:00Z`),
      startsAt: debut,
      endsAt: fin,
      guests: 200,
      basePriceCents: PRIX,
      servicesTotalCents: 0,
      totalCents: PRIX,
      depositCents: PRIX * 0.3,
      contactFirstName: "Amine",
      contactLastName: "Bekkouche",
      contactPhone: "+213550000002"
    },
    select: { id: true }
  });
  return ligne.id;
}

const accepter = (s: Salle, id: string) => api().post(`/api/v1/pro/bookings/${id}/accept`).set(authH(s.pro));
const statutEnBase = async (id: string): Promise<string> => (await ctx.prisma.booking.findUniqueOrThrow({ where: { id }, select: { status: true } })).status;

beforeAll(async () => {
  ctx = await createTestApp();
});
afterAll(async () => {
  await ctx.app.close();
});
beforeEach(async () => {
  await truncateAll(ctx.prisma);
});

describe("D365 — la règle du jour (M1 à M3 de D364, avec l'attente NOUVELLE)", () => {
  it("⛔ M1 — bloquer la journée D+1 laisse la soirée de D disponible, ferme D+1, laisse D+2 : le site public, le calendrier pro et la liste « libre ce jour-là » le disent pareil", async () => {
    const s = await salle();
    const D = jour(200);
    await bloquer(s, journees(plus(D, 1)));
    const publics = await statutsPublics(s, D, plus(D, 2));
    expect(statut(publics, D, s.soir)).toBe("AVAILABLE");
    expect(statut(publics, D, s.matin)).toBe("AVAILABLE");
    expect(statut(publics, plus(D, 1), s.soir)).toBe("BLOCKED");
    expect(statut(publics, plus(D, 1), s.matin)).toBe("BLOCKED");
    expect(statut(publics, plus(D, 2), s.soir)).toBe("AVAILABLE");
    expect(await statutsPro(s, D, plus(D, 2))).toEqual(publics);
    // le matin de D fermé à des heures : D ne reste « libre ce jour-là » que par sa soirée
    await bloquer(s, { startsAt: `${D}T10:00`, endsAt: `${D}T15:00` });
    for (const [date, attendu] of [[D, true], [plus(D, 1), false]] as const) {
      const liste = await api().get("/api/v1/venues").query({ availableOn: date }).expect(200);
      const trouvee = (liste.body as { items: Array<{ slug: string; availableOnDate: boolean | null }> }).items.find((v) => v.slug === s.venue.slug);
      expect(trouvee?.availableOnDate, `liste publique, ${date}`).toBe(attendu);
    }
  });

  it("⛔ M2 — sous un blocage de la journée D+1, accepter une soirée de D passe", async () => {
    const s = await salle();
    const D = jour(200);
    const id = await demande(s, D, s.soir);
    await bloquer(s, journees(plus(D, 1)));
    const res = await accepter(s, id);
    expect(res.status, JSON.stringify(res.body)).toBe(201);
    expect(await statutEnBase(id)).toBe("ACCEPTED");
  });

  it("M2 bis — sous un blocage de la journée D, accepter une soirée de D reste refusé (BOOKING_BLOCKED_PERIOD), la demande reste en attente", async () => {
    const s = await salle();
    const D = jour(200);
    const id = await demande(s, D, s.soir);
    await bloquer(s, journees(D));
    const res = await accepter(s, id);
    expect(res.status, JSON.stringify(res.body)).toBe(409);
    expect(res.body.message.code).toBe("BOOKING_BLOCKED_PERIOD");
    expect(await statutEnBase(id)).toBe("PENDING");
  });

  it("⛔ M3 — la soirée de D acceptée, bloquer la journée D+1 passe", async () => {
    const s = await salle();
    const D = jour(200);
    const id = await demande(s, D, s.soir);
    await accepter(s, id).expect(201);
    const res = await poser(s, journees(plus(D, 1)));
    expect(res.status, JSON.stringify(res.body)).toBe(201);
  });

  it("M3 bis — la soirée de D acceptée, bloquer la journée D reste refusé (AVAILABILITY_BLOCK_CONFLICT), rien n'est créé", async () => {
    const s = await salle();
    const D = jour(200);
    const id = await demande(s, D, s.soir);
    await accepter(s, id).expect(201);
    const res = await poser(s, journees(D));
    expect(res.status, JSON.stringify(res.body)).toBe(409);
    expect(res.body.message.code).toBe("AVAILABILITY_BLOCK_CONFLICT");
    expect(await ctx.prisma.availabilityBlock.count()).toBe(0);
  });

  it("⛔ un créneau ajouté APRÈS le blocage est fermé le jour bloqué ; la veille, le même créneau reste libre même s'il finit le lendemain", async () => {
    const s = await salle("MULTI_SLOT", false);
    const D = jour(200);
    await bloquer(s, journees(plus(D, 1)));
    const nuit = await creerCreneau(s.pro, s.venue.id, "Nuit", 1260, 1620); // 21:00 → 03:00
    const apres = await creerCreneau(s.pro, s.venue.id, "Après-midi", 900, 1080);
    const publics = await statutsPublics(s, D, plus(D, 1));
    expect(statut(publics, plus(D, 1), nuit)).toBe("BLOCKED");
    expect(statut(publics, plus(D, 1), apres)).toBe("BLOCKED");
    expect(statut(publics, D, nuit)).toBe("AVAILABLE");
    expect(statut(publics, D, apres)).toBe("AVAILABLE");
  });

  it("⛔ plusieurs journées (D+1 → D+4) : ferme D+1, D+2, D+3 — ni la soirée de D ni D+4 — et l'acceptation suit", async () => {
    const s = await salle();
    const D = jour(200);
    const avant = await demande(s, D, s.soir);
    const dedans = await demande(s, plus(D, 3), s.soir);
    await bloquer(s, journees(plus(D, 1), 3));
    const publics = await statutsPublics(s, D, plus(D, 4));
    expect(statut(publics, D, s.soir)).toBe("REQUESTED");
    for (const n of [1, 2, 3]) expect(statut(publics, plus(D, n), s.matin), `D+${n}`).toBe("BLOCKED");
    expect(statut(publics, plus(D, 4), s.matin)).toBe("AVAILABLE");
    const refus = await accepter(s, dedans);
    expect(refus.status, JSON.stringify(refus.body)).toBe(409);
    const ok = await accepter(s, avant);
    expect(ok.status, JSON.stringify(ok.body)).toBe(201);
  });

  it("une ligne déjà en base (écrite hors de la route, minuit → minuit d'Alger) est jugée par la même règle", async () => {
    const s = await salle();
    const D = jour(200);
    await ctx.prisma.availabilityBlock.create({ data: { venueId: s.venue.id, blockedFrom: aAlger(plus(D, 1), 0), blockedUntil: aAlger(plus(D, 2), 0) } });
    const publics = await statutsPublics(s, D, plus(D, 1));
    expect(statut(publics, D, s.soir)).toBe("AVAILABLE");
    expect(statut(publics, plus(D, 1), s.soir)).toBe("BLOCKED");
  });
});

describe("D365 — (i) la réservation appartient au jour où elle COMMENCE", () => {
  it("⛔ une réservation sur place SANS créneau, de D 19:00 à D+1 23:00, acceptée : la journée D+1 se bloque", async () => {
    const s = await salle();
    const D = jour(200);
    await surPlace(s, aAlger(D, 19), aAlger(plus(D, 1), 23), "ACCEPTED");
    const res = await poser(s, journees(plus(D, 1)));
    expect(res.status, JSON.stringify(res.body)).toBe(201);
  });

  it("la même : la journée D ne se bloque pas ; et une réservation qui commence à D+3 00:00 pile appartient à D+3, pas à D+2", async () => {
    const s = await salle();
    const D = jour(200);
    await surPlace(s, aAlger(D, 19), aAlger(plus(D, 1), 23), "ACCEPTED");
    const res = await poser(s, journees(D));
    expect(res.status, JSON.stringify(res.body)).toBe(409);
    await surPlace(s, aAlger(plus(D, 3), 0), aAlger(plus(D, 3), 2), "ACCEPTED");
    const pile = await poser(s, journees(plus(D, 3)));
    expect(pile.status, JSON.stringify(pile.body)).toBe(409);
    await bloquer(s, journees(plus(D, 2)));
  });

  it("⛔ à l'ACCEPTATION : sous la journée D+1, elle est acceptée", async () => {
    const s = await salle();
    const D = jour(200);
    const id = await surPlace(s, aAlger(D, 19), aAlger(plus(D, 1), 23), "PENDING");
    await bloquer(s, journees(plus(D, 1)));
    const res = await accepter(s, id);
    expect(res.status, JSON.stringify(res.body)).toBe(201);
  });

  it("à l'ACCEPTATION : sous la journée D, elle est refusée ; la réservation qui commence à D+3 00:00 pile aussi, sous la journée D+3", async () => {
    const s = await salle();
    const D = jour(200);
    const id = await surPlace(s, aAlger(D, 19), aAlger(plus(D, 1), 23), "PENDING");
    const pile = await surPlace(s, aAlger(plus(D, 3), 0), aAlger(plus(D, 3), 2), "PENDING");
    await bloquer(s, journees(D));
    await bloquer(s, journees(plus(D, 3)));
    for (const demandee of [id, pile]) {
      const res = await accepter(s, demandee);
      expect(res.status, JSON.stringify(res.body)).toBe(409);
      expect(res.body.message.code).toBe("BOOKING_BLOCKED_PERIOD");
    }
  });
});

describe("D365 — la pose et l'acceptation jugent TOUS les candidats", () => {
  it("la pose d'une journée D+1 est refusée si UNE réservation y commence, même si la soirée de D (qui ne compte pas) la recouvre aussi — dans les deux ordres de saisie", async () => {
    const s = await salle();
    for (const [decalage, soirDAbord] of [[200, true], [220, false]] as const) {
      const D = jour(decalage);
      const soiree = () => surPlace(s, aAlger(D, 20), aAlger(plus(D, 1), 2), "ACCEPTED");
      const matin = () => surPlace(s, aAlger(plus(D, 1), 10), aAlger(plus(D, 1), 15), "ACCEPTED");
      if (soirDAbord) {
        await soiree();
        await matin();
      } else {
        await matin();
        await soiree();
      }
      const res = await poser(s, journees(plus(D, 1)));
      expect(res.status, `ordre ${soirDAbord ? "soirée puis matin" : "matin puis soirée"} : ${JSON.stringify(res.body)}`).toBe(409);
    }
  });

  it("l'acceptation d'une soirée de D est refusée si UN blocage la ferme, même si la journée D+1 (qui ne la ferme pas) la recouvre aussi — dans les deux ordres de saisie", async () => {
    const s = await salle();
    for (const [decalage, journeeDAbord] of [[200, true], [220, false]] as const) {
      const D = jour(decalage);
      const id = await demande(s, D, s.soir);
      const journee = () => bloquer(s, journees(plus(D, 1)));
      const nuit = () => bloquer(s, { startsAt: `${plus(D, 1)}T00:30`, endsAt: `${plus(D, 1)}T01:00` });
      if (journeeDAbord) {
        await journee();
        await nuit();
      } else {
        await nuit();
        await journee();
      }
      const res = await accepter(s, id);
      expect(res.status, `ordre ${journeeDAbord ? "journée puis nuit" : "nuit puis journée"} : ${JSON.stringify(res.body)}`).toBe(409);
      expect(res.body.message.code).toBe("BOOKING_BLOCKED_PERIOD");
    }
  });
});

describe("D365 — (ii) à (v)", () => {
  it("(ii) un créneau qui commence à 00:00 : fermé par sa journée, pas par celle de la veille — affichage et acceptation", async () => {
    const s = await salle();
    const D = jour(200);
    const minuitSlot = await creerCreneau(s.pro, s.venue.id, "Minuit", 0, 120);
    const sousSaJournee = await demande(s, plus(D, 5), minuitSlot);
    const sousLaVeille = await demande(s, D, minuitSlot);
    await bloquer(s, journees(plus(D, 5)));
    await bloquer(s, journees(plus(D, -1)));
    const publics = await statutsPublics(s, plus(D, -1), plus(D, 5));
    expect(statut(publics, plus(D, 5), minuitSlot)).toBe("BLOCKED");
    expect(statut(publics, D, minuitSlot)).toBe("REQUESTED");
    expect((await accepter(s, sousSaJournee)).status).toBe(409);
    const ok = await accepter(s, sousLaVeille);
    expect(ok.status, JSON.stringify(ok.body)).toBe(201);
  });

  it("⛔ (iii) « une réservation par jour » : la journée D+1 laisse la soirée de D libre à l'écran, et l'accepter passe", async () => {
    const s = await salle("SINGLE_SLOT");
    const D = jour(200);
    const id = await demande(s, D, s.soir);
    await bloquer(s, journees(plus(D, 1)));
    const publics = await statutsPublics(s, D, plus(D, 1));
    expect(statut(publics, D, s.soir)).toBe("REQUESTED");
    expect(statut(publics, plus(D, 1), s.soir)).toBe("BLOCKED");
    expect((await accepter(s, id)).status).toBe(201);
  });

  it("(iii) « une réservation par jour » : la journée D refuse l'acceptation de D ; une soirée de D acceptée refuse la journée D et laisse bloquer D+1", async () => {
    const s = await salle("SINGLE_SLOT");
    const D = jour(200);
    const refusee = await demande(s, D, s.soir);
    const bloc = await bloquer(s, journees(D));
    expect((await accepter(s, refusee)).status).toBe(409);
    await api().delete(`/api/v1/venues/${s.venue.id}/availability-blocks/${bloc}`).set(authH(s.pro)).expect(204);
    await accepter(s, refusee).expect(201);
    expect((await poser(s, journees(D))).status).toBe(409);
    await bloquer(s, journees(plus(D, 1)));
  });

  it("⛔ (iv) un blocage à des heures ET la journée D+1 : l'heure ferme la soirée de D (affichage, acceptation) ; levée, la soirée se rouvre et s'accepte, D+1 reste fermé", async () => {
    const s = await salle();
    const D = jour(200);
    const id = await demande(s, D, s.soir);
    await bloquer(s, journees(plus(D, 1)));
    const nuit = await bloquer(s, { startsAt: `${plus(D, 1)}T00:00`, endsAt: `${plus(D, 1)}T02:00` });
    expect(statut(await statutsPublics(s, D, D), D, s.soir)).toBe("BLOCKED");
    expect((await accepter(s, id)).status).toBe(409);
    await api().delete(`/api/v1/venues/${s.venue.id}/availability-blocks/${nuit}`).set(authH(s.pro)).expect(204);
    const publics = await statutsPublics(s, D, plus(D, 1));
    expect(statut(publics, D, s.soir)).toBe("REQUESTED");
    expect(statut(publics, plus(D, 1), s.soir)).toBe("BLOCKED");
    const ok = await accepter(s, id);
    expect(ok.status, JSON.stringify(ok.body)).toBe(201);
  });

  it("(iv) un blocage à des heures qui recouvre une soirée acceptée reste refusé à la pose", async () => {
    const s = await salle();
    const D = jour(200);
    const id = await demande(s, D, s.soir);
    await accepter(s, id).expect(201);
    const res = await poser(s, { startsAt: `${plus(D, 1)}T00:00`, endsAt: `${plus(D, 1)}T02:00` });
    expect(res.status, JSON.stringify(res.body)).toBe(409);
    expect(res.body.message.code).toBe("AVAILABILITY_BLOCK_CONFLICT");
  });

  it("⛔ (v) bord d'ANNÉE et bord de MOIS : la journée du 1er ne ferme pas la soirée du dernier jour, et l'accepter passe", async () => {
    const s = await salle();
    const t = aujourdhui();
    const saintSylvestre = `${Number(t.slice(0, 4)) + (t.slice(5) >= "12-01" ? 1 : 0)}-12-31`;
    const y = Number(t.slice(0, 4));
    const m = Number(t.slice(5, 7));
    const finDeMois = new Date(Date.UTC(y, m + 1, 0)).toISOString().slice(0, 10); // dernier jour du mois SUIVANT
    for (const dernier of [saintSylvestre, finDeMois]) {
      const id = await demande(s, dernier, s.soir);
      await bloquer(s, journees(plus(dernier, 1)));
      expect(statut(await statutsPublics(s, dernier, dernier), dernier, s.soir), dernier).toBe("REQUESTED");
      const ok = await accepter(s, id);
      expect(ok.status, `${dernier} : ${JSON.stringify(ok.body)}`).toBe(201);
    }
  });
});
