// Rang 76 (D374, MFA-2) — le SERVICE qui câble la MFA d'un administrateur pour `AuthService` : le défi au login, la vérification d'un défi, la consommation qui ouvre la session,
// le verdict du renouvellement. Il ne DÉCIDE rien lui-même : les décisions sont dans `src/mfa/mfa-session.ts` (pur), les écritures dans les adaptateurs. Un seul paramètre de plus au
// constructeur d'`AuthService` (LA-14 : les constructions directes des specs).
// ⛔ Le DRAPEAU est UN fournisseur (`ADMIN_MFA_ENFORCEMENT`, LA-10), lu par ce service ET par `RolesGuard`. Il vient de la configuration validée — où `validateEnv` refuse `true`
// tant que MFA-4 n'existe pas (R-1) — et SEULE l'option de test (`createTestApp({ adminMfaEnforced: true })`) le lève, en remplaçant ce fournisseur par son NOM.
import { Inject, Injectable } from "@nestjs/common";
import type { MfaChallengeResponse } from "@zwadj/types";
import type { AdminMfaChallengeStore } from "../mfa/admin-mfa-challenges.prisma";
import { confirmMfaEnrollment, startMfaEnrollment, type AdminMfaEnrollmentStore } from "../mfa/mfa-enroll";
import { MFA_LIMITS } from "../mfa/mfa-attempts";
import { challengePurpose, decideStepUp, loginNeedsMfa, payMfaDummyCost, refreshMfaVerdict, verifyCodeWithClaim, verifyMfaChallenge, type MfaStepUpOutcome, type MfaVerifyOutcome, type RefreshMfaVerdict } from "../mfa/mfa-session";
import type { AdminMfaStore } from "../mfa/mfa-store.types";
import type { MfaKeys } from "../mfa/mfa-vault";
import { TokenService } from "./token.service";

/** Les NOMS des fournisseurs (des chaînes : un test les retrouve et les remplace par leur nom). */
export const ADMIN_MFA_ENFORCEMENT = "ADMIN_MFA_ENFORCEMENT";
export const ADMIN_MFA_KEYS = "ADMIN_MFA_KEYS";
export const ADMIN_MFA_STORE = "ADMIN_MFA_STORE";
export const ADMIN_MFA_CHALLENGES = "ADMIN_MFA_CHALLENGES";
// Rang 77 (D375, MFA-3) — l'adaptateur de l'inscription (une classe nue construite par `AuthModule`).
export const ADMIN_MFA_ENROLLMENT = "ADMIN_MFA_ENROLLMENT";

@Injectable()
export class AdminMfaLoginService {
  constructor(
    @Inject(ADMIN_MFA_ENFORCEMENT) readonly enforced: boolean,
    @Inject(ADMIN_MFA_CHALLENGES) private readonly challenges: AdminMfaChallengeStore,
    @Inject(ADMIN_MFA_STORE) private readonly store: AdminMfaStore,
    @Inject(ADMIN_MFA_KEYS) private readonly keys: MfaKeys,
    @Inject(ADMIN_MFA_ENROLLMENT) private readonly enrollment: AdminMfaEnrollmentStore,
    private readonly tokens: TokenService
  ) {}

  /** Ce rôle doit-il passer par un défi ? (Drapeau levé : un ADMIN, et lui seul.) */
  needsChallenge(role: string): boolean {
    return loginNeedsMfa(this.enforced, role);
  }

  /** Ouvre un défi : le jeton est rendu UNE fois, seul son haché est écrit ; l'échéance est celle de la base. */
  async openChallenge(userId: string, persistent: boolean): Promise<MfaChallengeResponse> {
    const purpose = challengePurpose(await this.challenges.hasFactor(userId));
    const challengeToken = this.tokens.generate();
    await this.challenges.create({ userId, tokenHash: this.tokens.hash(challengeToken), purpose, persistent, ttlMinutes: MFA_LIMITS.CHALLENGE_TTL_MINUTES });
    return { mfaRequired: true, purpose, challengeToken };
  }

