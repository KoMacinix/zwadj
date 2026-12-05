// Rang 61 (D359, L36-4a) — LE FOURNISSEUR DE L'ÉTAT DE LA COUCHE DU PERSONNEL (`StaffLayerProvider`).
//
// Monté SOUS `AuthProvider` et AU-DESSUS de `VenueProvider`, `ProVenuesProvider` et du brouillon du parcours sur place (S-294) ; il ne lit RIEN avant qu'un PRO soit connecté (famille D115 : un ADMIN, un CLIENT ou
// personne n'appelle K-17). Le client du personnel est injectable (comme `AdminClientProvider`, D350) ; sans client injecté, la fabrique par défaut rend le VRAI client (S-309).
//
// ⛔ CE QUE CE FOURNISSEUR NE FAIT JAMAIS :
//   · il ne reçoit, ne garde et n'expose JAMAIS un secret (ME-1) : `login`, `changePassword` et `activate` (K-14, rang 63) rendent la réponse à l'APPELANT — l'écran, qui seul affiche le PIN, dans SON état local — et ne changent AUCUN état ;
//     le membre n'est adopté que par `adopt`, appelé À L'ACQUITTEMENT de l'écran du secret (ou tout de suite quand il n'y a pas de secret). Tant qu'un secret est à l'écran, une lecture de K-17 ne rouvre pas la garde (`hold`, LA-19) ;
//   · il ne lit K-17 en boucle QUE tant qu'un membre est identifié (S-297, S-323) : toutes les `STAFF_POLL_INTERVAL_MS` onglet visible, et au retour de visibilité et de focus ; couche éteinte, sans compte, au chargement, à l'entrée : AUCUNE
//     minuterie. Cette lecture est SILENCIEUSE : sa panne est jetée (S-322), elle ne met personne dehors — un appel de l'application qui échoue le dira lui-même, par le 401 ;
//   · il ne REJOUE aucun appel refusé (S-296) ;
//   · il ne dit « éteint » que sur une réponse qui le dit : une panne, une réponse mal formée ou un refus de K-17 donnent « inconnu » (S-295).
// ⛔ ME-12 : chaque opération prend un numéro à son départ ; une réponse plus ancienne que la dernière opération démarrée est JETÉE.
import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from "react";
import type { StaffClient } from "@zwadj/api-client";
import {
  StaffErrorCode,
  type StaffActivateInput,
  type StaffActivationDTO,
  type StaffKnownMemberDTO,
  type StaffLoginDTO,
  type StaffLoginInput,
  type StaffMemberDTO,
  type StaffPasswordChangeDTO,
  type StaffPasswordChangeInput,
  type StaffPinLoginInput,
  type StaffRole,
  type StaffSessionStateDTO
} from "@zwadj/types";
import { useAuth } from "../auth/auth-context";
import { createDefaultStaffClient } from "./staff-default-client";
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
  type StaffPhase
} from "./staff-layer-state";

