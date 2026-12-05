// Rang 61 (D359, L36-4a) — le FAUX SERVEUR du personnel, UN endroit (D331). Les écrans du portillon se mesurent sur ce double, jamais sur un `vi.fn()` recopié dans chaque fichier.
//
// ⚠ LE FAUX SERVEUR EST HONNÊTE (patron de `makeVenueServerDouble` et de `makeAdminServerDouble`). Un double dont l'effet existe AVANT la réponse rend vert un écran qui affiche « connecté » trop tôt :
//  · une ÉCRITURE (se connecter, se déconnecter, changer son mot de passe) n'enregistre qu'À LA RÉPONSE, au moins un tour de boucle après l'appel — plus tard si le test la RETIENT (`hold`) ;
//  · une LECTURE (`session`, K-17) rend l'état du serveur À L'APPEL ;
//  · `actElsewhere` change le serveur SANS qu'aucune méthode du client soit appelée : une autre fenêtre qui se connecte, la couche allumée depuis un autre poste, une session qui expire ;
//  · un refus métier se fabrique par `ApiError` (le code et le statut que l'API rend), une panne par `NetworkError` ;
//  · le PIN n'est rendu qu'UNE fois : K-15 n'en émet un que si le membre n'en a pas de valable (la règle d'émission de D356), et `session()` ne le rend jamais.
// ⛔ Les valeurs (mots de passe, PIN) sont des constantes de TEST, jetables, sans aucun rapport avec une valeur réelle.
import { ApiError, NetworkError, type StaffClient } from "@zwadj/api-client";
import {
  StaffErrorCode,
  STAFF_ERROR_MESSAGE_KEYS,
  normalizeStaffAccountName,
  type StaffAccountState,
  type StaffKnownMemberDTO,
  type StaffMemberDTO,
  type StaffMemberListItemDTO,
  type StaffRole
} from "@zwadj/types";

export { ApiError, NetworkError };

/** Un membre du faux serveur : ce que les écrans voient, plus ce que seul le serveur sait. */
export interface FakeMember {
  id: string;
  accountName: string;
  role: StaffRole;
  password: string;
  mustChangePassword: boolean;
  /** Vrai quand un PIN VALABLE existe déjà : K-15 n'en réémet pas. */
  hasPin: boolean;
  /** Rang 62 (D360) — le PIN que le serveur a en mémoire pour ce membre (valable quand `hasPin`). Jetable, sans aucun rapport avec une valeur réelle. */
  pin: string;
  /** Rang 62 (D360) — les échecs consécutifs sur CE PIN ; au troisième, le PIN est verrouillé (DR5, D356). */
  pinFailures: number;
  /** Rang 62 (D360) — le PIN est verrouillé : K-23 refuse TOUT PIN, le bon compris, du MÊME refus ; seule une connexion par mot de passe le remplace (K-15). */
  pinLocked: boolean;
  /** Rang 70 (D368) — ce que la liste des membres (K-19) lit : le statut, la dernière connexion, la création, et l'échéance du mot de passe passée ou non. */
  status: "ACTIVE" | "DISABLED";
  lastLoginAt: string | null;
  createdAt: string;
  passwordExpired: boolean;
}

export const FAKE_PIN = "4827";
export const FAKE_NEW_PIN = "7391";
/** Rang 70 (D368) — les mots de passe temporaires du faux serveur, rendus dans l'ordre, et leur échéance : constantes de TEST jetables. L'échéance est le 10 à Londres et le 11 à Alger, exprès. */
export const FAKE_TEMPORARIES = ["KQ7WM3HPZT4C", "NB5RD8JYQF2M", "VX3GH6SMAE9U"] as const;
export const FAKE_TEMPORARY_EXPIRES_AT = "2026-12-10T23:30:00.000Z";

let compteur = 0;
export function aMember(over: Partial<FakeMember> = {}): FakeMember {
  compteur += 1;
  return {
    id: `33333333-3333-4333-8333-${String(compteur).padStart(12, "0")}`,
    accountName: `caisse ${compteur}`,
    role: "MANAGER",
    password: `Mot-de-passe-test-${compteur}`,
    mustChangePassword: false,
    hasPin: false,
    pin: "2468",
    pinFailures: 0,
    pinLocked: false,
    status: "ACTIVE",
    lastLoginAt: null,
    createdAt: "2026-11-01T09:00:00.000Z",
    passwordExpired: false,
    ...over
  };
}

