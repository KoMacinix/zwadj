// Client API auth PARTAGÉ client/pro (Lot 6 — D18). Logique PURE, framework-free :
// testée unitairement avec un fetch injecté. AUCUNE lecture d'env ici — chaque
// app injecte sa base URL (process.env côté Next, import.meta.env côté Vite).
// Trois responsabilités :
//   1. parler l'enveloppe d'erreur de l'API (filtre Nest → ApiError typée) ;
//   2. porter l'access token EN MÉMOIRE JS uniquement (D2 — jamais de storage) ;
//   3. rafraîchir en SINGLE-FLIGHT et rejouer UNE fois sur 401 (note Lot 3 :
//      le front sérialise ses refresh — c'est ce mutex).
import type {
  AuthUserDTO,
  ForgotPasswordResponse,
  GoogleAuthInput,
  GoogleAuthResponse,
  LoginInput,
  LoginOutcome,
  LoginResponse,
  MfaChallengeResponse,
  MfaEnrollConfirmInput,
  MfaEnrollConfirmResponse,
  MfaEnrollStartInput,
  MfaEnrollStartResponse,
  LogoutResponse,
  MeResponse,
  MfaVerifyInput,
  MfaVerifyResponse,
  RegisterInput,
  RegisterResponse,
  ResendVerificationResponse,
  ResetPasswordResponse,
  VerifyEmailResponse
} from "@zwadj/types";



/** Une issue de validation Zod telle que renvoyée par la pipe de l'API. */
export interface ApiIssue {
  path: string;
  message: string; // clé i18n auth.validation.*
}

/** Erreur API normalisée : code métier stable + clé i18n + issues éventuelles. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    readonly messageKey: string | undefined,
    readonly issues: ApiIssue[] = []
  ) {
    super(messageKey ?? code);
    this.name = "ApiError";
  }
}

/** L'API est injoignable (réseau coupé, serveur éteint). */
export class NetworkError extends Error {
  constructor() {
    super("network");
    this.name = "NetworkError";
  }
}

/**
 * Rang 76 (D374, MFA-2, MD-20) — le login a rendu le DÉFI d'un administrateur, et l'appelant ne sait pas le traiter (aucun écran du code avant MFA-4 ; le site client
 * ne sert jamais un administrateur). Lever plutôt qu'ouvrir : un défi n'est pas une session.
 */
export class MfaRequiredError extends Error {
  constructor() {
    super("mfa-required");
    this.name = "MfaRequiredError";
  }
}

/**
 * Rang 76 (D374, S-455) — LE discriminant de l'union du login : `mfaRequired === true`. Il vit ICI et nulle part ailleurs : ce paquet n'importe de `@zwadj/types` que des TYPES
 * (aucune dépendance d'exécution : ses tests ne lisent jamais un `dist` périmé).
 */
export function isMfaChallenge(outcome: LoginOutcome): outcome is MfaChallengeResponse {
  return (outcome as Partial<MfaChallengeResponse>).mfaRequired === true;
}

/** Rang 76 (D374) — LA règle des consommateurs du login qui n'ont pas l'écran du code : une session passe telle quelle, un défi LÈVE `MfaRequiredError`. Une fonction, pas une copie par application. */
export function requireSession(outcome: LoginOutcome): LoginResponse {
  if (isMfaChallenge(outcome)) throw new MfaRequiredError();
  return outcome;
}

interface ErrorEnvelope {
  statusCode?: number;
  message?: { code?: string; message?: string; issues?: ApiIssue[] };
}

/** Exporté (Lot A5) : le client venue réutilise CE parseur — la doctrine
 *  `ApiError` (code métier + clé i18n + issues) ne doit exister qu'ici. */
export async function toApiError(res: Response): Promise<ApiError> {
  let body: ErrorEnvelope = {};
  try {
    body = (await res.json()) as ErrorEnvelope;
  } catch {
    /* corps non-JSON (proxy, etc.) : on retombe sur le status seul */
  }
  return new ApiError(
    res.status,
    body.message?.code ?? (res.status === 429 ? "RATE_LIMITED" : "UNKNOWN"),
    body.message?.message,
    body.message?.issues ?? []
  );
}

