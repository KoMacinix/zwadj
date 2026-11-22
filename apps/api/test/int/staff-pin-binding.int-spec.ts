// Intégration — rang 59 (D357, R-1) : LE HACHÉ DU PIN EST LIÉ AU MEMBRE, sur PostgreSQL réel et par les VRAIES routes. CHEMIN D'IDENTITÉ : méthode RENFORCÉE.
//
// ⛔ CE QUE CE FICHIER MESURE : « deux membres de même PIN ont le même haché, et qui lit la base sans le secret voit qui partage un PIN avec qui » (le constat du relecteur, `staff-pin-hasher.ts` l. 29 au rang 58).
//   · deux Managers de DEUX salles reçoivent le MÊME PIN (le tirage est forcé : sur 10 000 valeurs la coïncidence est courante, mais jamais certaine) par la route d'activation (K-14) ; un Manager et un employé de LA
//     MÊME salle, par K-14 et K-15 : leurs `pin_hash` en base DIFFÈRENT, chacun est le HMAC de SON identifiant (l'oracle de `staff-helpers.ts` est écrit à la main, indépendant du hacheur) ;
//   · chacun se connecte par SON PIN (K-23) — le lien ne casse pas la connexion ;
//   · un haché TRANSPLANTÉ d'un membre à un autre ne vaut rien : qui peut ÉCRIRE la base sans le secret ne fabrique pas un PIN en recopiant le haché d'un voisin ;
//   · K-23 vérifie avec l'identifiant LU EN BASE, pas avec la chaîne du corps : un identifiant en MAJUSCULES (accepté par le schéma et par `::uuid`) vérifie le bon PIN. ⚠ Cette garde est VERTE avant ce lot
//     (le hacheur d'avant ignorait l'identifiant) : elle est posée pour que la neutralisation la fasse rougir, pas pour rougir seule.
// ⚠ Les verdicts passent par `expect` de vitest (assertions natives), jamais par `.expect(<statut>)` de supertest (D305, D352).
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { StaffPinHasher } from "../../src/staff/staff-pin-hasher";
import { createTestApp, truncateAll, type TestContext } from "./helpers";
import { Jar, PIN_DE_TEST, activer, codeDe, connecterParPin, creerPro, hacherPin, membreActif, pinDuMembre, pinRendu, posteDe } from "./staff-helpers";

let ctx: TestContext;
beforeAll(async () => {
  ctx = await createTestApp();
});
afterAll(async () => {
  await ctx.app.close();
});
afterEach(() => {
  vi.restoreAllMocks();
});

/** Le tirage est FORCÉ : tous les PIN rendus pendant le test valent `PIN_DE_TEST` (la coïncidence est certaine, pas probable). */
function forcerLeTirage(): void {
  vi.spyOn(ctx.app.get(StaffPinHasher), "generate").mockReturnValue(PIN_DE_TEST);
}

/** Un Manager activé par la VRAIE route, dans sa propre salle ; son PIN est rendu et son pot de cookies porte son appareil. */
async function managerActive(nom: string) {
  const pro = await creerPro(ctx);
  const { res, jar } = await activer(ctx, pro, new Jar(), nom);
  expect(res.status, JSON.stringify(res.body)).toBe(201);
  return { pro, jar, id: (res.body as { member: { id: string } }).member.id, pin: pinRendu(res) };
}

