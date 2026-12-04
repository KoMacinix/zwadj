// Rang 68 (D366) — LA FENÊTRE SUR LAQUELLE UN BLOCAGE JUGE UNE RÉSERVATION : celle que l'écran montre. Dans une salle « une réservation par jour », les heures réelles du créneau demandé, jamais la journée stockée ; sinon (salle à
// plusieurs réservations, ou réservation sans créneau) les bornes stockées. Modes de défaillance : `docs/preuves/D366/modes-de-defaillance.md`.
//
// ⛔ Les instants attendus viennent de D48 (Alger = UTC+1, fixe), écrits ICI : « minuit du jour D à Alger » = `D 00:00 UTC − 60 minutes`. Aucun appel au code testé pour fabriquer une attente (D241).
// ⛔ Les deux fonctions sont lues par une SENTINELLE d'assertion : avant le code elles n'existent pas, et le rouge est une `AssertionError`, jamais un `TypeError` (patron de D362).
// ⛔ Le fuseau du SERVEUR est épinglé à l'ouest de Greenwich : une date `@db.Date` (minuit UTC) lue en local reculerait d'un jour sans qu'un serveur en UTC le voie (D261).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { blockCloses, computeDaySlotStatuses, type Interval, type SlotForStatus } from "./availability-engine";
import * as fenetres from "./booking-window";