const dto = (m: FakeMember): StaffMemberDTO => ({ id: m.id, accountName: m.accountName, role: m.role, mustChangePassword: m.mustChangePassword });
const known = (m: FakeMember): StaffKnownMemberDTO => ({ id: m.id, accountName: m.accountName, role: m.role });
/** Rang 70 — l'état d'un compte, dans l'ordre de la règle du serveur (`etatDuCompte`) ; un objet NEUF à chaque lecture (leçon de D367). */
const etat = (m: FakeMember): StaffAccountState =>
  m.status === "DISABLED" ? "DISABLED" : m.mustChangePassword ? (m.passwordExpired ? "TEMPORARY_EXPIRED" : "MUST_CHANGE_PASSWORD") : m.passwordExpired ? "MUST_CHANGE_PASSWORD" : "ACTIVE";
const listItem = (m: FakeMember): StaffMemberListItemDTO => ({ id: m.id, accountName: m.accountName, role: m.role, state: etat(m), lastLoginAt: m.lastLoginAt, createdAt: m.createdAt });

export type StaffMethod = keyof StaffClient;

export interface StaffServerDouble {
  client: StaffClient;
  /** La couche est-elle allumée ? */
  enabled: boolean;
  members: FakeMember[];
  /** Les membres reconnus sur CE poste (le cookie d'appareil). */
  knownIds: string[];
  /** Le membre dont la session est ouverte (le cookie de session), ou `null`. */
  sessionMemberId: string | null;
  /** Rang 63 (D361) — l'e-mail du compte de la salle est-il vérifié ? K-14 le relit AU SERVEUR (403 `STAFF_EMAIL_NOT_VERIFIED` sinon), quoi que l'écran ait cru. */
  emailVerified: boolean;
  /** Change le serveur SANS passer par le client. */
  actElsewhere(change: (s: StaffServerDouble) => void): void;
  /** Retient la PROCHAINE réponse de `method` ; rend la fonction qui la relâche. */
  hold(method: StaffMethod): () => void;
  /** Fait refuser la PROCHAINE réponse de `method` par `error`. */
  failNext(method: StaffMethod, error: Error): void;
  /** Rang 70 — la PROCHAINE réponse de K-19 ou de K-20 sera `raw`, telle quelle (une réponse mal formée : un proxy, un déploiement à moitié). */
  answerListWith(raw: unknown): void;
  answerCreateWith(raw: unknown): void;
  /** Le JOURNAL des appels reçus, dans l'ordre : `[méthode, arguments…]`. */
  calls: unknown[][];
  /** Le nombre d'appels d'une méthode. */
  count(method: StaffMethod): number;
  /** Ce qu'un appel PROTÉGÉ (n'importe quelle route Pro non exemptée) rend : un 401 `STAFF_SESSION_REQUIRED` tant qu'aucune session n'est ouverte sur une couche allumée. */
  guardedCall<T>(result: T): Promise<T>;
}