describe("⛔ R-1 — le MÊME PIN, deux membres : deux hachés différents en base", () => {
  it("deux Managers de deux salles, le même PIN rendu par K-14 : `pin_hash` DIFFÈRE, chacun est le HMAC de SON identifiant, et chacun se connecte par son PIN", async () => {
    await truncateAll(ctx.prisma);
    forcerLeTirage();
    const a = await managerActive("Amine");
    const b = await managerActive("Amine");
    expect(a.pin, "précondition : le même PIN a été rendu aux deux").toBe(b.pin);
    expect(a.id, "précondition : deux membres distincts").not.toBe(b.id);

    const hacheA = (await pinDuMembre(ctx.prisma, a.id)).pin_hash;
    const hacheB = (await pinDuMembre(ctx.prisma, b.id)).pin_hash;
    expect(hacheA, "le haché d'un membre n'est pas celui d'un autre, même avec le même PIN").not.toBe(hacheB);
    expect(hacheA).toBe(hacherPin(a.id, PIN_DE_TEST));
    expect(hacheB).toBe(hacherPin(b.id, PIN_DE_TEST));

    const connexionA = await connecterParPin(ctx, a.pro, posteDe(a.jar), a.id, PIN_DE_TEST);
    expect(connexionA.status, JSON.stringify(connexionA.body)).toBe(200);
    const connexionB = await connecterParPin(ctx, b.pro, posteDe(b.jar), b.id, PIN_DE_TEST);
    expect(connexionB.status, JSON.stringify(connexionB.body)).toBe(200);
  });

  it("un Manager et un employé de LA MÊME salle, le même PIN (K-14 puis K-15) : `pin_hash` DIFFÈRE, chacun est le HMAC de son identifiant", async () => {
    await truncateAll(ctx.prisma);
    forcerLeTirage();
    const m = await managerActive("Amine");
    const e = await membreActif(ctx, m.pro, m.jar, "Karim");
    const hacheM = (await pinDuMembre(ctx.prisma, m.id)).pin_hash;
    const hacheE = (await pinDuMembre(ctx.prisma, e.id)).pin_hash;
    expect(hacheE, "précondition : l'employé a reçu un PIN à sa première connexion").not.toBeNull();
    expect(hacheM).not.toBe(hacheE);
    expect(hacheM).toBe(hacherPin(m.id, PIN_DE_TEST));
    expect(hacheE).toBe(hacherPin(e.id, PIN_DE_TEST));
  });
});

describe("⛔ R-1 — un haché ne se TRANSPLANTE pas", () => {
  it("le haché du membre A recopié dans la ligne du membre B (même PIN) : B ne se connecte PAS — 401 `STAFF_INVALID_CREDENTIALS`, l'échec est compté ; A, lui, se connecte toujours", async () => {
    await truncateAll(ctx.prisma);
    forcerLeTirage();
    const a = await managerActive("Amine");
    const b = await managerActive("Amine");
    const hacheA = (await pinDuMembre(ctx.prisma, a.id)).pin_hash;
    await ctx.prisma.$executeRaw`UPDATE pro_staff_members SET pin_hash = ${hacheA} WHERE id = ${b.id}::uuid`;

    const refuse = await connecterParPin(ctx, b.pro, posteDe(b.jar), b.id, PIN_DE_TEST);
    expect(refuse.status, "le haché de A ne vaut rien pour B").toBe(401);
    expect(codeDe(refuse)).toBe("STAFF_INVALID_CREDENTIALS");
    expect((await pinDuMembre(ctx.prisma, b.id)).pin_failed_count, "l'essai est compté comme tout PIN faux").toBe(1);

    const accepte = await connecterParPin(ctx, a.pro, posteDe(a.jar), a.id, PIN_DE_TEST);
    expect(accepte.status, JSON.stringify(accepte.body)).toBe(200);
  });
});

describe("⛔ R-1 — K-23 vérifie avec l'identifiant LU EN BASE (garde posée : verte avant ce lot)", () => {
  it("l'identifiant du corps en MAJUSCULES (un UUID valide pour le schéma et pour `::uuid`) : le bon PIN ouvre la session", async () => {
    await truncateAll(ctx.prisma);
    forcerLeTirage();
    const a = await managerActive("Amine");
    const res = await connecterParPin(ctx, a.pro, posteDe(a.jar), a.id.toUpperCase(), PIN_DE_TEST);
    expect(res.status, JSON.stringify(res.body)).toBe(200);
    expect((res.body as { member: { id: string } }).member.id, "le membre rendu porte l'identifiant de la base, en minuscules").toBe(a.id);
  });
});
