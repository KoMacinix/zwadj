import { execFileSync } from "node:child_process";
import { expect, test } from "@playwright/test";
import { accessTokenOf, apiCall, createPublishedVenue, seedReferentials } from "../../../../../e2e/fixtures/harness";

/**
 * D365 — LA MESURE DE LA RÈGLE DU JOUR : le STOCKAGE des bornes (R-3, avant d'écrire la reconnaissance de la forme) et M1, M2, M3, M7 de D364 avec l'attente NOUVELLE (R-5, R-6). Jouée AVANT le code (M1 à M3 doivent contredire
 * l'attente, M7 la tenir) puis APRÈS (tout doit tenir). Par les routes existantes seulement, sur la base jetable `zwadj_e2e`, plus UNE lecture SQL de cette base (`docker exec zwadj-db psql`) pour le stockage.
 *
 * Reprise de `docs/preuves/D364/mesures/pieces/regle-du-jour.mesure.ts` (pièce, non modifiée) : M4 à M6 (la façon (B), « côté Pro seul ») n'ont plus d'objet. La spec n'ASSERTE QUE la préparation : une mesure qui contredit son attente
 * se lit, elle ne s'arrête pas. Chaque ligne `[MESURE Mn]` imprime le MESURÉ à côté de l'ATTENDU (D290).
 */
