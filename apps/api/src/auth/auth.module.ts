import { Module } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtModule, type JwtSignOptions } from "@nestjs/jwt";
import { PrismaAdminAccountReader } from "./admin-account.prisma";
import { ADMIN_ACCOUNT_READER } from "./admin-access";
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
    { provide: ADMIN_ACCOUNT_READER, useClass: PrismaAdminAccountReader }
  ],
  // JwtModule exporté : les APP_GUARD déclarés dans app.module (contexte racine)
  // doivent pouvoir résoudre JwtService ; ADMIN_ACCOUNT_READER, de même (rang 72).
  // AuthService exporté (A10) : AccountModule répond aux mutations de profil
  // avec un AuthUserDTO relu par me(), pour que le front n'ait qu'UN format de
  // session à connaître (D12) plutôt qu'un DTO de profil parallèle.
  exports: [AuthService, PasswordService, TokenService, JwtModule, ADMIN_ACCOUNT_READER]
})
export class AuthModule {}
