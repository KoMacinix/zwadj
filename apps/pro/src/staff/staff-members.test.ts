// Rang 70 (D368, L36-4e) — LA LOGIQUE PURE DE LA GESTION DES MEMBRES : lire une réponse du serveur (D120), SÉPARER le membre du secret (R-2 : une seule fonction, pour K-20 et K-21), et ce qu'une ligne offre.
// ⛔ Les valeurs sont des constantes de TEST jetables.
import { describe, expect, it } from "vitest";
import type { StaffMemberListItemDTO } from "@zwadj/types";
import { readMembers, rowKind, splitTemporarySecret } from "./staff-members";

const LIGNE: StaffMemberListItemDTO = {
  id: "44444444-4444-4444-8444-444444444444",
  accountName: "caisse",
  role: "EMPLOYEE",
  state: "ACTIVE",
  lastLoginAt: null,
  createdAt: "2026-12-01T09:00:00.000Z"
};
const SECRET = "KQ7WM3HPZT4C";
const REPONSE = { member: LIGNE, temporaryPassword: SECRET, temporaryPasswordExpiresAt: "2026-12-10T23:30:00.000Z" };

describe("K-19 — lire la liste (D120 : un mauvais type s'affiche, il ne fait pas tomber — on le refuse)", () => {
  it("une liste bien formée est rendue, des objets NEUFS aux six champs", () => {
    const lue = readMembers({ members: [LIGNE] });
    expect(lue).toEqual([LIGNE]);
    expect(lue?.[0]).not.toBe(LIGNE);
  });
  const malFormees: Array<[string, unknown]> = [
    ["rien", undefined],
    ["pas de liste", { members: null }],
    ["un objet", { members: {} }],
    ["un nom qui n'est pas un texte", { members: [{ ...LIGNE, accountName: 42 }] }],
    ["un rôle inconnu", { members: [{ ...LIGNE, role: "ADMIN" }] }],
    ["un état inconnu", { members: [{ ...LIGNE, state: "LOCKED" }] }],
    ["une dernière connexion qui n'est ni nulle ni un texte", { members: [{ ...LIGNE, lastLoginAt: 3 }] }],
    ["sans identifiant", { members: [{ ...LIGNE, id: undefined }] }],
    ["une ligne nulle parmi des bonnes", { members: [LIGNE, null] }]
  ];
  it.each(malFormees)("⛔ %s : refusée (null)", (_nom, reponse) => {
    expect(readMembers(reponse)).toBeNull();
  });
});

describe("⛔ R-2 — LA fonction qui sépare le membre du secret (K-20, K-21)", () => {
  it("rend le membre D'UN CÔTÉ et le secret de L'AUTRE ; le membre ne porte AUCUN champ de secret", () => {
    const separe = splitTemporarySecret(REPONSE);
    expect(separe?.secret).toEqual({ password: SECRET, expiresAt: REPONSE.temporaryPasswordExpiresAt });
    expect(separe?.member).toEqual(LIGNE);
    expect(JSON.stringify(separe?.member).includes(SECRET)).toBe(false);
  });
  it("⛔ même si le serveur glissait le secret DANS le membre, il n'en sort pas : seuls les six champs sont recopiés", () => {
    const piege = { ...REPONSE, member: { ...LIGNE, temporaryPassword: SECRET } };
    expect(JSON.stringify(piege.member).includes(SECRET)).toBe(true);
    expect(JSON.stringify(splitTemporarySecret(piege)?.member).includes(SECRET)).toBe(false);
  });
  const refusees: Array<[string, unknown]> = [
    ["rien", null],
    ["sans mot de passe", { member: LIGNE, temporaryPasswordExpiresAt: "2026-12-10T23:30:00.000Z" }],
    ["un mot de passe vide", { ...REPONSE, temporaryPassword: "" }],
    ["sans échéance", { member: LIGNE, temporaryPassword: SECRET }],
    ["un membre mal formé", { ...REPONSE, member: { id: "x" } }]
  ];
  it.each(refusees)("⛔ %s : refusée (null), jamais un écran du secret vide", (_nom, reponse) => {
    expect(splitTemporarySecret(reponse)).toBeNull();
  });
});

describe("S-305 — ce qu'une ligne offre", () => {
  it("MA ligne : le changement de mot de passe, quel que soit son état", () => {
    expect(rowKind(LIGNE, LIGNE.id)).toBe("own");
    expect(rowKind({ ...LIGNE, state: "DISABLED" }, LIGNE.id)).toBe("own");
  });
  it("un autre membre : les gestes, tant qu'il n'est pas désactivé ; désactivé : rien", () => {
    expect(rowKind(LIGNE, "autre")).toBe("manage");
    expect(rowKind({ ...LIGNE, state: "MUST_CHANGE_PASSWORD" }, "autre")).toBe("manage");
    expect(rowKind({ ...LIGNE, state: "TEMPORARY_EXPIRED" }, "autre")).toBe("manage");
    expect(rowKind({ ...LIGNE, state: "DISABLED" }, "autre")).toBe("none");
  });
  it("⛔ sans identifiant de soi (rien n'a identifié le responsable), AUCUNE ligne n'offre les gestes", () => {
    expect(rowKind(LIGNE, null)).toBe("none");
  });
});