export function makeStaffServerDouble(init: { enabled?: boolean; members?: FakeMember[]; knownIds?: string[]; sessionMemberId?: string | null; emailVerified?: boolean } = {}): StaffServerDouble {
  const calls: unknown[][] = [];
  const failures = new Map<StaffMethod, Error>();
  const gates = new Map<StaffMethod, Promise<void>>();
  const bruts = new Map<"listMembers" | "createMember", unknown>();
  let temporaires = 0;
  const prendreBrut = (method: "listMembers" | "createMember"): { raw: unknown } | null => {
    if (!bruts.has(method)) return null;
    const raw = bruts.get(method);
    bruts.delete(method);
    return { raw };
  };
  const tirerTemporaire = (): string => {
    const t = FAKE_TEMPORARIES[temporaires % FAKE_TEMPORARIES.length] as string;
    temporaires += 1;
    return t;
  };
  const tick = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

  const double: StaffServerDouble = {
    enabled: init.enabled ?? true,
    members: [...(init.members ?? [])],
    knownIds: [...(init.knownIds ?? [])],
    sessionMemberId: init.sessionMemberId ?? null,
    emailVerified: init.emailVerified ?? true,
    calls,
    count: (method) => calls.filter((c) => c[0] === method).length,
    actElsewhere: (change) => change(double),
    hold: (method) => {
      let release: () => void = () => undefined;
      gates.set(method, new Promise<void>((resolve) => (release = resolve)));
      return () => release();
    },
    failNext: (method, error) => {
      failures.set(method, error);
    },
    answerListWith: (raw) => {
      bruts.set("listMembers", raw);
    },
    answerCreateWith: (raw) => {
      bruts.set("createMember", raw);
    },
    guardedCall: async (result) => {
      if (double.enabled && double.sessionMemberId === null) throw new ApiError(401, StaffErrorCode.STAFF_SESSION_REQUIRED, STAFF_ERROR_MESSAGE_KEYS.STAFF_SESSION_REQUIRED);
      return result;
    },
    client: undefined as unknown as StaffClient
  };

  const memberById = (id: string | null): FakeMember | null => (id === null ? null : (double.members.find((m) => m.id === id) ?? null));
  const maybeFail = (method: StaffMethod): void => {
    const err = failures.get(method);
    if (err) {
      failures.delete(method);
      throw err;
    }
  };
  /** Une écriture : on note l'appel, on attend un tour (ou la main du test), PUIS on applique — jamais avant. */
  async function write<T>(method: StaffMethod, args: unknown[], apply: () => T): Promise<T> {
    calls.push([method, ...args]);
    await tick();
    const gate = gates.get(method);
    if (gate) {
      gates.delete(method);
      await gate;
    }
    maybeFail(method);
    return apply();
  }
  const credentialsRefused = () => new ApiError(401, StaffErrorCode.STAFF_INVALID_CREDENTIALS, STAFF_ERROR_MESSAGE_KEYS.STAFF_INVALID_CREDENTIALS);
  /** Rang 70 — les routes des membres sont au MANAGER seul : 401 sans session, 403 de capacité à un employé (la ligne `personnel` de la table du serveur). */
  const manager = (): FakeMember => {
    const m = memberById(double.sessionMemberId);
    if (m === null || m.status !== "ACTIVE") throw new ApiError(401, StaffErrorCode.STAFF_SESSION_REQUIRED, STAFF_ERROR_MESSAGE_KEYS.STAFF_SESSION_REQUIRED);
    if (m.role !== "MANAGER") throw new ApiError(403, StaffErrorCode.STAFF_CAPABILITY_DENIED, STAFF_ERROR_MESSAGE_KEYS.STAFF_CAPABILITY_DENIED);
    return m;
  };
  const cible = (id: string): FakeMember => {
    const m = memberById(id);
    if (m === null) throw new ApiError(404, StaffErrorCode.STAFF_MEMBER_NOT_FOUND, STAFF_ERROR_MESSAGE_KEYS.STAFF_MEMBER_NOT_FOUND);
    return m;
  };

  double.client = {
    session: async () => {
      calls.push(["session"]);
      const gate = gates.get("session");
      // La lecture rend l'état À L'APPEL, même si la réponse est retenue ensuite : c'est ce qui permet de rejouer « une réponse plus ancienne arrive après une plus récente » (ME-12).
      // Rang 62 (D360) : l'ÉTAT est copié À L'APPEL (les DTO aussi, pas seulement les références) — sans quoi une réponse retenue puis relâchée porterait l'état d'APRÈS et ne pourrait jamais être « plus ancienne ».
      const courant = memberById(double.sessionMemberId);
      const etat = {
        enabled: double.enabled,
        member: courant ? dto(courant) : null,
        knownMembers: double.knownIds
          .map((id) => memberById(id))
          .filter((m): m is FakeMember => m !== null && m.status === "ACTIVE")
          .map(known)
      };
      await tick();
      if (gate) {
        gates.delete("session");
        await gate;
      }
      maybeFail("session");
      return etat;
    },
    login: (input) =>
      write("login", [input], () => {
        const m = double.members.find((x) => x.accountName.trim().toLowerCase() === input.accountName.trim().toLowerCase());
        if (!double.enabled || !m || m.status !== "ACTIVE" || m.password !== input.password) throw credentialsRefused();
        double.sessionMemberId = m.id;
        if (!double.knownIds.includes(m.id)) double.knownIds.push(m.id);
        // La règle d'émission de D356 : un PIN neuf n'est rendu que si celui du membre n'est pas VALABLE (absent ou verrouillé) ; la connexion par mot de passe REMPLACE un PIN verrouillé et remet son compteur à zéro.
        let pin: string | null = null;
        if (!m.hasPin || m.pinLocked) {
          pin = m.hasPin ? FAKE_NEW_PIN : FAKE_PIN;
          m.pin = pin;
          m.hasPin = true;
          m.pinLocked = false;
          m.pinFailures = 0;
        }
        return { member: dto(m), pin };
      }),
    logout: () =>
      write("logout", [], () => {
        if (double.sessionMemberId === null) throw new ApiError(401, StaffErrorCode.STAFF_SESSION_REQUIRED, STAFF_ERROR_MESSAGE_KEYS.STAFF_SESSION_REQUIRED);
        double.sessionMemberId = null;
        return { status: "ok" as const };
      }),
    changePassword: (input) =>
      write("changePassword", [input], () => {
        const m = memberById(double.sessionMemberId);
        if (m === null) throw new ApiError(401, StaffErrorCode.STAFF_SESSION_REQUIRED, STAFF_ERROR_MESSAGE_KEYS.STAFF_SESSION_REQUIRED);
        if (m.password !== input.currentPassword) throw new ApiError(400, StaffErrorCode.STAFF_CURRENT_PASSWORD_INVALID, STAFF_ERROR_MESSAGE_KEYS.STAFF_CURRENT_PASSWORD_INVALID);
        if (input.newPassword === m.password) throw new ApiError(400, StaffErrorCode.STAFF_PASSWORD_REUSED, STAFF_ERROR_MESSAGE_KEYS.STAFF_PASSWORD_REUSED);
        m.password = input.newPassword;
        m.mustChangePassword = false;
        const pin = m.hasPin ? null : FAKE_NEW_PIN;
        if (pin !== null) m.pin = pin;
        m.hasPin = true;
        return { member: dto(m), pin };
      }),
    // Rang 63 (D361) — K-14, dans l'ORDRE du serveur (`staff-store.prisma.ts`, `activate`) : l'e-mail d'abord (403), puis le drapeau en check-and-set (409 si déjà allumé), puis le Manager, son appareil et sa session — tout
    // n'existe qu'À LA RÉPONSE (le patron `write`). Le PIN est rendu UNE fois, dans la réponse ; `session()` ne le rend jamais.
    activate: (input) =>
      write("activate", [input], () => {
        if (!double.emailVerified) throw new ApiError(403, StaffErrorCode.STAFF_EMAIL_NOT_VERIFIED, STAFF_ERROR_MESSAGE_KEYS.STAFF_EMAIL_NOT_VERIFIED);
        if (double.enabled) throw new ApiError(409, StaffErrorCode.STAFF_ALREADY_ACTIVATED, STAFF_ERROR_MESSAGE_KEYS.STAFF_ALREADY_ACTIVATED);
        const m = aMember({ accountName: input.accountName, password: input.password, role: "MANAGER", hasPin: true, pin: FAKE_PIN });
        double.members.push(m);
        double.enabled = true;
        double.sessionMemberId = m.id;
        if (!double.knownIds.includes(m.id)) double.knownIds.push(m.id);
        return { member: dto(m), pin: m.pin };
      }),
    // Rang 70 (D368) — K-19 : une LECTURE : l'état À L'APPEL, des objets neufs à chaque fois.
    listMembers: async () => {
      calls.push(["listMembers"]);
      const gate = gates.get("listMembers");
      const brut = prendreBrut("listMembers");
      let lu: { members: StaffMemberListItemDTO[] } | null = null;
      let refus: unknown = null;
      try {
        manager();
        lu = { members: double.members.map(listItem) };
      } catch (e) {
        refus = e;
      }
      await tick();
      if (gate) {
        gates.delete("listMembers");
        await gate;
      }
      maybeFail("listMembers");
      if (brut !== null) return brut.raw as { members: StaffMemberListItemDTO[] };
      if (refus !== null) throw refus;
      return lu as { members: StaffMemberListItemDTO[] };
    },
    // K-20 — le nom pris (un membre désactivé compris : l'index n'est pas partiel) ; le temporaire rendu UNE fois.
    createMember: (input) =>
      write("createMember", [input], () => {
        manager();
        const cle = normalizeStaffAccountName(input.accountName);
        if (double.members.some((m) => normalizeStaffAccountName(m.accountName) === cle)) {
          throw new ApiError(409, StaffErrorCode.STAFF_ACCOUNT_NAME_TAKEN, STAFF_ERROR_MESSAGE_KEYS.STAFF_ACCOUNT_NAME_TAKEN);
        }
        const temporaire = tirerTemporaire();
        const m = aMember({ accountName: input.accountName, role: input.role, password: temporaire, mustChangePassword: true, createdAt: "2026-12-04T09:00:00.000Z" });
        double.members.push(m);
        const brut = prendreBrut("createMember");
        if (brut !== null) return brut.raw as never;
        return { member: listItem(m), temporaryPassword: temporaire, temporaryPasswordExpiresAt: FAKE_TEMPORARY_EXPIRES_AT };
      }),
    // K-21 — un nouveau temporaire ; sessions, appareils et PIN du membre révoqués.
    resetMemberPassword: (memberId) =>
      write("resetMemberPassword", [memberId], () => {
        manager();
        const m = cible(memberId);
        if (m.status !== "ACTIVE") throw new ApiError(409, StaffErrorCode.STAFF_MEMBER_DISABLED, STAFF_ERROR_MESSAGE_KEYS.STAFF_MEMBER_DISABLED);
        const temporaire = tirerTemporaire();
        Object.assign(m, { password: temporaire, mustChangePassword: true, passwordExpired: false, hasPin: false, pinLocked: false, pinFailures: 0 });
        double.knownIds = double.knownIds.filter((id) => id !== m.id);
        if (double.sessionMemberId === m.id) double.sessionMemberId = null;
        return { member: listItem(m), temporaryPassword: temporaire, temporaryPasswordExpiresAt: FAKE_TEMPORARY_EXPIRES_AT };
      }),
    // K-22 — « jamais zéro Manager » ; une répétition rend le membre désactivé sans rien changer.
    disableMember: (memberId) =>
      write("disableMember", [memberId], () => {
        manager();
        const m = cible(memberId);
        if (m.status === "ACTIVE") {
          if (m.role === "MANAGER" && double.members.filter((x) => x.role === "MANAGER" && x.status === "ACTIVE").length <= 1) {
            throw new ApiError(409, StaffErrorCode.STAFF_LAST_MANAGER, STAFF_ERROR_MESSAGE_KEYS.STAFF_LAST_MANAGER);
          }
          Object.assign(m, { status: "DISABLED", hasPin: false, pinLocked: false, pinFailures: 0 });
          if (double.sessionMemberId === m.id) double.sessionMemberId = null;
        }
        return { member: listItem(m) };
      }),
    // Rang 62 (D360) — K-23. Le serveur ne répond JAMAIS pourquoi : compte inconnu, membre qui n'est pas reconnu sur ce poste, PIN absent, PIN verrouillé, PIN faux = le MÊME refus. Un membre qui n'a pas d'appareil sur ce poste
    // ne consomme AUCUN essai (la réservation exige un appareil vivant, D356) ; un PIN faux en consomme un, le troisième verrouille CE PIN, et un PIN juste tapé ensuite est refusé de la même façon.
    pinLogin: (input) =>
      write("pinLogin", [input], () => {
        const m = memberById(input.memberId);
        if (!double.enabled || m === null || !double.knownIds.includes(m.id) || !m.hasPin || m.pinLocked) throw credentialsRefused();
        if (input.pin !== m.pin) {
          m.pinFailures += 1;
          if (m.pinFailures >= 3) m.pinLocked = true;
          throw credentialsRefused();
        }
        m.pinFailures = 0;
        double.sessionMemberId = m.id;
        return { member: dto(m) };
      })
  } as StaffClient;

  return double;
}