export interface StaffLayerValue {
  phase: StaffPhase;
  /** Le membre identifié, ou `null`. */
  member: StaffMemberDTO | null;
  /** Rang 64 (D362, S-342) — le rôle que les écrans lisent pour dire ce qu'ils montrent : celui du dernier membre identifié (il survit au verrou) ; `null` couche éteinte. */
  accessRole: StaffRole | null;
  knownMembers: StaffKnownMemberDTO[];
  /** L'application se montre (couche éteinte, ou un membre actif). */
  gateOpen: boolean;
  /** L'application reste dans l'arbre (ouverte, ou masquée sous un verrou après avoir été montrée). */
  keepMounted: boolean;
  entryKind: "password" | "pin";
  /** Verrouillé : l'application a été montrée et l'on est revenu à l'entrée (S-298) — l'écran du PIN est alors une boîte modale. */
  locked: boolean;
  /** Le membre qui était connecté avant le verrou, s'il est encore reconnu sur ce poste. */
  lastMember: StaffKnownMemberDTO | null;
  /** +1 quand un AUTRE membre prend la place (l'application est remontée). */
  epoch: number;
  /** (compte, dernier membre actif, époque) — la clé du brouillon du parcours sur place (R-4). */
  draftOwner: string;
  /** K-15. Rend la réponse À L'APPELANT, ne change AUCUN état. */
  login(input: StaffLoginInput): Promise<StaffLoginDTO>;
  /** K-18. Même règle que `login`. */
  changePassword(input: StaffPasswordChangeInput): Promise<StaffPasswordChangeDTO>;
  /** K-14 (rang 63, D361) — la PORTE : la seule section « Équipe » l'appelle. Même règle que `login` : la réponse (le Manager ET son PIN) va À L'APPELANT, AUCUN état ne change, et le Manager n'est adopté qu'à
   *  l'acquittement de l'écran du secret. Un 409 « déjà activée » fait relire K-17 (un autre onglet l'a fait) ; l'erreur est toujours relancée. */
  activate(input: StaffActivateInput): Promise<StaffActivationDTO>;
  /** K-23 (rang 62). Rend le MEMBRE — jamais un PIN — et l'ADOPTE : la connexion par PIN n'a aucun secret à garder à l'écran. Une réponse sans membre est une erreur, jamais une ouverture. */
  pinLogin(input: StaffPinLoginInput): Promise<StaffMemberDTO>;
  /** Le membre est adopté : appelé à l'acquittement de l'écran du secret, ou tout de suite sans secret. */
  adopt(member: StaffMemberDTO): void;
  /** « Verrouiller » (P8) : K-16, puis l'application est mise dehors — même si K-16 a échoué (le verrou local tient). */
  lock(): Promise<void>;
  /** « Quitter ce poste » (P8, ME-15) : K-16 D'ABORD (son échec est ignoré), puis la déconnexion du compte commun. */
  leave(): Promise<void>;
  /** Relit K-17 après une panne. */
  retry(): void;
  /**
   * Rang 71 (D369, (D), S-402) — le NOM du membre dont le mot de passe temporaire n'a pas été noté avant que l'application se couvre ; `null` sinon. La marque appartient au responsable qui le regardait : un autre membre
   * identifié l'efface (`staff-layer-state.ts`). Jamais le secret.
   */
  unnotedTemporary: string | null;
  /** Rang 71 (D369, (D)) — la carte des membres dit qu'un temporaire est À L'ÉCRAN : le NOM du membre, jamais le secret (ME-1) ; `null` à l'acquittement ou au démontage. Stable. */
  temporaryShown(memberName: string | null): void;
  /** Rang 71 (D369, (D)) — la phrase « non noté » a servi (le geste suivant confirmé de la carte). Stable. */
  dismissUnnoted(): void;
}

const StaffLayerContext = createContext<StaffLayerValue | null>(null);

/**
 * Rang 70 (D368, L36-4e) — K-19 à K-22, dans un contexte À PART de la valeur du portillon : la section des membres reçoit la réponse du serveur À L'APPELANT, et le mot de passe temporaire de K-20 et K-21 ne
 * passe par AUCUN état du fournisseur (R-2). Les refus de session passent par l'interrupteur de `authedRequest` (S-296), comme pour toute autre route.
 */
export type StaffMembersApi = Pick<StaffClient, "listMembers" | "createMember" | "resetMemberPassword" | "disableMember">;
const StaffMembersContext = createContext<StaffMembersApi | null>(null);

function isThenable(valeur: unknown): valeur is PromiseLike<unknown> {
  return typeof (valeur as { then?: unknown } | null)?.then === "function";
}

/** Une réponse de K-17 est lue avant d'être crue (D120, D133) : un faux client ou un proxy qui rend autre chose est une PANNE, jamais « couche éteinte ». */
function isSessionState(dto: unknown): dto is StaffSessionStateDTO {
  const d = dto as Partial<StaffSessionStateDTO> | null | undefined;
  if (typeof d !== "object" || d === null || typeof d.enabled !== "boolean" || !Array.isArray(d.knownMembers)) return false;
  return d.member === null || (typeof d.member === "object" && d.member !== undefined && typeof d.member.id === "string");
}

/** Un membre rendu par le serveur est lu avant d'être cru (D120, D133) : une réponse de K-23 sans membre n'ouvre RIEN. */
function isMember(valeur: unknown): valeur is StaffMemberDTO {
  const m = valeur as Partial<StaffMemberDTO> | null | undefined;
  return typeof m === "object" && m !== null && typeof m.id === "string" && typeof m.accountName === "string" && (m.role === "MANAGER" || m.role === "EMPLOYEE") && typeof m.mustChangePassword === "boolean";
}

