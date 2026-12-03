// Rang 65 (D363) — BLOQUER UNE DATE DEPUIS LE CALENDRIER (le geste de Ko : « Bloquer cette date », et « Débloquer » s'il est bloqué ; même effet, même règle, mêmes refus que « Ma salle »). L'application ENTIÈRE sur `/calendrier`
// (les vraies routes, la vraie garde, le vrai fournisseur du personnel — le montage de D362), un faux serveur des blocages HONNÊTE (D331) : une écriture n'existe qu'à la RÉPONSE de l'appel, une lecture rend l'état au moment
// de l'appel, et la disponibilité (« Bloqué ») est RELUE chez lui — l'écran ne la calcule jamais (D78). Rang 67 (D365) : sa règle est celle du moteur d'aujourd'hui — une JOURNÉE entière (00:00 → 00:00) ferme
// les créneaux qui COMMENCENT ces jours-là, un blocage à des heures ferme ce qu'il recouvre.
//
// ⛔ Les verdicts s'écrivent en assertion native (D352) ; les libellés viennent des CATALOGUES. Les textes NEUFS sont lus par un cast : avant le code ils sont absents, et la sentinelle fait rougir par assertion, jamais par
// `TypeError` (patron de D362). ⚠ Le faux serveur répète la règle du moteur pour que le jour change de statut APRÈS un blocage : c'est le DOUBLE qui le sait,
// pas l'écran — un test (« le statut vient du serveur ») le prouve en lui faisant répondre le contraire.
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, type VenueProClient } from "@zwadj/api-client";
import { messages } from "@zwadj/i18n";
import { peut, type AvailabilityBlockDTO, type StaffAct, type StaffCapability, type VenueAvailabilityResponse } from "@zwadj/types";
import { AppProviders } from "../App";
import { initI18n } from "../i18n";
import { makeAuthDouble, makeReferentialsDouble, makeVenueClientDouble, laisserPasser } from "../test-support/client-doubles";
import { elementAttendu, elementPresent } from "../test-support/native-presence";
import { MAINTENANT, SALLE_ID, SLOT_ID, TEXTE_REFUS, monterApplication, panne, refusDeCapacite } from "../test-support/staff-capability-harness";
import { BlocksSection } from "./blocks-section";
import { toBlockPayload } from "./block-time";

vi.mock("@zwadj/types", async (importOriginal) => {
  const reel = await importOriginal<typeof import("@zwadj/types")>();
  return { ...reel, peut: vi.fn(reel.peut) };
});

const V = messages.fr.venue.ui;
const C = V.calendar;
const B = V.blocks;
/** Les textes NEUFS du lot : absents du catalogue AVANT le code (la sentinelle rougit par assertion). */
const NEUF = V.calendar as unknown as { blockDay?: string; unblockDay?: string; noBlock?: string; blockHint?: string; confirmWider?: string; readOnly: string };
const BLOQUER = NEUF.blockDay ?? "(« Bloquer cette date » absent)";
const DEBLOQUER = NEUF.unblockDay ?? "(« Débloquer » absent)";
const AUCUN = NEUF.noBlock ?? "(« aucune période » absent)";
const INDICE_BLOQUER = NEUF.blockHint ?? "(indice absent)";
const PLUS_LARGE = NEUF.confirmWider ?? "(« plus large » absent)";

let vraiPeut: typeof peut;
beforeAll(async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.setSystemTime(MAINTENANT);
  vraiPeut = (await vi.importActual<typeof import("@zwadj/types")>("@zwadj/types")).peut;
});
afterAll(() => {
  vi.useRealTimers();
});
beforeEach(() => {
  Object.defineProperty(window, "scrollTo", { value: vi.fn(), configurable: true, writable: true });
});
afterEach(() => {
  cleanup();
  vi.mocked(peut).mockImplementation(vraiPeut);
});
/** La table refuse désormais UN acte sur UNE capacité, à tout le monde ; tout le reste est la vraie table. */
const refuser = (capacite: StaffCapability, acte: StaffAct = "write") =>
  vi.mocked(peut).mockImplementation((role, cap, a = "write") => (cap === capacite && a === acte ? false : vraiPeut(role, cap, a)));

