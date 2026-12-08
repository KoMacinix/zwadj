import { z } from "zod";
import { normalizeDzPhone } from "./phone";
import type { Locale, UserRole } from "./enums";

// ─────────────────────────────────────────────────────────────────────────────
// Schémas Zod AUTH — partagés front/back (AGENTS.md : « Validation Zod
// (partagé front/back) », « DTOs + validation Zod aux frontières »).
// Les messages sont des CLÉS i18n (auth.validation.*) : l'API les renvoie
// telles quelles dans son enveloppe d'erreur, les fronts les localisent.
// ─────────────────────────────────────────────────────────────────────────────

/** Politique mot de passe validée (Lot 0) : min 8, ≥ 1 lettre, ≥ 1 chiffre, max 128. */
export const passwordSchema = z
  .string({ required_error: "auth.validation.passwordRequired" })
  .min(8, "auth.validation.passwordTooShort")
  .max(128, "auth.validation.passwordTooLong")
  .regex(/[\p{L}]/u, "auth.validation.passwordNeedsLetter")
  .regex(/\d/, "auth.validation.passwordNeedsDigit");

export const emailSchema = z
  .string({ required_error: "auth.validation.emailRequired" })
  .trim()
  .toLowerCase()
  .email("auth.validation.emailInvalid")
  .max(254, "auth.validation.emailInvalid");

/**
 * Téléphone algérien — MOBILE, et NORMALISÉ à l'entrée (Lot R3).
 *
 * Deux changements par rapport à la version précédente (`/^\+213\d{8,9}$/`),
 * et il faut les lire ensemble :
 *
 * 1. ⚠ LE SCHÉMA ACCEPTE DÉSORMAIS LA SAISIE LOCALE et rend l'E.164. Personne
 *    ne tape `+213` de lui-même : on écrit `0555 12 34 56`. Exiger la forme
 *    canonique revenait à demander à l'utilisateur de faire la conversion que
 *    la machine sait faire. C'est un ÉLARGISSEMENT du contrat — tout ce qui
 *    passait hier passe encore, à l'exception du point 2.
 *
 * 2. ⚠ LES FIXES NE PASSENT PLUS. `+213` + 8 chiffres (Alger `021`, Oran
 *    `041`…) était accepté ; il ne l'est plus. Raison : `ProProfile.phone` est
 *    la destination WhatsApp des notifications (D60), et WhatsApp n'existe pas
 *    sur un fixe — un pro inscrit avec un fixe ne recevait rien, sans erreur
 *    nulle part. Et la clé de dédoublonnage du futur portefeuille doit désigner
 *    une personne joignable.
 *
 * La conversion vit dans `./phone`, en UNE SEULE copie partagée par le Pro, le
 * Client et l'API — comme `roundToDinar` pour l'argent. Deux écritures du même
 * numéro qui ne donneraient pas la même chaîne produiraient deux fiches pour
 * une seule personne.
 */
export const dzPhoneSchema = z
  .string({ required_error: "auth.validation.phoneRequired" })
  .trim()
  .transform((saisie, ctx) => {
    const e164 = normalizeDzPhone(saisie);
    if (e164 === null) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "auth.validation.phoneInvalid" });
      return z.NEVER;
    }
    return e164;
  });

export const localeSchema = z.enum(["fr", "ar"]).default("fr");

/** Inscription CLIENT (D3 : le pro a son propre schéma, champs métier en plus).
 *  Correctif 7.2 : prénom/nom OBLIGATOIRES (messages = clés i18n, comme toute
 *  règle requise de ce fichier) ; téléphone OPTIONNEL, même format +213 que le
 *  pro quand il est fourni (User.phone nullable — aucune migration). */
export const registerClientSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  firstName: z
    .string({ required_error: "auth.validation.firstNameRequired" })
    .trim()
    .min(1, "auth.validation.firstNameRequired")
    .max(100, "auth.validation.firstNameTooLong"),
  lastName: z
    .string({ required_error: "auth.validation.lastNameRequired" })
    .trim()
    .min(1, "auth.validation.lastNameRequired")
    .max(100, "auth.validation.lastNameTooLong"),
  phone: dzPhoneSchema.optional(),
  locale: localeSchema
});
export type RegisterClientInput = z.infer<typeof registerClientSchema>;

/** Inscription PRO (D3 option A) : businessName + phone dès l'inscription,
 *  création User + ProProfile en une transaction côté API. */
