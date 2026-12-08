import { Body, Controller, Get, Header, HttpCode, HttpStatus, Inject, Param, Post, Req, Res } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
  ApiUnauthorizedResponse
} from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import {
  forgotPasswordSchema,
  googleAuthSchema,
  loginSchema,
  mfaEnrollConfirmSchema,
  mfaEnrollStartSchema,
  mfaVerifySchema,
  registerSchema,
  resendVerificationSchema,
  resetPasswordSchema,
  opaqueTokenSchema,
  type ForgotPasswordInput,
  type ForgotPasswordResponse,
  type GoogleAuthInput,
  type GoogleAuthResponse,
  type LoginInput,
  type LoginOutcome,
  type LogoutResponse,
  type MeResponse,
  type MfaEnrollConfirmInput,
  type MfaEnrollConfirmResponse,
  type MfaEnrollStartInput,
  type MfaEnrollStartResponse,
  type MfaVerifyInput,
  type MfaVerifyResponse,
  type RefreshResponse,
  type RegisterInput,
  type RegisterResponse,
  type ResendVerificationInput,
  type ResendVerificationResponse,
  type ResetPasswordInput,
  type ResetPasswordResponse,
  type VerifyEmailResponse
} from "@zwadj/types";
import type { CookieOptions, Request, Response } from "express";
import { ZodValidationPipe } from "../common/pipes/zod-validation.pipe";
import { STAFF_SESSION_COOKIE, readSessionCookie, staffSessionCookieOptions } from "../staff/staff-cookies";
import { StaffExempt } from "../staff/staff-decorators";
import { STAFF_ACCOUNT_LOGOUT, type StaffAccountLogoutStore } from "../staff/staff-store.types";
import { logoutAccount } from "./account-logout";
import { AUTH } from "./auth.constants";
import { CurrentUser, Public } from "./auth.decorators";
import { AUTH_THROTTLE } from "./auth.throttle";
import { AuthService } from "./auth.service";
import type { AuthenticatedUser } from "./auth.types";
import { TokenService } from "./token.service";

