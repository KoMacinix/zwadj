// Rang 86 (D384, NB-6) — la décision « la date d'un devis est-elle déjà passée ? », module PUR, horloge passée en paramètre.
//
// Les cas RÉELS d'abord (D55) : aujourd'hui à Alger passe, demain passe, hier est refusé ; de part et d'autre de minuit à Alger (23 h 00 UTC) et de minuit UTC ; le fuseau du processus est épinglé à l'OUEST de Greenwich (un calcul par `getDate()` y reculerait d'un jour).
// ⚠ « Aujourd'hui » vient de `civilTodayAt` (l'autorité existante, D48) appliquée à un INSTANT littéral : aucune date attendue n'est écrite de mémoire, chaque cas dit son instant et sa date d'Alger.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { civilTodayAt, formatCivilDate, parseCivilDate, type CivilDate } from "./availability-time";
import { decideQuoteEventDate } from "./quote-event-date";

const civil = (valeur: string): CivilDate => parseCivilDate(valeur) as CivilDate;
const verdict = (instant: string, date: string) => decideQuoteEventDate({ date: civil(date), today: civilTodayAt(Date.parse(instant)) }).outcome;

let tzAvant: string | undefined;
beforeAll(() => {
  tzAvant = process.env.TZ;
  process.env.TZ = "America/Los_Angeles";
});
afterAll(() => {
  if (tzAvant === undefined) delete process.env.TZ;
  else process.env.TZ = tzAvant;
});

describe("les trois cas réels : hier, aujourd'hui, demain (à Alger)", () => {
  const INSTANT = "2026-12-11T12:00:00.000Z"; // 13 h 00 à Alger, le 11/12/2026

  it("l'instant donne bien le 11/12/2026 à Alger (la prémisse des cas qui suivent)", () => {
    expect(formatCivilDate(civilTodayAt(Date.parse(INSTANT)))).toBe("2026-12-11");
  });
  it("hier est refusé", () => expect(verdict(INSTANT, "2026-12-10")).toBe("EVENT_DATE_PAST"));
  it("⛔ AUJOURD'HUI PASSE (la borne est stricte : `<`, jamais `<=`)", () => expect(verdict(INSTANT, "2026-12-11")).toBe("ADMITTED"));
  it("demain passe", () => expect(verdict(INSTANT, "2026-12-12")).toBe("ADMITTED"));
  it("aucun horizon haut : un devis pour 2030 passe", () => expect(verdict(INSTANT, "2030-06-15")).toBe("ADMITTED"));
});

describe("⛔ minuit à Alger (23 h 00 UTC) et minuit UTC — le fuseau est celui d'Alger, jamais UTC ni celui du processus", () => {
  it("23 h 59 min 59 s à Alger (22 h 59 min 59 s UTC) : le 10/12 est encore aujourd'hui, il passe ; le 09/12 est refusé", () => {
    expect(verdict("2026-12-10T22:59:59.000Z", "2026-12-10")).toBe("ADMITTED");
    expect(verdict("2026-12-10T22:59:59.000Z", "2026-12-09")).toBe("EVENT_DATE_PAST");
  });
  it("minuit à Alger (23 h 00 min 00 s UTC) : le 10/12 est passé, le 11/12 est aujourd'hui", () => {
    expect(verdict("2026-12-10T23:00:00.000Z", "2026-12-10")).toBe("EVENT_DATE_PAST");
    expect(verdict("2026-12-10T23:00:00.000Z", "2026-12-11")).toBe("ADMITTED");
  });
  it("⛔ 23 h 30 UTC = 0 h 30 à Alger le lendemain : la date du jour UTC (10/12) est DÉJÀ passée à Alger — un calcul en UTC la laisserait passer", () => {
    expect(verdict("2026-12-10T23:30:00.000Z", "2026-12-10")).toBe("EVENT_DATE_PAST");
    expect(verdict("2026-12-10T23:30:00.000Z", "2026-12-11")).toBe("ADMITTED");
  });
  it("minuit UTC (1 h 00 à Alger) : le 10/12 est refusé, le 11/12 passe", () => {
    expect(verdict("2026-12-11T00:00:00.000Z", "2026-12-10")).toBe("EVENT_DATE_PAST");
    expect(verdict("2026-12-11T00:00:00.000Z", "2026-12-11")).toBe("ADMITTED");
  });
  it("le passage de l'année : à 23 h 00 UTC le 31/12 il est le 01/01 à Alger — le 31/12 est refusé, le 01/01 passe", () => {
    expect(verdict("2026-12-31T23:00:00.000Z", "2026-12-31")).toBe("EVENT_DATE_PAST");
    expect(verdict("2026-12-31T23:00:00.000Z", "2027-01-01")).toBe("ADMITTED");
  });
});
