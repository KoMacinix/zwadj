// Intégration, rang 68 (D366) — « ACCEPTER » JUGE LA MÊME HEURE QUE L'ÉCRAN, contre une vraie base : dans une salle « une réservation par jour », l'acceptation d'une demande et la pose d'un blocage jugent les HEURES du créneau demandé, jamais la
// journée stockée ; une réservation sans créneau garde ses bornes ; une salle « à plusieurs réservations par jour » ne change pas ; deux réservations restent exclusives. Modes de défaillance : `docs/preuves/D366/modes-de-defaillance.md`.
//
// ⛔ Les dates sont DÉRIVÉES de l'horloge d'Alger (D213, D227), jamais un littéral de calendrier ; les instants semés viennent de D48 (UTC+1), écrits ici.
// ⛔ Les statuts et les refus attendus viennent de la RÈGLE écrite, jamais d'un appel au code testé. Les verdicts s'écrivent par `expect` de vitest (D305).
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
/** La nuit qui suit D : le lendemain de 00:00 à 02:00 (le premier cas du backlog). */
const nuitApres = (date: string) => ({ startsAt: `${plus(date, 1)}T00:00`, endsAt: `${plus(date, 1)}T02:00` });
/** Le matin de D : de 08:00 à 09:00 (le second cas du backlog). */
const matinee = (date: string) => ({ startsAt: `${date}T08:00`, endsAt: `${date}T09:00` });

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

const changerMode = (pro: string, venueId: string, bookingMode: Mode) => api().patch(`/api/v1/venues/${venueId}`).set(authH(pro)).send({ bookingMode }).expect(200);
const modifierCreneau = (s: Salle, creneau: string, corps: Record<string, unknown>) => api().patch(`/api/v1/venues/${s.venue.id}/slot-templates/${creneau}`).set(authH(s.pro)).send(corps).expect(200);

