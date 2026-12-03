// Rang 66 (D364) — CE QU'UNE CASE DU CALENDRIER MONTRE : une marque par créneau, dans l'ordre des créneaux, à l'état de CE créneau ; la case entière n'est colorée que si TOUS les créneaux ont le même état, sinon elle reste
// claire et ce sont les marques qui parlent ; le texte pour lecteur d'écran nomme chaque créneau et son état (la couleur ne parle jamais seule, R-3). Vaut pour les DEUX usages du composant : l'écran « Calendrier » et le choix de date
// de « Nouvelle réservation ». Le détail du jour (la liste des créneaux sous la grille) ne change pas.
//
// ⛔ Les verdicts s'écrivent en assertion native (D352) ; les libellés viennent des CATALOGUES. Les deux textes NEUFS sont lus par un cast : avant le code ils sont absents, et la sentinelle fait rougir par assertion (patron de D362).
// ⚠ Le faux serveur rend les états tels quels, SANS les calculer : l'écran ne doit rien en déduire (D78, R-2). Une journée dont les états sont rendus « dans le désordre » doit s'afficher dans ce désordre : les marques suivent la
// réponse, comme le détail du jour.
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import i18next from "i18next";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { VenueProClient } from "@zwadj/api-client";
import { messages } from "@zwadj/i18n";
import type { AvailabilityBlockDTO, VenueAvailabilityResponse } from "@zwadj/types";
import { AppProviders } from "../App";
import { initI18n } from "../i18n";
import { laisserPasser, makeAuthDouble, makeVenueClientDouble } from "../test-support/client-doubles";
import { elementAttendu, elementPresent } from "../test-support/native-presence";
import { MAINTENANT, SALLE_ID, monterApplication } from "../test-support/staff-capability-harness";
import { VenueCalendar } from "./venue-calendar";

initI18n();

const V = messages.fr.venue.ui;
const C = V.calendar;
const STATUT = C.status;
/** Les textes NEUFS du lot : absents du catalogue AVANT le code (la sentinelle rougit par assertion). */
const NEUF_FR = C as unknown as { slotState?: string; slotSeparator?: string };
const NEUF_AR = messages.ar.venue.ui.calendar as unknown as { slotState?: string; slotSeparator?: string };
const MODELE = (n: { slotState?: string }) => n.slotState ?? "(modèle « créneau : état » absent)";
const SEPARATEUR = (n: { slotSeparator?: string }) => n.slotSeparator ?? "(séparateur absent)";

type Etat = "AVAILABLE" | "REQUESTED" | "BOOKED" | "BLOCKED";
const CRENEAUX = [
  { id: "matin", nameFr: "Matin", nameAr: "صباح", startMinutes: 600, endMinutes: 720 },
  { id: "apres", nameFr: "Après-midi", nameAr: "بعد الظهر", startMinutes: 780, endMinutes: 900 },
  { id: "soiree", nameFr: "Soirée", nameAr: "سهرة", startMinutes: 1200, endMinutes: 1560 }
] as const;
type Creneau = (typeof CRENEAUX)[number]["id"];

/** Chaque jour : la liste (créneau, état) dans l'ordre OÙ LE SERVEUR LA REND. */
const JOURNEES: Record<string, readonly (readonly [Creneau, Etat])[]> = {
  "2026-08-15": [["matin", "AVAILABLE"], ["apres", "AVAILABLE"], ["soiree", "BOOKED"]],
  "2026-08-16": [["matin", "AVAILABLE"], ["apres", "AVAILABLE"], ["soiree", "AVAILABLE"]],
  "2026-08-17": [["matin", "BOOKED"], ["apres", "BOOKED"], ["soiree", "BOOKED"]],
  "2026-08-18": [["matin", "BLOCKED"], ["apres", "BLOCKED"], ["soiree", "BLOCKED"]],
  "2026-08-19": [["matin", "BLOCKED"], ["apres", "REQUESTED"], ["soiree", "AVAILABLE"]],
  "2026-08-20": [["matin", "REQUESTED"], ["apres", "REQUESTED"], ["soiree", "REQUESTED"]],
  "2026-08-21": [],
  "2026-08-22": [["soiree", "BOOKED"], ["matin", "AVAILABLE"], ["apres", "REQUESTED"]],
  "2026-08-23": [["soiree", "REQUESTED"]]
};

