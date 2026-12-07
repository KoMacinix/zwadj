// L'ADAPTATEUR Prisma du port de lecture du compte — rang 72 (D370, e3-c). Le garde ne connaît pas Prisma (D187) : tout le SQL de la relecture vit ICI, en UNE requête.
//
// ⛔ UNE requête par clé primaire : aucune liste, aucun comptage, aucun cache. Une panne de la base LÈVE — elle n'est jamais avalée ici ni dans le garde (MD-6 : un défaut de
// lecture ne se traduit jamais en « ADMIN valide »).
// ⛔ Rang 76 (D374, MFA-2, R-4) — la ligne porte aussi le FACTEUR du compte (sa version, sa date d'inscription), par une jointure écrite À LA MAIN : un `select` imbriqué de Prisma peut émettre
// DEUX requêtes (LA-13) ; le nombre est MESURÉ au journal des requêtes par `admin-mfa-login.int-spec.ts` (attendu 1). La date se lit tronquée à la milliseconde, comme la claim (LA-2).
import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import type { AdminAccountReader, AdminAccountRow } from "./admin-access";

interface LigneDuCompte {
  role: string;
  status: string;
  mfa_version: number | null;
  mfa_enrolled_at: Date | null;
}

@Injectable()
export class PrismaAdminAccountReader implements AdminAccountReader {
  constructor(private readonly prisma: PrismaService) {}

  async read(userId: string): Promise<AdminAccountRow | null> {
    const lignes = await this.prisma.$queryRaw<LigneDuCompte[]>`
      SELECT u.role::text AS role, u.status::text AS status, f.version AS mfa_version, f.enrolled_at AS mfa_enrolled_at
      FROM users u LEFT JOIN admin_mfa_factors f ON f.user_id = u.id WHERE u.id = ${userId}::uuid`;
    const l = lignes[0];
    if (l === undefined) return null;
    return { role: l.role, status: l.status, mfaVersion: l.mfa_version, mfaEnrolledAtMs: l.mfa_enrolled_at === null ? null : l.mfa_enrolled_at.getTime() };
  }
}
