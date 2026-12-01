// Rang 64 (D362, L36-4d) — LA TABLE « entrée ou action → capacité, mode » côté Pro, et sa lecture par `peut()` (R-2, R-3). Module PUR : ni React, ni réseau.
//
// ⛔ L'attendu des ACTIONS vient de l'autorité (`peut` de `@zwadj/types`), jamais d'une liste recopiée ; l'attendu des ENTRÉES est la décision de Ko, Q2 (a), écrite ici UNE fois : un employé ne voit ni « Ma
// salle », ni « Ajouter une salle », ni « Paramètres ». La garde de SOURCE (`staff-access-source-guard.test.ts`) confronte les capacités au serveur.
import { describe, expect, it } from "vitest";
import { STAFF_CAPABILITIES, peut, type StaffRole } from "@zwadj/types";
import { PRO_ACCESS, canUse, type ProAccessId } from "./staff-access";

const IDS = Object.keys(PRO_ACCESS) as ProAccessId[];
const ENTREES = IDS.filter((id) => id.startsWith("nav.") || id.startsWith("menu."));
const ACTIONS = IDS.filter((id) => !ENTREES.includes(id));
const ROLES: StaffRole[] = ["MANAGER", "EMPLOYEE"];

describe("le périmètre parcouru (un « 0 » sur zéro ligne ne mesure rien)", () => {
  it("la table porte les sept entrées et des actions", () => {
    expect([...ENTREES].sort()).toEqual(["menu.addVenue", "menu.settings", "nav.bookings", "nav.calendar", "nav.dashboard", "nav.requests", "nav.venues"]);
    expect(ACTIONS.length).toBeGreaterThanOrEqual(30);
  });
  it("chaque ligne nomme une capacité que le serveur connaît, et un mode lu ou écrit ; une action écrit", () => {
    for (const id of IDS) {
      const ligne = PRO_ACCESS[id];
      expect(Object.prototype.hasOwnProperty.call(STAFF_CAPABILITIES, ligne.capability), id).toBe(true);
      expect(["read", "write"].includes(ligne.mode), id).toBe(true);
    }
    for (const id of ACTIONS) expect(PRO_ACCESS[id].mode, id).toBe("write");
  });
});

describe("R-3, Q2 (a) — ce que chaque rôle voit", () => {
  it("⛔ l'EMPLOYÉ voit le tableau de bord, les demandes, le calendrier et les réservations — et RIEN d'autre", () => {
    expect(ENTREES.filter((id) => canUse("EMPLOYEE", id)).sort()).toEqual(["nav.bookings", "nav.calendar", "nav.dashboard", "nav.requests"]);
  });
  it("⛔ le MANAGER voit tout", () => {
    expect(IDS.filter((id) => !canUse("MANAGER", id))).toEqual([]);
  });
  it("⛔ la couche ÉTEINTE (aucun rôle) : tout, comme aujourd'hui", () => {
    expect(IDS.filter((id) => !canUse(null, id))).toEqual([]);
  });
  it("⛔ chaque ligne se lit par `peut()` : une seule table de droits (jamais recopiée)", () => {
    for (const role of ROLES) for (const id of IDS) expect(canUse(role, id), `${role} ${id}`).toBe(peut(role, PRO_ACCESS[id].capability, PRO_ACCESS[id].mode));
  });
  it("⛔ un identifiant inconnu est refusé à un rôle (fermé par défaut), même à un Manager", () => {
    expect(canUse("MANAGER", "action.inconnue" as ProAccessId)).toBe(false);
    expect(canUse("EMPLOYEE", "toString" as ProAccessId)).toBe(false);
  });
});