function reponse(journees: typeof JOURNEES = JOURNEES): VenueAvailabilityResponse {
  return {
    venueId: SALLE_ID,
    slug: "salle-v1",
    bookingMode: "MULTI_SLOT",
    from: "2026-08-01",
    to: "2026-08-31",
    slots: CRENEAUX.map((c) => ({ ...c })),
    days: Object.entries(journees).map(([date, slots]) => ({
      date,
      isHoliday: false,
      slots: slots.map(([slotTemplateId, status]) => ({ slotTemplateId, status, priceCents: 15_000_000 }))
    }))
  };
}

const ETATS_DE_CASE = ["is-available", "is-requested", "is-booked", "is-blocked", "is-mixed", "is-empty"] as const;
const CLASSE: Record<Etat, string> = { AVAILABLE: "is-available", REQUESTED: "is-requested", BOOKED: "is-booked", BLOCKED: "is-blocked" };

const bouton = (date: string) => screen.queryByRole("button", { name: new RegExp(`^${Number(date.slice(8, 10))}(?!\\d)`) }) as HTMLButtonElement | null;
const classesDeCase = (b: Element) => ETATS_DE_CASE.filter((c) => b.classList.contains(c));
/** L'état de chaque marque, dans l'ordre du DOM (celui qu'un lecteur d'écran ou le sens de lecture rencontre). */
const marques = (b: Element) => Array.from(b.querySelectorAll(".cal-marks > span")).map((m) => ETATS_DE_CASE.filter((c) => m.classList.contains(c)).join(" "));
const texteLecteur = (b: Element) => b.querySelector(".sr-only")?.textContent ?? "(aucun texte pour lecteur d'écran)";
/** Le texte attendu : le séparateur devant (le numéro du jour ne doit pas se coller au premier créneau), puis chaque créneau et son état, le tout du CATALOGUE. */
function texteAttendu(date: string, journees: typeof JOURNEES = JOURNEES, langue: "fr" | "ar" = "fr"): string {
  const neuf = langue === "fr" ? NEUF_FR : NEUF_AR;
  const statuts = messages[langue].venue.ui.calendar.status;
  const liste = (journees[date] ?? []).map(([id, etat]) => {
    const c = CRENEAUX.find((x) => x.id === id) as (typeof CRENEAUX)[number];
    return MODELE(neuf).replace("{name}", langue === "fr" ? c.nameFr : c.nameAr).replace("{status}", statuts[etat]);
  });
  return `${SEPARATEUR(neuf)}${liste.join(SEPARATEUR(neuf))}`;
}

async function jourAttendu(date: string): Promise<HTMLButtonElement> {
  return elementAttendu(() => {
    const b = bouton(date);
    return b !== null && !b.disabled ? b : null;
  }, `PRÉPARATION — la case du jour ${date} n'est pas offerte (activée)`);
}

function monterGrille(props: Partial<Parameters<typeof VenueCalendar>[0]> = {}, journees: typeof JOURNEES = JOURNEES) {
  const availability = vi.fn().mockResolvedValue(reponse(journees));
  render(
    <AppProviders client={makeAuthDouble()} venues={makeVenueClientDouble(null, { availability })}>
      <VenueCalendar venueId={SALLE_ID} {...props} />
    </AppProviders>
  );
  return { availability };
}

beforeAll(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.setSystemTime(MAINTENANT);
});
afterAll(() => {
  vi.useRealTimers();
});
beforeEach(() => {
  Object.defineProperty(window, "scrollTo", { value: vi.fn(), configurable: true, writable: true });
});
afterEach(async () => {
  cleanup();
  if (i18next.language !== "fr") await i18next.changeLanguage("fr");
});

const USAGES: [string, Partial<Parameters<typeof VenueCalendar>[0]>][] = [
  ["l'écran « Calendrier » (grille et détail)", {}],
  ["le choix de date (grille seule, `show=\"month\"`, compacte)", { show: "month", compact: true, onSelectDate: () => {}, selectedDate: null }]
];