  /** Vérifie un défi et un code (le même refus pour toutes les causes, MD-11). */
  verify(challengeToken: string, code: string): Promise<MfaVerifyOutcome> {
    const payDummyCost = (saisie: string): void => payMfaDummyCost(this.keys, saisie);
    return verifyMfaChallenge(
      this.enforced,
      {
        reserveChallenge: (tokenHash) => this.challenges.reserve(tokenHash, MFA_LIMITS.CHALLENGE_MAX_ATTEMPTS),
        readAccount: (userId) => this.challenges.readAccount(userId),
        verifyCode: (userId, saisie) => verifyCodeWithClaim(this.store, this.keys, userId, saisie, payDummyCost),
        payDummyCost
      },
      this.tokens.hash(challengeToken),
      code
    );
  }

  /** Consomme le défi ET écrit la ligne de rafraîchissement avec sa preuve, en UNE transaction (MD-12, MD-15). `false` : une autre requête l'a consommé. */
  consumeAndOpenSession(challengeId: string, session: { userId: string; refreshTokenHash: string; expiresAt: Date; persistent: boolean }): Promise<boolean> {
    return this.challenges.consumeAndOpenSession(challengeId, session);
  }

  /** Rang 77 (D375, MFA-3) — `start` : le secret en attente, rendu UNE fois. Le même refus pour toutes les causes ; le drapeau fermé refuse tout. */
  enrollStart(challengeToken: string, enrollmentCode: string) {
    return startMfaEnrollment(
      this.enforced,
      {
        reserveChallenge: (tokenHash) => this.challenges.reserve(tokenHash, MFA_LIMITS.CHALLENGE_MAX_ATTEMPTS),
        start: (input) => this.enrollment.start(input),
        payDummyCost: (saisie) => payMfaDummyCost(this.keys, saisie)
      },
      this.keys,
      this.tokens.hash(challengeToken),
      enrollmentCode
    );
  }

  /** Rang 77 (D375, MFA-3) — `confirm` : le premier code inscrit le facteur, tire les codes de secours et ouvre la session, dans UNE transaction. */
  enrollConfirm(challengeToken: string, code: string, session: { refreshTokenHash: string; expiresAt: Date }) {
    return confirmMfaEnrollment(
      this.enforced,
      {
        reserveChallenge: (tokenHash) => this.challenges.reserve(tokenHash, MFA_LIMITS.CHALLENGE_MAX_ATTEMPTS),
        confirm: (input) => this.enrollment.confirm(input),
        payDummyCost: (saisie) => payMfaDummyCost(this.keys, saisie)
      },
      this.keys,
      this.tokens.hash(challengeToken),
      code,
      session
    );
  }

  /**
   * Rang 79 (D377, MFA-5) — l'ÉTAPE SUPPLÉMENTAIRE avant l'approbation irréversible d'une suppression de compte : drapeau fermé, rien n'est demandé ; drapeau levé, un code absent est refusé sans réservation
   * et un code présent est vérifié par le MÊME chemin que la connexion (`verifyCodeWithClaim` : la même réservation sous verrou, le même rejeu, le même compteur de pause et de verrou). `userId` est celui de l'ADMIN du jeton.
   */
  stepUp(userId: string, code: string | undefined): Promise<MfaStepUpOutcome> {
    const payDummyCost = (saisie: string): void => payMfaDummyCost(this.keys, saisie);
    return decideStepUp(this.enforced, { verifyCode: (id, saisie) => verifyCodeWithClaim(this.store, this.keys, id, saisie, payDummyCost), payDummyCost }, userId, code);
  }

  /** Le verdict du renouvellement (MD-6) : le facteur n'est lu que pour un ADMIN, drapeau levé. */
  async refreshVerdict(role: string, userId: string, mfaVerifiedAt: Date | null): Promise<RefreshMfaVerdict> {
    const factor = loginNeedsMfa(this.enforced, role) ? await this.challenges.readFactorClaim(userId) : null;
    return refreshMfaVerdict({ enforced: this.enforced, role, mfaVerifiedAtMs: mfaVerifiedAt === null ? null : mfaVerifiedAt.getTime(), factor });
  }
}
