// Rang 71 (D369, L36-3c, (D), S-402) — la LOGIQUE PURE du portillon et le MOT DE PASSE TEMPORAIRE NON NOTÉ : quand l'application se COUVRE pendant qu'un temporaire est à l'écran, le portillon garde une marque — le
// responsable qui le regardait et le NOM du membre, JAMAIS le secret (ME-1) — pour que la carte le DISE à ce responsable, et à lui seul, quand il revient.
//
// ⛔ Ce qui est mesuré (MD-D1 à MD-D6, MD-D9 de `docs/preuves/D369/modes-de-defaillance.md`) : chaque façon de se couvrir (« Verrouiller », le refus de session, l'inactivité lue par K-17, une panne de K-17, un autre membre
// vu ailleurs) pose la marque ; un temporaire NOTÉ n'en pose aucune ; le MÊME responsable la retrouve, un AUTRE l'efface ; la phrase qui a servi l'efface ; un autre compte, ou la couche éteinte, repart de rien ; une lecture
// qui n'apporte rien rend le MÊME état (LB-15).
// ⛔ D187 : rejoué en millisecondes, sans React ni réseau. Chaque verdict en assertion NATIVE (D304, D352). ⚠ Avant le code, les événements neufs n'existent pas : le réducteur rend `undefined` — chaque pas est donc
// EXIGÉ par une assertion (`expect.fail`), jamais laissé planter sur l'état suivant.
import { describe, expect, it } from "vitest";
import type { StaffMemberDTO, StaffSessionStateDTO } from "@zwadj/types";
import { initialStaffState, staffLayerReducer, type StaffLayerEvent, type StaffLayerState } from "./staff-layer-state";

