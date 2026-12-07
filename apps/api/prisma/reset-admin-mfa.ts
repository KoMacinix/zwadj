// La REMISE À ZÉRO de la MFA d'un administrateur (rang 74, D372, MFA-1, R-5, Q3 c). Patron : `prisma/rotate-staff-pins.ts` (D357) — `--dry-run`, le NOM DE LA BASE retapé pour toute écriture, une ligne de journal
// d'acteur `SCRIPT`. Pour un administrateur qui a perdu son téléphone ET ses codes de secours : sa MFA est EFFACÉE (facteur, inscription en cours, codes de secours, défis, codes d'inscription), ses jetons de
// rafraîchissement vivants sont RÉVOQUÉS ; il se reconnecte par mot de passe, et un nouveau code d'inscription se délivre par `admin:promote` (le compte est déjà ADMIN : seul le code est délivré).
//
// La décision et l'écriture vivent dans `src/mfa/admin-mfa-reset.ts` (module pur, testé sans base et sur la base d'intégration) : ce fichier n'est que l'enveloppe — arguments, connexion, impression.
// ⛔ Il n'est JAMAIS joué par un lot de code sur la base de développement de Ko. Les tests d'intégration le lancent contre `zwadj_test` SEULEMENT.
//
//   pnpm --filter @zwadj/api run admin:mfa-reset -- --dry-run adresse@exemple.dz                     (dit ce qui SERAIT effacé, n'écrit RIEN)
//   pnpm --filter @zwadj/api run admin:mfa-reset -- --confirmer <nom de la base> adresse@exemple.dz  (efface ; le nom de la base est imprimé à chaque lancement)
//
// Codes de sortie : 0 = effacé, rien à faire, ou (--dry-run) comptage fait ; 1 = refusé (confirmation absente ou fausse, compte inconnu ou qui n'est pas ADMIN — rien n'a été écrit) ; 2 = mauvais appel, base
// injoignable, ou échec (rien n'a été écrit si la transaction n'a pas abouti).
import "dotenv/config"; // no-op si l'environnement est déjà posé (dotenv n'écrase jamais)
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { judgeMfaResetConfirmation, parseMfaResetArgs, resetAdminMfa, type MfaResetDb } from "../src/mfa/admin-mfa-reset";
import { databaseNameOf, type RotationConfirmation } from "../src/staff/staff-pin-rotation";

const USAGE = "usage : admin:mfa-reset [--dry-run] [--confirmer <nom de la base>] <adresse e-mail du compte ADMIN>";

const REFUS: Record<Exclude<RotationConfirmation, { ok: true }>["reason"], string> = {
  CONFIRMATION_MISSING: "aucune confirmation : retapez le NOM DE LA BASE visée, imprimé ci-dessus (--confirmer <nom>)",
  CONFIRMATION_MISMATCH: "le nom retapé n'est pas celui de la base visée, imprimé ci-dessus",
  DATABASE_UNREADABLE: "le nom de la base ne se lit pas dans DATABASE_URL : aucune écriture n'est permise"
};

/** Où le script va écrire — hôte, port et nom de la base, JAMAIS l'identifiant ni le mot de passe de connexion. */
function cible(url: string): string {
  try {
    const u = new URL(url);
    return `${u.hostname}${u.port === "" ? "" : `:${u.port}`}${u.pathname}`;
  } catch {
    return "(adresse de base illisible)";
  }
}

async function main(): Promise<number> {
  const args = parseMfaResetArgs(process.argv.slice(2));
  if (!args.ok) {
    console.error(USAGE);
    return 2;
  }
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error("DATABASE_URL manquante (apps/api/.env) — rien n'a été tenté.");
    return 2;
  }
  console.log(`Base visée : ${cible(url)}${args.dryRun ? "  (--dry-run : aucune écriture)" : ""}`);

  const verdict = judgeMfaResetConfirmation(args, databaseNameOf(url));
  if (!verdict.ok) {
    console.error(`✗ Refusé : ${REFUS[verdict.reason]}. Rien n'a été écrit.`);
    return 1;
  }

  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
  try {
    // ⚠ Le client Prisma n'est pas assignable à l'interface minimale du module (ses délégués sont des génériques surchargés) : le cast est à la FRONTIÈRE, ici, une seule fois.
    const r = await resetAdminMfa(prisma as unknown as MfaResetDb, args.email, { dryRun: args.dryRun });
    switch (r.outcome) {
      case "REFUSED":
        console.error(`✗ Refusé : ${r.reason === "NOT_FOUND" ? "aucun compte n'a cette adresse" : "ce compte n'est pas ADMIN"}. Rien n'a été écrit.`);
        return 1;
      case "NOTHING_TO_DO":
        console.log(`✓ Ce compte ADMIN (identifiant ${r.userId}) n'a aucune ligne de MFA : rien à faire, rien n'a été écrit (aucune ligne de journal).`);
        return 0;
      case "WOULD_RESET":
      case "RESET": {
        const c = r.counts;
        const detail = `facteur : ${c.factorVersion === null ? "aucun" : `version ${c.factorVersion}`} ; ${c.backupCodes} code(s) de secours ; ${c.enrollments} inscription(s) en cours ; ${c.challenges} défi(s) ; ${c.enrollmentCodes} code(s) d'inscription ; ${c.refreshTokensRevoked} session(s) révoquée(s)`;
        if (r.outcome === "WOULD_RESET") {
          console.log(`✓ (--dry-run) La MFA du compte ${r.userId} SERAIT effacée (${detail}). Rien n'a été écrit.`);
        } else {
          console.log(`✓ La MFA du compte ${r.userId} a été effacée (${detail}). Une ligne a été écrite dans le journal (acteur SCRIPT). Délivrez un nouveau code d'inscription par admin:promote.`);
        }
        return 0;
      }
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().then(
  (code) => process.exit(code),
  (e: unknown) => {
    console.error("✗ Échec (rien n'a été écrit si la transaction n'a pas abouti) :", e instanceof Error ? e.message : e);
    process.exit(2);
  }
);