/** Une salle publiée. `SINGLE_SLOT` : la seule « Soirée » 20:00 → 02:00 ; `deuxCreneaux` : « Matin » 10:00 → 15:00 en plus, créée à plusieurs réservations PUIS passée à une seule (une salle « une réservation par jour » refuse un second créneau actif). */
async function salle(mode: Mode = "SINGLE_SLOT", deuxCreneaux = mode === "MULTI_SLOT"): Promise<Salle> {
  await registerUser(ctx, PRO);
  await verifyLastRegistered(ctx);
  const pro = await loginAs(ctx, PRO.email, PRO.password);
  const wilaya = await ctx.prisma.wilaya.create({ data: { code: 16, nameFr: "Alger", nameAr: "الجزائر" } });
  const city = await ctx.prisma.city.create({ data: { wilayaId: wilaya.id, nameFr: "Hydra", nameAr: "حيدرة", lat: 36.7453, lng: 3.0319 } });
  const cree = await api()
    .post("/api/v1/venues")
    .set(authH(pro))
    .send({ cityId: city.id, nameFr: "Salle El Ferdous", nameAr: "قاعة الفردوس", capacityMax: 450, basePriceCents: 18_000_000, bookingMode: deuxCreneaux ? "MULTI_SLOT" : mode })
    .expect(201);
  const venue = cree.body as VenueProDTO;
  const soir = await creerCreneau(pro, venue.id, "Soirée", 1200, 1560);
  const matin = deuxCreneaux ? await creerCreneau(pro, venue.id, "Matin", 600, 900) : "";
  if (deuxCreneaux && mode === "SINGLE_SLOT") await changerMode(pro, venue.id, "SINGLE_SLOT");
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

/** date → créneau → statut, tel que l'ÉCRAN le lit : le site public, et le calendrier pro (qui doit dire la même chose). */
async function ecran(s: Salle, de: string, a: string): Promise<Record<string, Record<string, string>>> {
  const lire = (res: { body: unknown }) => Object.fromEntries((res.body as VenueAvailabilityResponse).days.map((d) => [d.date, Object.fromEntries(d.slots.map((e) => [e.slotTemplateId, e.status]))]));
  const publics = lire(await api().get(`/api/v1/venues/${s.venue.slug}/availability`).query({ from: de, to: a }).expect(200));
  const pro = lire(await api().get(`/api/v1/pro/venues/${s.venue.id}/availability`).query({ from: de, to: a }).set(authH(s.pro)).expect(200));
  expect(pro).toEqual(publics);
  return publics;
}
const statut = (x: Record<string, Record<string, string>>, date: string, creneau: string): string | undefined => x[date]?.[creneau];

const poser = (s: Salle, corps: { startsAt: string; endsAt: string }) => api().post(`/api/v1/venues/${s.venue.id}/availability-blocks`).set(authH(s.pro)).send(corps);
async function bloquer(s: Salle, corps: { startsAt: string; endsAt: string }): Promise<string> {
  const res = await poser(s, corps);
  expect(res.status, JSON.stringify(res.body)).toBe(201);
  return (res.body as AvailabilityBlockDTO).id;
}
const lever = (s: Salle, id: string) => api().delete(`/api/v1/venues/${s.venue.id}/availability-blocks/${id}`).set(authH(s.pro)).expect(204);

async function demande(s: Salle, date: string, creneau = s.soir): Promise<string> {
  const res = await api()
    .post(`/api/v1/venues/${s.venue.slug}/bookings`)
    .set(authH(s.client))
    .send({ eventDate: date, slotTemplateId: creneau, guests: 200, paymentMethod: "ONLINE", contactFirstName: "Amina", contactLastName: "Bensalem", contactPhone: "+213550000001", expectedTotalCents: PRIX, expectedDepositCents: PRIX * 0.3 });
  expect(res.status, JSON.stringify(res.body)).toBe(201);
  return (res.body as BookingDTO).id;
}

/** Une réservation sur place SANS créneau, écrite en base (aucune route n'en crée) : ses bornes sont libres. */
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
const ligneEnBase = (id: string) => ctx.prisma.booking.findUniqueOrThrow({ where: { id }, select: { status: true, startsAt: true, endsAt: true, slotTemplateId: true } });

async function accepteeRefusee(s: Salle, id: string): Promise<void> {
  const res = await accepter(s, id);
  expect(res.status, JSON.stringify(res.body)).toBe(409);
  expect(res.body.message.code).toBe("BOOKING_BLOCKED_PERIOD");
  expect((await ligneEnBase(id)).status).toBe("PENDING");
}
async function accepteeAdmise(s: Salle, id: string): Promise<void> {
  const res = await accepter(s, id);
  expect(res.status, JSON.stringify(res.body)).toBe(201);
  expect((await ligneEnBase(id)).status).toBe("ACCEPTED");
}
async function poseRefusee(s: Salle, corps: { startsAt: string; endsAt: string }): Promise<void> {
  const avant = await ctx.prisma.availabilityBlock.count();
  const res = await poser(s, corps);
  expect(res.status, JSON.stringify(res.body)).toBe(409);
  expect(res.body.message.code).toBe("AVAILABILITY_BLOCK_CONFLICT");
  expect(await ctx.prisma.availabilityBlock.count()).toBe(avant);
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

describe("D366 — « Accepter » juge la même heure que l'écran (salle « une réservation par jour »)", () => {
  it("⛔ la nuit qui suit (lendemain 00:00 → 02:00) : l'écran montre la soirée « Bloqué », « Accepter » la REFUSE ; levée, la soirée s'accepte — et ses bornes stockées restent la journée", async () => {
    const s = await salle();
    const D = jour(200);
    const id = await demande(s, D);
    const nuit = await bloquer(s, nuitApres(D));
    expect(statut(await ecran(s, D, plus(D, 1)), D, s.soir)).toBe("BLOCKED");
    await accepteeRefusee(s, id);
    await lever(s, nuit);
    expect(statut(await ecran(s, D, D), D, s.soir)).toBe("REQUESTED");
    await accepteeAdmise(s, id);
    const ligne = await ligneEnBase(id);
    expect([ligne.startsAt.toISOString(), ligne.endsAt.toISOString()]).toEqual([aAlger(D, 0).toISOString(), aAlger(plus(D, 1), 0).toISOString()]);
  });

  it("⛔ le matin du jour (08:00 → 09:00) : l'écran montre la soirée libre de blocage, « Accepter » PASSE", async () => {
    const s = await salle();
    const D = jour(200);
    const id = await demande(s, D);
    await bloquer(s, matinee(D));
    expect(statut(await ecran(s, D, D), D, s.soir)).toBe("REQUESTED");
    await accepteeAdmise(s, id);
  });

  it("⛔ deux créneaux (le montage de la consigne) : un blocage à 11:00 montre « Matin » bloqué et laisse accepter la « Soirée » ; la nuit qui suit refuse la soirée", async () => {
    const s = await salle("SINGLE_SLOT", true);
    const D = jour(200);
    const midi = await demande(s, D);
    await bloquer(s, { startsAt: `${D}T11:00`, endsAt: `${D}T12:00` });
    const vu = await ecran(s, D, D);
    expect([statut(vu, D, s.matin), statut(vu, D, s.soir)]).toEqual(["BLOCKED", "REQUESTED"]);
    await accepteeAdmise(s, midi);
    const E = jour(210);
    const nuit = await demande(s, E);
    await bloquer(s, nuitApres(E));
    expect(statut(await ecran(s, E, E), E, s.soir)).toBe("BLOCKED");
    await accepteeRefusee(s, nuit);
  });

  it("une journée entière ET un blocage à des heures sur la même date : l'heure refuse, la journée du LENDEMAIN seule laisse passer ; la journée du jour refuse", async () => {
    const s = await salle();
    const D = jour(200);
    const id = await demande(s, D);
    await bloquer(s, journees(plus(D, 1)));
    const nuit = await bloquer(s, nuitApres(D));
    await accepteeRefusee(s, id);
    await lever(s, nuit);
    const jourD = await bloquer(s, journees(D));
    await accepteeRefusee(s, id);
    await lever(s, jourD);
    await accepteeAdmise(s, id);
  });
});

describe("D366 — la pose d'un blocage suit la même fenêtre", () => {
  it("⛔ la soirée de D acceptée : fermer le lendemain de 00:00 à 02:00 est REFUSÉ, rien n'est créé", async () => {
    const s = await salle();
    const D = jour(200);
    await accepteeAdmise(s, await demande(s, D));
    await poseRefusee(s, nuitApres(D));
  });

  it("⛔ la soirée de D acceptée : fermer le matin de D (08:00 → 09:00) PASSE ; l'écran montre la soirée « Réservé »", async () => {
    const s = await salle();
    const D = jour(200);
    await accepteeAdmise(s, await demande(s, D));
    await bloquer(s, matinee(D));
    expect(statut(await ecran(s, D, D), D, s.soir)).toBe("BOOKED");
  });

  it("la soirée de D acceptée : la journée D refusée, les journées D+1 → D+3 admises ; un blocage qui commence le lendemain à 02:00 pile (la soirée finit là) admis", async () => {
    const s = await salle();
    const D = jour(200);
    await accepteeAdmise(s, await demande(s, D));
    await poseRefusee(s, journees(D));
    await bloquer(s, journees(plus(D, 1), 3));
    await bloquer(s, { startsAt: `${plus(D, 1)}T02:00`, endsAt: `${plus(D, 1)}T03:00` });
  });

  it("⛔ le « Matin » de D+1 accepté ne gêne pas la nuit qui suit D (sa journée stockée la recouvre, ses heures non) ; la soirée de D acceptée en plus la refuse : la pose juge TOUTES les candidates", async () => {
    const s = await salle("SINGLE_SLOT", true);
    const D = jour(200);
    await accepteeAdmise(s, await demande(s, plus(D, 1), s.matin));
    const nuit = await bloquer(s, nuitApres(D));
    await lever(s, nuit);
    await accepteeAdmise(s, await demande(s, D));
    await poseRefusee(s, nuitApres(D));
  });
});

describe("D366 — la salle ou le créneau change après la demande", () => {
  it("⛔ le créneau MODIFIÉ après la demande (20:00 → 02:00 devient 14:00 → 18:00) : l'écran et « Accepter » jugent les heures COURANTES", async () => {
    const s = await salle();
    const D = jour(200);
    const id = await demande(s, D);
    await modifierCreneau(s, s.soir, { startMinutes: 840, endMinutes: 1080 });
    await bloquer(s, { startsAt: `${D}T20:30`, endsAt: `${D}T21:00` });
    expect(statut(await ecran(s, D, D), D, s.soir)).toBe("REQUESTED");
    const apresMidi = await bloquer(s, { startsAt: `${D}T15:00`, endsAt: `${D}T16:00` });
    expect(statut(await ecran(s, D, D), D, s.soir)).toBe("BLOCKED");
    await accepteeRefusee(s, id);
    await lever(s, apresMidi);
    await accepteeAdmise(s, id);
  });

  it("⛔ le créneau DÉSACTIVÉ après la demande : « Accepter » juge ses heures, plus jamais la journée", async () => {
    const s = await salle("SINGLE_SLOT", true);
    const D = jour(200);
    const nuit = await demande(s, D);
    const E = jour(210);
    const autre = await demande(s, E);
    await modifierCreneau(s, s.soir, { isActive: false });
    await bloquer(s, nuitApres(D));
    await accepteeRefusee(s, nuit);
    await bloquer(s, matinee(E));
    await accepteeAdmise(s, autre);
  });

  it("⛔ la salle passée de « plusieurs » à « une » réservation par jour APRÈS la demande, le créneau avancé entre-temps : « Accepter » juge les heures courantes, comme l'écran", async () => {
    const s = await salle("MULTI_SLOT");
    const D = jour(200);
    const id = await demande(s, D); // stockée aux heures du créneau : D 20:00 → D+1 02:00
    // le créneau avancé AVANT le changement de mode : une salle « une réservation par jour » à deux créneaux actifs refuse de les modifier
    await modifierCreneau(s, s.soir, { startMinutes: 1080, endMinutes: 1380 }); // 18:00 → 23:00
    await changerMode(s.pro, s.venue.id, "SINGLE_SLOT");
    const avant = await bloquer(s, { startsAt: `${D}T18:30`, endsAt: `${D}T19:00` });
    expect(statut(await ecran(s, D, D), D, s.soir)).toBe("BLOCKED");
    await accepteeRefusee(s, id);
    await lever(s, avant);
    await bloquer(s, nuitApres(D));
    await accepteeAdmise(s, id);
  });

  it("la salle passée de « une » à « plusieurs » réservations par jour après la demande : rien ne change dans une salle à plusieurs réservations — la demande garde sa JOURNÉE stockée", async () => {
    const s = await salle();
    const D = jour(200);
    const id = await demande(s, D);
    await changerMode(s.pro, s.venue.id, "MULTI_SLOT");
    await bloquer(s, matinee(D));
    await accepteeRefusee(s, id);
  });
});

describe("D366 — ce qui ne change pas", () => {
  it("une réservation SANS créneau garde ses bornes : à l'acceptation comme à la pose", async () => {
    const s = await salle();
    const D = jour(200);
    const journee = await surPlace(s, aAlger(D, 0), aAlger(plus(D, 1), 0), "PENDING");
    await bloquer(s, matinee(D));
    await accepteeRefusee(s, journee);
    const E = jour(210);
    const longue = await surPlace(s, aAlger(E, 19), aAlger(plus(E, 1), 23), "PENDING");
    await bloquer(s, nuitApres(E));
    await accepteeRefusee(s, longue);
    const F = jour(220);
    await surPlace(s, aAlger(F, 0), aAlger(plus(F, 1), 0), "ACCEPTED");
    await poseRefusee(s, matinee(F));
    await bloquer(s, nuitApres(F));
  });

  it("une réservation sur place de PLUSIEURS JOURS (sans créneau) : la pose lit encore les bornes stockées, même loin de son jour d'événement", async () => {
    const s = await salle();
    const D = jour(200);
    await surPlace(s, aAlger(D, 10), aAlger(plus(D, 6), 10), "ACCEPTED");
    await poseRefusee(s, matinee(plus(D, 4)));
  });

  it("à plusieurs réservations par jour : la nuit qui suit refuse la soirée et sa pose ; le matin du jour ne touche pas la soirée", async () => {
    const s = await salle("MULTI_SLOT");
    const D = jour(200);
    const id = await demande(s, D);
    const nuit = await bloquer(s, nuitApres(D));
    await accepteeRefusee(s, id);
    await lever(s, nuit);
    await bloquer(s, matinee(D));
    await accepteeAdmise(s, id);
    await poseRefusee(s, nuitApres(D));
  });

  it("⛔ deux réservations restent exclusives dans une salle « une réservation par jour » : la seconde demande du jour, acceptée, est refusée par la base (BOOKING_SLOT_TAKEN) — même quand un blocage du matin existe", async () => {
    const s = await salle();
    const D = jour(200);
    const premiere = await demande(s, D);
    const seconde = await demande(s, D);
    await accepteeAdmise(s, premiere);
    await bloquer(s, matinee(D));
    const res = await accepter(s, seconde);
    expect(res.status, JSON.stringify(res.body)).toBe(409);
    expect(res.body.message.code).toBe("BOOKING_SLOT_TAKEN");
    expect((await ligneEnBase(seconde)).status).toBe("PENDING");
  });
});