export function StaffLayerProvider({ children, client }: { children: React.ReactNode; client?: StaffClient }) {
  const { user, api, logout, subscribeStaffRefusal } = useAuth();
  const ownerId = user?.role === "PRO" ? user.id : null;
  const staff = useMemo<StaffClient>(() => client ?? createDefaultStaffClient(api.authedRequest), [client, api]);

  const [stored, dispatch] = useReducer(staffLayerReducer, ownerId, initialStaffState);
  // L'état d'un AUTRE compte n'est jamais rendu : un rendu pour un autre compte repart de « chargement » (comme `ProVenuesProvider`, MD-ADM-10).
  const state = stored.ownerId === ownerId ? stored : initialStaffState(ownerId);

  const [clock] = useState(createOperationClock);
  /** Une connexion ou un changement de mot de passe a abouti et son écran n'a pas encore adopté le membre : une lecture ne rouvre pas la garde. */
  const pendingRef = useRef(false);
  const readsInFlight = useRef(0);

  const read = useCallback(async (options: { quiet?: boolean } = {}) => {
    const quiet = options.quiet === true;
    const ticket = clock.begin();
    readsInFlight.current += 1;
    try {
      // `session()` rend une promesse. Un client de TEST qui rend directement la valeur est lu aussi, SANS attendre : l'attente la plus courte ajoute un tour de boucle après lequel une mise à jour tombe hors de
      // `act(…)` dans les tests qui s'arrêtent dès qu'ils ont vu la liste des salles (trente fichiers existants montent `AppProviders`, S-309). Le vrai client rend toujours une promesse : cette branche n'y sert pas.
      const pending: unknown = staff.session();
      const dto: unknown = isThenable(pending) ? await pending : pending;
      if (!clock.isCurrent(ticket)) return;
      if (!isSessionState(dto)) {
        // une lecture SILENCIEUSE (l'interrogation périodique) ne dit rien d'une réponse mal formée : elle ne met personne dehors (S-322)
        if (!quiet) dispatch({ type: "read-failed" });
        return;
      }
      dispatch({ type: "read", dto, hold: pendingRef.current });
    } catch {
      if (!clock.isCurrent(ticket)) return;
      if (!quiet) dispatch({ type: "read-failed" });
    } finally {
      readsInFlight.current -= 1;
    }
  }, [clock, staff]);

  // Le compte change (ou disparaît) : tout repart de zéro, et une lecture part pour un PRO seulement.
  useEffect(() => {
    clock.begin();
    pendingRef.current = false;
    dispatch({ type: "owner", ownerId });
    if (ownerId !== null) void read();
  }, [ownerId, clock, read]);

  // L'interrogation de K-17 (S-297, S-323) : UNE minuterie, armée seulement tant qu'un membre est identifié, désarmée dès que l'écran se couvre. Elle ne part pas onglet masqué, ni pendant qu'une lecture est déjà en vol (le retour de
  // visibilité ET le retour de focus arrivent ensemble : une seule lecture). Elle ne mesure aucune durée : elle DEMANDE l'état, et le serveur juge l'inactivité (K-17 applique les dix minutes sans rien prolonger).
  const polling = shouldPollStaff(state);
  useEffect(() => {
    if (!polling) return;
    const lire = () => {
      if (document.visibilityState === "hidden") return;
      if (readsInFlight.current > 0) return;
      void read({ quiet: true });
    };
    const timer = setInterval(lire, STAFF_POLL_INTERVAL_MS);
    document.addEventListener("visibilitychange", lire);
    window.addEventListener("focus", lire);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", lire);
      window.removeEventListener("focus", lire);
    };
  }, [polling, read]);

  // L'interrupteur de 401 `STAFF_SESSION_REQUIRED` (S-296) : l'état passe à « entrée », puis K-17 est relu — sauf si une lecture est déjà en vol (jamais une boucle : un refus qui arrive pendant une lecture
  // n'en déclenche pas une autre, et ne périme pas celle en vol).
  useEffect(
    () =>
      subscribeStaffRefusal(() => {
        dispatch({ type: "refused" });
        if (readsInFlight.current === 0) void read();
      }),
    [subscribeStaffRefusal, read]
  );

  const login = useCallback(
    async (input: StaffLoginInput) => {
      const before = pendingRef.current;
      pendingRef.current = true;
      try {
        return await staff.login(input);
      } catch (error) {
        pendingRef.current = before;
        throw error;
      }
    },
    [staff]
  );

  const changePassword = useCallback(
    async (input: StaffPasswordChangeInput) => {
      const before = pendingRef.current;
      pendingRef.current = true;
      try {
        return await staff.changePassword(input);
      } catch (error) {
        pendingRef.current = before;
        throw error;
      }
    },
    [staff]
  );

  // K-14 (rang 63, D361) : la réponse va à l'APPELANT, telle quelle ; tant que son PIN est à l'écran, une lecture de K-17 ne change pas la phase (`pendingRef`). Un 409 « déjà activée » : K-17 est relu — l'écran se couvre
  // si la couche a été allumée ailleurs — et l'erreur est relancée à l'appelant, qui affiche le refus. Aucun autre refus ne relit quoi que ce soit.
  const activate = useCallback(
    async (input: StaffActivateInput) => {
      const before = pendingRef.current;
      pendingRef.current = true;
      try {
        return await staff.activate(input);
      } catch (error) {
        pendingRef.current = before;
        if ((error as { code?: unknown } | null)?.code === StaffErrorCode.STAFF_ALREADY_ACTIVATED) void read();
        throw error;
      }
    },
    [read, staff]
  );

  const adopt = useCallback(
    (member: StaffMemberDTO) => {
      pendingRef.current = false;
      clock.begin();
      dispatch({ type: "adopt", member });
      void read();
    },
    [clock, read]
  );

  const pinLogin = useCallback(
    async (input: StaffPinLoginInput): Promise<StaffMemberDTO> => {
      const answer: unknown = await staff.pinLogin(input);
      const member = (answer as { member?: unknown } | null | undefined)?.member;
      if (!isMember(member)) throw new Error("Réponse inattendue de la connexion par PIN.");
      adopt(member);
      return member;
    },
    [staff, adopt]
  );

  const lock = useCallback(async () => {
    try {
      await staff.logout();
    } catch {
      // Un K-16 en échec n'empêche PAS le verrou : l'application est mise dehors, et le verrou voulu interdit qu'une lecture la rouvre sans identification.
    }
    pendingRef.current = false;
    clock.begin();
    dispatch({ type: "lock" });
    void read();
  }, [clock, read, staff]);

  const leave = useCallback(async () => {
    try {
      await staff.logout();
    } catch {
      // ME-15 : K-16 d'abord ; son échec est IGNORÉ, jamais bloquant — sans quoi un poste qui ne joint plus le serveur ne pourrait plus quitter.
    }
    pendingRef.current = false;
    clock.begin();
    await logout();
  }, [clock, logout, staff]);

  const retry = useCallback(() => {
    dispatch({ type: "retry" });
    void read();
  }, [read]);

  // Rang 71 (D369, (D), S-402) — la carte des membres dit au portillon qu'un temporaire est à l'écran (le NOM, jamais le secret), puis que la phrase a servi. Stables (`dispatch` l'est) : la carte s'en sert dans ses effets.
  const temporaryShown = useCallback((memberName: string | null) => dispatch({ type: "temporary-shown", memberName }), []);
  const dismissUnnoted = useCallback(() => dispatch({ type: "unnoted-dismissed" }), []);

  const value = useMemo<StaffLayerValue>(
    () => ({
      phase: state.phase,
      member: state.member,
      accessRole: state.lastRole,
      knownMembers: state.knownMembers,
      gateOpen: isGateOpen(state),
      keepMounted: keepsChildrenMounted(state),
      entryKind: entryKindOf(state),
      locked: isLockedState(state),
      lastMember: state.knownMembers.find((m) => m.id === state.lastMemberId) ?? null,
      epoch: state.epoch,
      draftOwner: draftOwnerOf(state),
      login,
      changePassword,
      activate,
      pinLogin,
      adopt,
      lock,
      leave,
      retry,
      unnotedTemporary: state.unnotedTemporary?.memberName ?? null,
      temporaryShown,
      dismissUnnoted
    }),
    [state, login, changePassword, activate, pinLogin, adopt, lock, leave, retry, temporaryShown, dismissUnnoted]
  );

  const membersApi = useMemo<StaffMembersApi>(
    () => ({
      listMembers: () => staff.listMembers(),
      createMember: (input) => staff.createMember(input),
      resetMemberPassword: (memberId) => staff.resetMemberPassword(memberId),
      disableMember: (memberId) => staff.disableMember(memberId)
    }),
    [staff]
  );

  return (
    <StaffLayerContext.Provider value={value}>
      <StaffMembersContext.Provider value={membersApi}>{children}</StaffMembersContext.Provider>
    </StaffLayerContext.Provider>
  );
}

export function useStaffMembersApi(): StaffMembersApi {
  const api = useContext(StaffMembersContext);
  if (api === null) throw new Error("useStaffMembersApi doit être utilisé sous <StaffLayerProvider>.");
  return api;
}

export function useStaffLayer(): StaffLayerValue {
  const ctx = useContext(StaffLayerContext);
  if (ctx === null) throw new Error("useStaffLayer doit être utilisé sous <StaffLayerProvider>.");
  return ctx;
}