export const registerProSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  businessName: z
    .string({ required_error: "auth.validation.businessNameRequired" })
    .trim()
    .min(2, "auth.validation.businessNameTooShort")
    .max(150, "auth.validation.businessNameTooLong"),
  phone: dzPhoneSchema,
  locale: localeSchema
});
export type RegisterProInput = z.infer<typeof registerProSchema>;

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string({ required_error: "auth.validation.passwordRequired" }).min(1, "auth.validation.passwordRequired"),
  // Lot 7 — « Se souvenir de moi » : true (défaut) = cookie refresh persistant
  // 30 j ; false = cookie de SESSION (meurt avec le navigateur). Le défaut
  // couvre aussi le pro, qui n'expose pas la case.
  rememberMe: z.boolean().optional().default(true)
});
// z.INPUT (pas z.infer/output) : rememberMe porte un .default(true), donc le
// type d'ENTRÉE le laisse optionnel pour tout appelant de login() ; le
// default n'est matérialisé qu'au .parse() (ValidationPipe côté API).
export type LoginInput = z.input<typeof loginSchema>;

export const forgotPasswordSchema = z.object({ email: emailSchema });
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z.object({
  token: z.string({ required_error: "auth.validation.tokenRequired" }).min(20, "auth.validation.tokenInvalid"),
  password: passwordSchema
});
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

export const resendVerificationSchema = z.object({ email: emailSchema });
export type ResendVerificationInput = z.infer<typeof resendVerificationSchema>;

/** POST /auth/google (Lot 8) : ID token Google Identity Services, vérifié
 *  côté API (`google-auth-library`, audience = GOOGLE_CLIENT_ID). `locale` =
 *  locale COURANTE du front, utilisée UNIQUEMENT à la création d'un compte
 *  (un compte existant garde la sienne) — même défaut `fr` que l'inscription. */
export const googleAuthSchema = z.object({
  idToken: z.string({ required_error: "auth.validation.tokenRequired" }).min(1, "auth.validation.tokenRequired"),
  locale: localeSchema
});
// z.INPUT (patron loginSchema) : locale porte un .default("fr") — optionnelle
// pour l'appelant, matérialisée au .parse() (ValidationPipe côté API).
export type GoogleAuthInput = z.input<typeof googleAuthSchema>;

/** Codes d'erreur métier auth (stables, consommés par les fronts). */
export const AuthErrorCode = {
  EMAIL_ALREADY_USED: "EMAIL_ALREADY_USED",
  INVALID_CREDENTIALS: "INVALID_CREDENTIALS", // login : email inconnu OU mauvais mdp (anti-énumération, D5)
  EMAIL_NOT_VERIFIED: "EMAIL_NOT_VERIFIED", // D1 : bloquant pour PRO/ADMIN uniquement
  TOKEN_INVALID_OR_EXPIRED: "TOKEN_INVALID_OR_EXPIRED",
  UNAUTHENTICATED: "UNAUTHENTICATED", // JWT absent/invalide/expiré (JwtAuthGuard global, Lot 2)
  FORBIDDEN: "FORBIDDEN", // rôle insuffisant (RolesGuard, Lot 2)
  // ── OAuth Google (Lot 8) ──────────────────────────────────────────────────
  GOOGLE_TOKEN_INVALID: "GOOGLE_TOKEN_INVALID", // signature/audience/expiration/forme — indistincts (pas d'oracle)
  GOOGLE_EMAIL_NOT_VERIFIED: "GOOGLE_EMAIL_NOT_VERIFIED", // email_verified=false côté Google : jamais de compte sur un email non prouvé
  GOOGLE_ACCOUNT_NOT_CLIENT: "GOOGLE_ACCOUNT_NOT_CLIENT", // email lié à un compte PRO/ADMIN → « connectez-vous via l'espace Pro » (Lot 9)
  GOOGLE_ACCOUNT_CONFLICT: "GOOGLE_ACCOUNT_CONFLICT", // identité Google déjà liée ailleurs / différente — cas limite, pas d'auto-réparation
  GOOGLE_AUTH_DISABLED: "GOOGLE_AUTH_DISABLED", // GOOGLE_CLIENT_ID absent de l'env (503) — dev sans projet Google Cloud
  // ── MFA des administrateurs (rang 76, D374, MFA-2) ────────────────────────
  MFA_INVALID: "MFA_INVALID" // POST /auth/mfa/verify : défi inconnu, expiré, consommé, d'une autre finalité, ou code faux — UN seul refus (MD-11)
} as const;
export type AuthErrorCode = (typeof AuthErrorCode)[keyof typeof AuthErrorCode];