/** Init d'une requête authentifiée générique (Lot A5). Volontairement pauvre :
 *  ni `bearer` (toujours vrai ici) ni headers libres — la primitive reste une
 *  primitive, pas un second client HTTP.
 *
 *  Lot A6a-P : `body` reste `unknown` — AUCUN élargissement de type n'est
 *  nécessaire pour le multipart, `FormData` y entre déjà. La seule chose qui
 *  change est le RUNTIME de `raw()` : un `FormData` passe tel quel, sans
 *  `JSON.stringify` ni `Content-Type` (le navigateur pose la boundary). */
export interface AuthedRequestInit {
  method?: string;
  body?: unknown;
  /** Rang 33 (D326) — `"blob"` : la réponse de SUCCÈS est un fichier (le PDF d'un devis), lue en `Blob` au lieu d'être parsée en JSON. Les ERREURS restent du JSON, lues
   *  par `toApiError` comme toujours. Défaut `"json"` : aucun appelant existant ne change. Le mutex et le rejeu après 401 ne sont pas touchés. */
  responseType?: "json" | "blob";
}

export interface AuthClient {
  bootstrap(): Promise<AuthUserDTO | null>;
  /** Rang 76 (D374) — une UNION : la session, ou le DÉFI d'un administrateur (MFA imposée). Sur un défi, AUCUN jeton n'est gardé. */
  login(input: LoginInput): Promise<LoginOutcome>;
  /** Lot 9 — POST /auth/google (ID token GIS + locale courante du front).
   *  Consommé par le Client UNIQUEMENT (cadrage OAuth : bouton absent du Pro) ;
   *  vit ici pour partager le stockage mémoire du token (D2) avec login(). */
  googleAuth(input: GoogleAuthInput): Promise<GoogleAuthResponse>;
  register(input: RegisterInput): Promise<RegisterResponse>;
  logout(): Promise<LogoutResponse>;
  me(): Promise<MeResponse>;
  verifyEmail(token: string): Promise<VerifyEmailResponse>;
  resendVerification(email: string): Promise<ResendVerificationResponse>;
  forgotPassword(email: string): Promise<ForgotPasswordResponse>;
  resetPassword(token: string, password: string): Promise<ResetPasswordResponse>;
  /**
   * Lot A5 (§8, option a) — primitive authentifiée GÉNÉRIQUE, ouverte aux
   * autres domaines (venue aujourd'hui, réservations demain). Délègue au
   * `authed<T>` privé : MÊME token mémoire (D2), MÊME mutex single-flight —
   * N appels 401 concurrents ⇒ UN `POST /auth/refresh` et UN rejeu, jamais de
   * boucle. C'est ce qui évite une 3ᵉ voie à `fetch` nu authentifié.
   */
  authedRequest<T>(path: string, init?: AuthedRequestInit): Promise<T>;
  getAccessToken(): string | null;
}

/**
 * Rang 76 (D374, MFA-2, S-449) — la seconde étape de la connexion d'un administrateur. Elle vit À CÔTÉ d'`AuthClient`, pas dedans : une méthode de plus à
 * l'interface casserait les doubles littéraux des deux applications (le piège que `auth-context.tsx` du Pro nomme, « déjà payé deux fois »). La fabrique rend les DEUX ;
 * l'écran du code (MFA-4) lira ce type.
 */
export interface AdminMfaAuthClient {
  /** POST /auth/mfa/verify — la session rendue est gardée EXACTEMENT comme au login (le jeton en mémoire, le cookie posé par le serveur). */
  verifyMfa(input: MfaVerifyInput): Promise<MfaVerifyResponse>;
  /**
   * Rang 77 (D375, MFA-3) — POST /auth/mfa/enroll/start : le défi `ENROLL` du login et le code d'inscription ; rend le SECRET, UNE fois (Base32 groupé et lien `otpauth://`). ⛔ Aucun jeton n'est gardé NI effacé :
   * un secret n'est pas une session. L'appelant ne le garde nulle part que dans l'état de SON écran.
   */
  enrollStart(input: MfaEnrollStartInput): Promise<MfaEnrollStartResponse>;
  /** POST /auth/mfa/enroll/confirm — le premier code du secret : la session rendue est gardée EXACTEMENT comme au login ; les dix codes de secours (UNE fois) sont rendus à l'appelant et ne sont gardés par personne. */
  enrollConfirm(input: MfaEnrollConfirmInput): Promise<MfaEnrollConfirmResponse>;
}