describe.each(USAGES)("⛔ R-4 — la grille de %s : une marque par créneau", (_usage, props) => {
  it("un jour à trois créneaux dont UN réservé : trois marques aux bons états, dans l'ordre ; la case n'est PAS colorée en entier", async () => {
    monterGrille(props);
    const b = await jourAttendu("2026-08-15");
    expect(marques(b)).toEqual(["is-available", "is-available", "is-booked"]);
    expect(classesDeCase(b)).toEqual(["is-mixed"]);
  });

  it.each([
    ["tout LIBRE", "2026-08-16", "AVAILABLE"],
    ["tout RÉSERVÉ", "2026-08-17", "BOOKED"],
    ["tout BLOQUÉ", "2026-08-18", "BLOCKED"],
    ["tout DEMANDÉ", "2026-08-20", "REQUESTED"]
  ] as const)("un jour %s : la case entière prend CETTE couleur, et chaque marque aussi", async (_nom, date, etat) => {
    monterGrille(props);
    const b = await jourAttendu(date);
    expect(classesDeCase(b)).toEqual([CLASSE[etat]]);
    expect(marques(b)).toEqual([CLASSE[etat], CLASSE[etat], CLASSE[etat]]);
  });

  it("⛔ un mélange avec un créneau BLOQUÉ : la case ne prend PAS la couleur du plus grave ; chaque marque dit le sien", async () => {
    monterGrille(props);
    const b = await jourAttendu("2026-08-19");
    expect(classesDeCase(b)).toEqual(["is-mixed"]);
    expect(marques(b)).toEqual(["is-blocked", "is-requested", "is-available"]);
  });

  it("⛔ les marques suivent l'ordre de la RÉPONSE, sans tri ni déduction à l'écran (R-2)", async () => {
    monterGrille(props);
    const b = await jourAttendu("2026-08-22");
    expect(marques(b)).toEqual(["is-booked", "is-available", "is-requested"]);
  });

  it("un jour à UN seul créneau : une marque, la case à sa couleur", async () => {
    monterGrille(props);
    const b = await jourAttendu("2026-08-23");
    expect(marques(b)).toEqual(["is-requested"]);
    expect(classesDeCase(b)).toEqual(["is-requested"]);
  });
});

describe("⛔ R-3 — la couleur ne parle jamais seule", () => {
  it("le texte pour lecteur d'écran nomme CHAQUE créneau et son état, séparés ; le bouton se lit « numéro, créneau : état, … »", async () => {
    monterGrille();
    const b = await jourAttendu("2026-08-15");
    expect(texteLecteur(b)).toBe(texteAttendu("2026-08-15"));
    expect(b.textContent).toBe(`15${texteAttendu("2026-08-15")}`);
    expect(texteAttendu("2026-08-15")).toContain("Soirée");
    expect(texteAttendu("2026-08-15").endsWith(STATUT.BOOKED)).toBe(true);
  });

  it("un jour uniforme se lit lui aussi créneau par créneau", async () => {
    monterGrille();
    const b = await jourAttendu("2026-08-18");
    expect(texteLecteur(b)).toBe(texteAttendu("2026-08-18"));
  });

  it("en arabe : les noms arabes des créneaux, le modèle et le séparateur du catalogue arabe", async () => {
    await i18next.changeLanguage("ar");
    monterGrille();
    const b = await jourAttendu("2026-08-19");
    expect(texteLecteur(b)).toBe(texteAttendu("2026-08-19", JOURNEES, "ar"));
    expect(texteLecteur(b)).toContain("صباح");
  });

  it("les marques sont DÉCORATIVES : la rangée est `aria-hidden`, et aucune marque ne porte de texte", async () => {
    monterGrille();
    const b = await jourAttendu("2026-08-15");
    const rangee = elementPresent(() => b.querySelector(".cal-marks"), "la rangée des marques est absente");
    expect(rangee.getAttribute("aria-hidden")).toBe("true");
    expect(Array.from(rangee.children).map((m) => m.textContent)).toEqual(["", "", ""]);
    expect(Array.from(rangee.children).every((m) => m.classList.contains("cal-chip"))).toBe(true);
  });
});

