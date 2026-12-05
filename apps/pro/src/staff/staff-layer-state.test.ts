// Rang 61 (D359, L36-4a) — la LOGIQUE PURE du portillon du personnel : les états de la couche, les transitions, la numérotation des lectures de K-17 (ME-12), le propriétaire du brouillon (R-4, S-313).
//
// ⛔ D187 : une garde du chemin d'identité vit dans un module sans dépendance — ce fichier la rejoue en millisecondes, sans React, sans réseau. Chaque verdict s'écrit en assertion NATIVE (`toBe`, `toEqual`) :
// une garde qui ne rougit que par un matcher jest-dom ou une requête de Testing Library n'est pas une morsure (D304, D316, D352).
import { describe, expect, it } from "vitest";
import type { StaffKnownMemberDTO, StaffMemberDTO, StaffSessionStateDTO } from "@zwadj/types";
import {
  STAFF_POLL_INTERVAL_MS,
  createOperationClock,
  draftOwnerOf,
  entryKindOf,
  initialStaffState,
  isGateOpen,
  isLockedState,
  keepsChildrenMounted,
  shouldPollStaff,
  staffLayerReducer,
  type StaffLayerState
} from "./staff-layer-state";

const A: StaffMemberDTO = { id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", accountName: "Amine", role: "MANAGER", mustChangePassword: false };
const B: StaffMemberDTO = { id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb", accountName: "Bahia", role: "EMPLOYEE", mustChangePassword: false };
const knownOf = (m: StaffMemberDTO): StaffKnownMemberDTO => ({ id: m.id, accountName: m.accountName, role: m.role });
const stateDto = (over: Partial<StaffSessionStateDTO> = {}): StaffSessionStateDTO => ({ enabled: true, member: null, knownMembers: [], ...over });

/** Un état du portillon pour un compte donné, atteint PAR LES ÉVÉNEMENTS (jamais fabriqué à la main : un état impossible ne prouve rien). */
function after(...events: Parameters<typeof staffLayerReducer>[1][]): StaffLayerState {
  return events.reduce<StaffLayerState>(staffLayerReducer, initialStaffState("compte-1"));
}

describe("les états de départ", () => {
  it("sans compte PRO, le portillon est « inactif » : il ne lit rien et ne s'ouvre pas", () => {
    const s = initialStaffState(null);
    expect(s.phase).toBe("idle");
    expect(isGateOpen(s)).toBe(false);
  });
  it("avec un compte PRO, il part de « chargement » : aucun enfant (ME-16)", () => {
    const s = initialStaffState("compte-1");
    expect(s.phase).toBe("loading");
    expect(isGateOpen(s)).toBe(false);
    expect(keepsChildrenMounted(s)).toBe(false);
  });
  it("un changement de compte repart de zéro : l'état d'un compte n'appartient qu'à lui (MD-ADM-10, LA-23)", () => {
    const connecte = after({ type: "read", dto: stateDto({ member: A, knownMembers: [knownOf(A)] }) });
    expect(connecte.phase).toBe("active");
    const autre = staffLayerReducer(connecte, { type: "owner", ownerId: "compte-2" });
    expect(autre.phase).toBe("loading");
    expect(autre.ownerId).toBe("compte-2");
    expect(autre.member).toBeNull();
    expect(autre.lastMemberId).toBeNull();
    expect(autre.shown).toBe(false);
  });
  it("le MÊME compte relu ne remet rien à zéro", () => {
    const connecte = after({ type: "read", dto: stateDto({ member: A }) });
    expect(staffLayerReducer(connecte, { type: "owner", ownerId: "compte-1" })).toBe(connecte);
  });
  it("la déconnexion du compte rend le portillon « inactif »", () => {
    const connecte = after({ type: "read", dto: stateDto({ member: A }) });
    expect(staffLayerReducer(connecte, { type: "owner", ownerId: null }).phase).toBe("idle");
  });
});

describe("la lecture de K-17 (ME-7, R-5)", () => {
  it("couche éteinte : « éteint », la garde est ouverte, aucun membre", () => {
    const s = after({ type: "read", dto: stateDto({ enabled: false }) });
    expect(s.phase).toBe("off");
    expect(isGateOpen(s)).toBe(true);
    expect(s.member).toBeNull();
  });
  it("couche allumée, aucun membre, aucun poste reconnu : l'écran du mot de passe", () => {
    const s = after({ type: "read", dto: stateDto() });
    expect(s.phase).toBe("entry");
    expect(entryKindOf(s)).toBe("password");
    expect(isGateOpen(s)).toBe(false);
  });
  it("couche allumée, aucun membre, des membres reconnus : l'état « PIN » (S-310 : le lot a lui rend l'écran du mot de passe, le lot b le sien)", () => {
    const s = after({ type: "read", dto: stateDto({ knownMembers: [knownOf(A), knownOf(B)] }) });
    expect(s.phase).toBe("entry");
    expect(entryKindOf(s)).toBe("pin");
    expect(s.knownMembers.map((m) => m.id)).toEqual([A.id, B.id]);
  });
  it("un membre sans rien à changer : « actif », la garde est ouverte", () => {
    const s = after({ type: "read", dto: stateDto({ member: A, knownMembers: [knownOf(A)] }) });
    expect(s.phase).toBe("active");
    expect(isGateOpen(s)).toBe(true);
    expect(s.member?.id).toBe(A.id);
    expect(s.lastMemberId).toBe(A.id);
  });
  it("un membre dont le mot de passe est à changer : « changement obligatoire », la garde reste FERMÉE", () => {
    const s = after({ type: "read", dto: stateDto({ member: { ...A, mustChangePassword: true } }) });
    expect(s.phase).toBe("must-change");
    expect(isGateOpen(s)).toBe(false);
  });
  it("⛔ UNE PANNE DE K-17 N'EST JAMAIS LUE « ÉTEINT » : l'état « inconnu », la garde reste fermée (S-295, R-5)", () => {
    const s = after({ type: "read-failed" });
    expect(s.phase).toBe("unknown");
    expect(s.phase).not.toBe("off");
    expect(isGateOpen(s)).toBe(false);
  });
  it("une panne après une couche éteinte la FERME : on ne reste pas ouvert sur une panne", () => {
    const s = after({ type: "read", dto: stateDto({ enabled: false }) }, { type: "read-failed" });
    expect(s.phase).toBe("unknown");
    expect(isGateOpen(s)).toBe(false);
  });
  it("une relecture nouvelle, après « inconnu », repart de « chargement » (retry)", () => {
    const s = after({ type: "read-failed" }, { type: "retry" });
    expect(s.phase).toBe("loading");
  });
  it("une lecture qui ne dit pas « allumée » et rend un membre n'invente pas de couche : « éteint », sans membre", () => {
    const s = after({ type: "read", dto: stateDto({ enabled: false, member: A, knownMembers: [knownOf(A)] }) });
    expect(s.phase).toBe("off");
    expect(s.member).toBeNull();
    expect(s.knownMembers).toEqual([]);
  });
});

describe("le refus 401 `STAFF_SESSION_REQUIRED` (S-296, ME-13, ME-14)", () => {
  it("un membre actif est mis hors de l'application : « entrée », sans membre, et l'application reste MONTÉE (S-311)", () => {
    const s = after({ type: "read", dto: stateDto({ member: A, knownMembers: [knownOf(A)] }) }, { type: "refused" });
    expect(s.phase).toBe("entry");
    expect(s.member).toBeNull();
    expect(isGateOpen(s)).toBe(false);
    expect(keepsChildrenMounted(s)).toBe(true);
  });
  it("couche éteinte puis allumée depuis un autre poste : le refus fait passer à « entrée », jamais « éteint » (ME-13)", () => {
    const s = after({ type: "read", dto: stateDto({ enabled: false }) }, { type: "refused" });
    expect(s.phase).toBe("entry");
    expect(entryKindOf(s)).toBe("password");
    expect(keepsChildrenMounted(s)).toBe(true);
  });
  it("pendant le chargement ou une panne, un refus ne change rien (il n'y a rien à fermer)", () => {
    expect(after({ type: "refused" }).phase).toBe("loading");
    expect(after({ type: "read-failed" }, { type: "refused" }).phase).toBe("unknown");
  });
  it("ce n'est PAS un message : le refus ne laisse aucun texte d'erreur dans l'état", () => {
    const s = after({ type: "read", dto: stateDto({ member: A }) }, { type: "refused" });
    // ⛔ Rang 71 (D369, (D), S-402) — deux clés de plus (fichier MODIFIÉ, déclaré) : `temporaryOnScreen` et `unnotedTemporary` portent le NOM d'un membre, jamais un texte d'erreur ni un secret.
    expect(Object.keys(s).sort()).toEqual(["epoch", "knownMembers", "lastMemberId", "lastRole", "member", "ownerId", "phase", "shown", "sticky", "temporaryOnScreen", "unnotedTemporary"]);
  });
  it("la lecture qui suit rend le MÊME membre : on retrouve l'application (le 401 était passager), même époque", () => {
    const refuse = after({ type: "read", dto: stateDto({ member: A, knownMembers: [knownOf(A)] }) }, { type: "refused" });
    const retrouve = staffLayerReducer(refuse, { type: "read", dto: stateDto({ member: A, knownMembers: [knownOf(A)] }) });
    expect(retrouve.phase).toBe("active");
    expect(retrouve.epoch).toBe(refuse.epoch);
  });
  it("la lecture qui suit rend un AUTRE membre (une autre fenêtre) : on n'adopte PAS, il faut s'identifier (ME-4)", () => {
    const refuse = after({ type: "read", dto: stateDto({ member: A, knownMembers: [knownOf(A)] }) }, { type: "refused" });
    const autre = staffLayerReducer(refuse, { type: "read", dto: stateDto({ member: B, knownMembers: [knownOf(A), knownOf(B)] }) });
    expect(autre.phase).toBe("entry");
    expect(autre.member).toBeNull();
    expect(autre.knownMembers.map((m) => m.id)).toEqual([A.id, B.id]);
  });
});

describe("l'adoption d'un membre (la connexion aboutie) et l'époque (S-313)", () => {
  it("le premier membre adopté : actif, même époque", () => {
    const s = after({ type: "read", dto: stateDto() }, { type: "adopt", member: A });
    expect(s.phase).toBe("active");
    expect(s.epoch).toBe(0);
    expect(s.lastMemberId).toBe(A.id);
  });
  it("un membre dont le mot de passe est à changer : « changement obligatoire »", () => {
    const s = after({ type: "read", dto: stateDto() }, { type: "adopt", member: { ...A, mustChangePassword: true } });
    expect(s.phase).toBe("must-change");
  });
  it("⛔ UN AUTRE MEMBRE prend la place : l'époque AVANCE (l'application est remontée, la saisie du précédent ne survit pas)", () => {
    const refuse = after({ type: "read", dto: stateDto({ member: A }) }, { type: "refused" });
    const b = staffLayerReducer(refuse, { type: "adopt", member: B });
    expect(b.phase).toBe("active");
    expect(b.epoch).toBe(refuse.epoch + 1);
    expect(b.lastMemberId).toBe(B.id);
  });
  it("LE MÊME membre qui revient : l'époque ne bouge pas (tout reprend, DR5)", () => {
    const refuse = after({ type: "read", dto: stateDto({ member: A }) }, { type: "refused" });
    const a = staffLayerReducer(refuse, { type: "adopt", member: A });
    expect(a.epoch).toBe(refuse.epoch);
  });
});

describe("« Verrouiller » (le geste voulu, P8, S-313)", () => {
  it("met dehors, remonte l'application à la prochaine ouverture (l'époque avance) et EMPÊCHE qu'une lecture rende l'accès sans identification", () => {
    const actif = after({ type: "read", dto: stateDto({ member: A, knownMembers: [knownOf(A)] }) });
    const verrouille = staffLayerReducer(actif, { type: "lock" });
    expect(verrouille.phase).toBe("entry");
    expect(verrouille.member).toBeNull();
    expect(verrouille.epoch).toBe(actif.epoch + 1);
    // une lecture qui voit encore le membre (K-16 a échoué, ou une autre fenêtre) ne rouvre RIEN
    const relu = staffLayerReducer(verrouille, { type: "read", dto: stateDto({ member: A, knownMembers: [knownOf(A)] }) });
    expect(relu.phase).toBe("entry");
    expect(relu.member).toBeNull();
    expect(isGateOpen(relu)).toBe(false);
  });
  it("l'identification de nouveau (adoption) lève le verrou", () => {
    const actif = after({ type: "read", dto: stateDto({ member: A }) }, { type: "lock" });
    const s = staffLayerReducer(actif, { type: "adopt", member: A });
    expect(s.phase).toBe("active");
    expect(s.sticky).toBe(false);
  });
  it("sans session ouverte (chargement, entrée, panne), il ne change rien", () => {
    const entree = after({ type: "read", dto: stateDto() });
    expect(staffLayerReducer(entree, { type: "lock" })).toBe(entree);
  });
});

describe("une lecture qui arrive pendant qu'un secret est à l'écran n'adopte PAS le membre (ME-1, LA-19)", () => {
  it("« retenir » : le membre rendu par K-17 ne rouvre pas la garde tant que l'écran du secret n'a pas été acquitté", () => {
    const entree = after({ type: "read", dto: stateDto() });
    const relu = staffLayerReducer(entree, { type: "read", dto: stateDto({ member: A, knownMembers: [knownOf(A)] }), hold: true });
    expect(relu.phase).toBe("entry");
    expect(isGateOpen(relu)).toBe(false);
    expect(relu.knownMembers.map((m) => m.id)).toEqual([A.id]);
  });
  it("sans « retenir », la même lecture adopte (c'est le démarrage d'une page rechargée avec une session vivante)", () => {
    const entree = after({ type: "read", dto: stateDto() });
    expect(staffLayerReducer(entree, { type: "read", dto: stateDto({ member: A }) }).phase).toBe("active");
  });
});

describe("ce que la garde garde MONTÉ (S-311)", () => {
  it("avant d'avoir jamais montré l'application, une entrée ou un changement obligatoire n'en monte aucun enfant", () => {
    expect(keepsChildrenMounted(after({ type: "read", dto: stateDto() }))).toBe(false);
    expect(keepsChildrenMounted(after({ type: "read", dto: stateDto({ member: { ...A, mustChangePassword: true } }) }))).toBe(false);
    expect(keepsChildrenMounted(after({ type: "read-failed" }))).toBe(false);
  });
  it("une fois montrée, l'application reste montée sous une entrée, un changement obligatoire ou une panne", () => {
    const actif = after({ type: "read", dto: stateDto({ member: A }) });
    expect(keepsChildrenMounted(actif)).toBe(true);
    expect(keepsChildrenMounted(staffLayerReducer(actif, { type: "refused" }))).toBe(true);
    expect(keepsChildrenMounted(staffLayerReducer(actif, { type: "read-failed" }))).toBe(true);
  });
  it("un autre compte ne garde rien de l'application du précédent", () => {
    const actif = after({ type: "read", dto: stateDto({ member: A }) });
    expect(keepsChildrenMounted(staffLayerReducer(actif, { type: "owner", ownerId: "compte-2" }))).toBe(false);
  });
});

describe("le PROPRIÉTAIRE du brouillon (R-4, S-299, S-313) : (compte, dernier membre actif, époque)", () => {
  it("le propriétaire DÉPEND du compte, du membre et de l'époque — et de rien d'autre", () => {
    const a = after({ type: "read", dto: stateDto({ member: A }) });
    const b = after({ type: "read", dto: stateDto({ member: B }) });
    expect(draftOwnerOf(a)).not.toBe(draftOwnerOf(b));
    expect(draftOwnerOf(staffLayerReducer(a, { type: "owner", ownerId: "compte-2" }))).not.toBe(draftOwnerOf(a));
    expect(draftOwnerOf(staffLayerReducer(a, { type: "lock" }))).not.toBe(draftOwnerOf(a));
  });
  it("⛔ deux comptes communs, le MÊME membre et la même époque : deux propriétaires (le brouillon d'un compte n'est jamais rendu à un autre, D345)", () => {
    const unCompte = (compte: string) => staffLayerReducer(initialStaffState(compte), { type: "read", dto: stateDto({ member: A }) });
    expect(unCompte("compte-1").lastMemberId).toBe(unCompte("compte-2").lastMemberId);
    expect(unCompte("compte-1").epoch).toBe(unCompte("compte-2").epoch);
    expect(draftOwnerOf(unCompte("compte-1"))).not.toBe(draftOwnerOf(unCompte("compte-2")));
  });
  it("⛔ le 401 (et plus tard l'inactivité) NE change PAS le propriétaire : le même membre retrouve son brouillon (DR5)", () => {
    const a = after({ type: "read", dto: stateDto({ member: A }) });
    const refuse = staffLayerReducer(a, { type: "refused" });
    expect(draftOwnerOf(refuse)).toBe(draftOwnerOf(a));
    expect(draftOwnerOf(staffLayerReducer(refuse, { type: "adopt", member: A }))).toBe(draftOwnerOf(a));
  });
  it("⛔ un AUTRE membre qui s'identifie change le propriétaire : le brouillon du précédent ne lui est pas rendu", () => {
    const a = after({ type: "read", dto: stateDto({ member: A }) });
    const refuse = staffLayerReducer(a, { type: "refused" });
    expect(draftOwnerOf(staffLayerReducer(refuse, { type: "adopt", member: B }))).not.toBe(draftOwnerOf(a));
  });
  it("couche éteinte : le propriétaire est celui du compte seul, et il ne bouge pas (l'application est celle d'hier)", () => {
    const off = after({ type: "read", dto: stateDto({ enabled: false }) });
    expect(draftOwnerOf(off)).toBe(draftOwnerOf(after({ type: "read", dto: stateDto({ enabled: false }) })));
    expect(draftOwnerOf(off)).toBe(draftOwnerOf(initialStaffState("compte-1")));
  });
});

describe("l'horloge des opérations (ME-12) : une réponse plus ancienne ne l'emporte jamais sur une plus récente", () => {
  it("une opération démarrée plus tard rend la précédente périmée", () => {
    const clock = createOperationClock();
    const first = clock.begin();
    expect(clock.isCurrent(first)).toBe(true);
    const second = clock.begin();
    expect(second).toBeGreaterThan(first);
    expect(clock.isCurrent(first)).toBe(false);
    expect(clock.isCurrent(second)).toBe(true);
  });
  it("deux horloges sont indépendantes (aucun état partagé de module)", () => {
    const a = createOperationClock();
    const b = createOperationClock();
    const t = a.begin();
    b.begin();
    b.begin();
    expect(a.isCurrent(t)).toBe(true);
  });
});

// ── Rang 62 (D360, L36-4b) ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

describe("⛔ ME-4 — une lecture qui rend un AUTRE membre alors que l'application a été montrée efface le brouillon du premier (LB-14)", () => {
  const verrouille = () => after({ type: "read", dto: stateDto({ member: A, knownMembers: [knownOf(A)] }) }, { type: "refused" });
  it("l'époque AVANCE, donc le propriétaire du brouillon change — et l'état n'adopte pas l'autre membre", () => {
    const avant = verrouille();
    const autre = staffLayerReducer(avant, { type: "read", dto: stateDto({ member: B, knownMembers: [knownOf(A), knownOf(B)] }) });
    expect(autre.phase).toBe("entry");
    expect(autre.member).toBeNull();
    expect(autre.epoch).toBe(avant.epoch + 1);
    expect(draftOwnerOf(autre)).not.toBe(draftOwnerOf(avant));
  });
  it("⛔ après quoi A qui revient par son PIN ne retrouve PAS le brouillon d'avant (le serveur attribuait ses gestes à B)", () => {
    const avant = verrouille();
    const autre = staffLayerReducer(avant, { type: "read", dto: stateDto({ member: B, knownMembers: [knownOf(A), knownOf(B)] }) });
    const retour = staffLayerReducer(autre, { type: "adopt", member: A });
    expect(retour.phase).toBe("active");
    expect(draftOwnerOf(retour)).not.toBe(draftOwnerOf(avant));
  });
  it("contre-épreuve : une lecture qui rend le MÊME membre ne touche ni à l'époque ni au propriétaire", () => {
    const avant = verrouille();
    const meme = staffLayerReducer(avant, { type: "read", dto: stateDto({ member: A, knownMembers: [knownOf(A)] }) });
    expect(meme.epoch).toBe(avant.epoch);
    expect(draftOwnerOf(meme)).toBe(draftOwnerOf(avant));
  });
});

describe("⛔ une lecture qui n'apporte rien rend le MÊME état — l'interrogation toutes les 30 s ne re-rend pas la coquille (LB-15)", () => {
  const actif = () => after({ type: "read", dto: stateDto({ member: A, knownMembers: [knownOf(A), knownOf(B)] }) });
  it("même membre, mêmes membres reconnus : exactement le même objet", () => {
    const s = actif();
    expect(staffLayerReducer(s, { type: "read", dto: stateDto({ member: { ...A }, knownMembers: [{ ...knownOf(A) }, { ...knownOf(B) }] }) })).toBe(s);
  });
  it("un membre reconnu de plus : un état NEUF", () => {
    const s = actif();
    const c = { id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc", accountName: "Chérif", role: "EMPLOYEE" as const };
    const relu = staffLayerReducer(s, { type: "read", dto: stateDto({ member: A, knownMembers: [knownOf(A), knownOf(B), c] }) });
    expect(relu).not.toBe(s);
    expect(relu.knownMembers.length).toBe(3);
  });
  it("le mot de passe du membre devient « à changer » : un état NEUF, dans la phase du changement obligatoire", () => {
    const s = actif();
    const relu = staffLayerReducer(s, { type: "read", dto: stateDto({ member: { ...A, mustChangePassword: true }, knownMembers: [knownOf(A), knownOf(B)] }) });
    expect(relu).not.toBe(s);
    expect(relu.phase).toBe("must-change");
  });
  it("le rôle ou le nom du membre change : un état NEUF", () => {
    const s = actif();
    expect(staffLayerReducer(s, { type: "read", dto: stateDto({ member: { ...A, role: "EMPLOYEE" }, knownMembers: [knownOf(A), knownOf(B)] }) })).not.toBe(s);
    expect(staffLayerReducer(s, { type: "read", dto: stateDto({ member: { ...A, accountName: "Amina" }, knownMembers: [knownOf(A), knownOf(B)] }) })).not.toBe(s);
  });
  it("une session qui n'existe plus : un état NEUF, couvert", () => {
    const s = actif();
    const relu = staffLayerReducer(s, { type: "read", dto: stateDto({ member: null, knownMembers: [knownOf(A), knownOf(B)] }) });
    expect(relu).not.toBe(s);
    expect(relu.phase).toBe("entry");
    expect(isLockedState(relu)).toBe(true);
  });
});

describe("S-297, S-323 — qui interroge K-17, et à quelle période", () => {
  it("la période est de 30 secondes (cadrage D358, S-297) — UNE constante, que la garde de source confronte au fournisseur", () => {
    expect(STAFF_POLL_INTERVAL_MS).toBe(30_000);
  });
  it("⛔ seuls les états où UN MEMBRE est identifié interrogent : actif et changement obligatoire ; ni l'inactif, ni le chargement, ni la couche éteinte, ni la panne, ni l'entrée", () => {
    const etats: [string, StaffLayerState, boolean][] = [
      ["inactif", initialStaffState(null), false],
      ["chargement", initialStaffState("compte-1"), false],
      ["couche éteinte", after({ type: "read", dto: stateDto({ enabled: false }) }), false],
      ["panne", after({ type: "read-failed" }), false],
      ["entrée", after({ type: "read", dto: stateDto() }), false],
      ["verrouillé", after({ type: "read", dto: stateDto({ member: A }) }, { type: "refused" }), false],
      ["actif", after({ type: "read", dto: stateDto({ member: A }) }), true],
      ["changement obligatoire", after({ type: "read", dto: stateDto({ member: { ...A, mustChangePassword: true } }) }), true]
    ];
    expect(etats.length).toBe(8);
    for (const [nom, etat, attendu] of etats) expect(shouldPollStaff(etat), nom).toBe(attendu);
  });
  it("« verrouillé » = l'application a été montrée, et l'on est à l'entrée ; une entrée à froid n'est pas un verrou", () => {
    expect(isLockedState(after({ type: "read", dto: stateDto({ member: A }) }, { type: "refused" }))).toBe(true);
    expect(isLockedState(after({ type: "read", dto: stateDto({ member: A }) }, { type: "lock" }))).toBe(true);
    expect(isLockedState(after({ type: "read", dto: stateDto() }))).toBe(false);
    expect(isLockedState(after({ type: "read", dto: stateDto({ member: A }) }))).toBe(false);
  });
});

describe("⛔ rang 64 (D362), S-342 — le RÔLE retenu : celui du dernier membre identifié, jusqu'à ce qu'un autre s'identifie ou que la couche s'éteigne", () => {
  it("aucun avant une identification ; celui du membre adopté ensuite", () => {
    expect(initialStaffState("compte-1").lastRole).toBeNull();
    expect(after({ type: "read", dto: stateDto() }).lastRole).toBeNull();
    expect(after({ type: "read", dto: stateDto({ member: B }) }).lastRole).toBe("EMPLOYEE");
    expect(after({ type: "read", dto: stateDto() }, { type: "adopt", member: A }).lastRole).toBe("MANAGER");
  });
  it("⛔ le refus, la panne, le verrou voulu et une lecture sans membre le GARDENT (sinon l'écran changerait sous le voile)", () => {
    const actif = after({ type: "read", dto: stateDto({ member: B, knownMembers: [knownOf(B)] }) });
    const refuse = staffLayerReducer(actif, { type: "refused" });
    expect(refuse.lastRole).toBe("EMPLOYEE");
    expect(staffLayerReducer(actif, { type: "lock" }).lastRole).toBe("EMPLOYEE");
    expect(staffLayerReducer(refuse, { type: "read", dto: stateDto({ knownMembers: [knownOf(B)] }) }).lastRole).toBe("EMPLOYEE");
    expect(staffLayerReducer(actif, { type: "read-failed" }).lastRole).toBe("EMPLOYEE");
  });
  it("un AUTRE membre identifié le remplace ; un autre membre seulement VU sur le poste ne le remplace pas (ME-4)", () => {
    const refuse = after({ type: "read", dto: stateDto({ member: B }) }, { type: "refused" });
    expect(staffLayerReducer(refuse, { type: "read", dto: stateDto({ member: A }) }).lastRole).toBe("EMPLOYEE");
    expect(staffLayerReducer(refuse, { type: "adopt", member: A }).lastRole).toBe("MANAGER");
  });
  it("la couche éteinte et le changement de compte l'effacent", () => {
    const actif = after({ type: "read", dto: stateDto({ member: B }) });
    expect(staffLayerReducer(actif, { type: "read", dto: stateDto({ enabled: false }) }).lastRole).toBeNull();
    expect(staffLayerReducer(actif, { type: "owner", ownerId: "compte-2" }).lastRole).toBeNull();
  });
});
