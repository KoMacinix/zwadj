import { execFileSync } from "node:child_process";
import { expect, test } from "@playwright/test";
import { accessTokenOf, apiCall, createPublishedVenue, createVerifiedAccount, seedReferentials } from "../../../../../e2e/fixtures/harness";

/**
 * D366 — LA MESURE DE R-1 : « Accepter » et l'écran, dans une salle « une réservation par jour ». Ce que porte une demande de cette salle (créneau, bornes stockées, leur origine), puis les deux cas de l'entrée du backlog
 * (blocage [13 00:00, 13 02:00) et [12 08:00, 12 09:00)) — statut affiché, réponse d'« Accepter » —, la POSE sur une soirée déjà acceptée (R-2), une observation entre DEUX réservations (lecture adverse LA-14) et la garantie M7 (R-3).
 *
 * Deux montages (lecture adverse LA-5) : A = celui de la consigne (« Matin » 10:00–15:00 ET « Soirée » 20:00–02:00 : créés dans une salle à plusieurs réservations, puis le mode changé, une salle « une réservation par jour » refusant un second créneau
 * actif) ; B = la salle ordinaire « une réservation par jour », la seule « Soirée ». Un montage C, à plusieurs réservations, ne sert qu'à M7.
 *
 * Jouée AVANT le code (la consigne l'exige : si elle contredit le défaut lu, pas de code) puis APRÈS. Par les routes existantes seulement, sur la base jetable `zwadj_e2e`, plus des LECTURES SQL de cette base (`docker exec zwadj-db psql`).
 * La spec n'ASSERTE QUE la préparation : une mesure qui contredit son attente se lit, elle ne s'arrête pas. Chaque ligne `[MESURE …]` imprime le MESURÉ à côté de l'ATTENDU (D290).
 * Patron repris de `docs/preuves/D365/mesures/pieces/regle-du-jour.mesure.ts` (pièce, non modifiée).
 */