// ── le faux serveur des blocages ────────────────────────────────────────────────────────────────────────────────
const JOURS = Array.from({ length: 22 }, (_, i) => `2026-08-${String(10 + i).padStart(2, "0")}`);
const lendemain = (date: string): string => new Date(Date.parse(`${date}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
const bloc = (id: string, startsAt: string, endsAt: string, reason: string | null = null): AvailabilityBlockDTO => ({ id, startsAt, endsAt, reason, createdAt: "2026-08-01T10:00:00.000Z" });

/** ⚠ SEULEMENT les quatre méthodes que le serveur des blocages porte : le montage commun garde sa propre `listMine` (les salles du pro) — un `makeVenueClientDouble` complet l'écraserait par une liste VIDE. */
type MethodesDesBlocages = Pick<VenueProClient, "availability" | "listAvailabilityBlocks" | "createAvailabilityBlock" | "deleteAvailabilityBlock">;
interface Faux {
  venues: MethodesDesBlocages;
  blocs: () => AvailabilityBlockDTO[];
}
function fauxServeur(initial: AvailabilityBlockDTO[] = [], options: { create?: () => Error; remove?: () => Error; list?: () => Error; statutsMenteurs?: boolean } = {}): Faux {
  let blocs = initial.map((b) => ({ ...b }));
  let n = 0;
  const reponse = (): VenueAvailabilityResponse => ({
    venueId: SALLE_ID,
    slug: "salle-v1",
    bookingMode: "MULTI_SLOT",
    from: JOURS[0] as string,
    to: JOURS[JOURS.length - 1] as string,
    slots: [{ id: SLOT_ID, nameFr: "Soirée", nameAr: "سهرة", startMinutes: 1200, endMinutes: 1560 }],
    days: JOURS.map((date) => {
      const debut = `${date}T20:00`;
      const fin = `${lendemain(date)}T02:00`;
      const journees = (b: AvailabilityBlockDTO) => b.startsAt.endsWith("T00:00") && b.endsAt.endsWith("T00:00");
      const bloque = !options.statutsMenteurs && blocs.some((b) => (journees(b) ? b.startsAt <= debut && debut < b.endsAt : b.startsAt < fin && b.endsAt > debut));
      return { date, isHoliday: false, slots: [{ slotTemplateId: SLOT_ID, status: bloque ? "BLOCKED" : "AVAILABLE", priceCents: 15_000_000 }] };
    })
  });
  const venues: MethodesDesBlocages = {
    availability: vi.fn().mockImplementation(async () => {
      const etat = reponse();
      await Promise.resolve();
      return etat;
    }),
    listAvailabilityBlocks: vi.fn().mockImplementation(async () => {
      if (options.list) throw options.list();
      const etat = blocs.map((b) => ({ ...b }));
      await Promise.resolve();
      return etat;
    }),
    createAvailabilityBlock: vi.fn().mockImplementation(async (_id: string, input: { startsAt: string; endsAt: string; reason?: string | null }) => {
      await Promise.resolve();
      if (options.create) throw options.create();
      const cree = bloc(`b${(n += 1)}`, input.startsAt, input.endsAt, input.reason ?? null);
      blocs = [...blocs, cree];
      return { ...cree };
    }),
    deleteAvailabilityBlock: vi.fn().mockImplementation(async (_id: string, blockId: string) => {
      await Promise.resolve();
      if (options.remove) throw options.remove();
      blocs = blocs.filter((b) => b.id !== blockId);
    })
  };
  return { venues, blocs: () => blocs.map((b) => ({ ...b })) };
}

const conflit = () => new ApiError(409, "AVAILABILITY_BLOCK_CONFLICT", "venue.errors.blockConflict");
const jour = (date: string) => screen.queryByRole("button", { name: new RegExp(`^${Number(date.slice(8, 10))}(?!\\d)`) });
const statutDuJour = (date: string, statut: "AVAILABLE" | "BLOCKED") => {
  const b = jour(date);
  return b !== null && new RegExp(`${C.status[statut]}$`).test(b.textContent ?? "");
};
const bouton = (nom: string) => screen.queryByRole("button", { name: nom });
const present = (texte: string) => screen.queryByText(texte) !== null;

type Role = "EMPLOYEE" | "MANAGER" | null;
interface Montee {
  faux: Faux;
  m: ReturnType<typeof monterApplication>;
}
async function ouvrirLeJour(date: string, role: Role, faux: Faux, route = "/calendrier"): Promise<Montee> {
  const m = monterApplication({ role, route, venues: faux.venues });
  const case_ = await elementAttendu(() => {
    const b = jour(date);
    return b !== null && !(b as HTMLButtonElement).disabled ? b : null;
  }, `PRÉPARATION — la case du jour ${date} n'est pas offerte (activée)`);
  fireEvent.click(case_);
  await elementAttendu(() => screen.queryByRole("heading", { name: C.dayDetail.replace("{date}", date) }), `PRÉPARATION — le détail du jour ${date} n'est pas affiché`);
  return { faux, m };
}
/** La liste des périodes du panneau — présence NATIVE (D352) : sans liste, c'est une AssertionError, jamais « Unable to find ». */
function listeDesPeriodes(): HTMLElement {
  return elementPresent(() => screen.queryByRole("region", { name: B.section })?.querySelector("ul") ?? null, "LA LISTE des périodes n'est pas dans le panneau");
}

/** Le panneau attend sa lecture avant d'offrir quoi que ce soit : on attend la fin de « Chargement ». */
async function panneauPret(): Promise<void> {
  await elementAttendu(() => screen.queryByRole("region", { name: B.section }), "LE PANNEAU « Périodes bloquées » n'est pas affiché");
  await waitFor(() => expect(screen.queryByText(B.loading)).toBeNull());
  await laisserPasser(30);
}

const ROLES: [string, Role][] = [
  ["un EMPLOYÉ", "EMPLOYEE"],
  ["un MANAGER", "MANAGER"],
  ["la couche ÉTEINTE (le compte commun)", null]
];

describe.each(ROLES)("⛔ R-3, R-4 — le geste est offert à %s", (_nom, role) => {
  it("sur un jour libre : « Bloquer cette date », sous « Périodes bloquées », et « aucune période »", async () => {
    await ouvrirLeJour("2026-08-15", role, fauxServeur());
    await panneauPret();
    expect(bouton(BLOQUER)).not.toBeNull();
    expect(present(AUCUN)).toBe(true);
    expect(bouton(DEBLOQUER)).toBeNull();
  });

  it("bloquer : la charge utile de la JOURNÉE ENTIÈRE, sans motif ; le jour se relit « Bloqué » chez le serveur ; « Débloquer » remplace « Bloquer »", async () => {
    const { faux, m } = await ouvrirLeJour("2026-08-15", role, fauxServeur());
    await panneauPret();
    const lecturesAvant = vi.mocked(m.venues.availability).mock.calls.length;
    fireEvent.click(elementPresent(() => bouton(BLOQUER)));
    await elementAttendu(() => bouton(DEBLOQUER));
    expect(faux.venues.createAvailabilityBlock).toHaveBeenCalledTimes(1);
    expect(faux.venues.createAvailabilityBlock).toHaveBeenCalledWith(SALLE_ID, { startsAt: "2026-08-15T00:00", endsAt: "2026-08-16T00:00", reason: null });
    await waitFor(() => expect(vi.mocked(m.venues.availability).mock.calls.length).toBeGreaterThan(lecturesAvant));
    await waitFor(() => expect(statutDuJour("2026-08-15", "BLOCKED")).toBe(true));
    expect(bouton(BLOQUER)).toBeNull();
    // le jour choisi reste choisi : le panneau et les créneaux du jour sont toujours là
    expect(screen.queryByRole("heading", { name: C.dayDetail.replace("{date}", "2026-08-15") })).not.toBeNull();
    expect(faux.blocs().map((b) => b.startsAt)).toEqual(["2026-08-15T00:00"]);
  });

  it("débloquer : la boîte de « Ma salle », « Annuler » ne change rien, la levée libère le jour et rend « Bloquer cette date »", async () => {
    const { faux } = await ouvrirLeJour("2026-08-15", role, fauxServeur([bloc("b0", "2026-08-15T00:00", "2026-08-16T00:00")]));
    await panneauPret();
    expect(bouton(BLOQUER)).toBeNull();
    // une journée entière se relit « 2026-08-15 », pas « du 2026-08-15 au 2026-08-15 » (la relecture symétrique de « Ma salle »)
    expect(screen.queryByText("2026-08-15")).not.toBeNull();
    fireEvent.click(elementPresent(() => bouton(DEBLOQUER)));
    const boite = await elementAttendu(() => screen.queryByRole("dialog", { name: B.confirmTitle }));
    expect(within(boite).queryByText(B.confirmMessage)).not.toBeNull();
    fireEvent.click(elementPresent(() => within(boite).queryByRole("button", { name: V.slots.cancel })));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(faux.venues.deleteAvailabilityBlock).not.toHaveBeenCalled();
    fireEvent.click(elementPresent(() => bouton(DEBLOQUER)));
    const seconde = await elementAttendu(() => screen.queryByRole("dialog", { name: B.confirmTitle }));
    fireEvent.click(elementPresent(() => within(seconde).queryByRole("button", { name: B.lift })));
    await elementAttendu(() => bouton(BLOQUER));
    expect(faux.venues.deleteAvailabilityBlock).toHaveBeenCalledTimes(1);
    expect(faux.venues.deleteAvailabilityBlock).toHaveBeenCalledWith(SALLE_ID, "b0");
    await waitFor(() => expect(statutDuJour("2026-08-15", "AVAILABLE")).toBe(true));
    expect(faux.blocs()).toEqual([]);
  });
});

describe("⛔ R-2 — le MÊME effet que « Ma salle » : la même charge utile, au caractère près", () => {
  it("« Journées entières, du 15 au 15 » dans le volet de « Ma salle » et « Bloquer cette date » du Calendrier envoient la même chose", async () => {
    // (a) le volet de « Ma salle », piloté comme un pro le fait
    initI18n();
    const creerMaSalle = vi.fn().mockImplementation(async (_id: string, input: { startsAt: string; endsAt: string }) => bloc("m1", input.startsAt, input.endsAt));
    render(
      <AppProviders client={makeAuthDouble()} venues={makeVenueClientDouble(null, { createAvailabilityBlock: creerMaSalle })} referentials={makeReferentialsDouble()}>
        <BlocksSection venueId={SALLE_ID} />
      </AppProviders>
    );
    const section = await elementAttendu(() => screen.queryByRole("region", { name: B.section }));
    await waitFor(() => expect(within(section).queryByText(B.loading)).toBeNull());
    fireEvent.click(elementPresent(() => within(section).queryByRole("button", { name: B.add })));
    fireEvent.change(within(section).getByLabelText(B.from), { target: { value: "2026-08-15" } });
    fireEvent.change(within(section).getByLabelText(B.to), { target: { value: "2026-08-15" } });
    fireEvent.click(elementPresent(() => within(section).queryByRole("button", { name: B.create })));
    await waitFor(() => expect(creerMaSalle).toHaveBeenCalledTimes(1));
    const deMaSalle = creerMaSalle.mock.calls[0];
    // et le formulaire de « Ma salle » se referme après un blocage réussi (le rappel du crochet commun) : « Bloquer une période » revient
    await elementAttendu(() => within(section).queryByRole("button", { name: B.add }), "le formulaire de « Ma salle » ne se referme pas après un blocage réussi");
    cleanup();
    // (b) le Calendrier
    const { faux } = await ouvrirLeJour("2026-08-15", "MANAGER", fauxServeur());
    await panneauPret();
    fireEvent.click(elementPresent(() => bouton(BLOQUER)));
    await elementAttendu(() => bouton(DEBLOQUER));
    expect(vi.mocked(faux.venues.createAvailabilityBlock).mock.calls[0]).toEqual(deMaSalle);
    expect(deMaSalle?.[1]).toEqual({ ...toBlockPayload({ startDate: "2026-08-15", endDate: "2026-08-15", allDay: true, startTime: "08:00", endTime: "18:00" }), reason: null });
  });

  it("« Ma salle », sur le crochet commun, lève toujours une période : la route est appelée, la boîte se ferme, la période disparaît", async () => {
    initI18n();
    const supprimer = vi.fn().mockResolvedValue(undefined);
    render(
      <AppProviders
        client={makeAuthDouble()}
        venues={makeVenueClientDouble(null, { listAvailabilityBlocks: vi.fn().mockResolvedValue([bloc("m1", "2026-08-15T00:00", "2026-08-16T00:00")]), deleteAvailabilityBlock: supprimer })}
        referentials={makeReferentialsDouble()}
      >
        <BlocksSection venueId={SALLE_ID} />
      </AppProviders>
    );
    const section = await elementAttendu(() => screen.queryByRole("region", { name: B.section }));
    fireEvent.click(await elementAttendu(() => within(section).queryByRole("button", { name: B.lift }), "la période n'est pas listée dans « Ma salle »"));
    const boite = await elementAttendu(() => screen.queryByRole("dialog", { name: B.confirmTitle }));
    fireEvent.click(elementPresent(() => within(boite).queryByRole("button", { name: B.lift })));
    await waitFor(() => expect(supprimer).toHaveBeenCalledWith(SALLE_ID, "m1"));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await elementAttendu(() => within(section).queryByText(B.empty), "la période levée reste listée dans « Ma salle »");
  });

  it("le panneau charge les blocages de LA date choisie (une fenêtre d'un jour)", async () => {
    const { faux } = await ouvrirLeJour("2026-08-17", "MANAGER", fauxServeur());
    await panneauPret();
    expect(faux.venues.listAvailabilityBlocks).toHaveBeenCalledWith(SALLE_ID, { from: "2026-08-17", to: "2026-08-17" });
  });
});

describe("⛔ les blocages qui TOUCHENT la date, et la levée d'une PÉRIODE", () => {
  it("une période du 20 au 24 vue du 22 : sa ligne « du 2026-08-20 au 2026-08-24 », « Débloquer », et PAS « Bloquer cette date »", async () => {
    await ouvrirLeJour("2026-08-22", "MANAGER", fauxServeur([bloc("p1", "2026-08-20T00:00", "2026-08-25T00:00", "Travaux")]));
    await panneauPret();
    const liste = listeDesPeriodes();
    expect(liste.textContent).toContain(B.range.replace("{from}", "2026-08-20").replace("{to}", "2026-08-24"));
    expect(liste.textContent).not.toContain("2026-08-25");
    expect(liste.textContent).toContain("Travaux");
    expect(bouton(DEBLOQUER)).not.toBeNull();
    expect(bouton(BLOQUER)).toBeNull();
  });

  it("⛔ la levée d'une période qui DÉPASSE le jour le DIT dans la confirmation (la période nommée) ; une journée seule garde le texte de « Ma salle »", async () => {
    await ouvrirLeJour("2026-08-22", "MANAGER", fauxServeur([bloc("p1", "2026-08-20T00:00", "2026-08-25T00:00")]));
    await panneauPret();
    fireEvent.click(elementPresent(() => bouton(DEBLOQUER)));
    const boite = await elementAttendu(() => screen.queryByRole("dialog", { name: B.confirmTitle }));
    const periode = B.range.replace("{from}", "2026-08-20").replace("{to}", "2026-08-24");
    expect(within(boite).queryByText(PLUS_LARGE.replace("{range}", periode))).not.toBeNull();
    expect(boite.textContent).toContain(periode);
    expect(boite.textContent).not.toContain("{range}");
    expect(within(boite).queryByText(B.confirmMessage)).toBeNull();
    cleanup();
    await ouvrirLeJour("2026-08-22", "MANAGER", fauxServeur([bloc("j1", "2026-08-22T00:00", "2026-08-23T00:00")]));
    await panneauPret();
    fireEvent.click(elementPresent(() => bouton(DEBLOQUER)));
    const simple = await elementAttendu(() => screen.queryByRole("dialog", { name: B.confirmTitle }));
    expect(within(simple).queryByText(B.confirmMessage)).not.toBeNull();
  });

  it("une plage HORAIRE du jour : « Bloquer cette date » ET « Débloquer » (le jour n'est pas bloqué en entier)", async () => {
    await ouvrirLeJour("2026-08-18", "MANAGER", fauxServeur([bloc("h1", "2026-08-18T08:00", "2026-08-18T12:00")]));
    await panneauPret();
    expect(bouton(BLOQUER)).not.toBeNull();
    expect(bouton(DEBLOQUER)).not.toBeNull();
    const liste = listeDesPeriodes();
    expect(liste.textContent).toContain(B.range.replace("{from}", "2026-08-18 08:00").replace("{to}", "2026-08-18 12:00"));
  });

  // ⛔ Rang 67 (D365) — la réponse de Ko : la soirée de D appartient à D. Le blocage de la JOURNÉE SUIVANTE ne la ferme plus, et le panneau ne le liste plus sous D (« Débloquer » lèverait le LENDEMAIN).
  it("⛔ minuit franchi : la JOURNÉE SUIVANTE n'est plus listée sur la date dont la soirée finit à 02:00 — « aucune période », pas de « Débloquer », « Bloquer cette date » offert, le jour se lit « Disponible »", async () => {
    await ouvrirLeJour("2026-08-15", "MANAGER", fauxServeur([bloc("s1", "2026-08-16T00:00", "2026-08-17T00:00")]));
    await panneauPret();
    expect(present(AUCUN)).toBe(true);
    expect(bouton(DEBLOQUER)).toBeNull();
    expect(bouton(BLOQUER)).not.toBeNull();
    expect(statutDuJour("2026-08-15", "AVAILABLE")).toBe(true);
  });

  it("⛔ minuit franchi : un blocage À DES HEURES de la nuit (00:00 → 02:00 le lendemain) reste listé sur la date de la soirée, avec « Débloquer » — et ce jour se lit « Bloqué »", async () => {
    await ouvrirLeJour("2026-08-15", "MANAGER", fauxServeur([bloc("s2", "2026-08-16T00:00", "2026-08-16T02:00")]));
    await panneauPret();
    expect(statutDuJour("2026-08-15", "BLOCKED")).toBe(true);
    const liste = listeDesPeriodes();
    expect(liste.textContent).toContain("2026-08-16 00:00");
    expect(bouton(DEBLOQUER)).not.toBeNull();
    // et il reste possible de bloquer la date elle-même : aucun blocage ne couvre SA journée
    expect(bouton(BLOQUER)).not.toBeNull();
  });
});

describe("⛔ le panneau ne montre que les périodes de LA date choisie, et rien du jour d'avant", () => {
  it("une période d'un AUTRE jour n'est pas listée : « aucune période bloquée ce jour », « Bloquer cette date » offert", async () => {
    await ouvrirLeJour("2026-08-15", "MANAGER", fauxServeur([bloc("loin", "2026-08-12T00:00", "2026-08-13T00:00")]));
    await panneauPret();
    expect(present(AUCUN)).toBe(true);
    expect(screen.queryByRole("region", { name: B.section })?.querySelector("ul")).toBeNull();
    expect(bouton(DEBLOQUER)).toBeNull();
    expect(bouton(BLOQUER)).not.toBeNull();
  });

  it("⛔ changer de jour : le panneau du nouveau jour lit SA liste (« Chargement… »), il ne garde ni la période ni le geste du jour d'avant", async () => {
    const faux = fauxServeur([bloc("b0", "2026-08-15T00:00", "2026-08-16T00:00")]);
    const lire = faux.venues.listAvailabilityBlocks;
    let retenue: Promise<void> | null = null;
    let lacher!: () => void;
    faux.venues.listAvailabilityBlocks = vi.fn().mockImplementation(async (...args: Parameters<typeof lire>) => {
      if (retenue) await retenue;
      return lire(...args);
    });
    await ouvrirLeJour("2026-08-15", "MANAGER", faux);
    await panneauPret();
    expect(bouton(DEBLOQUER)).not.toBeNull();
    retenue = new Promise<void>((resolve) => {
      lacher = resolve;
    });
    fireEvent.click(elementPresent(() => jour("2026-08-18")));
    await elementAttendu(() => screen.queryByRole("heading", { name: C.dayDetail.replace("{date}", "2026-08-18") }), "PRÉPARATION — le détail du jour 2026-08-18 n'est pas affiché");
    await elementAttendu(() => screen.queryByText(B.loading), "le panneau du nouveau jour ne dit pas « Chargement… » : il garde l'état du jour d'avant");
    expect(bouton(DEBLOQUER)).toBeNull();
    expect(bouton(BLOQUER)).toBeNull();
    lacher();
    await elementAttendu(() => bouton(BLOQUER), "le panneau du nouveau jour n'offre pas « Bloquer cette date » une fois sa liste revenue");
    expect(bouton(DEBLOQUER)).toBeNull();
  });
});

describe("⛔ le statut du jour vient du SERVEUR (D78), jamais du navigateur", () => {
  it("un serveur qui accepte le blocage mais rend le jour « Disponible » : l'écran l'affiche « Disponible »", async () => {
    const { faux } = await ouvrirLeJour("2026-08-15", "MANAGER", fauxServeur([], { statutsMenteurs: true }));
    await panneauPret();
    fireEvent.click(elementPresent(() => bouton(BLOQUER)));
    await elementAttendu(() => bouton(DEBLOQUER));
    await laisserPasser(60);
    expect(faux.venues.createAvailabilityBlock).toHaveBeenCalledTimes(1);
    expect(statutDuJour("2026-08-15", "AVAILABLE")).toBe(true);
    expect(statutDuJour("2026-08-15", "BLOCKED")).toBe(false);
  });
});

describe("⛔ R-2 — un refus du serveur se LIT comme un refus (R-4 de D362), jamais comme une panne ni comme une action faite", () => {
  it("un jour RÉSERVÉ : 409 « cette période contient une réservation confirmée » ; rien n'est ajouté ; le geste reste offert", async () => {
    const { faux } = await ouvrirLeJour("2026-08-15", "MANAGER", fauxServeur([], { create: conflit }));
    await panneauPret();
    fireEvent.click(elementPresent(() => bouton(BLOQUER)));
    await elementAttendu(() => screen.queryByText(messages.fr.venue.errors.blockConflict));
    expect(faux.blocs()).toEqual([]);
    expect(bouton(DEBLOQUER)).toBeNull();
    expect(bouton(BLOQUER)).not.toBeNull();
    expect(statutDuJour("2026-08-15", "AVAILABLE")).toBe(true);
  });

  it("un 403 de capacité à la création : le texte du REFUS, pas celui de la panne", async () => {
    await ouvrirLeJour("2026-08-15", "MANAGER", fauxServeur([], { create: refusDeCapacite }));
    await panneauPret();
    fireEvent.click(elementPresent(() => bouton(BLOQUER)));
    await elementAttendu(() => screen.queryByText(TEXTE_REFUS));
    expect(present(messages.fr.auth.ui.genericError)).toBe(false);
  });

  it("une PANNE à la création : le texte de la PANNE, pas celui du refus", async () => {
    await ouvrirLeJour("2026-08-15", "MANAGER", fauxServeur([], { create: panne }));
    await panneauPret();
    fireEvent.click(elementPresent(() => bouton(BLOQUER)));
    await elementAttendu(() => screen.queryByText(messages.fr.auth.ui.genericError));
    expect(present(TEXTE_REFUS)).toBe(false);
  });

  it("un 403 de capacité à la LEVÉE : le refus s'affiche, la boîte se ferme, la période reste là", async () => {
    const { faux } = await ouvrirLeJour("2026-08-15", "MANAGER", fauxServeur([bloc("b0", "2026-08-15T00:00", "2026-08-16T00:00")], { remove: refusDeCapacite }));
    await panneauPret();
    fireEvent.click(elementPresent(() => bouton(DEBLOQUER)));
    const boite = await elementAttendu(() => screen.queryByRole("dialog", { name: B.confirmTitle }));
    fireEvent.click(elementPresent(() => within(boite).queryByRole("button", { name: B.lift })));
    await elementAttendu(() => screen.queryByText(TEXTE_REFUS));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(faux.blocs().length).toBe(1);
    expect(bouton(DEBLOQUER)).not.toBeNull();
  });

  it("la LECTURE des blocages du jour en échec : l'erreur se dit, et le geste reste offert (comme dans « Ma salle »)", async () => {
    await ouvrirLeJour("2026-08-15", "MANAGER", fauxServeur([], { list: panne }));
    await panneauPret();
    expect(present(messages.fr.auth.ui.genericError)).toBe(true);
    expect(bouton(BLOQUER)).not.toBeNull();
  });
});

describe.each([
  ["null", null],
  ["undefined", undefined],
  ["un objet au lieu d'un tableau", { items: [] }],
  ["une chaîne (le HTML d'un proxy)", "<!doctype html><html>502</html>"]
])("⛔ D120 — la liste des blocages du réseau est %s", (_nom, reponse) => {
  it("le panneau ne tombe pas : « aucune période bloquée ce jour », et le geste reste offert", async () => {
    const faux = fauxServeur();
    faux.venues.listAvailabilityBlocks = vi.fn().mockResolvedValue(reponse);
    await ouvrirLeJour("2026-08-15", "MANAGER", faux);
    await panneauPret();
    expect(present(AUCUN)).toBe(true);
    expect(bouton(BLOQUER)).not.toBeNull();
  });
});

describe("⛔ le geste n'est offert qu'APRÈS la lecture (un jour peut déjà être bloqué en entier)", () => {
  it("tant que la liste n'est pas revenue : « Chargement… », ni « Bloquer cette date » ni « Débloquer »", async () => {
    let lacher!: () => void;
    const retenue = new Promise<void>((resolve) => {
      lacher = resolve;
    });
    const faux = fauxServeur([bloc("b0", "2026-08-15T00:00", "2026-08-16T00:00")]);
    const lire = faux.venues.listAvailabilityBlocks;
    faux.venues.listAvailabilityBlocks = vi.fn().mockImplementation(async (...args: Parameters<typeof lire>) => {
      await retenue;
      return lire(...args);
    });
    await ouvrirLeJour("2026-08-15", "MANAGER", faux);
    await elementAttendu(() => screen.queryByText(B.loading), "LE PANNEAU n'affiche pas « Chargement des périodes bloquées… » pendant la lecture");
    await laisserPasser(60);
    expect(bouton(BLOQUER)).toBeNull();
    expect(bouton(DEBLOQUER)).toBeNull();
    lacher();
    await elementAttendu(() => bouton(DEBLOQUER), "LE PANNEAU n'offre pas « Débloquer » une fois la lecture revenue");
    expect(bouton(BLOQUER)).toBeNull();
  });
});

describe("⛔ S-349 — le parcours « Nouvelle réservation » n'offre PAS le geste", () => {
  it("au choix de la date d'un devis : ni « Bloquer cette date », ni « Débloquer », ni la liste des périodes bloquées, aucune lecture des blocages", async () => {
    const faux = fauxServeur([bloc("b0", "2026-08-15T00:00", "2026-08-16T00:00")]);
    monterApplication({ role: "EMPLOYEE", route: "/", venues: faux.venues });
    const W = V.walkin;
    fireEvent.change(await elementAttendu(() => screen.queryByLabelText(W.phone)), { target: { value: "+213550000002" } });
    fireEvent.click(elementPresent(() => bouton(W.continue)));
    await elementAttendu(() => screen.queryByLabelText(W.nameLatin));
    fireEvent.change(screen.getByLabelText(W.nameLatin), { target: { value: "Amine Belkacem" } });
    fireEvent.change(screen.getByLabelText(W.guests), { target: { value: "200" } });
    fireEvent.click(elementPresent(() => bouton(W.continue)));
    const case_ = await elementAttendu(() => screen.queryByRole("button", { name: /^16(?!\d)/ }));
    await waitFor(() => expect((case_ as HTMLButtonElement).disabled).toBe(false));
    fireEvent.click(case_);
    await elementAttendu(() => screen.queryByRole("button", { name: /Soirée/ }));
    await laisserPasser(60);
    expect(bouton(BLOQUER)).toBeNull();
    expect(bouton(DEBLOQUER)).toBeNull();
    expect(screen.queryByRole("region", { name: B.section })).toBeNull();
    expect(faux.venues.listAvailabilityBlocks).not.toHaveBeenCalled();
  });
});

describe("⛔ R-3 — « changer d'avis = changer une ligne » : la table qui refuse d'ÉCRIRE l'agenda retire le geste, jamais la lecture", () => {
  it("la vraie table : l'indice « choisissez un jour… le bloquer ou le débloquer », et les deux gestes avec une plage horaire du jour", async () => {
    await ouvrirLeJour("2026-08-15", "EMPLOYEE", fauxServeur([bloc("b0", "2026-08-15T08:00", "2026-08-15T12:00")]));
    await panneauPret();
    expect(bouton(BLOQUER)).not.toBeNull();
    expect(bouton(DEBLOQUER)).not.toBeNull();
    expect(present(INDICE_BLOQUER)).toBe(true);
    expect(present(NEUF.readOnly)).toBe(false);
  });

  it("la table refuse d'écrire l'agenda : ni « Bloquer cette date » ni « Débloquer » ; la période reste LISIBLE ; l'indice devient la phrase de lecture", async () => {
    refuser("agenda");
    // une plage HORAIRE, pas la journée entière : « Bloquer cette date » serait offert (le jour n'est pas couvert) — seule la TABLE peut le retirer
    await ouvrirLeJour("2026-08-15", "EMPLOYEE", fauxServeur([bloc("b0", "2026-08-15T08:00", "2026-08-15T12:00")]));
    await panneauPret();
    expect(bouton(BLOQUER)).toBeNull();
    expect(bouton(DEBLOQUER)).toBeNull();
    expect(listeDesPeriodes().textContent).toContain("2026-08-15 08:00");
    expect(present(NEUF.readOnly)).toBe(true);
    expect(present(INDICE_BLOQUER)).toBe(false);
  });

  it("la table refuse même de LIRE l'agenda : le Calendrier est un écran fermé (le refus d'écran de D362), le geste n'existe pas", async () => {
    refuser("agenda", "read");
    monterApplication({ role: "EMPLOYEE", route: "/calendrier", venues: fauxServeur().venues });
    await elementAttendu(() => screen.queryByRole("heading", { name: messages.fr.staff.ui.denied.title }));
    expect(bouton(BLOQUER)).toBeNull();
  });
});

describe("les textes (R-5) : les mots de Ko, et un texte de lecture qui n'est plus faux", () => {
  it("« Bloquer cette date » et « Débloquer » sont les mots écrits par Ko (1 c) ; l'arabe a les mêmes clés", () => {
    expect(NEUF.blockDay).toBe("Bloquer cette date");
    expect(NEUF.unblockDay).toBe("Débloquer");
    const ar = messages.ar.venue.ui.calendar as unknown as Record<string, unknown>;
    for (const cle of ["blockDay", "unblockDay", "noBlock", "blockHint", "confirmWider", "readOnly"]) {
      expect(typeof ar[cle], `ar.venue.ui.calendar.${cle}`).toBe("string");
    }
  });

  it("⛔ la phrase de lecture ne dit plus que « les blocages se posent depuis la fiche de la salle » (faux dès que le Calendrier bloque)", () => {
    expect(NEUF.readOnly).not.toMatch(/blocage/i);
    expect((messages.ar.venue.ui.calendar as unknown as { readOnly: string }).readOnly).not.toContain("الحجب");
  });
});
