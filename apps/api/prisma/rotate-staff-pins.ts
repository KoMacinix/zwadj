// La ROTATION DU SECRET DU PIN, par EFFACEMENT (rang 59, D357, R-2). Patron : `prisma/promote-first-admin.ts` (D349) — `--dry-run`, refus, une ligne de journal d'acteur `SCRIPT`. Quand `STAFF_PIN_HMAC_SECRET` change, les
// PIN stockés ne se vérifient plus (leur haché dépend du secret) et on ne peut pas les « réémettre » (un PIN n'est rendu qu'UNE fois) : ce script EFFACE les cinq colonnes du PIN de TOUS les membres ; chacun se
// reconnecte UNE fois par nom de compte et mot de passe, et reçoit un PIN neuf.
//
// La décision et l'écriture vivent dans `src/staff/staff-pin-rotation.ts` (module pur, testé sans base et sur la base d'intégration) : ce fichier n'est que l'enveloppe — arguments, connexion, impression.
// ⛔ Il n'est JAMAIS joué par un lot de code sur la base de développement de Ko : la procédure, pas à pas, est dans `docs/preuves/D369/rotation-secret-pin-ko.md` (rang 71 ; celle de D357 est PÉRIMÉE sur les sessions). Les tests
// d'intégration le lancent contre `zwadj_test` SEULEMENT.
//
//   pnpm --filter @zwadj/api run staff:rotate-pins -- --dry-run                      (dit ce qui SERAIT effacé, n'écrit RIEN)
//   pnpm --filter @zwadj/api run staff:rotate-pins -- --confirmer <nom de la base>   (efface ; le nom de la base est imprimé à chaque lancement)
//
// ⛔ « Refus sans confirmation » : toute ÉCRITURE exige que le NOM DE LA BASE visée soit retapé (`--confirmer`). Effacer le PIN de tout le personnel sur la mauvaise base est le geste le plus coûteux de ce script.
// ⛔ Rang 71 (D369, L36-3c, (B)) : il FERME AUSSI toutes les sessions VIVANTES du personnel, avec la raison `PIN_SECRET_ROTATED` (Ko, D358 1 c et 1 d) — chacun ressort et se reconnecte une fois par mot de passe. ⚠ Il ne
// révoque AUCUN appareil : le poste propose encore le choix du membre, son PIN effacé est refusé, « Me connecter avec mon mot de passe » rend un PIN neuf. ⚠ ARRÊTER L'API AVANT, la relancer APRÈS la modification de la
// variable : un PIN émis — ou une session ouverte — avec l'ancien secret entre l'effacement et le redémarrage échapperait à la rotation.
//
// Codes de sortie : 0 = effacé, rien à effacer, ou (--dry-run) comptage fait ; 1 = refusé faute de confirmation (rien n'a été écrit) ; 2 = mauvais appel, base injoignable, ou échec (rien n'a été écrit si la transaction n'a pas abouti).
import "dotenv/config"; // no-op si l'environnement est déjà posé (dotenv n'écrase jamais)
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { databaseNameOf, judgeRotationConfirmation, parseRotationArgs, rotateStaffPins, type RotationConfirmation, type RotationDb } from "../src/staff/staff-pin-rotation";

const USAGE = "usage : staff:rotate-pins [--dry-run] [--confirmer <nom de la base>]";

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
  const args = parseRotationArgs(process.argv.slice(2));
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

  const verdict = judgeRotationConfirmation(args, databaseNameOf(url));
  if (!verdict.ok) {
    console.error(`✗ Refusé : ${REFUS[verdict.reason]}. Rien n'a été écrit.`);
    return 1;
  }

  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
  try {
    // ⚠ Le client Prisma n'est pas assignable à l'interface minimale du module (ses délégués sont des génériques surchargés) : le cast est à la FRONTIÈRE, ici, une seule fois.
    const r = await rotateStaffPins(prisma as unknown as RotationDb, { dryRun: args.dryRun });
    switch (r.outcome) {
      case "ROTATED":
        console.log(
          `✓ Le PIN de ${r.cleared} membre(s) a été effacé (haché, dates, compteur, verrou) et ${r.sessionsEnded} session(s) ouverte(s) du personnel ont été fermées (raison : rotation du secret). Une ligne a été écrite dans le journal (acteur SCRIPT). Les appareils restent reconnus : chaque membre se reconnecte par nom de compte et mot de passe et reçoit un PIN neuf.`
        );
        return 0;
      case "WOULD_ROTATE":
        console.log(`✓ (--dry-run) Le PIN de ${r.cleared} membre(s) SERAIT effacé et ${r.sessionsEnded} session(s) ouverte(s) du personnel SERAIENT fermées. Rien n'a été écrit. Aucun appareil ne serait touché.`);
        return 0;
      case "NOTHING":
        console.log("✓ Aucun membre n'a d'état de PIN et aucune session du personnel n'est ouverte : rien à faire, rien n'a été écrit (aucune ligne de journal).");
        return 0;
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
