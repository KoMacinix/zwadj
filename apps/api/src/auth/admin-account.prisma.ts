// L'ADAPTATEUR Prisma du port de lecture du compte — rang 72 (D370, e3-c). Le garde ne connaît pas Prisma (D187) : tout le SQL de la relecture vit ICI, en UNE requête.
//
// ⛔ UNE requête par clé primaire, bornée à deux colonnes (le rôle et le statut) : aucune liste, aucun comptage, aucun cache. Une panne de la base LÈVE — elle n'est
// jamais avalée ici ni dans le garde (MD-6 : un défaut de lecture ne se traduit jamais en « ADMIN valide »).
import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import type { AdminAccountReader, AdminAccountRow } from "./admin-access";

@Injectable()
export class PrismaAdminAccountReader implements AdminAccountReader {
  constructor(private readonly prisma: PrismaService) {}

  async read(userId: string): Promise<AdminAccountRow | null> {
    return this.prisma.user.findUnique({ where: { id: userId }, select: { role: true, status: true } });
  }
}
