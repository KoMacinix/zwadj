// Rang 61 (D359, L36-4a) — le FAUX SERVEUR du personnel, UN endroit (D331). Les écrans du portillon se mesurent sur ce double, jamais sur un `vi.fn()` recopié dans chaque fichier.
//
// ⚠ LE FAUX SERVEUR EST HONNÊTE (patron de `makeVenueServerDouble` et de `makeAdminServerDouble`). Un double dont l'effet existe AVANT la réponse rend vert un écran qui affiche « connecté » trop tôt :
//  · une ÉCRITURE (se connecter, se déconnecter, changer son mot de passe) n'enregistre qu'À LA RÉPONSE, au moins un tour de boucle après l'appel — plus tard si le test la RETIENT (`hold`) ;
//  · une LECTURE (`session`, K-17) rend l'état du serveur À L'APPEL ;
//  · `actElsewhere` change le serveur SANS qu'aucune méthode du client soit appelée : une autre fenêtre qui se connecte, la couche allumée depuis un autre poste, une session qui expire ;
//  · un refus métier se fabrique par `ApiError` (le code et le statut que l'API rend), une panne par `NetworkError` ;
//  · le PIN n'est rendu qu'UNE fois : K-15 n'en émet un que si le membre n'en a pas de valable (la règle d'émission de D356), et `session()` ne le rend jamais.
// ⛔ Les valeurs (mots de passe, PIN) sont des constantes de TEST, jetables, sans aucun rapport avec une valeur réelle.
import { vi } from "vitest";
import { ApiError, NetworkError, type StaffClient } from "@zwadj/api-client";
import { StaffErrorCode, STAFF_ERROR_MESSAGE_KEYS, type StaffKnownMemberDTO, type StaffMemberDTO, type StaffRole } from "@zwadj/types";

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
}

export const FAKE_PIN = "4827";
export const FAKE_NEW_PIN = "7391";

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
    ...over
  };
}

const dto = (m: FakeMember): StaffMemberDTO => ({ id: m.id, accountName: m.accountName, role: m.role, mustChangePassword: m.mustChangePassword });
const known = (m: FakeMember): StaffKnownMemberDTO => ({ id: m.id, accountName: m.accountName, role: m.role });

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
  /** Change le serveur SANS passer par le client. */
  actElsewhere(change: (s: StaffServerDouble) => void): void;
  /** Retient la PROCHAINE réponse de `method` ; rend la fonction qui la relâche. */
  hold(method: StaffMethod): () => void;
  /** Fait refuser la PROCHAINE réponse de `method` par `error`. */
  failNext(method: StaffMethod, error: Error): void;
  /** Le JOURNAL des appels reçus, dans l'ordre : `[méthode, arguments…]`. */
  calls: unknown[][];
  /** Le nombre d'appels d'une méthode. */
  count(method: StaffMethod): number;
  /** Ce qu'un appel PROTÉGÉ (n'importe quelle route Pro non exemptée) rend : un 401 `STAFF_SESSION_REQUIRED` tant qu'aucune session n'est ouverte sur une couche allumée. */
  guardedCall<T>(result: T): Promise<T>;
}

export function makeStaffServerDouble(init: { enabled?: boolean; members?: FakeMember[]; knownIds?: string[]; sessionMemberId?: string | null } = {}): StaffServerDouble {
  const calls: unknown[][] = [];
  const failures = new Map<StaffMethod, Error>();
  const gates = new Map<StaffMethod, Promise<void>>();
  const tick = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

  const double: StaffServerDouble = {
    enabled: init.enabled ?? true,
    members: [...(init.members ?? [])],
    knownIds: [...(init.knownIds ?? [])],
    sessionMemberId: init.sessionMemberId ?? null,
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
  const notUsed = (method: StaffMethod) => vi.fn(async () => {
    calls.push([method]);
    throw new Error(`StaffClient.${method} n'est pas utilisé par L36-4a.`);
  });

  double.client = {
    session: async () => {
      calls.push(["session"]);
      const gate = gates.get("session");
      // La lecture rend l'état À L'APPEL, même si la réponse est retenue ensuite : c'est ce qui permet de rejouer « une réponse plus ancienne arrive après une plus récente » (ME-12).
      const etat = { enabled: double.enabled, member: memberById(double.sessionMemberId), knownMembers: double.knownIds.map((id) => memberById(id)).filter((m): m is FakeMember => m !== null) };
      await tick();
      if (gate) {
        gates.delete("session");
        await gate;
      }
      maybeFail("session");
      return { enabled: etat.enabled, member: etat.member ? dto(etat.member) : null, knownMembers: etat.knownMembers.map(known) };
    },
    login: (input) =>
      write("login", [input], () => {
        const m = double.members.find((x) => x.accountName.trim().toLowerCase() === input.accountName.trim().toLowerCase());
        if (!double.enabled || !m || m.password !== input.password) throw credentialsRefused();
        double.sessionMemberId = m.id;
        if (!double.knownIds.includes(m.id)) double.knownIds.push(m.id);
        const pin = m.hasPin ? null : FAKE_PIN;
        m.hasPin = true;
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
        m.hasPin = true;
        return { member: dto(m), pin };
      }),
    activate: notUsed("activate"),
    listMembers: notUsed("listMembers"),
    createMember: notUsed("createMember"),
    resetMemberPassword: notUsed("resetMemberPassword"),
    disableMember: notUsed("disableMember"),
    pinLogin: notUsed("pinLogin")
  } as StaffClient;

  return double;
}