/**
 * Schéma de POST /auth/register — endpoint unique, union discriminée par rôle
 * (backlog : « Implement POST /auth/register » ; D3 : le PRO fournit
 * businessName + phone). ADMIN est volontairement inéligible à l'inscription.
 */
export const registerSchema = z.discriminatedUnion("role", [
  registerClientSchema.extend({ role: z.literal("CLIENT") }),
  registerProSchema.extend({ role: z.literal("PRO") })
]);
export type RegisterInput = z.infer<typeof registerSchema>;

/** Token opaque de vérification/reset : 43 caractères base64url (256 bits). */
export const opaqueTokenSchema = z
  .string({ required_error: "auth.validation.tokenRequired" })
  .regex(/^[A-Za-z0-9_-]{43}$/, "auth.validation.tokenInvalid");

// ── DTOs de réponse (contrats consommés par les fronts, Lots 5/6) ───────────
export interface RegisteredUserDTO {
  id: string;
  email: string;
  role: "CLIENT" | "PRO";
  locale: "fr" | "ar";
}
export interface RegisterResponse {
  user: RegisteredUserDTO;
}
export interface VerifyEmailResponse {
  status: "verified";
}
/**
 * Utilisateur authentifié tel qu'exposé par POST /auth/login et GET /auth/me.
 * `emailVerified` est un booléen dérivé (jamais la date brute) : c'est LA
 * source du bandeau « vérifiez votre email » côté Client (D1) — le JWT ne
 * porte volontairement pas cette info (D4 : claims minimales, données
 * fraîches via /auth/me).
 */
export interface AuthUserDTO {
  id: string;
  email: string;
  role: UserRole;
  locale: Locale;
  emailVerified: boolean;
  firstName: string | null;
  lastName: string | null;
  /** Lot A10 — le CLIENT n'a pas de `ProProfile` : son téléphone vit sur
   *  `User`. A11 en a besoin pour l'écran de profil côté Client. */
  phone: string | null;
  /** Lot A10 / D42 — dérivé de `passwordHash != null`. PILOTE l'écran mot de
   *  passe : `false` ⇒ « Définir un mot de passe », deux champs, AUCUN champ
   *  « ancien mot de passe » (il n'existe pas — le demander est un cul-de-sac). */
  hasPassword: boolean;
  /** Lot A10 — dérivé de `googleSub != null`. Un compte peut porter les DEUX. */
  hasGoogle: boolean;
  /** Renseigné pour un PRO uniquement (D3) — null pour CLIENT/ADMIN.
   *  `phone2` (D38) : seconde ligne, beaucoup de salles en ont deux. */
  proProfile: {
    businessName: string;
    phone: string;
    phone2: string | null;
    /** D60 (F1) — canaux choisis. Au moins un des deux est vrai, garanti par
     *  `CHECK pro_profiles_one_channel_required` : un pro sans canal ne verrait
     *  plus jamais une demande arriver. */
    notifyByEmail: boolean;
    notifyBySms: boolean;
  } | null;
}
/** POST /auth/login — l'access token va en mémoire JS ; le refresh token, lui,
 *  n'apparaît JAMAIS dans le corps : cookie httpOnly `zwadj_rt` (D2). */
export interface LoginResponse {
  accessToken: string;
  user: AuthUserDTO;
}
/**
 * Rang 76 (D374, MFA-2, cadrage D371 § 5) — POST /auth/login rend une UNION : la session d'aujourd'hui (`LoginResponse`), ou, pour un ADMIN quand la MFA est
 * imposée, un DÉFI — ni jeton ni cookie (S-415). `challengeToken` est opaque (43 caractères base64url, 5 minutes, usage unique) ; seul son haché est en base.
 * `purpose` : `VERIFY` (le compte a un facteur : `POST /auth/mfa/verify`) ou `ENROLL` (pas de facteur : l'inscription, MFA-3). Un CLIENT ou un PRO ne reçoit JAMAIS de défi.
 */