const MINUTE = 60_000;
const HEURE = 60 * MINUTE;
const DECALAGE_ALGER = 60 * MINUTE;
const minuit = (date: string): number => Date.parse(`${date}T00:00:00Z`) - DECALAGE_ALGER;
const plus = (date: string, n: number): string => new Date(Date.parse(`${date}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const aAlger = (date: string, heures: number, minutes = 0): number => minuit(date) + (heures * 60 + minutes) * MINUTE;
/** La colonne `@db.Date` : minuit UTC du jour civil. */
const jourStocke = (date: string): Date => new Date(`${date}T00:00:00Z`);

type Creneau = { startMinutes: number; endMinutes: number } | null;
type Reservation = { eventDate: Date; startsAt: Date; endsAt: Date; slotTemplate: Creneau };
type Jugee = (booking: Reservation, bookingMode: string) => Interval;
type Jours = (block: Interval) => { gte: Date; lte: Date };
const m = fenetres as unknown as { judgedWindow?: Jugee; judgedEventDates?: Jours };
function laFenetre(): Jugee {
  expect(typeof m.judgedWindow, "`booking-window` n'exporte pas encore `judgedWindow`").toBe("function");
  return m.judgedWindow as Jugee;
}
function lesJours(): Jours {
  expect(typeof m.judgedEventDates, "`booking-window` n'exporte pas encore `judgedEventDates`").toBe("function");
  return m.judgedEventDates as Jours;
}

/** Une demande d'une salle « une réservation par jour » : la JOURNÉE stockée, le créneau gardé. */
const journeeStockee = (date: string, creneau: Creneau): Reservation => ({ eventDate: jourStocke(date), startsAt: new Date(minuit(date)), endsAt: new Date(minuit(plus(date, 1))), slotTemplate: creneau });
const SOIR = { startMinutes: 1200, endMinutes: 1560 }; // 20:00 → 02:00
const ZERO = { startMinutes: 0, endMinutes: 120 };
const LONG = { startMinutes: 1080, endMinutes: 2880 }; // 18:00 → 24:00 le lendemain (le plafond du CHECK)
const D = "2027-08-14";

let fuseau: string | undefined;
beforeAll(() => {
  fuseau = process.env.TZ;
  process.env.TZ = "America/Los_Angeles";
});
afterAll(() => {
  if (fuseau === undefined) delete process.env.TZ;
  else process.env.TZ = fuseau;
});

describe("D366 — la fenêtre jugée d'une réservation", () => {
  it("le fuseau du serveur est bien épinglé à l'ouest : minuit UTC du 14 s'y lit le 13 (la calibration de la garde)", () => {
    expect(jourStocke(D).getDate()).toBe(13);
  });

  it("⛔ « une réservation par jour » et un créneau : ses HEURES au jour de l'événement, jamais la journée stockée (la soirée finit à 02:00 le lendemain)", () => {
    expect(laFenetre()(journeeStockee(D, SOIR), "SINGLE_SLOT")).toEqual({ startMs: aAlger(D, 20), endMs: aAlger(plus(D, 1), 2) });
    expect(laFenetre()(journeeStockee(D, ZERO), "SINGLE_SLOT")).toEqual({ startMs: aAlger(D, 0), endMs: aAlger(D, 2) });
    expect(laFenetre()(journeeStockee(D, LONG), "SINGLE_SLOT")).toEqual({ startMs: aAlger(D, 18), endMs: aAlger(plus(D, 2), 0) });
  });

  it("⛔ bord de mois et d'année : le jour est celui de l'événement, lu en UTC", () => {
    expect(laFenetre()(journeeStockee("2027-12-31", SOIR), "SINGLE_SLOT")).toEqual({ startMs: aAlger("2027-12-31", 20), endMs: aAlger("2028-01-01", 2) });
    expect(laFenetre()(journeeStockee("2028-02-29", SOIR), "SINGLE_SLOT")).toEqual({ startMs: aAlger("2028-02-29", 20), endMs: aAlger("2028-03-01", 2) });
  });

  it("⛔ une salle passée de « plusieurs » à « une » réservation par jour : la demande porte les ANCIENNES heures en base, l'écran montre les heures COURANTES du créneau — la fenêtre suit l'écran", () => {
    const ancienne: Reservation = { eventDate: jourStocke(D), startsAt: new Date(aAlger(D, 20)), endsAt: new Date(aAlger(plus(D, 1), 2)), slotTemplate: { startMinutes: 1080, endMinutes: 1380 } };
    expect(laFenetre()(ancienne, "SINGLE_SLOT")).toEqual({ startMs: aAlger(D, 18), endMs: aAlger(D, 23) });
  });

  it("à plusieurs réservations par jour : les bornes STOCKÉES, même si le créneau a changé ou si la demande porte la journée", () => {
    const deplacee: Reservation = { eventDate: jourStocke(D), startsAt: new Date(aAlger(D, 20)), endsAt: new Date(aAlger(plus(D, 1), 2)), slotTemplate: { startMinutes: 600, endMinutes: 900 } };
    expect(laFenetre()(deplacee, "MULTI_SLOT")).toEqual({ startMs: aAlger(D, 20), endMs: aAlger(plus(D, 1), 2) });
    expect(laFenetre()(journeeStockee(D, SOIR), "MULTI_SLOT")).toEqual({ startMs: minuit(D), endMs: minuit(plus(D, 1)) });
  });

  it("une réservation SANS créneau garde ses bornes, dans les deux modes", () => {
    const surPlace: Reservation = { eventDate: jourStocke(D), startsAt: new Date(aAlger(D, 19)), endsAt: new Date(aAlger(plus(D, 1), 23)), slotTemplate: null };
    for (const mode of ["SINGLE_SLOT", "MULTI_SLOT"]) expect(laFenetre()(surPlace, mode), mode).toEqual({ startMs: aAlger(D, 19), endMs: aAlger(plus(D, 1), 23) });
    expect(laFenetre()(journeeStockee(D, null), "SINGLE_SLOT")).toEqual({ startMs: minuit(D), endMs: minuit(plus(D, 1)) });
  });

  it("⛔ « Accepter » refuse EXACTEMENT ce que l'écran montre « Bloqué » : pour chaque créneau et chaque blocage d'une grille, le moteur et la fenêtre jugée répondent pareil", () => {
    const juge = laFenetre();
    const creneaux: SlotForStatus[] = [{ id: "matin", startMinutes: 600, endMinutes: 900 }, { id: "soir", ...SOIR }, { id: "zero", ...ZERO }, { id: "long", ...LONG }];
    const blocs: Interval[] = [];
    for (let debut = -30; debut <= 60; debut += 1) {
      for (const duree of [1, 2, 24, 30]) blocs.push({ startMs: minuit(D) + debut * HEURE, endMs: minuit(D) + (debut + duree) * HEURE });
    }
    for (const n of [-2, -1, 0, 1, 2]) blocs.push({ startMs: minuit(plus(D, n)), endMs: minuit(plus(D, n + 1)) }, { startMs: minuit(plus(D, n)), endMs: minuit(plus(D, n + 3)) });
    let compares = 0;
    let bloques = 0;
    for (const creneau of creneaux) {
      for (const bloc of blocs) {
        const [ecran] = computeDaySlotStatuses({ dayStartMs: minuit(D), slots: [creneau], bookings: [], blocks: [bloc], singleSlot: true });
        const refuse = blockCloses(bloc, juge(journeeStockee(D, creneau), "SINGLE_SLOT"));
        expect(refuse, `${creneau.id} ${new Date(bloc.startMs).toISOString()} → ${new Date(bloc.endMs).toISOString()}`).toBe(ecran?.status === "BLOCKED");
        compares += 1;
        if (refuse) bloques += 1;
      }
    }
    // la grille a bien parcouru les deux réponses (D290)
    expect(compares).toBe(creneaux.length * blocs.length);
    expect(bloques).toBeGreaterThan(0);
    expect(bloques).toBeLessThan(compares);
  });
});

describe("D366 — le pré-filtre de la pose : les jours d'événement qui peuvent atteindre un blocage", () => {
  it("⛔ la nuit qui suit D (00:00 → 02:00 le lendemain) atteint le jour D ; un créneau long de la veille de la veille aussi", () => {
    const nuit = lesJours()({ startMs: aAlger(plus(D, 1), 0), endMs: aAlger(plus(D, 1), 2) });
    expect(nuit.gte.getTime()).toBeLessThanOrEqual(jourStocke(D).getTime());
    expect(nuit.lte.getTime()).toBeGreaterThanOrEqual(jourStocke(D).getTime());
    const tardive = lesJours()({ startMs: aAlger(plus(D, 1), 23, 59), endMs: aAlger(plus(D, 2), 1) });
    expect(tardive.gte.getTime()).toBeLessThanOrEqual(jourStocke(D).getTime());
  });

  it("⛔ pour toute fenêtre jugée qui recouvre un blocage, le jour de l'événement est dans l'intervalle rendu ; et l'intervalle reste étroit", () => {
    const jours = lesJours();
    const juge = laFenetre();
    let recouvrements = 0;
    for (const creneau of [SOIR, ZERO, LONG, { startMinutes: 1439, endMinutes: 2880 }, { startMinutes: 0, endMinutes: 1 }]) {
      const fenetre = juge(journeeStockee(D, creneau), "SINGLE_SLOT");
      for (let debut = -72; debut <= 72; debut += 1) {
        for (const duree of [1 / 60, 1, 24]) {
          const bloc = { startMs: minuit(D) + debut * HEURE, endMs: minuit(D) + (debut + duree) * HEURE };
          if (!(bloc.startMs < fenetre.endMs && fenetre.startMs < bloc.endMs)) continue;
          recouvrements += 1;
          const r = jours(bloc);
          expect(r.gte.getTime(), `${creneau.startMinutes} ${debut} ${duree}`).toBeLessThanOrEqual(jourStocke(D).getTime());
          expect(r.lte.getTime(), `${creneau.startMinutes} ${debut} ${duree}`).toBeGreaterThanOrEqual(jourStocke(D).getTime());
          expect(r.lte.getTime() - r.gte.getTime()).toBeLessThanOrEqual(4 * 86_400_000);
        }
      }
    }
    expect(recouvrements).toBeGreaterThan(50);
  });
});

describe("D366 — garde de SOURCE : une seule fenêtre jugée, appelée par l'acceptation et la pose", () => {
  const lire = (fichier: string): string => readFileSync(join(process.cwd(), "src", "venues", fichier), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");

  it("⛔ l'acceptation et la pose APPELLENT `judgedWindow` ; ni l'une ni l'autre ne relit le mode de la salle à sa façon", () => {
    const acceptation = lire("booking-locks.prisma.ts");
    const pose = lire("availability-blocks.service.ts");
    expect(acceptation).toContain("judgedWindow(");
    expect(pose).toContain("judgedWindow(");
    expect(pose).toContain("judgedEventDates(");
    for (const [nom, source] of [["l'acceptation", acceptation], ["la pose", pose]] as const) {
      expect(source, `${nom} compare le mode de la salle de son côté`).not.toMatch(/SINGLE_SLOT|computeBookingWindow/);
    }
  });
});
