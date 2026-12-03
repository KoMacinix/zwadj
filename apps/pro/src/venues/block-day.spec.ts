// Rang 65 (D363) — LES HELPERS PURS D'UNE DATE : quels blocages la TOUCHENT, lequel la COUVRE en entier, lequel la DÉPASSE. Le Calendrier liste, pour le jour choisi, ce que le serveur a déjà rendu ; ce fichier fige le FILTRE
// d'affichage (jamais une règle de disponibilité : le statut « Bloqué » d'un jour vient du serveur, D78).
//
// ⛔ Les dates sont celles du calendrier du test (août 2026) ; les valeurs attendues viennent de la SÉMANTIQUE écrite (intervalles semi-ouverts, une soirée de 20:00 à 02:00 franchit minuit), jamais d'un appel au code testé.
// ⚠ Une soirée qui finit à 02:00 (1560 minutes) fait que le blocage de la journée SUIVANTE recouvre la fin de cette soirée : le blocage de D+1 TOUCHE la date D. Sans créneau qui franchit minuit, il ne la touche pas.
import { describe, expect, it } from "vitest";
import { blocksTouchingDay, coversWholeDay, dayEnvelopeEnd, exceedsDay } from "./block-time";

const bloc = (startsAt: string, endsAt: string, id = "x") => ({ id, startsAt, endsAt });
const SOIREE_FIN = 1560; // 20:00 → 02:00 : 26 h
const JOURNEE_FIN = 1080; // un créneau qui finit à 18:00

describe("dayEnvelopeEnd — jusqu'où va une date (le dernier créneau qui finit, minuit franchi compris)", () => {
  it("sans créneau, ou avec des créneaux qui finissent avant minuit : la fin de la journée civile", () => {
    expect(dayEnvelopeEnd("2026-08-15", 0)).toBe("2026-08-16T00:00");
    expect(dayEnvelopeEnd("2026-08-15", JOURNEE_FIN)).toBe("2026-08-16T00:00");
    expect(dayEnvelopeEnd("2026-08-15", 1440)).toBe("2026-08-16T00:00");
  });
  it("une soirée qui finit à 02:00 : le lendemain à 02:00", () => {
    expect(dayEnvelopeEnd("2026-08-15", SOIREE_FIN)).toBe("2026-08-16T02:00");
  });
  it("le plafond d'un créneau (48 h) : le surlendemain à minuit — et le passage de fin de mois", () => {
    expect(dayEnvelopeEnd("2026-08-15", 2880)).toBe("2026-08-17T00:00");
    expect(dayEnvelopeEnd("2026-08-31", SOIREE_FIN)).toBe("2026-09-01T02:00");
  });
});