const jour = (decalage: number): string => new Date(Date.now() + decalage * 86_400_000).toISOString().slice(0, 10);
const plus = (date: string, n: number): string => new Date(Date.parse(`${date}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const dit = (n: string, mesure: unknown, attendu: unknown) => console.log(`[MESURE ${n}] mesuré : ${JSON.stringify(mesure)} · attendu : ${JSON.stringify(attendu)}`);
const psql = (requete: string): string => execFileSync("docker", ["exec", "zwadj-db", "psql", "-U", "zwadj", "-d", "zwadj_e2e", "-At", "-c", requete], { encoding: "utf8" }).trim();

test.beforeAll(() => seedReferentials());

test("D365 — le stockage des bornes, puis M1 à M3 et M7 avec l'attente nouvelle", async () => {
  const salle = await createPublishedVenue();
  const jeton = await accessTokenOf(salle.pro);
  const matin = await apiCall("POST", `/venues/${salle.id}/slot-templates`, jeton, { nameFr: "Matin", nameAr: "صباح", startMinutes: 600, endMinutes: 900, basePriceCents: 9_000_000 });
  expect(matin.status, matin.text).toBe(201);
  const D = jour(12);
  const D1 = plus(D, 1);
  const D2 = plus(D, 2);
  const lireSalle = await apiCall("GET", `/pro/venues/${salle.id}`, jeton);
  expect(lireSalle.status, lireSalle.text).toBe(200);
  const soiree = (lireSalle.json as { slotTemplates: Array<{ id: string; nameFr: string }> }).slotTemplates.find((s) => s.nameFr === "Soirée")!.id;

  const statuts = async (route: "pro" | "public") => {
    const r = route === "pro" ? await apiCall("GET", `/pro/venues/${salle.id}/availability?from=${D}&to=${D2}`, jeton) : await apiCall("GET", `/venues/${salle.slug}/availability?from=${D}&to=${D2}`);
    expect(r.status, r.text).toBe(200);
    const corps = r.json as { slots: Array<{ id: string; nameFr: string }>; days: Array<{ date: string; slots: Array<{ slotTemplateId: string; status: string }> }> };
    const nom = new Map(corps.slots.map((s) => [s.id, s.nameFr]));
    return Object.fromEntries(corps.days.map((d) => [d.date, d.slots.map((s) => `${nom.get(s.slotTemplateId)}=${s.status}`).join(", ")]));
  };
  const bloquer = (startsAt: string, endsAt: string) => apiCall("POST", `/venues/${salle.id}/availability-blocks`, jeton, { startsAt, endsAt });
  const lever = async (id: string) => {
    const r = await apiCall("DELETE", `/venues/${salle.id}/availability-blocks/${id}`, jeton);
    expect(r.status, r.text).toBeLessThan(300);
  };
  const demandeSoiree = async (prenom: string) => {
    const devis = await apiCall("POST", `/venues/${salle.id}/quotes`, jeton, { eventDate: D, slotTemplateId: soiree, guests: 120 });
    expect(devis.status, devis.text).toBe(201);
    const demande = await apiCall("POST", `/quotes/${(devis.json as { id: string }).id}/convert`, jeton, { contactFirstName: prenom, contactLastName: "Mesure", contactPhone: "+213550000011", paymentMethod: "CASH" });
    expect(demande.status, demande.text).toBeLessThan(300);
    return (demande.json as { bookingId: string }).bookingId;
  };
  const accepter = (id: string) => apiCall("POST", `/pro/bookings/${id}/accept`, jeton);
  const issue = (r: { status: number; text: string }) => ({ http: r.status, corps: r.status < 300 ? "(accepté)" : r.text.slice(0, 220) });

  console.log(`[MESURE] D = ${D}, D+1 = ${D1}, D+2 = ${D2} ; salle MULTI_SLOT, Matin 10:00–15:00, Soirée 20:00–02:00`);
  const premiere = await demandeSoiree("Premiere");
  const seconde = await demandeSoiree("Seconde");
  dit("M0", await statuts("pro"), "tout disponible sauf la soirée de D « REQUESTED » (calibration)");

  // M1 — bloquer D+1, journée entière (minuit → minuit) ; S0 — la ligne telle que PostgreSQL la garde.
  const b1 = await bloquer(`${D1}T00:00`, `${D2}T00:00`);
  const id1 = (b1.json as { id: string }).id;
  dit(
    "S0",
    {
      blocUTC: psql(`SET timezone='UTC'; SELECT blocked_from || ' | ' || blocked_until FROM availability_blocks WHERE id = '${id1}'`),
      blocAlger: psql(`SELECT (blocked_from AT TIME ZONE 'Africa/Algiers') || ' | ' || (blocked_until AT TIME ZONE 'Africa/Algiers') FROM availability_blocks WHERE id = '${id1}'`),
      soireeUTC: psql(`SET timezone='UTC'; SELECT starts_at || ' | ' || ends_at FROM bookings WHERE id = '${premiere}'`)
    },
    `bloc : ${D} 23:00 UTC → ${D1} 23:00 UTC, soit à Alger ${D1} 00:00 → ${D2} 00:00 ; soirée : ${D} 19:00 UTC → ${D1} 01:00 UTC`
  );
  dit("M1", { creation: issue(b1), pro: await statuts("pro"), public: await statuts("public") }, `201 ; D : Soirée REQUESTED, Matin AVAILABLE ; D+1 : BLOCKED ; D+2 : AVAILABLE ; public = pro`);
  // M2 — accepter une soirée de D pendant ce blocage.
  const m2 = await accepter(premiere);
  dit("M2", issue(m2), "accepté (2xx)");
  await lever(id1);
  if (m2.status >= 300) {
    const ok = await accepter(premiere);
    expect(ok.status, ok.text).toBeLessThan(300);
  }
  // M3 — la soirée de D acceptée, bloquer D+1.
  const b3 = await bloquer(`${D1}T00:00`, `${D2}T00:00`);
  dit("M3", { creation: issue(b3), pro: await statuts("pro") }, "201 ; D : Soirée BOOKED, Matin AVAILABLE ; D+1 : BLOCKED");
  if (b3.status < 300) await lever((b3.json as { id: string }).id);
  // M7 — la garantie entre deux réservations (aucun blocage posé), puis avec la journée D+1 posée.
  dit("M7", issue(await accepter(seconde)), "409 BOOKING_SLOT_TAKEN (l'EXCLUDE de la base)");
  const b7 = await bloquer(`${D1}T00:00`, `${D2}T00:00`);
  dit("M7 bis", { creation: issue(b7), acceptation: issue(await accepter(seconde)) }, "après le code : blocage 201, acceptation 409 BOOKING_SLOT_TAKEN ; avant : blocage 409 (M3)");
});