export type MfaChallengePurpose = "VERIFY" | "ENROLL";
export interface MfaChallengeResponse {
  mfaRequired: true;
  purpose: MfaChallengePurpose;
  challengeToken: string;
}
/** Le discriminant de l'union est `mfaRequired === true` (une session n'a pas ce champ) ; sa fonction vit dans `@zwadj/api-client` (`isMfaChallenge`), son seul consommateur d'exécution. */
export type LoginOutcome = LoginResponse | MfaChallengeResponse;
/** POST /auth/mfa/verify — le défi et un code : un TOTP à six chiffres ou un code de secours (le serveur les distingue). Réponse : la session (`LoginResponse`) et le cookie. */
export const mfaVerifySchema = z.object({
  challengeToken: opaqueTokenSchema,
  code: z.string({ required_error: "auth.validation.mfaCodeRequired" }).trim().min(1, "auth.validation.mfaCodeRequired").max(32, "auth.validation.mfaCodeInvalid")
});
export type MfaVerifyInput = z.infer<typeof mfaVerifySchema>;
export type MfaVerifyResponse = LoginResponse;
/**
 * Rang 77 (D375, MFA-3, cadrage D371 § 2.4 et § 5) — l'INSCRIPTION d'un administrateur à la MFA, en deux routes. Le défi est celui du login (`purpose: "ENROLL"`, MFA-2).
 * `POST /auth/mfa/enroll/start` : le défi et le code d'inscription délivré par `admin:promote` ; la réponse porte le SECRET, rendu UNE fois (Base32 groupé par quatre, et le lien
 * `otpauth://` pour une application d'authentification) — jamais relisible, `Cache-Control: no-store`. `POST /auth/mfa/enroll/confirm` : le défi et le premier code TOTP du secret ;
 * la réponse est la SESSION (comme au login) PLUS les dix codes de secours, rendus UNE fois. Tout refus des deux routes : le MÊME 401 `MFA_INVALID` (aucune cause ne fuit).
 */
export const mfaEnrollStartSchema = z.object({
  challengeToken: opaqueTokenSchema,
  enrollmentCode: z.string({ required_error: "auth.validation.mfaCodeRequired" }).trim().min(1, "auth.validation.mfaCodeRequired").max(32, "auth.validation.mfaCodeInvalid")
});
export type MfaEnrollStartInput = z.infer<typeof mfaEnrollStartSchema>;
export interface MfaEnrollStartResponse {
  /** Le secret TOTP en Base32, par groupes de quatre séparés par une espace (32 caractères). */
  secret: string;
  /** Le lien `otpauth://totp/…` : le même secret, pour une application d'authentification. */
  otpauthUrl: string;
}
export const mfaEnrollConfirmSchema = z.object({
  challengeToken: opaqueTokenSchema,
  code: z.string({ required_error: "auth.validation.mfaCodeRequired" }).trim().min(1, "auth.validation.mfaCodeRequired").max(32, "auth.validation.mfaCodeInvalid")
});
export type MfaEnrollConfirmInput = z.infer<typeof mfaEnrollConfirmSchema>;
export interface MfaEnrollConfirmResponse extends LoginResponse {
  /** Les dix codes de secours, à usage unique, rendus UNE fois : la base n'en garde que le haché. */
  backupCodes: string[];
}
/** GET /auth/me — lecture BDD fraîche, pas un décodage du JWT. */
export type MeResponse = AuthUserDTO;
/** POST /auth/refresh (D12) — même forme que le login : le front n'a qu'UN
 *  chemin d'hydratation de session (boot d'app = refresh, mêmes données). */
export type RefreshResponse = LoginResponse;
/** POST /auth/google (Lot 8) — même forme que le login (D12) : accessToken en
 *  mémoire JS, refresh en cookie httpOnly TOUJOURS persistant (D30). 200 même
 *  quand le compte vient d'être créé : la sémantique est « se connecter avec
 *  Google », pas « s'inscrire ». */
export type GoogleAuthResponse = LoginResponse;
/** POST /auth/logout — constante, idempotente : un logout n'échoue jamais. */
export interface LogoutResponse {
  status: "ok";
}
/** Réponse CONSTANTE de resend-verification (anti-énumération). */
export interface ResendVerificationResponse {
  status: "ok";
}
/** Réponse CONSTANTE de forgot-password (anti-énumération, même patron). */
export interface ForgotPasswordResponse {
  status: "ok";
}
/** POST /auth/reset-password — ne connecte PAS (D17) : l'utilisateur se
 *  reconnecte avec son nouveau mot de passe. */
export interface ResetPasswordResponse {
  status: "ok";
}