/**
 * Fabrique du client. `fetchImpl` est injectable pour les tests ; en prod
 * c'est le fetch du navigateur, TOUJOURS avec credentials: "include" pour que
 * le cookie httpOnly `zwadj_rt` circule (D2).
 */
export function createAuthClient(
  baseUrl: string,
  fetchImpl: typeof fetch = (...args) => fetch(...args)
): AuthClient & AdminMfaAuthClient {
  let accessToken: string | null = null;
  /** Promesse du refresh EN COURS, partagée par TOUS les appelants (D115) :
   *  le boot d'app comme le rejeu après 401. Remise à `null` au règlement. */
  let refreshInFlight: Promise<LoginResponse | null> | null = null;

  async function raw<T>(
    path: string,
    init: { method?: string; body?: unknown; bearer?: boolean; responseType?: "json" | "blob" } = {}
  ): Promise<T> {
    // A6a-P — PASSE-PLAT multipart : un FormData part tel quel et SANS
    // Content-Type. Le poser à la main casse le multipart (la boundary est
    // générée par le navigateur et doit figurer dans l'en-tête). `typeof` en
    // garde : ce fichier tourne aussi côté Node (SSR du client Next).
    const isFormData = typeof FormData !== "undefined" && init.body instanceof FormData;
    let res: Response;
    try {
      res = await fetchImpl(`${baseUrl}/api/v1${path}`, {
        method: init.method ?? "GET",
        credentials: "include",
        headers: {
          ...(init.body !== undefined && !isFormData ? { "Content-Type": "application/json" } : {}),
          ...(init.bearer && accessToken ? { Authorization: `Bearer ${accessToken}` } : {})
        },
        // Le rejeu après 401 réutilise CETTE MÊME instance : un FormData n'est
        // pas consommé par fetch (le corps est sérialisé à chaque envoi), il
        // reste donc ré-émissible — contrairement à un ReadableStream.
        body: init.body === undefined ? undefined : isFormData ? (init.body as FormData) : JSON.stringify(init.body)
      });
    } catch {
      throw new NetworkError();
    }
    if (!res.ok) throw await toApiError(res);
    // 204 sans corps (Lot A5 : DELETE /venues/:id) — rien à parser. Tolérance
    // VOLONTAIREMENT limitée à ce cas : toute autre réponse doit porter du JSON,
    // un corps vide inattendu reste une erreur (et non un `undefined` silencieux).
    if (res.status === 204) return undefined as T;
    // Rang 33 (D326) : un fichier (PDF) se lit en `Blob`. Une réponse de SUCCÈS seulement : une erreur est sortie plus haut, en JSON.
    if (init.responseType === "blob") return (await res.blob()) as T;
    return (await res.json()) as T;
  }

  /**
   * SINGLE-FLIGHT : dix appels concurrents = UN seul POST /auth/refresh.
   * Indispensable côté front : l'API traite un refresh concurrent du même
   * token comme une réutilisation (D10) et révoque **toutes** les sessions de
   * l'utilisateur (`revokeAllSessions(…, "concurrent_refresh")`).
   *
   * ⚠ D115 — la fonction rend désormais la SESSION, plus seulement le token.
   * Elle ne rendait que l'`accessToken`, donc `bootstrap()` — qui a besoin de
   * l'utilisateur — ne pouvait pas s'en servir et appelait `raw()` en direct,
   * HORS mutex. Le mutex existait et fonctionnait ; il ne couvrait qu'un seul
   * des deux chemins qui rafraîchissent. Élargir le type de retour est ce qui
   * rend l'unique chemin possible.
   */
  function refreshSession(): Promise<LoginResponse | null> {
    refreshInFlight ??= raw<LoginResponse>("/auth/refresh", { method: "POST" })
      .then((session) => {
        accessToken = session.accessToken;
        return session;
      })
      .catch(() => {
        accessToken = null;
        return null;
      })
      .finally(() => {
        refreshInFlight = null;
      });
    return refreshInFlight;
  }

  /** Requête authentifiée : Bearer en mémoire, et sur 401 UNAUTHENTICATED,
   *  UN refresh puis UN rejeu — jamais de boucle. */
  async function authed<T>(path: string, init: { method?: string; body?: unknown; responseType?: "json" | "blob" } = {}): Promise<T> {
    try {
      return await raw<T>(path, { ...init, bearer: true });
    } catch (e) {
      const expired = e instanceof ApiError && e.status === 401 && e.code === "UNAUTHENTICATED";
      if (!expired) throw e;
      const renewed = await refreshSession();
      if (!renewed) throw e;
      return raw<T>(path, { ...init, bearer: true });
    }
  }

  return {
    /**
     * Boot d'app : tentative silencieuse de session via le cookie (D12 : la
     * réponse du refresh porte déjà l'utilisateur — zéro /me en plus).
     *
     * ⚠ D115 — passe par `refreshSession()`, jamais par `raw()` en direct.
     * L'appel direct était la cause du double `POST /auth/refresh` au
     * démarrage : `StrictMode` monte l'effet deux fois, l'API voyait deux
     * rotations concurrentes du MÊME cookie, et répondait en révoquant toutes
     * les sessions de l'utilisateur — sur tous ses appareils.
     *
     * Ce que ce mutex NE couvre PAS, et ne peut pas couvrir : deux ONGLETS.
     * Il est par instance JS ; deux onglets sont deux instances qui présentent
     * le même cookie. Voir D116.
     */
    async bootstrap() {
      const session = await refreshSession();
      return session?.user ?? null;
    },

    async login(input) {
      const outcome = await raw<LoginOutcome>("/auth/login", { method: "POST", body: input });
      // Rang 76 (D374) — un DÉFI n'a pas de jeton : rien n'est gardé, et l'éventuel jeton d'une session précédente est OUBLIÉ (le compte qui se connecte n'est plus celui-là).
      accessToken = isMfaChallenge(outcome) ? null : outcome.accessToken;
      return outcome;
    },

    async verifyMfa(input) {
      const session = await raw<MfaVerifyResponse>("/auth/mfa/verify", { method: "POST", body: input });
      accessToken = session.accessToken;
      return session;
    },

    async enrollStart(input) {
      return raw<MfaEnrollStartResponse>("/auth/mfa/enroll/start", { method: "POST", body: input });
    },

    async enrollConfirm(input) {
      const session = await raw<MfaEnrollConfirmResponse>("/auth/mfa/enroll/confirm", { method: "POST", body: input });
      accessToken = session.accessToken;
      return session;
    },

    async googleAuth(input) {
      // 200 même à la création (arbitrage Lot 8) : une seule forme de réponse,
      // donc un seul chemin d'hydratation — identique à login().
      const session = await raw<GoogleAuthResponse>("/auth/google", { method: "POST", body: input });
      accessToken = session.accessToken;
      return session;
    },

    register: (input) => raw<RegisterResponse>("/auth/register", { method: "POST", body: input }),

    async logout() {
      const res = await raw<LogoutResponse>("/auth/logout", { method: "POST" }).catch(() => ({ status: "ok" }) as LogoutResponse);
      accessToken = null; // même si l'API était injoignable : état local cohérent
      return res;
    },

    me: () => authed<MeResponse>("/auth/me"),
    verifyEmail: (token) => raw<VerifyEmailResponse>(`/auth/verify-email/${encodeURIComponent(token)}`),
    resendVerification: (email) => raw<ResendVerificationResponse>("/auth/resend-verification", { method: "POST", body: { email } }),
    forgotPassword: (email) => raw<ForgotPasswordResponse>("/auth/forgot-password", { method: "POST", body: { email } }),
    resetPassword: (token, password) =>
      raw<ResetPasswordResponse>("/auth/reset-password", { method: "POST", body: { token, password } }),

    authedRequest: <T,>(path: string, init?: AuthedRequestInit) => authed<T>(path, init),

    getAccessToken: () => accessToken
  };
}