describe("⚠ ce qui NE change pas", () => {
  it("un jour sans créneau actif : ni couleur de statut, ni marque, ni texte d'état", async () => {
    monterGrille();
    const b = await jourAttendu("2026-08-21");
    expect(classesDeCase(b)).toEqual(["is-empty"]);
    expect(marques(b)).toEqual([]);
    expect(b.querySelector(".sr-only")).toBeNull();
    expect(b.textContent).toBe("21");
  });

  it("un jour sans données : désactivé, sans marque", async () => {
    monterGrille();
    await jourAttendu("2026-08-15");
    const b = elementPresent(() => bouton("2026-08-05"));
    expect(b.disabled).toBe(true);
    expect(marques(b)).toEqual([]);
  });

  it("le DÉTAIL du jour (la liste des créneaux sous la grille) est inchangé : un élément par créneau, à son état, nommé", async () => {
    monterGrille();
    fireEvent.click(await jourAttendu("2026-08-15"));
    const detail = await elementAttendu(() => screen.queryByRole("region", { name: C.dayDetail.replace("{date}", "2026-08-15") }));
    const lignes = Array.from(detail.querySelectorAll("li"));
    expect(lignes.map((li) => ETATS_DE_CASE.filter((c) => li.classList.contains(c)).join(" "))).toEqual(["is-available", "is-available", "is-booked"]);
    expect(lignes.map((li) => li.querySelector("span")?.textContent)).toEqual(["Matin", "Après-midi", "Soirée"]);
    expect(lignes[2]?.querySelector(".cal-status")?.textContent).toBe(STATUT.BOOKED);
    expect(detail.querySelector(".cal-marks")).toBeNull();
  });

  it("la LÉGENDE est inchangée : quatre états, dans l'ordre libre, demandé, réservé, bloqué", async () => {
    monterGrille();
    await jourAttendu("2026-08-15");
    const legende = elementPresent(() => document.querySelector(".cal-legend"));
    expect(Array.from(legende.querySelectorAll("li")).map((li) => li.textContent)).toEqual([STATUT.AVAILABLE, STATUT.REQUESTED, STATUT.BOOKED, STATUT.BLOCKED]);
  });
});

describe("⛔ le choix de date de « Nouvelle réservation » : la même grille, les mêmes marques", () => {
  it("au parcours, un jour en partie réservé porte ses marques et reste clair", async () => {
    monterApplication({ role: "EMPLOYEE", route: "/", venues: { availability: vi.fn().mockResolvedValue(reponse()) } });
    const W = V.walkin;
    fireEvent.change(await elementAttendu(() => screen.queryByLabelText(W.phone)), { target: { value: "+213550000002" } });
    fireEvent.click(elementPresent(() => screen.queryByRole("button", { name: W.continue })));
    await elementAttendu(() => screen.queryByLabelText(W.nameLatin));
    fireEvent.change(screen.getByLabelText(W.nameLatin), { target: { value: "Amine Belkacem" } });
    fireEvent.change(screen.getByLabelText(W.guests), { target: { value: "200" } });
    fireEvent.click(elementPresent(() => screen.queryByRole("button", { name: W.continue })));
    const b = await jourAttendu("2026-08-15");
    expect(marques(b)).toEqual(["is-available", "is-available", "is-booked"]);
    expect(classesDeCase(b)).toEqual(["is-mixed"]);
    expect(texteLecteur(b)).toBe(texteAttendu("2026-08-15"));
  });
});

describe("⛔ après « Bloquer cette date » (D363), les marques se relisent chez le SERVEUR (D78)", () => {
  it("le jour en partie réservé… libre, bloqué depuis le Calendrier : la réponse relue rend les marques bloquées, la case bloquée", async () => {
    let bloque = false;
    const apres: typeof JOURNEES = { ...JOURNEES, "2026-08-16": [["matin", "BLOCKED"], ["apres", "BLOCKED"], ["soiree", "BLOCKED"]] };
    const cree: AvailabilityBlockDTO = { id: "b1", startsAt: "2026-08-16T00:00", endsAt: "2026-08-17T00:00", reason: null, createdAt: "2026-08-01T10:00:00.000Z" };
    const venues: Pick<VenueProClient, "availability" | "listAvailabilityBlocks" | "createAvailabilityBlock"> = {
      availability: vi.fn().mockImplementation(async () => reponse(bloque ? apres : JOURNEES)),
      listAvailabilityBlocks: vi.fn().mockImplementation(async () => (bloque ? [cree] : [])),
      createAvailabilityBlock: vi.fn().mockImplementation(async () => {
        bloque = true;
        return cree;
      })
    };
    monterApplication({ role: "MANAGER", route: "/calendrier", venues });
    const avant = await jourAttendu("2026-08-16");
    expect(marques(avant)).toEqual(["is-available", "is-available", "is-available"]);
    fireEvent.click(avant);
    fireEvent.click(await elementAttendu(() => screen.queryByRole("button", { name: C.blockDay })));
    await waitFor(() => expect(marques(elementPresent(() => bouton("2026-08-16")))).toEqual(["is-blocked", "is-blocked", "is-blocked"]));
    await laisserPasser(30);
    expect(classesDeCase(elementPresent(() => bouton("2026-08-16")))).toEqual(["is-blocked"]);
  });
});
