import { describe, expect, it } from "vitest";
import { ADMIN_ACCOUNT_READER, adminAccessVerdict, requiresAdmin } from "./admin-access";

// D370 (rang 72, e3-c, D-9) — le verdict PUR de la relecture du compte sur les routes ADMIN. Un module sans
// dépendance se rejoue en millisecondes : c'est ce qui permet de le neutraliser à chaque passage (D187).

describe("requiresAdmin — la règle « cette route exige ADMIN »", () => {
  it("une liste qui CONTIENT ADMIN l'exige, seule ou avec un autre rôle (MD-8)", () => {
    expect(requiresAdmin(["ADMIN"])).toBe(true);
    expect(requiresAdmin(["ADMIN", "PRO"])).toBe(true);
    expect(requiresAdmin(["PRO", "ADMIN"])).toBe(true);
  });

  it("une liste sans ADMIN, ou vide, ne l'exige pas : aucune lecture ne lui est due (MD-10)", () => {
    expect(requiresAdmin(["PRO"])).toBe(false);
    expect(requiresAdmin(["CLIENT", "PRO"])).toBe(false);
    expect(requiresAdmin([])).toBe(false);
  });
});

describe("adminAccessVerdict — ce que la base dit du compte, jugé contre la liste des rôles de la route", () => {
  it("un ADMIN actif sur une route ADMIN : admis, avec le rôle LU", () => {
    expect(adminAccessVerdict(["ADMIN"], { role: "ADMIN", status: "ACTIVE" })).toEqual({ ok: true, role: "ADMIN" });
  });

  it("rétrogradé (MD-1) : refusé, quel que soit le nouveau rôle", () => {
    expect(adminAccessVerdict(["ADMIN"], { role: "CLIENT", status: "ACTIVE" })).toEqual({ ok: false });
    expect(adminAccessVerdict(["ADMIN"], { role: "PRO", status: "ACTIVE" })).toEqual({ ok: false });
  });

  it("suspendu ou anonymisé (MD-2, MD-3) : refusé, même s'il est encore ADMIN", () => {
    expect(adminAccessVerdict(["ADMIN"], { role: "ADMIN", status: "SUSPENDED" })).toEqual({ ok: false });
    expect(adminAccessVerdict(["ADMIN"], { role: "ADMIN", status: "ANONYMIZED" })).toEqual({ ok: false });
  });

  it("on énumère le permis, pas l'interdit : un statut inconnu est refusé (LA-3)", () => {
    expect(adminAccessVerdict(["ADMIN"], { role: "ADMIN", status: "PENDING_REVIEW" })).toEqual({ ok: false });
    expect(adminAccessVerdict(["ADMIN"], { role: "ADMIN", status: "" })).toEqual({ ok: false });
    expect(adminAccessVerdict(["ADMIN"], { role: "ADMIN", status: "active" })).toEqual({ ok: false });
  });

  it("compte absent (MD-4, MD-13) : refusé", () => {
    expect(adminAccessVerdict(["ADMIN"], null)).toEqual({ ok: false });
  });

  it("un rôle lu hors de l'énumération n'est dans aucune liste : refusé (LA-6)", () => {
    expect(adminAccessVerdict(["ADMIN"], { role: "SUPERUSER", status: "ACTIVE" })).toEqual({ ok: false });
  });

  it("deux rôles (MD-8) : un ADMIN rétrogradé PRO est admis COMME PRO, avec le rôle lu — jamais comme ADMIN ; rétrogradé CLIENT : refusé", () => {
    expect(adminAccessVerdict(["ADMIN", "PRO"], { role: "PRO", status: "ACTIVE" })).toEqual({ ok: true, role: "PRO" });
    expect(adminAccessVerdict(["ADMIN", "PRO"], { role: "ADMIN", status: "ACTIVE" })).toEqual({ ok: true, role: "ADMIN" });
    expect(adminAccessVerdict(["ADMIN", "PRO"], { role: "CLIENT", status: "ACTIVE" })).toEqual({ ok: false });
  });

  it("le refus ne dit PAS pourquoi : le même objet pour toutes les causes (LA-4)", () => {
    const causes = [
      adminAccessVerdict(["ADMIN"], null),
      adminAccessVerdict(["ADMIN"], { role: "CLIENT", status: "ACTIVE" }),
      adminAccessVerdict(["ADMIN"], { role: "ADMIN", status: "SUSPENDED" }),
      adminAccessVerdict(["ADMIN"], { role: "ADMIN", status: "ANONYMIZED" })
    ];
    for (const c of causes) expect(Object.keys(c)).toEqual(["ok"]);
  });

  it("le jeton d'injection du lecteur est une chaîne stable : un test d'intégration le retrouve par son nom", () => {
    expect(ADMIN_ACCOUNT_READER).toBe("ADMIN_ACCOUNT_READER");
  });
});