const jour = (decalage: number): string => new Date(Date.now() + decalage * 86_400_000).toISOString().slice(0, 10);
const plus = (date: string, n: number): string => new Date(Date.parse(`${date}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const dit = (n: string, mesure: unknown, attendu: unknown) => console.log(`[MESURE ${n}] mesuré : ${JSON.stringify(mesure)} · attendu : ${JSON.stringify(attendu)}`);
const psql = (requete: string): string => execFileSync("docker", ["exec", "zwadj-db", "psql", "-U", "zwadj", "-d", "zwadj_e2e", "-At", "-c", requete], { encoding: "utf8" }).trim();
const issue = (r: { status: number; text: string }) => ({ http: r.status, corps: r.status < 300 ? "(admis)" : r.text.slice(0, 200) });

type Montage = "A" | "B" | "C";

async function salle(montage: Montage) {
  const base = await createPublishedVenue(); // à plusieurs réservations par jour, « Soirée » 20:00 → 02:00
  const jeton = await accessTokenOf(base.pro);
  if (montage !== "B") {
    const matin = await apiCall("POST", `/venues/${base.id}/slot-templates`, jeton, { nameFr: "Matin", nameAr: "صباح", startMinutes: 600, endMinutes: 900, basePriceCents: 9_000_000 });
    expect(matin.status, matin.text).toBe(201);
  }
  if (montage !== "C") {
    const mode = await apiCall("PATCH", `/venues/${base.id}`, jeton, { bookingMode: "SINGLE_SLOT" });
    expect(mode.status, mode.text).toBe(200);
  }
  const lue = await apiCall("GET", `/pro/venues/${base.id}`, jeton);
  expect(lue.status, lue.text).toBe(200);
  const corps = lue.json as { bookingMode: string; slotTemplates: Array<{ id: string; nameFr: string; startMinutes: number; endMinutes: number; isActive: boolean }> };
  const soiree = corps.slotTemplates.find((s) => s.nameFr === "Soirée")!.id;
  dit(`${montage}-salle`, { bookingMode: corps.bookingMode, creneaux: corps.slotTemplates.map((s) => `${s.nameFr} ${s.startMinutes}→${s.endMinutes} actif=${s.isActive}`) }, "montage conforme");

  const statuts = async (route: "pro" | "public", du: string, au: string) => {
    const r = route === "pro" ? await apiCall("GET", `/pro/venues/${base.id}/availability?from=${du}&to=${au}`, jeton) : await apiCall("GET", `/venues/${base.slug}/availability?from=${du}&to=${au}`);
    expect(r.status, r.text).toBe(200);
    const c = r.json as { slots: Array<{ id: string; nameFr: string }>; days: Array<{ date: string; slots: Array<{ slotTemplateId: string; status: string }> }> };
    const nom = new Map(c.slots.map((s) => [s.id, s.nameFr]));
    return Object.fromEntries(c.days.map((d) => [d.date, d.slots.map((s) => `${nom.get(s.slotTemplateId)}=${s.status}`).join(", ")]));
  };
  const ecran = async (du: string, au: string) => ({ pro: await statuts("pro", du, au), public: await statuts("public", du, au) });
  const devis = async (date: string) => {
    const r = await apiCall("POST", `/venues/${base.id}/quotes`, jeton, { eventDate: date, slotTemplateId: soiree, guests: 120 });
    expect(r.status, r.text).toBe(201);
    return r.json as { id: string; totalCents: number; depositCents: number };
  };
  /** La demande par la CONVERSION d'un devis (le parcours sur place). */
  const demande = async (date: string, prenom: string) => {
    const q = await devis(date);
    const r = await apiCall("POST", `/quotes/${q.id}/convert`, jeton, { contactFirstName: prenom, contactLastName: "Mesure", contactPhone: "+213550000011", paymentMethod: "CASH" });
    expect(r.status, r.text).toBeLessThan(300);
    return (r.json as { bookingId: string }).bookingId;
  };
  /** La demande du CLIENT, par sa route ; les montants attendus viennent d'un devis du système, jamais écrits de mémoire. */
  const demandeClient = async (date: string) => {
    const q = await devis(date);
    const client = await createVerifiedAccount("CLIENT");
    const r = await apiCall("POST", `/venues/${base.slug}/bookings`, await accessTokenOf(client), { eventDate: date, slotTemplateId: soiree, guests: 120, paymentMethod: "CASH", contactFirstName: "Cliente", contactLastName: "Mesure", contactPhone: "+213550000012", expectedTotalCents: q.totalCents, expectedDepositCents: q.depositCents });
    expect(r.status, r.text).toBe(201);
    return (r.json as { id: string }).id;
  };
  const accepter = (id: string) => apiCall("POST", `/pro/bookings/${id}/accept`, jeton);
  const bloquer = (startsAt: string, endsAt: string) => apiCall("POST", `/venues/${base.id}/availability-blocks`, jeton, { startsAt, endsAt });
  const ligne = (id: string) => psql(`SELECT 'créneau=' || coalesce(t.name_fr, '∅') || ' (' || coalesce(b.slot_template_id::text = '${soiree}', false) || ' soirée demandée) · nom copié=' || coalesce(b.slot_name_fr, '∅') || ' · jour=' || b.event_date || ' · bornes Alger ' || (b.starts_at AT TIME ZONE 'Africa/Algiers') || ' → ' || (b.ends_at AT TIME ZONE 'Africa/Algiers') || ' · heures du créneau ' || coalesce(t.start_minutes::text, '∅') || '→' || coalesce(t.end_minutes::text, '∅') FROM bookings b LEFT JOIN slot_templates t ON t.id = b.slot_template_id WHERE b.id = '${id}'`);
  return { ecran, demande, demandeClient, accepter, bloquer, ligne };
}

test.beforeAll(() => seedReferentials());

for (const montage of ["A", "B"] as const) {
  test(`D366 — montage ${montage} : ce que porte une demande, l'écran et « Accepter », la pose, l'observation, M7`, async () => {
    const s = await salle(montage);

    // Q — ce que porte une demande d'une salle « une réservation par jour », par les DEUX chemins.
    const q1 = jour(20);
    const q2 = jour(24);
    dit(`${montage}-Q1 (conversion d'un devis)`, s.ligne(await s.demande(q1, "Devis")), `créneau Soirée, jour ${q1}, bornes ${q1} 00:00 → ${plus(q1, 1)} 00:00, heures du créneau 1200→1560`);
    dit(`${montage}-Q2 (demande du client)`, s.ligne(await s.demandeClient(q2)), `les mêmes, au jour ${q2}`);

    // C1 — fermeture du LENDEMAIN de 00:00 à 02:00 sur une soirée en attente.
    const c1 = jour(30);
    const d1 = await s.demande(c1, "NuitDeLaVeille");
    const b1 = await s.bloquer(`${plus(c1, 1)}T00:00`, `${plus(c1, 1)}T02:00`);
    dit(`${montage}-C1 écran`, { pose: issue(b1), ...(await s.ecran(c1, plus(c1, 1))) }, `pose admise ; le ${c1} : Soirée=BLOCKED`);
    dit(`${montage}-C1 Accepter`, issue(await s.accepter(d1)), "AVANT (défaut lu) : admis · APRÈS : 409 BOOKING_BLOCKED_PERIOD");

    // C2 — fermeture le MATIN du jour d'une soirée en attente.
    const c2 = jour(40);
    const d2 = await s.demande(c2, "Matinee");
    const b2 = await s.bloquer(`${c2}T08:00`, `${c2}T09:00`);
    dit(`${montage}-C2 écran`, { pose: issue(b2), ...(await s.ecran(c2, c2)) }, `pose admise ; le ${c2} : aucun créneau BLOCKED`);
    dit(`${montage}-C2 Accepter`, issue(await s.accepter(d2)), "AVANT (défaut lu) : 409 BOOKING_BLOCKED_PERIOD · APRÈS : admis");

    // C3 — la POSE : la soirée acceptée, fermer le lendemain de 00:00 à 02:00 (la question de R-2).
    const c3 = jour(50);
    const d3 = await s.demande(c3, "Acceptee");
    const a3 = await s.accepter(d3);
    expect(a3.status, a3.text).toBeLessThan(300);
    const b3 = await s.bloquer(`${plus(c3, 1)}T00:00`, `${plus(c3, 1)}T02:00`);
    dit(`${montage}-C3 pose sur une soirée acceptée`, { pose: issue(b3), ...(await s.ecran(c3, plus(c3, 1))) }, "AVANT : admise (la soirée acceptée s'affiche alors Bloqué) · APRÈS : 409 AVAILABILITY_BLOCK_CONFLICT");

    // C4 — la POSE : la soirée acceptée, fermer le matin du même jour.
    const c4 = jour(60);
    const d4 = await s.demande(c4, "AccepteeMatin");
    const a4 = await s.accepter(d4);
    expect(a4.status, a4.text).toBeLessThan(300);
    const b4 = await s.bloquer(`${c4}T08:00`, `${c4}T09:00`);
    dit(`${montage}-C4 pose le matin d'une soirée acceptée`, { pose: issue(b4), ...(await s.ecran(c4, c4)) }, "AVANT : 409 AVAILABILITY_BLOCK_CONFLICT · APRÈS : admise, aucun créneau BLOCKED");

    // O1 — OBSERVATION (hors lot, LA-14) : entre DEUX réservations, une soirée du lendemain acceptée et l'écran de la veille.
    const o = jour(70);
    const lendemainAccepte = await s.demande(plus(o, 1), "Lendemain");
    const al = await s.accepter(lendemainAccepte);
    expect(al.status, al.text).toBeLessThan(300);
    const veille = await s.demande(o, "Veille");
    dit(`${montage}-O1 écran de la veille`, await s.ecran(o, plus(o, 1)), `observation : le ${o} montré « BOOKED » à cause de la réservation du ${plus(o, 1)}`);
    dit(`${montage}-O1 Accepter la veille`, issue(await s.accepter(veille)), "observation : admis (les journées stockées ne se recouvrent pas) — inchangé par ce lot");

    // M7 — deux demandes sur le même jour.
    const m = jour(80);
    const m1 = await s.demande(m, "Premiere");
    const m2 = await s.demande(m, "Seconde");
    const am = await s.accepter(m1);
    expect(am.status, am.text).toBeLessThan(300);
    dit(`${montage}-M7`, issue(await s.accepter(m2)), "409 BOOKING_SLOT_TAKEN (l'EXCLUDE de la base), AVANT comme APRÈS");
  });
}

test("D366 — montage C (à plusieurs réservations par jour) : M7, comme à D365", async () => {
  const s = await salle("C");
  const m = jour(12);
  const m1 = await s.demande(m, "Premiere");
  const m2 = await s.demande(m, "Seconde");
  const am = await s.accepter(m1);
  expect(am.status, am.text).toBeLessThan(300);
  dit("C-M7", issue(await s.accepter(m2)), "409 BOOKING_SLOT_TAKEN (l'EXCLUDE de la base), AVANT comme APRÈS");
  const bloc = await s.bloquer(`${plus(m, 1)}T00:00`, `${plus(m, 2)}T00:00`);
  dit("C-M7 bis", { pose: issue(bloc), acceptation: issue(await s.accepter(m2)) }, "journée D+1 : pose admise (règle de D365), acceptation 409 BOOKING_SLOT_TAKEN");
});
