import { Module } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtModule, type JwtSignOptions } from "@nestjs/jwt";
import { readMfaKeys } from "../config/env";
import { PrismaAdminMfaChallenges } from "../mfa/admin-mfa-challenges.prisma";
import { PrismaAdminMfaEnrollment } from "../mfa/admin-mfa-enrollment.prisma";
import { PrismaAdminMfaStore } from "../mfa/admin-mfa-store.prisma";
import { PrismaService } from "../prisma/prisma.service";
import { PrismaAdminAccountReader } from "./admin-account.prisma";
import { ADMIN_ACCOUNT_READER } from "./admin-access";
import { ADMIN_MFA_CHALLENGES, ADMIN_MFA_ENFORCEMENT, ADMIN_MFA_ENROLLMENT, ADMIN_MFA_KEYS, ADMIN_MFA_STORE, AdminMfaLoginService } from "./admin-mfa-login.service";
import { AuthController } from "./auth.controller";
import { AuthEmailsService } from "./auth-emails.service";
import { AuthService } from "./auth.service";
import { GoogleAuthLibraryVerifier } from "./google-verifier";
import { GOOGLE_TOKEN_VERIFIER } from "./google.types";
import { PrismaStaffStore } from "../staff/staff-store.prisma";
import { STAFF_ACCOUNT_LOGOUT } from "../staff/staff-store.types";
import { JwtAuthGuard } from "./jwt-auth.guard";
import { PasswordService } from "./password.service";
import { RolesGuard } from "./roles.guard";
import { TokenService } from "./token.service";

@Module({
  imports: [
    // Câblage @nestjs/jwt (Lot 2, D4) : HS256, secret + TTL depuis l'ENV
    // VALIDÉ (jamais process.env direct). Signature et vérification partagent
    // cette unique config — impossible de les désynchroniser.
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>("JWT_ACCESS_SECRET"),
        signOptions: {
          // La regex du schéma env (^\d+(s|m|h|d)$) garantit un format valide ;
          // le type `StringValue` de la lib n'est juste pas inférable depuis string.
          expiresIn: config.getOrThrow<string>("JWT_ACCESS_TTL") as JwtSignOptions["expiresIn"]
        }
      })
    })
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    AuthEmailsService,
    PasswordService,
    TokenService,
    JwtAuthGuard,
    RolesGuard,
    // Lot 8 : port → adapter réel google-auth-library. Les tests d'intégration
    // substituent une table idToken → payload via overrideProvider (patron
    // EMAIL_SENDER) — Google n'est jamais joint depuis la suite de tests.
    { provide: GOOGLE_TOKEN_VERIFIER, useClass: GoogleAuthLibraryVerifier },
    // ⛔ Rang 71 (D369, L36-3c, (A), S-397) — la déconnexion du COMPTE ferme la session de membre que le navigateur présente (ME-15). Le port étroit est implémenté par la classe d'adaptateur EXISTANTE du personnel :
    // le SQL des sessions reste dans UN fichier (`staff-store.prisma.ts`), et `AuthModule` n'importe pas `StaffModule` (qui l'importe déjà : un cycle). Sa seule dépendance, `PrismaService`, est globale.
    { provide: STAFF_ACCOUNT_LOGOUT, useClass: PrismaStaffStore },
    // ⛔ Rang 72 (D370, e3-c, D-9) — le port de LECTURE DU COMPTE que `RolesGuard` (APP_GUARD d'`AppModule`) appelle sur toute route qui exige ADMIN. Déclaré ICI et EXPORTÉ : une seule
    // instance, résolue par l'import (le patron de `JwtModule`) — le déclarer aussi dans `AppModule` en aurait fait deux, et `RolesGuard` listé plus haut aurait reçu la sienne.
    { provide: ADMIN_ACCOUNT_READER, useClass: PrismaAdminAccountReader },
    // ⛔ Rang 76 (D374, MFA-2) — la connexion à deux temps d'un administrateur. Le DRAPEAU est UN fournisseur (LA-10), lu par `AdminMfaLoginService` ET par `RolesGuard` (APP_GUARD
    // d'`AppModule` : il est donc EXPORTÉ, comme le lecteur du compte). Sa valeur vient de la configuration validée (fermé : `validateEnv` refuse `true`, R-1) ; SEULE l'option de
    // `createTestApp` le lève, en le remplaçant par son nom. Les adaptateurs de `src/mfa/` ne sont pas des fournisseurs Nest : ils sont construits ICI.
    AdminMfaLoginService,
    { provide: ADMIN_MFA_ENFORCEMENT, inject: [ConfigService], useFactory: (config: ConfigService): boolean => config.getOrThrow<boolean>("ADMIN_MFA_ENFORCED") },
    { provide: ADMIN_MFA_KEYS, inject: [ConfigService], useFactory: (config: ConfigService) => readMfaKeys(config) },
    { provide: ADMIN_MFA_STORE, inject: [PrismaService], useFactory: (prisma: PrismaService) => new PrismaAdminMfaStore(prisma) },
    { provide: ADMIN_MFA_CHALLENGES, inject: [PrismaService], useFactory: (prisma: PrismaService) => new PrismaAdminMfaChallenges(prisma) },
    // Rang 77 (D375, MFA-3) — l'adaptateur de l'inscription, construit ICI comme les deux autres (une classe nue : la garde de source de `src/mfa/` interdit tout décorateur Nest).
    { provide: ADMIN_MFA_ENROLLMENT, inject: [PrismaService], useFactory: (prisma: PrismaService) => new PrismaAdminMfaEnrollment(prisma) }
  ],
  // JwtModule exporté : les APP_GUARD déclarés dans app.module (contexte racine)
  // doivent pouvoir résoudre JwtService ; ADMIN_ACCOUNT_READER, de même (rang 72).
  // AuthService exporté (A10) : AccountModule répond aux mutations de profil
  // avec un AuthUserDTO relu par me(), pour que le front n'ait qu'UN format de
  // session à connaître (D12) plutôt qu'un DTO de profil parallèle.
  // Rang 79 (D377, MFA-5) : `AdminMfaLoginService` est exporté — `AccountDeletionService` lui demande l'étape supplémentaire de l'approbation (aucun fournisseur neuf : la même instance que la connexion).
  exports: [AuthService, PasswordService, TokenService, JwtModule, ADMIN_ACCOUNT_READER, ADMIN_MFA_ENFORCEMENT, AdminMfaLoginService]
})
export class AuthModule {}
