import {
  ForbiddenException,
  Inject,
  Injectable,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { AuthErrorCode, type UserRole } from "@zwadj/types";
import { ADMIN_ACCOUNT_READER, adminAccessVerdict, requiresAdmin, type AdminAccountReader } from "./admin-access";
import { ADMIN_MFA_ENFORCEMENT } from "./admin-mfa-login.service";
import { ROLES_KEY } from "./auth.decorators";
import type { AuthenticatedUser } from "./auth.types";

/**
 * Guard RBAC GLOBAL (Lot 2, D6) — s'exécute APRÈS JwtAuthGuard (ordre
 * d'enregistrement dans app.module). Sans métadonnée @Roles : passe (une
 * route authentifiée sans restriction de rôle est le cas nominal, ex. /auth/me).
 * La matrice de permissions fine et les contrôles de propriété (« un pro ne
 * touche que SES salles ») restent au backlog 5.2 — hors périmètre Lot 2.
 *
 * ⛔ RANG 72 (D370, e3-c, D-9) — SUR UNE ROUTE QUI EXIGE ADMIN, LE COMPTE EST RELU EN BASE À CHAQUE APPEL.
 * Le rôle du jeton reste la PREMIÈRE porte : un CLIENT ou un PRO qui frappe une route ADMIN est refusé SANS lecture (il ne coûte rien, et la base ne REHAUSSE
 * jamais un droit que le jeton refuse — un compte promu ADMIN se reconnecte). Ensuite, UNE lecture (le port `ADMIN_ACCOUNT_READER`), jugée par le verdict pur
 * `adminAccessVerdict` : compte absent, rétrogradé, suspendu ou anonymisé ⇒ le MÊME 403 FORBIDDEN que le refus de rôle (aucune cause ne fuit). Sur un verdict favorable,
 * `request.user.role` devient le rôle LU. ⛔ Aucun `try/catch` ici : une panne de la base REMONTE, la requête n'est jamais admise (MD-6). ⛔ Aucun cache (MD-12).
 * Une route SANS ADMIN dans sa liste de rôles ne gagne aucune lecture (D-9 : « sur les routes ADMIN »).
 *
 * ⛔ RANG 76 (D374, MFA-2) — DRAPEAU LEVÉ, un ADMIN LU doit porter la claim du facteur ACTUEL (version ET date d'inscription, lus dans la MÊME requête : R-4). Absente ou
 * différente (jeton émis drapeau fermé, facteur remis à zéro ou réinscrit) ⇒ le MÊME 403. Le drapeau est UN fournisseur (`ADMIN_MFA_ENFORCEMENT`), le même que la connexion lit.
 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    @Inject(ADMIN_ACCOUNT_READER) private readonly accounts: AdminAccountReader,
    @Inject(ADMIN_MFA_ENFORCEMENT) private readonly mfaEnforced: boolean
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredRoles = this.reflector.getAllAndOverride<UserRole[] | undefined>(ROLES_KEY, [
      context.getHandler(),
      context.getClass()
    ]);
    if (!requiredRoles || requiredRoles.length === 0) return true;

    const request = context.switchToHttp().getRequest<{ user?: AuthenticatedUser }>();
    const { user } = request;

    // Défense en profondeur : @Public + @Roles combinés (ou guard mal ordonné)
    // laisseraient passer une requête anonyme jusqu'ici — on exige l'identité
    // avant de juger le rôle. 401, pas 403 : le problème est l'absence d'identité.
    if (!user) {
      throw new UnauthorizedException({
        code: AuthErrorCode.UNAUTHENTICATED,
        message: "auth.errors.unauthenticated"
      });
    }

    if (!requiredRoles.includes(user.role)) throw this.forbidden();
    if (!requiresAdmin(requiredRoles)) return true;

    const verdict = adminAccessVerdict(requiredRoles, await this.accounts.read(user.userId), { enforced: this.mfaEnforced, claim: user.mfa });
    if (!verdict.ok) throw this.forbidden();
    user.role = verdict.role;
    return true;
  }

  /** UN seul refus, pour toutes les causes (rôle insuffisant, compte absent, rétrogradé, suspendu, anonymisé). */
  private forbidden(): ForbiddenException {
    return new ForbiddenException({
      code: AuthErrorCode.FORBIDDEN,
      message: "auth.errors.forbidden"
    });
  }
}