describe("blocksTouchingDay — ce qui recouvre l'enveloppe de la date (bornes semi-ouvertes)", () => {
  const D = "2026-08-15";
  it("une journée entière de la date, une plage horaire de la date, une période qui l'enjambe : touchent", () => {
    const entiere = bloc("2026-08-15T00:00", "2026-08-16T00:00", "entiere");
    const plage = bloc("2026-08-15T08:00", "2026-08-15T12:00", "plage");
    const longue = bloc("2026-08-10T00:00", "2026-08-21T00:00", "longue");
    const loin = bloc("2026-07-01T00:00", "2027-01-01T00:00", "six-mois");
    expect(blocksTouchingDay([entiere, plage, longue, loin], D, JOURNEE_FIN).map((b) => b.id)).toEqual(["entiere", "plage", "longue", "six-mois"]);
  });
  it("une période qui finit à minuit pile LA VEILLE, ou qui commence à minuit pile le LENDEMAIN (sans soirée de nuit) : ne touche pas", () => {
    const veille = bloc("2026-08-14T00:00", "2026-08-15T00:00", "veille");
    const lendemain = bloc("2026-08-16T00:00", "2026-08-17T00:00", "lendemain");
    const apres = bloc("2026-08-16T00:00", "2026-08-16T05:00", "apres"); // à des heures, à partir de la fin de la date
    expect(blocksTouchingDay([veille, lendemain, apres], D, JOURNEE_FIN)).toEqual([]);
    expect(blocksTouchingDay([veille, lendemain, apres], D, 0)).toEqual([]);
  });
  // ⛔ Rang 67 (D365) — la réponse de Ko : la soirée de D appartient à D. La JOURNÉE entière suivante ne la ferme plus, donc le panneau du jour ne la liste plus ; un blocage À DES HEURES de la nuit la ferme toujours.
  it("⛔ une soirée qui FINIT À 02:00 : la JOURNÉE suivante ne touche PLUS la date ; un blocage À DES HEURES de la nuit, si ; la veille, non", () => {
    const veille = bloc("2026-08-14T00:00", "2026-08-15T00:00", "veille");
    const lendemain = bloc("2026-08-16T00:00", "2026-08-17T00:00", "lendemain");
    const nuit = bloc("2026-08-16T00:00", "2026-08-16T02:00", "nuit");
    expect(blocksTouchingDay([veille, lendemain, nuit], D, SOIREE_FIN).map((b) => b.id)).toEqual(["nuit"]);
  });
  it("⛔ une période de PLUSIEURS journées qui commence le lendemain, même avec un créneau de 48 h : ne touche pas ; une qui contient la date : touche", () => {
    const suivantes = bloc("2026-08-16T00:00", "2026-08-19T00:00", "suivantes");
    const contient = bloc("2026-08-13T00:00", "2026-08-16T00:00", "contient");
    expect(blocksTouchingDay([suivantes, contient], D, SOIREE_FIN).map((b) => b.id)).toEqual(["contient"]);
    expect(blocksTouchingDay([suivantes, contient], D, 2880).map((b) => b.id)).toEqual(["contient"]);
  });
  it("un blocage qui commence à 00:00 le lendemain mais ne finit pas à minuit (00:00 → 23:59) est À DES HEURES : il touche la date de la soirée", () => {
    const presque = bloc("2026-08-16T00:00", "2026-08-16T23:59", "presque");
    expect(blocksTouchingDay([presque], D, SOIREE_FIN).map((b) => b.id)).toEqual(["presque"]);
  });
  it("le lendemain après la fin de la soirée (02:00 pile) : ne touche plus", () => {
    const apres = bloc("2026-08-16T02:00", "2026-08-16T18:00", "apres");
    const pendant = bloc("2026-08-16T01:59", "2026-08-16T05:00", "pendant");
    expect(blocksTouchingDay([apres, pendant], D, SOIREE_FIN).map((b) => b.id)).toEqual(["pendant"]);
  });
  it("garde l'ORDRE reçu et ne modifie pas la liste donnée", () => {
    const a = bloc("2026-08-15T09:00", "2026-08-15T10:00", "a");
    const b = bloc("2026-08-15T07:00", "2026-08-15T08:00", "b");
    const donnee = [a, b];
    expect(blocksTouchingDay(donnee, D, JOURNEE_FIN).map((x) => x.id)).toEqual(["a", "b"]);
    expect(donnee).toEqual([a, b]);
  });
});

describe("coversWholeDay — la journée civile ENTIÈRE, bornes comprises", () => {
  const D = "2026-08-15";
  it.each([
    ["exactement la journée", "2026-08-15T00:00", "2026-08-16T00:00", true],
    ["une période plus large des deux côtés", "2026-08-14T00:00", "2026-08-17T00:00", true],
    ["commence en retard (08:00)", "2026-08-15T08:00", "2026-08-16T00:00", false],
    ["finit tôt (18:00)", "2026-08-15T00:00", "2026-08-15T18:00", false],
    ["la journée d'avant", "2026-08-14T00:00", "2026-08-15T00:00", false],
    ["la nuit d'avant à la nuit d'après, sans couvrir minuit à minuit", "2026-08-15T01:00", "2026-08-16T01:00", false]
  ])("%s", (_nom, de, a, attendu) => {
    expect(coversWholeDay(bloc(de, a), D)).toBe(attendu);
  });
});

describe("exceedsDay — la période dépasse-t-elle la journée choisie ?", () => {
  const D = "2026-08-15";
  it.each([
    ["exactement la journée", "2026-08-15T00:00", "2026-08-16T00:00", false],
    ["une plage horaire de la journée", "2026-08-15T08:00", "2026-08-15T18:00", false],
    ["une soirée qui finit le lendemain à 02:00", "2026-08-15T20:00", "2026-08-16T02:00", true],
    ["du 3 au 24", "2026-08-03T00:00", "2026-08-25T00:00", true],
    ["commence la veille", "2026-08-14T22:00", "2026-08-15T06:00", true]
  ])("%s", (_nom, de, a, attendu) => {
    expect(exceedsDay(bloc(de, a), D)).toBe(attendu);
  });
});
