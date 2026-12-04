# D366 — correction de la spec r68 APRÈS les rouges (LD-13 efface le message de refus) : le refus se lit sur la RÉPONSE d'« Accepter ». Substitutions comptées, CRLF gardé.
p = "e2e/specs/r68-accepter-heure-ecran.e2e.ts"
b = open(p, "rb").read(); assert b.count(b"\r\n") == b.count(b"\n")
t = b.decode("utf-8").replace("\r\n", "\n")
def sub(a, n):
    global t
    c = t.count(a); assert c == 1, (a[:80], c); t = t.replace(a, n)
sub(" *  · E-1 : le lendemain fermé de 00:00 à 02:00 (« Ma salle », à des heures) : la soirée de D s'affiche « Bloqué », et « Accepter » sa demande est REFUSÉ avec le message du blocage ; le blocage levé depuis le Calendrier, « Accepter » réussit ;",
    " *  · E-1 : le lendemain fermé de 00:00 à 02:00 (« Ma salle », à des heures) : la soirée de D s'affiche « Bloqué », et « Accepter » sa demande est REFUSÉ (409 `BOOKING_BLOCKED_PERIOD`, la demande reste) ; le blocage levé depuis le Calendrier, « Accepter » réussit ;")
sub(" * ⚠ Avant le code : E-1 rougit sur le message de refus (« Accepter » passe), E-2 sur la demande qui reste (« Accepter » refuse). Deux assertions web-first expirées (D323), jamais un plantage.",
    " * ⚠ Avant le code : E-1 rougit sur la réponse d'« Accepter » (201 au lieu d'un refus), E-2 sur la sienne (409 au lieu d'une acceptation). Des assertions, jamais un plantage.\n"
    " * ⛔ LE REFUS SE LIT SUR LA RÉPONSE, PAS SUR UN MESSAGE (corrigé après les rouges, D366) : la relecture de la liste EFFACE aussitôt le message d'un refus d'« Accepter » (défaut au backlog depuis D362, LD-13, hors périmètre) ;\n"
    " * attendre ce message mesurait ce défaut, pas la règle du lot.")
sub("""async function cliquerAccepter(page: Page, prenom: string): Promise<void> {
  await page.goto(`${PRO}/demandes`);
  await ligneDe(page, prenom).getByRole("button", { name: V.requests.accept, exact: true }).click();
}""", """/** Clique « Accepter » dans « Demandes » et rend la RÉPONSE du serveur (statut, code métier). */
async function cliquerAccepter(page: Page, prenom: string): Promise<{ status: number; code: string | undefined }> {
  await page.goto(`${PRO}/demandes`);
  const bouton = ligneDe(page, prenom).getByRole("button", { name: V.requests.accept, exact: true });
  await expect(bouton).toBeVisible({ timeout: 30_000 });
  const reponse = page.waitForResponse((r) => r.request().method() === "POST" && /\/pro\/bookings\/[^/]+\/accept$/.test(new URL(r.url()).pathname));
  await bouton.click();
  const r = await reponse;
  const corps = (await r.json()) as { message?: { code?: string } };
  return { status: r.status(), code: corps.message?.code };
}
const ADMISE = { status: 201, code: undefined };""")
sub("""    // ⛔ « Accepter » refuse, et le dit
    await cliquerAccepter(page, "Nocturne");
    await expect(page.getByText(fr.booking.errors.blockedPeriod, { exact: true })).toBeVisible({ timeout: 30_000 });
    await expect(ligneDe(page, "Nocturne").getByRole("button", { name: V.requests.accept, exact: true })).toHaveCount(1);""",
"""    // ⛔ « Accepter » refuse, et la demande reste en attente
    expect(await cliquerAccepter(page, "Nocturne")).toEqual({ status: 409, code: "BOOKING_BLOCKED_PERIOD" });
    await page.reload();
    await expect(ligneDe(page, "Nocturne").getByRole("button", { name: V.requests.accept, exact: true })).toHaveCount(1, { timeout: 30_000 });""")
sub("""    await expect(marque(page, D)).toHaveClass(/is-requested/, { timeout: 30_000 });
    await cliquerAccepter(page, "Nocturne");
    await acceptee(page, "Nocturne");""", """    await expect(marque(page, D)).toHaveClass(/is-requested/, { timeout: 30_000 });
    expect(await cliquerAccepter(page, "Nocturne")).toEqual(ADMISE);
    await acceptee(page, "Nocturne");""")
sub("""    await cliquerAccepter(page, "Matinal");
    await acceptee(page, "Matinal");
    await expect(page.getByText(fr.booking.errors.blockedPeriod, { exact: true })).toHaveCount(0);""",
"""    expect(await cliquerAccepter(page, "Matinal")).toEqual(ADMISE);
    await acceptee(page, "Matinal");""")
open(p, "wb").write(t.replace("\n", "\r\n").encode("utf-8"))
r = open(p, "rb").read(); print(f"{p} : {len(r)} octets · CRLF {r.count(bytes([13,10]))} · LF nus {r.count(bytes([10])) - r.count(bytes([13,10]))} · blockedPeriod {r.count(b'blockedPeriod')} (attendu 0)")