@ApiTags("auth")
@Controller("auth")
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly config: ConfigService,
    // Rang 71 (D369, L36-3c, (A)) — le haché du jeton de session du membre (MP-11 : le magasin ne voit jamais un cookie) et le port de la fermeture (S-397).
    private readonly tokens: TokenService,
    @Inject(STAFF_ACCOUNT_LOGOUT) private readonly staffSessions: StaffAccountLogoutStore
  ) {}

  @Public()
  @Post("register")
  @HttpCode(HttpStatus.CREATED)
  @Throttle({ default: AUTH_THROTTLE.register })
  @ApiOperation({ summary: "Inscription (CLIENT ou PRO — union discriminée par rôle)" })
  @ApiCreatedResponse({ description: "Compte créé ; email de vérification envoyé." })
  @ApiConflictResponse({ description: "EMAIL_ALREADY_USED" })
  register(@Body(new ZodValidationPipe(registerSchema)) body: RegisterInput): Promise<RegisterResponse> {
    return this.auth.register(body);
  }

  @Public()
  @Get("verify-email/:token")
  @Throttle({ default: AUTH_THROTTLE.verifyEmail })
  @ApiOperation({ summary: "Vérifie l'email (token à usage unique, 48 h)" })
  @ApiOkResponse({ description: "{ status: 'verified' }" })
  verifyEmail(
    @Param("token", new ZodValidationPipe(opaqueTokenSchema)) token: string
  ): Promise<VerifyEmailResponse> {
    return this.auth.verifyEmail(token);
  }

  @Public()
  @Post("resend-verification")
  @HttpCode(HttpStatus.ACCEPTED)
  @Throttle({ default: AUTH_THROTTLE.resend })
  @ApiOperation({ summary: "Renvoie le lien de vérification (réponse constante, anti-énumération)" })
  resend(
    @Body(new ZodValidationPipe(resendVerificationSchema)) body: ResendVerificationInput
  ): Promise<ResendVerificationResponse> {
    return this.auth.resendVerification(body.email);
  }

  @Public()
  @Post("login")
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: AUTH_THROTTLE.login })
  @ApiOperation({ summary: "Connexion (D1 par rôle) — access token dans le corps, refresh en cookie httpOnly" })
  @ApiOkResponse({
    description: "{ accessToken, user } + Set-Cookie zwadj_rt (httpOnly, path /api/v1/auth) — OU, pour un ADMIN quand la MFA est imposée (rang 76, D374) : { mfaRequired: true, purpose, challengeToken }, SANS cookie"
  })
  @ApiUnauthorizedResponse({ description: "INVALID_CREDENTIALS (email inconnu OU mauvais mot de passe — indistincts)" })
  @ApiForbiddenResponse({ description: "EMAIL_NOT_VERIFIED (PRO/ADMIN non vérifié — D1)" })
  async login(
    @Body(new ZodValidationPipe(loginSchema)) body: LoginInput,
    @Res({ passthrough: true }) res: Response
  ): Promise<LoginOutcome> {
    const { response, refreshCookie } = await this.auth.login(body);
    // Rang 76 (D374, S-415) — un DÉFI n'a pas de cookie : seule une session en pose un.
    if (refreshCookie) res.cookie(AUTH.REFRESH_COOKIE_NAME, refreshCookie.value, this.refreshCookieOptions(refreshCookie));
    return response;
  }

  // ⛔ Rang 76 (D374, MFA-2) — la seconde étape de la connexion d'un administrateur. `@Public()` : à cet instant il n'y a AUCUN jeton (S-415) ; l'authentification EST le défi
  // (opaque, haché en base, 5 minutes, usage unique) plus le code. Tout refus : le MÊME 401 `MFA_INVALID` (MD-11). Sa limite par IP a sa clé, sur le MÊME levier de test (D128, S-453).
  @Public()
  @Post("mfa/verify")
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: AUTH_THROTTLE.mfaVerify })
  @ApiOperation({ summary: "Second facteur d'un administrateur (MFA-2) — le défi du login et un code TOTP ou de secours ; rend la session au format login" })
  @ApiOkResponse({ description: "{ accessToken, user } + Set-Cookie zwadj_rt — le jeton porte la preuve du second facteur" })
  @ApiUnauthorizedResponse({ description: "MFA_INVALID (défi inconnu, expiré, consommé, d'une autre finalité, ou code faux — indistincts)" })
  async verifyMfa(
    @Body(new ZodValidationPipe(mfaVerifySchema)) body: MfaVerifyInput,
    @Res({ passthrough: true }) res: Response
  ): Promise<MfaVerifyResponse> {
    const { response, refreshCookie } = await this.auth.verifyMfa(body);
    res.cookie(AUTH.REFRESH_COOKIE_NAME, refreshCookie.value, this.refreshCookieOptions(refreshCookie));
    return response;
  }

  // ⛔ Rang 77 (D375, MFA-3) — l'INSCRIPTION d'un administrateur, en deux routes `@Public()` (aucun jeton à cet instant : le défi `ENROLL` EST l'authentification). Tout refus : le MÊME 401 `MFA_INVALID`.
  // `Cache-Control: no-store` : la réponse porte un SECRET (start) ou les dix codes de secours (confirm), rendus UNE fois (R-4) — aucun cache, aucun intermédiaire ne doit les garder. Limite par IP sur le MÊME levier de test (D128).
  @Public()
  @Post("mfa/enroll/start")
  @HttpCode(HttpStatus.OK)
  @Header("Cache-Control", "no-store")
  @Throttle({ default: AUTH_THROTTLE.mfaEnroll })
  @ApiOperation({ summary: "Inscription à la MFA, 1/2 (MFA-3) — le défi ENROLL et le code d'inscription ; rend le SECRET UNE fois (Base32 groupé et lien otpauth://)" })
  @ApiOkResponse({ description: "{ secret, otpauthUrl } — jamais relisible ; Cache-Control: no-store ; AUCUN cookie" })
  @ApiUnauthorizedResponse({ description: "MFA_INVALID (défi inconnu/expiré/consommé/d'une autre finalité, code d'inscription refusé, compte inéligible — indistincts)" })
  enrollStart(@Body(new ZodValidationPipe(mfaEnrollStartSchema)) body: MfaEnrollStartInput): Promise<MfaEnrollStartResponse> {
    return this.auth.enrollStart(body);
  }

  @Public()
  @Post("mfa/enroll/confirm")
  @HttpCode(HttpStatus.OK)
  @Header("Cache-Control", "no-store")
  @Throttle({ default: AUTH_THROTTLE.mfaEnroll })
  @ApiOperation({ summary: "Inscription à la MFA, 2/2 (MFA-3) — le premier code valide inscrit le facteur ; rend la session ET les dix codes de secours, UNE fois" })
  @ApiOkResponse({ description: "{ accessToken, user, backupCodes } + Set-Cookie zwadj_rt — le jeton porte la preuve du facteur neuf ; Cache-Control: no-store" })
  @ApiUnauthorizedResponse({ description: "MFA_INVALID (indistinct : sans start, code faux, défi d'un autre secret, compte rétrogradé…)" })
  async enrollConfirm(
    @Body(new ZodValidationPipe(mfaEnrollConfirmSchema)) body: MfaEnrollConfirmInput,
    @Res({ passthrough: true }) res: Response
  ): Promise<MfaEnrollConfirmResponse> {
    const { response, refreshCookie } = await this.auth.enrollConfirm(body);
    res.cookie(AUTH.REFRESH_COOKIE_NAME, refreshCookie.value, this.refreshCookieOptions(refreshCookie));
    return response;
  }

  @Public()
  @Post("google")
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: AUTH_THROTTLE.google })
  @ApiOperation({
    summary: "Connexion/création via Google (Lot 8) — ID token GIS vérifié côté API, cookie TOUJOURS persistant (D30)"
  })
  @ApiOkResponse({
    description: "{ accessToken, user } + Set-Cookie zwadj_rt — 200 même à la création (sémantique « se connecter »)"
  })
  @ApiUnauthorizedResponse({ description: "GOOGLE_TOKEN_INVALID (signature/audience/expiration/forme — indistincts)" })
  @ApiForbiddenResponse({ description: "GOOGLE_EMAIL_NOT_VERIFIED | GOOGLE_ACCOUNT_NOT_CLIENT (PRO/ADMIN → espace Pro)" })
  @ApiConflictResponse({ description: "GOOGLE_ACCOUNT_CONFLICT (identité Google déjà liée ailleurs — cas limite)" })
  @ApiServiceUnavailableResponse({ description: "GOOGLE_AUTH_DISABLED (GOOGLE_CLIENT_ID absente de l'env)" })
  async google(
    @Body(new ZodValidationPipe(googleAuthSchema)) body: GoogleAuthInput,
    @Res({ passthrough: true }) res: Response
  ): Promise<GoogleAuthResponse> {
    const { response, refreshCookie } = await this.auth.googleAuth(body);
    res.cookie(AUTH.REFRESH_COOKIE_NAME, refreshCookie.value, this.refreshCookieOptions(refreshCookie));
    return response;
  }

  // Rang 44 (D341, MP-20) : l'état du COMPTE COMMUN ne dépend pas d'une session de personnel — c'est la route
  // qui dit à l'application Pro qui est connecté, avant même qu'un membre se soit identifié.
  @StaffExempt()
  @Get("me")
  @ApiBearerAuth()
  @ApiOperation({ summary: "Profil de l'utilisateur authentifié (lecture BDD fraîche — source du bandeau D1)" })
  @ApiOkResponse({ description: "AuthUserDTO — emailVerified à jour, proProfile si PRO" })
  @ApiUnauthorizedResponse({ description: "UNAUTHENTICATED (token absent/invalide/expiré, ou compte disparu)" })
  me(@CurrentUser() user: AuthenticatedUser): Promise<MeResponse> {
    return this.auth.me(user.userId);
  }

  @Public()
  @Post("forgot-password")
  @HttpCode(HttpStatus.ACCEPTED)
  @Throttle({ default: AUTH_THROTTLE.forgot })
  @ApiOperation({ summary: "Demande de réinitialisation (réponse constante, anti-énumération — D14)" })
  @ApiOkResponse({ description: "202 { status: 'ok' } que l'email existe ou non" })
  forgotPassword(
    @Body(new ZodValidationPipe(forgotPasswordSchema)) body: ForgotPasswordInput
  ): Promise<ForgotPasswordResponse> {
    return this.auth.forgotPassword(body.email);
  }

  @Public()
  @Post("reset-password")
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: AUTH_THROTTLE.reset })
  @ApiOperation({ summary: "Réinitialisation par token (usage unique, révoque toutes les sessions — D15/D16)" })
  @ApiOkResponse({ description: "{ status: 'ok' } — ne connecte pas (D17), l'utilisateur se reconnecte" })
  resetPassword(
    @Body(new ZodValidationPipe(resetPasswordSchema)) body: ResetPasswordInput
  ): Promise<ResetPasswordResponse> {
    return this.auth.resetPassword(body.token, body.password);
  }

  // @Public assumé (D9) : au moment du refresh, l'access token est précisément
  // expiré — l'authentification EST le cookie zwadj_rt, validé par le service.
  @Public()
  @Post("refresh")
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: AUTH_THROTTLE.refresh })
  @ApiOperation({ summary: "Rotation du refresh token (D9/D10) — réponse au format login (D12)" })
  @ApiOkResponse({ description: "{ accessToken, user } + nouveau cookie zwadj_rt (l'ancien est consommé)" })
  @ApiUnauthorizedResponse({ description: "UNAUTHENTICATED — cookie absent/inconnu/expiré/réutilisé (indistincts)" })
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response
  ): Promise<RefreshResponse> {
    const { response, refreshCookie } = await this.auth.refresh(this.refreshCookieFrom(req));
    // D116 — cookie ABSENT sur un rejeu gracié : le navigateur porte déjà le
    // jeton frais issu de la rotation gagnante. En poser un ici reviendrait à
    // écraser le seul jeton encore vivant par un doublon, et à en laisser un
    // valide 30 jours derrière soi.
    if (refreshCookie) {
      res.cookie(AUTH.REFRESH_COOKIE_NAME, refreshCookie.value, this.refreshCookieOptions(refreshCookie));
    }
    return response;
  }

  @Public()
  @Post("logout")
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: AUTH_THROTTLE.logout })
  @ApiOperation({ summary: "Déconnexion (D11) — idempotente, ne révoque que la session de CE navigateur (rang 71 : la session de membre qu'il présente comprise)" })
  @ApiOkResponse({ description: "{ status: 'ok' } constant + effacement du cookie (même sans session valide) ; 500 si une fermeture a échoué, les cookies effacés quand même" })
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response): Promise<LogoutResponse> {
    // ⛔ Rang 71 (D369, L36-3c, (A), ME-15) — la session du MEMBRE que CE navigateur présente (`zwadj_ss`, chemin `/api/v1` : elle parvient à cette route) se ferme D'ABORD, le jeton de rafraîchissement ENSUITE ; les
    // cookies s'effacent TOUJOURS, même après un échec, qui est relancé (S-394). L'ordre et ces règles vivent dans `account-logout.ts` (module pur) ; le magasin ne reçoit que le HACHÉ du jeton (MP-11).
    const cookies = req.cookies as Record<string, unknown> | undefined;
    const jetonDuMembre = readSessionCookie(cookies);
    await logoutAccount({
      endStaffSession: jetonDuMembre === undefined ? null : () => this.staffSessions.endSessionOnAccountLogout({ tokenHash: this.tokens.hash(jetonDuMembre) }),
      revokeRefresh: () => this.auth.logout(this.refreshCookieFrom(req)),
      clearCookies: () => {
        // Effacement : mêmes attributs que la pose (express matche par name+path),
        // sinon le navigateur garderait l'ancien cookie à côté du « vide ».
        res.clearCookie(AUTH.REFRESH_COOKIE_NAME, this.clearCookieOptions());
        // S-396 : le cookie du membre ne s'efface que s'il est PRÉSENTÉ — la réponse d'un compte CLIENT, ou d'une salle sans couche, ne change pas d'un en-tête. `Secure` suit le levier existant (MP-37).
        if (cookies?.[STAFF_SESSION_COOKIE] !== undefined) res.clearCookie(STAFF_SESSION_COOKIE, staffSessionCookieOptions(this.config.getOrThrow<boolean>("AUTH_COOKIE_SECURE")));
      }
    });
    return { status: "ok" };
  }

  private refreshCookieFrom(req: Request): string | undefined {
    const cookies = req.cookies as Record<string, string | undefined> | undefined;
    return cookies?.[AUTH.REFRESH_COOKIE_NAME];
  }

  /**
   * Attributs du cookie refresh (D2/D7) : httpOnly (inaccessible au JS),
   * SameSite=Lax + path restreint à /api/v1/auth (le navigateur ne l'envoie
   * ni cross-site en POST, ni sur le reste de l'API — mitigation CSRF assumée
   * au MVP), Secure piloté par env (exigé explicitement en prod),
   * expiration ALIGNÉE sur la ligne refresh_tokens créée en base — SAUF si
   * « se souvenir de moi » est décoché (Lot 7/D27) : aucun expires/maxAge,
   * le cookie devient un cookie de SESSION qui meurt avec le navigateur
   * (la ligne en base garde son TTL serveur : elle expire ou sera nettoyée).
   */
  private refreshCookieOptions(cookie: { expiresAt: Date; persistent: boolean }): CookieOptions {
    const base = this.clearCookieOptions();
    return cookie.persistent ? { ...base, expires: cookie.expiresAt } : base;
  }

  private clearCookieOptions(): CookieOptions {
    return {
      httpOnly: true,
      sameSite: "lax",
      secure: this.config.getOrThrow<boolean>("AUTH_COOKIE_SECURE"),
      path: AUTH.REFRESH_COOKIE_PATH
    };
  }
}
