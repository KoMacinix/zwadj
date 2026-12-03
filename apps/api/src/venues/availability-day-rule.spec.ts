// Rang 67 (D365) — LA RÈGLE DU JOUR, DANS LE MOTEUR PUR : un blocage de JOURNÉES ENTIÈRES (reconnu par sa forme : 00:00 → 00:00 d'un jour suivant, HEURE D'ALGER) ferme les créneaux qui COMMENCENT ces jours-là ; un blocage « à des
// heures » garde le recouvrement. Modes de défaillance : `docs/preuves/D365/modes-de-defaillance.md` (MD-1 à MD-5, MD-12 à MD-17, MD-24).
//
// ⛔ Les instants attendus viennent de D48 (Alger = UTC+1, fixe), écrits ICI : « minuit du jour D à Alger » = `D 00:00 UTC − 60 minutes`. Aucun appel au code testé pour fabriquer une attente (D241).
// ⛔ Le helper est lu par une SENTINELLE d'assertion : avant le code il n'existe pas, et le rouge est une `AssertionError`, jamais un `TypeError` (patron de D362).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import * as moteur from "./availability-engine";
import { computeDaySlotStatuses, type Interval, type SlotForStatus } from "./availability-engine";

const MINUTE = 60_000;
const DECALAGE_ALGER = 60 * MINUTE;
/** Minuit du jour civil à ALGER, en instant. */
const minuit = (date: string): number => Date.parse(`${date}T00:00:00Z`) - DECALAGE_ALGER;
const plus = (date: string, n: number): string => new Date(Date.parse(`${date}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const aAlger = (date: string, heures: number, minutes = 0): number => minuit(date) + (heures * 60 + minutes) * MINUTE;

/** Un blocage de `n` JOURNÉES ENTIÈRES à partir de `date` : ce qu'envoient « Bloquer cette date » et « Journées entières ». */
const journees = (date: string, n = 1): Interval => ({ startMs: minuit(date), endMs: minuit(plus(date, n)) });
const heures = (debut: number, fin: number): Interval => ({ startMs: debut, endMs: fin });

const MATIN: SlotForStatus = { id: "matin", startMinutes: 600, endMinutes: 900 };
const SOIR: SlotForStatus = { id: "soir", startMinutes: 1200, endMinutes: 1560 }; // 20:00 → 02:00 le lendemain
const ZERO: SlotForStatus = { id: "zero", startMinutes: 0, endMinutes: 120 }; // 00:00 → 02:00
const DEMI: SlotForStatus = { id: "demi", startMinutes: 30, endMinutes: 150 }; // 00:30 → 02:30

function statuts(date: string, blocks: Interval[], singleSlot = false, slots: SlotForStatus[] = [MATIN, SOIR]): Record<string, string> {
  return Object.fromEntries(computeDaySlotStatuses({ dayStartMs: minuit(date), slots, bookings: [], blocks, singleSlot }).map((e) => [e.slot.id, e.status]));
}

type Ferme = (block: Interval, window: Interval) => boolean;
const blockCloses = (moteur as unknown as { blockCloses?: Ferme }).blockCloses;
function leHelper(): Ferme {
  expect(typeof blockCloses, "le moteur n'exporte pas encore le helper `blockCloses`").toBe("function");
  return blockCloses as Ferme;
}

const D = "2027-08-14";

describe("D365 — la journée entière ferme ce qui COMMENCE ce jour-là (moteur)", () => {
  it("⛔ la journée de D+1 ne ferme PAS la soirée de D (20:00 → 02:00) ; elle ferme tout D+1", () => {
    expect(statuts(D, [journees(plus(D, 1))])).toEqual({ matin: "AVAILABLE", soir: "AVAILABLE" });
    expect(statuts(plus(D, 1), [journees(plus(D, 1))])).toEqual({ matin: "BLOCKED", soir: "BLOCKED" });
    expect(statuts(plus(D, 2), [journees(plus(D, 1))])).toEqual({ matin: "AVAILABLE", soir: "AVAILABLE" });
  });

  it("la journée de D ferme TOUS les créneaux qui commencent D, dont la soirée qui finit le lendemain", () => {
    expect(statuts(D, [journees(D)])).toEqual({ matin: "BLOCKED", soir: "BLOCKED" });
  });

  it("⛔ plusieurs journées (13 → 16) : 13, 14 et 15 fermés ; la soirée du 12 et le 16 libres", () => {
    const bloc = journees("2027-08-13", 3);
    expect(statuts("2027-08-12", [bloc])).toEqual({ matin: "AVAILABLE", soir: "AVAILABLE" });
    for (const jour of ["2027-08-13", "2027-08-14", "2027-08-15"]) expect(statuts(jour, [bloc]), jour).toEqual({ matin: "BLOCKED", soir: "BLOCKED" });
    expect(statuts("2027-08-16", [bloc])).toEqual({ matin: "AVAILABLE", soir: "AVAILABLE" });
  });

  it("un créneau qui commence à 00:00 ou à 00:30 : fermé par SA journée, jamais par celle de la veille", () => {
    expect(statuts(D, [journees(D)], false, [ZERO, DEMI])).toEqual({ zero: "BLOCKED", demi: "BLOCKED" });
    expect(statuts(D, [journees(plus(D, -1))], false, [ZERO, DEMI])).toEqual({ zero: "AVAILABLE", demi: "AVAILABLE" });
  });

  it("un blocage À DES HEURES garde le recouvrement : le lendemain 00:00 → 02:00 ferme la soirée de la veille, pas le matin du lendemain", () => {
    const nuit = heures(aAlger(plus(D, 1), 0), aAlger(plus(D, 1), 2));
    expect(statuts(D, [nuit]).soir).toBe("BLOCKED");
    expect(statuts(plus(D, 1), [nuit]).matin).toBe("AVAILABLE");
  });

  it("la forme exige DEUX minuits d'ALGER : minuit UTC, 00:00 → 23:59, un seul bout à minuit restent des blocages à des heures (la soirée de la veille est recouverte)", () => {
    const lendemain = plus(D, 1);
    const utc = heures(Date.parse(`${lendemain}T00:00:00Z`), Date.parse(`${plus(D, 2)}T00:00:00Z`)); // 01:00 → 01:00 à Alger
    const finTot = heures(minuit(lendemain), aAlger(lendemain, 23, 59));
    const finTard = heures(minuit(lendemain), aAlger(plus(D, 2), 0, 30));
    const debutTot = heures(aAlger(D, 23), minuit(plus(D, 2)));
    expect(statuts(D, [utc]).soir, "minuit UTC").toBe("BLOCKED");
    expect(statuts(D, [finTot]).soir, "00:00 → 23:59").toBe("BLOCKED");
    expect(statuts(D, [finTard]).soir, "00:00 → 00:30 le surlendemain").toBe("BLOCKED");
    expect(statuts(D, [debutTot]).soir, "23:00 → 00:00").toBe("BLOCKED");
  });

  it("⛔ (iv) un blocage à des heures ET la journée du lendemain : la soirée de D n'est fermée que par l'heure ; la journée seule la laisse libre", () => {
    const nuit = heures(aAlger(plus(D, 1), 0), aAlger(plus(D, 1), 2));
    expect(statuts(D, [journees(plus(D, 1)), nuit]).soir).toBe("BLOCKED");
    expect(statuts(plus(D, 1), [journees(plus(D, 1)), nuit])).toEqual({ matin: "BLOCKED", soir: "BLOCKED" });
    expect(statuts(D, [journees(plus(D, 1))]).soir).toBe("AVAILABLE");
  });

  it("⛔ (iii) « une réservation par jour » : la journée D+1 laisse la soirée de D libre ; la journée D ferme D", () => {
    expect(statuts(D, [journees(plus(D, 1))], true)).toEqual({ matin: "AVAILABLE", soir: "AVAILABLE" });
    expect(statuts(D, [journees(D)], true)).toEqual({ matin: "BLOCKED", soir: "BLOCKED" });
  });

  it("⛔ (v) bords d'année, de mois et 29 février : la journée du lendemain ne ferme pas la soirée de la veille ; la journée de la veille la ferme", () => {
    for (const [veille, lendemain] of [
      ["2027-12-31", "2028-01-01"],
      ["2027-11-30", "2027-12-01"],
      ["2028-02-28", "2028-02-29"],
      ["2028-02-29", "2028-03-01"]
    ] as const) {
      expect(statuts(veille, [journees(lendemain)]).soir, `${lendemain} ne ferme pas ${veille}`).toBe("AVAILABLE");
      expect(statuts(veille, [journees(veille)]).soir, `${veille} se ferme`).toBe("BLOCKED");
    }
  });
});

describe("D365 — la forme se lit à Alger, jamais dans le fuseau du SERVEUR", () => {
  const avant = process.env.TZ;
  afterAll(() => {
    if (avant === undefined) delete process.env.TZ;
    else process.env.TZ = avant;
  });

  it.each(["Pacific/Kiritimati", "America/Anchorage", "UTC"])("⛔ serveur réglé sur %s : la journée D+1 laisse la soirée de D libre ; un blocage de minuit UTC la ferme", (fuseau) => {
    process.env.TZ = fuseau;
    expect(statuts(D, [journees(plus(D, 1))]).soir).toBe("AVAILABLE");
    expect(statuts(D, [heures(Date.parse(`${plus(D, 1)}T00:00:00Z`), Date.parse(`${plus(D, 2)}T00:00:00Z`))]).soir).toBe("BLOCKED");
  });
});

describe("D365 — LE helper, unique : une plage (créneau ou réservation) est jugée par son DÉBUT sous une journée entière", () => {
  it("⛔ (i) une réservation sur place sans créneau, de D 19:00 à D+1 23:00 : elle appartient à D", () => {
    const ferme = leHelper();
    const surPlace = heures(aAlger(D, 19), aAlger(plus(D, 1), 23));
    expect(ferme(journees(plus(D, 1)), surPlace)).toBe(false);
    expect(ferme(journees(D), surPlace)).toBe(true);
    // un blocage à des heures qui la recouvre la ferme, quel que soit son jour de début
    expect(ferme(heures(aAlger(plus(D, 1), 0), aAlger(plus(D, 1), 2)), surPlace)).toBe(true);
  });

  it("⛔ les deux bornes du début : une plage qui commence à D+1 00:00 pile appartient à D+1, pas à D ; elle commence avant la journée : pas fermée", () => {
    const ferme = leHelper();
    const pile = heures(minuit(plus(D, 1)), aAlger(plus(D, 1), 2));
    expect(ferme(journees(D), pile)).toBe(false);
    expect(ferme(journees(plus(D, 1)), pile)).toBe(true);
    const debordante = heures(aAlger(D, 23, 59), aAlger(plus(D, 1), 4));
    expect(ferme(journees(plus(D, 1)), debordante)).toBe(false);
  });
});

describe("D365 — garde de SOURCE : une seule copie de la règle, appelée par les trois endroits", () => {
  const lire = (fichier: string): string => readFileSync(join(process.cwd(), "src", "venues", fichier), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");

  it("⛔ le moteur, la pose et l'acceptation APPELLENT `blockCloses` ; la forme « journée » n'est reconnue nulle part ailleurs", () => {
    const moteurSource = lire("availability-engine.ts");
    const pose = lire("availability-blocks.service.ts");
    const acceptation = lire("booking-locks.prisma.ts");
    expect(moteurSource.match(/blockCloses\(/g)?.length ?? 0, "moteur : la définition et son appel").toBeGreaterThanOrEqual(2);
    expect(pose).toContain("blockCloses(");
    expect(acceptation).toContain("blockCloses(");
    for (const [nom, source] of [
      ["la pose", pose],
      ["l'acceptation", acceptation],
      ["le calendrier", lire("availability.service.ts")],
      ["la liste publique", lire("venues-public.service.ts")]
    ] as const) {
      expect(source, `${nom} reconnaît la forme de son côté`).not.toMatch(/isCivilMidnight|isWholeDayBlock/);
    }
  });
});
