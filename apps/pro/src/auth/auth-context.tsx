// Fournisseur de session (app Pro). Même architecture que le client (glue
// React fine autour du paquet partagé) avec UNE différence assumée : PAS
// d'enchaînement register→login — D1 interdit la session PRO non vérifiée,
// le parcours post-inscription est « vérifiez votre email » (D21).
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { AuthUserDTO, LoginInput, LoginOutcome, MfaEnrollConfirmInput, MfaEnrollStartInput, MfaEnrollStartResponse, MfaVerifyInput } from "@zwadj/types";
import { isMfaChallenge, requireSession } from "@zwadj/api-client";
import { createAuthClient, type AdminMfaAuthClient, type AuthClient } from "../lib/auth-client";
import { observeStaffRefusals } from "../staff/staff-refusal";

export type AuthStatus = "loading" | "anonymous" | "authenticated";

export interface AuthContextValue {
  status: AuthStatus;
  user: AuthUserDTO | null;
  /** Instance UNIQUE du client API (anonyme + authentifié) : les pages la
   *  consomment d'ici — c'est ce qui rend l'injection de test totale. */
  api: AuthClient;
  login(input: LoginInput): Promise<AuthUserDTO>;
  /**
   * Rang 78 (D376, MFA-4, S-482) — la réponse BRUTE du login : une SESSION (adoptée, comme `login`) ou le DÉFI d'un administrateur (RIEN n'est adopté : ni utilisateur, ni statut — le défi est rendu à l'appelant).
   * La page de connexion s'en sert ; `login()` ci-dessus est INCHANGÉ (un défi y lève `MfaRequiredError`), pour les consommateurs qui n'ont pas l'écran du code.
   */
  beginLogin(input: LoginInput): Promise<LoginOutcome>;
  /** Rang 78 (D376, S-482) — `POST /auth/mfa/verify` : la session est ADOPTÉE (comme au login) ; rend l'utilisateur, JAMAIS le jeton d'accès (aucun écran ne tient un jeton). */
  verifyMfa(input: MfaVerifyInput): Promise<AuthUserDTO>;
  /** Rang 78 (D376, S-482) — `POST /auth/mfa/enroll/start` : rend la clé et le lien à l'appelant, UNE fois ; n'adopte RIEN. */
  enrollStart(input: MfaEnrollStartInput): Promise<MfaEnrollStartResponse>;
  /**
   * Rang 78 (D376, R-8) — `POST /auth/mfa/enroll/confirm` : le serveur OUVRE la session, mais le contexte NE l'adopte PAS : il rend à l'APPELANT l'utilisateur et les dix codes de secours (UNE fois), sans le jeton
   * d'accès. Adopter ici ferait partir la page de connexion (fermée à une session ouverte, D148) et démonterait l'écran des codes avant qu'ils soient notés ; l'adoption est `adoptSession`, appelée par l'appelant
   * à l'acquittement ou au démontage de l'écran (patron de `activate` au rang 63, D361).
   */
  enrollConfirm(input: MfaEnrollConfirmInput): Promise<{ user: AuthUserDTO; backupCodes: string[] }>;
  /** Rang 78 (D376, S-485) — adopte une session DÉJÀ ouverte côté client d'API (celle de `enrollConfirm`) : utilisateur et statut. */
  adoptSession(user: AuthUserDTO): void;
  logout(): Promise<void>;
  /**
   * Lot A11a — réhydratation de la session APRÈS une mutation de compte.
   *
   * Deux formes, parce que les deux cas existent réellement :
   *  - `applyUser` quand l'API a déjà renvoyé le DTO à jour (PATCH profil) —
   *    aucun aller-retour de plus ;
   *  - `reloadUser` quand elle ne l'a pas fait (change-password répond
   *    `{ status: "ok" }`). Sans ce rechargement, `hasPassword` resterait à
   *    `false` en mémoire et l'écran mot de passe resterait bloqué en mode
   *    « définir » alors que le mot de passe VIENT d'être posé (D42).
   */
  applyUser(user: AuthUserDTO): void;
  reloadUser(): Promise<void>;
  /**
   * Rang 61 (D359, L36-4a) — S'ABONNE aux refus de session du personnel (401 `STAFF_SESSION_REQUIRED`) de TOUT appel passé par `api.authedRequest` (S-296, D128 : UN seul endroit). Rend la fonction de désabonnement.
   * Le portillon (`StaffLayerProvider`) est le seul abonné ; aucun écran n'a à le savoir.
   */
  subscribeStaffRefusal(listener: () => void): () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/** Rang 78 (D376, S-484) — le client injecté ne porte pas les appels de la MFA (un double de test, un client périmé) : le message de l'erreur, nommé. */
const MFA_CLIENT_MISSING = "mfa-client-missing";

/** Le port ÉTROIT des trois appels de la MFA : le client réel les porte (`createAuthClient` rend `AuthClient & AdminMfaAuthClient`), un double de test peut ne pas les porter. Un seul endroit où le type est élargi. */
const mfaPort = (client: AuthClient): Partial<AdminMfaAuthClient> => client as AuthClient & Partial<AdminMfaAuthClient>;

export function AuthProvider({
  children,
  client
}: {
  children: React.ReactNode;
  /** Injectable pour les tests de composants. */
  client?: AuthClient;
}) {
  const clientRef = useRef<AuthClient | null>(client ?? null);
  clientRef.current ??= createAuthClient();
  const rawApi = clientRef.current;
  // Rang 61 (D359) — `api.authedRequest` signale les refus de session du personnel puis RELANCE l'erreur, la même ; l'objet est stable tant que le client l'est (D128 : un seul enveloppeur pour tous les clients du domaine).
  const refusalListeners = useRef(new Set<() => void>());
  const api = useMemo(() => observeStaffRefusals(rawApi, () => refusalListeners.current.forEach((listener) => listener())), [rawApi]);
  const subscribeStaffRefusal = useCallback((listener: () => void) => {
    refusalListeners.current.add(listener);
    return () => {
      refusalListeners.current.delete(listener);
    };
  }, []);

  const [status, setStatus] = useState<AuthStatus>("loading");
  const [user, setUser] = useState<AuthUserDTO | null>(null);

  useEffect(() => {
    let cancelled = false;
    void api.bootstrap().then((restored) => {
      if (cancelled) return;
      setUser(restored);
      setStatus(restored ? "authenticated" : "anonymous");
    });
    return () => {
      cancelled = true;
    };
  }, [api]);

  const login = useCallback(
    async (input: LoginInput) => {
      // Rang 76 (D374, MD-20) — un DÉFI d'administrateur n'est pas une session : `requireSession` LÈVE `MfaRequiredError`, rien n'est ouvert (l'écran du code est MFA-4).
      const session = requireSession(await api.login(input));
      setUser(session.user);
      setStatus("authenticated");
      return session.user;
    },
    [api]
  );

  // Rang 78 (D376, S-482, S-484) — la réponse brute du login et les trois appels MFA. ⛔ SEUL le contexte adopte une session. Les trois méthodes vivent sur `AdminMfaAuthClient`, À CÔTÉ d'`AuthClient` (le type de `api`
  // ne change pas : un client injecté qui ne les porte pas — un double — fait REJETER l'appel avec une erreur nommée, jamais `undefined is not a function`).
  const adoptSession = useCallback((next: AuthUserDTO) => {
    setUser(next);
    setStatus("authenticated");
  }, []);

  const beginLogin = useCallback(
    async (input: LoginInput) => {
      const outcome = await api.login(input);
      if (isMfaChallenge(outcome)) return outcome;
      adoptSession(outcome.user);
      return outcome;
    },
    [api, adoptSession]
  );

  const verifyMfa = useCallback(
    async (input: MfaVerifyInput) => {
      const mfa = mfaPort(rawApi);
      if (typeof mfa.verifyMfa !== "function") throw new Error(MFA_CLIENT_MISSING);
      const session = await mfa.verifyMfa(input);
      adoptSession(session.user);
      return session.user;
    },
    [rawApi, adoptSession]
  );

  const enrollStart = useCallback(
    async (input: MfaEnrollStartInput) => {
      const mfa = mfaPort(rawApi);
      if (typeof mfa.enrollStart !== "function") throw new Error(MFA_CLIENT_MISSING);
      return mfa.enrollStart(input);
    },
    [rawApi]
  );

  const enrollConfirm = useCallback(
    async (input: MfaEnrollConfirmInput) => {
      const mfa = mfaPort(rawApi);
      if (typeof mfa.enrollConfirm !== "function") throw new Error(MFA_CLIENT_MISSING);
      const confirmed = await mfa.enrollConfirm(input);
      return { user: confirmed.user, backupCodes: confirmed.backupCodes };
    },
    [rawApi]
  );

  const applyUser = useCallback((next: AuthUserDTO) => {
    setUser(next);
  }, []);

  const reloadUser = useCallback(async () => {
    // `authedRequest` et non une méthode dédiée d'AuthClient : étendre cette
    // interface casserait les mocks manuels des DEUX apps (piège §0.4, déjà
    // payé deux fois). Le mutex de refresh est partagé de la même façon.
    const fresh = await api.authedRequest<AuthUserDTO>("/auth/me");
    setUser(fresh);
  }, [api]);

  const logout = useCallback(async () => {
    await api.logout();
    setUser(null);
    setStatus("anonymous");
  }, [api]);

  const value = useMemo<AuthContextValue>(
    () => ({ status, user, api, login, beginLogin, verifyMfa, enrollStart, enrollConfirm, adoptSession, logout, applyUser, reloadUser, subscribeStaffRefusal }),
    [status, user, api, login, beginLogin, verifyMfa, enrollStart, enrollConfirm, adoptSession, logout, applyUser, reloadUser, subscribeStaffRefusal]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth doit être utilisé sous <AuthProvider>.");
  return ctx;
}