const A: StaffMemberDTO = { id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", accountName: "Amine responsable", role: "MANAGER", mustChangePassword: false };
const C: StaffMemberDTO = { id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc", accountName: "Chafia responsable", role: "MANAGER", mustChangePassword: false };
const NOUVEAU = "Yacine accueil";
const stateDto = (over: Partial<StaffSessionStateDTO> = {}): StaffSessionStateDTO => ({ enabled: true, member: null, knownMembers: [], ...over });

/** Les événements neufs du lot, tels que le code doit les connaître (avant le code, le réducteur les ignore et rend `undefined`). */
const montre = (memberName: string | null) => ({ type: "temporary-shown", memberName }) as unknown as StaffLayerEvent;
const phraseServie = () => ({ type: "unnoted-dismissed" }) as unknown as StaffLayerEvent;

/** Un état ATTEINT PAR LES ÉVÉNEMENTS, pas à pas : un pas que le réducteur ne sait pas jouer est un ÉCHEC D'ASSERTION. */
function apres(...events: StaffLayerEvent[]): StaffLayerState {
  let s = initialStaffState("compte-1");
  for (const e of events) {
    const suivant = staffLayerReducer(s, e) as StaffLayerState | undefined;
    if (suivant === undefined) expect.fail(`le réducteur ne sait pas jouer l'événement « ${(e as { type: string }).type} »`);
    s = suivant;
  }
  return s;
}

/** Le responsable A, actif, devant le temporaire de NOUVEAU. */
const devantLeTemporaire: StaffLayerEvent[] = [{ type: "read", dto: stateDto({ member: A }) }, montre(NOUVEAU)];

/** La marque, lue sans supposer qu'elle existe (avant le code, la clé n'existe pas). */
const marque = (s: StaffLayerState) => (s as unknown as { unnotedTemporary?: unknown }).unnotedTemporary ?? null;
const aLEcran = (s: StaffLayerState) => (s as unknown as { temporaryOnScreen?: unknown }).temporaryOnScreen ?? null;

describe("⛔ (D) — l'application se COUVRE pendant qu'un temporaire est à l'écran : la marque, jamais le secret", () => {
  it("U-1 ⛔ MD-D2 — « Verrouiller » : la marque porte le responsable et le NOM du membre ; plus rien n'est « à l'écran »", () => {
    const s = apres(...devantLeTemporaire, { type: "lock" });
    expect(s.phase).toBe("entry");
    expect(marque(s)).toEqual({ managerId: A.id, memberName: NOUVEAU });
    expect(aLEcran(s)).toBeNull();
  });

  it("U-2 ⛔ MD-D3 — le REFUS de session (401) : la même marque", () => {
    const s = apres(...devantLeTemporaire, { type: "refused" });
    expect(s.phase).toBe("entry");
    expect(marque(s)).toEqual({ managerId: A.id, memberName: NOUVEAU });
  });

  it("U-3 ⛔ MD-D1 — l'INACTIVITÉ lue par K-17 (plus personne) : la même marque", () => {
    const s = apres(...devantLeTemporaire, { type: "read", dto: stateDto({ member: null }) });
    expect(s.phase).toBe("entry");
    expect(marque(s)).toEqual({ managerId: A.id, memberName: NOUVEAU });
  });

  it("U-4 — une PANNE de K-17 (l'application masquée sous « indisponible ») et un AUTRE membre vu ailleurs (ME-4) : la même marque", () => {
    expect(marque(apres(...devantLeTemporaire, { type: "read-failed" }))).toEqual({ managerId: A.id, memberName: NOUVEAU });
    expect(marque(apres(...devantLeTemporaire, { type: "read", dto: stateDto({ member: C }) }))).toEqual({ managerId: A.id, memberName: NOUVEAU });
  });

  it("U-5 ⛔ MD-D6 — le temporaire NOTÉ avant le verrou (l'écran du secret l'a rendu : `null`) : AUCUNE marque", () => {
    const s = apres(...devantLeTemporaire, montre(null), { type: "lock" });
    expect(marque(s)).toBeNull();
  });

  it("U-6 ⛔ MD-D9 — la marque ne porte qu'un IDENTIFIANT et un NOM : deux chaînes, aucune autre clé (jamais le secret)", () => {
    const m = marque(apres(...devantLeTemporaire, { type: "lock" })) as Record<string, unknown> | null;
    expect(m === null ? null : Object.keys(m).sort()).toEqual(["managerId", "memberName"]);
    expect(Object.values(m ?? {}).every((v) => typeof v === "string")).toBe(true);
  });
});

describe("⛔ (D) — à qui la marque appartient", () => {
  it("U-7 ⛔ MD-D4 — le MÊME responsable revient (par le PIN) : la marque reste, pour lui", () => {
    const s = apres(...devantLeTemporaire, { type: "lock" }, { type: "adopt", member: A });
    expect(s.phase).toBe("active");
    expect(marque(s)).toEqual({ managerId: A.id, memberName: NOUVEAU });
  });

  it("U-8 ⛔ MD-D5 — un AUTRE membre prend le poste : la marque est EFFACÉE, et ne revient pas au premier responsable", () => {
    const autre = apres(...devantLeTemporaire, { type: "lock" }, { type: "adopt", member: C });
    expect(marque(autre)).toBeNull();
    const retour = staffLayerReducer(staffLayerReducer(autre, { type: "lock" }), { type: "adopt", member: A });
    expect(marque(retour)).toBeNull();
  });

  it("U-9 ⛔ MD-D8 — la phrase a servi (le geste suivant confirmé) : la marque est effacée", () => {
    const s = apres(...devantLeTemporaire, { type: "lock" }, { type: "adopt", member: A }, phraseServie());
    expect(marque(s)).toBeNull();
  });

  it("U-10 — un AUTRE compte, ou la couche ÉTEINTE : on repart de rien", () => {
    const verrouille = apres(...devantLeTemporaire, { type: "lock" });
    expect(marque(staffLayerReducer(verrouille, { type: "owner", ownerId: "compte-2" }))).toBeNull();
    expect(marque(staffLayerReducer(verrouille, { type: "read", dto: stateDto({ enabled: false }) }))).toBeNull();
  });

  it("U-11 — LB-15 : une lecture qui n'apporte rien rend le MÊME objet, marque posée comprise (pas de rendu toutes les 30 s)", () => {
    const actif = apres(...devantLeTemporaire, { type: "lock" }, { type: "adopt", member: A });
    expect(staffLayerReducer(actif, { type: "read", dto: stateDto({ member: A }) })).toBe(actif);
    const neuf = apres(...devantLeTemporaire);
    expect(staffLayerReducer(neuf, montre(NOUVEAU)), "le même nom montré deux fois ne change rien").toBe(neuf);
  });
});
