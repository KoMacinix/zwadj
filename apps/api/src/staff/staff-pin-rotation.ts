// LA ROTATION DU SECRET DU PIN, PAR EFFACEMENT — rang 59 (D357, R-2 ; décision du relecteur adoptée par Ko, 1 c). Module PUR (aucun Nest, aucun Prisma) : la décision et l'écriture sur une base
// ABSTRAITE, à la manière de `src/admin/first-admin.ts` (le patron `admin:promote` de D349). Le script (`prisma/rotate-staff-pins.ts`) n'est qu'une enveloppe : arguments, connexion, impression.
//
// ⛔ POURQUOI PAR EFFACEMENT, ET PAS PAR RÉÉMISSION : on ne peut pas « réémettre » un PIN que personne n'a vu — un PIN n'est rendu qu'UNE fois, le serveur n'en garde que le haché, et un haché calculé avec l'ancien
// secret ne se vérifie plus avec le nouveau. Effacer les cinq colonnes du PIN de TOUS les membres les oblige à se reconnecter UNE fois par nom de compte et mot de passe ; K-15 leur donne alors un PIN neuf, par la règle
// d'émission déjà codée (« PIN neuf si absent », `etatDuPin` sous le verrou du membre). Le script efface EXACTEMENT les colonnes que K-21 et K-22 effacent déjà (réinitialisation, désactivation).
//
// ⛔ RANG 71 (D369, L36-3c, (B)) — LA ROTATION FERME AUSSI TOUTES LES SESSIONS DU PERSONNEL (Ko, D358 1 c : « une rotation suppose un secret peut-être fuité : tout le monde ressort et se reconnecte par mot de passe »),
// avec une raison de fin NEUVE, `PIN_SECRET_ROTATED` (Ko, D358 1 d : « un journal qui ment est pire qu'une migration d'une ligne » ; migration `20261205100000_staff_session_pin_secret_rotated`, S-398). ⚠ Ce que le
// rang 59 écrivait ici (« le script ne révoque AUCUNE session ») est PÉRIMÉ. Ce qui reste vrai : il ne révoque AUCUN APPAREIL (S-399 : la consigne dit « les sessions ») — après une rotation, le poste propose
// encore le choix du membre ; son PIN, effacé, est refusé sans consommer d'essai, et « Me connecter avec mon mot de passe » rend un PIN neuf.
//   · SEULES les sessions VIVANTES se terminent (S-395) : les MÊMES conditions que le garde (`staff-store.prisma.ts`, `touchSession`) — non terminée, sous le plafond, sous l'inactivité, membre actif. Une session déjà morte
//     que personne n'a touchée garde `ended_at` nul : lui écrire la rotation dirait que la rotation l'a terminée. Le comptage du `--dry-run` porte les MÊMES conditions ; l'intégration exige que le compte annoncé
//     soit le nombre terminé (une divergence des deux textes rougit).
//   · L'ORDRE DES VERROUS : les membres (L2) PUIS les sessions (L4) — celui du cadrage D340, § 3.1 : aucun cycle.
//   · L'heure est celle de la BASE (`now()`, MP-41) : `updateMany` de Prisma écrirait une date de l'API ; la fin est donc une instruction SQL passée par la transaction abstraite.
// ⛔ La ligne de journal est d'acteur `SCRIPT` (aucun compte n'agit : le patron de `promoteAdminEntry`), UNE seule, écrite DANS la transaction de l'effacement et SEULEMENT si quelque chose a vraiment été fait (un état
// de PIN effacé OU une session terminée) : une action sans trace, ou une trace sans action, est MD-ADM-6. Elle ne porte aucune donnée personnelle — des nombres.
// ⚠ Ce module ne NOMME aucun appareil (garde de SOURCE, `staff-source-guards.spec.ts`).
import { STAFF_LIMITS, StaffSessionEndReason } from "@zwadj/types";

/** L'action journalisée. Elle n'est PAS dans `AdminAuditAction` : ce n'est pas une action d'un admin, c'est celle d'un script de mise en service. */
export const PIN_ROTATE_ACTION = "staff.pin_rotate";

/** Rang 71 (D369, S-398) — la raison de fin que la rotation écrit : la valeur NEUVE de `StaffSessionEndReason`, jamais une valeur existante. */
export const ROTATION_END_REASON = StaffSessionEndReason.PIN_SECRET_ROTATED;

/** Les CINQ colonnes du PIN (`pin_hash`, `pin_generated_at`, `pin_expires_at`, `pin_failed_count`, `pin_locked_at`), remises à l'état d'AVANT le PIN. Les MÊMES que l'effacement de K-21 et de K-22. */
export const PIN_CLEAR_DATA = {
  pinHash: null,
  pinGeneratedAt: null,
  pinExpiresAt: null,
  pinFailedCount: 0,
  pinLockedAt: null
} as const;

/**
 * Les membres qui ont un ÉTAT de PIN : une clause par colonne effacée (un membre déjà propre n'est pas réécrit — son `updated_at` ne bouge pas, et le nombre rendu est celui des membres réellement touchés).
 * Les CHECK de la table lient le haché et ses deux dates (`pro_staff_members_pin_triple_coherent`) ; le compteur et le verrou ont leurs propres clauses.
 */
export const PIN_STATE_WHERE = {
  OR: [{ pinHash: { not: null } }, { pinGeneratedAt: { not: null } }, { pinExpiresAt: { not: null } }, { pinFailedCount: { gt: 0 } }, { pinLockedAt: { not: null } }]
} as const;

type Valeur = string | number | boolean | null;

/** Exactement les huit clés d'`audit_logs` que ce module écrit (`actorMemberId` n'y est pas : un script n'est pas un membre du personnel). */
export interface PinRotationAuditEntry {
  actorId: null;
  actorRole: "SCRIPT";
  action: typeof PIN_ROTATE_ACTION;
  entityType: "staff_member";
  entityId: null;
  before: Record<string, Valeur>;
  after: Record<string, Valeur>;
}

/**
 * La ligne de journal d'une rotation : `cleared` membres avaient un état de PIN, `sessionsEnded` sessions vivantes ont été terminées — plus aucun après. LÈVE sur un nombre qui n'est pas un entier positif ou nul, et
 * quand les deux sont nuls (une ligne sans action) : une ligne incomprise ne s'écrit pas à moitié.
 */
export function pinRotationEntry(cleared: number, sessionsEnded: number): PinRotationAuditEntry {
  const compte = (n: number): boolean => Number.isInteger(n) && n >= 0;
  if (!compte(cleared) || !compte(sessionsEnded) || cleared + sessionsEnded < 1) {
    throw new Error(`pinRotationEntry : deux nombres entiers, positifs ou nuls, dont un au moins non nul, sont exigés ; reçu ${String(cleared)} et ${String(sessionsEnded)}`);
  }
  return {
    actorId: null,
    actorRole: "SCRIPT",
    action: PIN_ROTATE_ACTION,
    entityType: "staff_member",
    entityId: null,
    before: { membersWithPinState: cleared, liveSessions: sessionsEnded },
    after: { membersWithPinState: 0, liveSessions: 0 }
  };
}

/** La transaction, vue par ce module : les opérations dont il a besoin sur les membres, les sessions (deux instructions SQL : l'heure de la base) et le journal — et pas une de plus. Aucun appareil. */
export interface RotationTx {
  proStaffMember: {
    count(args: { where: typeof PIN_STATE_WHERE }): Promise<number>;
    updateMany(args: { where: typeof PIN_STATE_WHERE; data: typeof PIN_CLEAR_DATA }): Promise<{ count: number }>;
  };
  auditLog: { create(args: { data: PinRotationAuditEntry }): Promise<unknown> };
  $executeRaw(query: TemplateStringsArray, ...values: unknown[]): Promise<number>;
  $queryRaw<T = unknown>(query: TemplateStringsArray, ...values: unknown[]): Promise<T>;
}

export interface RotationDb extends RotationTx {
  $transaction<T>(fn: (tx: RotationTx) => Promise<T>): Promise<T>;
}

export type RotationResult =
  | { outcome: "ROTATED"; cleared: number; sessionsEnded: number }
  | { outcome: "WOULD_ROTATE"; cleared: number; sessionsEnded: number }
  | { outcome: "NOTHING" };

/** Rang 71 (D369, (B)) — termine les sessions VIVANTES du personnel (les conditions du garde, S-395) par la raison de la rotation ; rend leur nombre. L'heure est celle de la base. */
async function terminerLesSessionsVivantes(tx: RotationTx): Promise<number> {
  return tx.$executeRaw`
    UPDATE pro_staff_sessions AS rs SET ended_at = now(), end_reason = ${ROTATION_END_REASON}::"StaffSessionEndReason"
      FROM pro_staff_members AS rm
     WHERE rm.id = rs.member_id
       AND rm.status = 'ACTIVE'
       AND rs.ended_at IS NULL
       AND rs.expires_at > now()
       AND rs.last_activity_at > now() - make_interval(mins => ${STAFF_LIMITS.IDLE_TIMEOUT_MINUTES}::int)`;
}

/** Rang 71 (D369, (B)) — le `--dry-run` : COMPTE les sessions que `terminerLesSessionsVivantes` terminerait, sous les MÊMES conditions ; n'écrit rien. */
async function compterLesSessionsVivantes(tx: RotationTx): Promise<number> {
  const lignes = await tx.$queryRaw<Array<{ n: number }>>`
    SELECT count(*)::int AS n
      FROM pro_staff_sessions AS rs JOIN pro_staff_members AS rm ON rm.id = rs.member_id
     WHERE rm.status = 'ACTIVE'
       AND rs.ended_at IS NULL
       AND rs.expires_at > now()
       AND rs.last_activity_at > now() - make_interval(mins => ${STAFF_LIMITS.IDLE_TIMEOUT_MINUTES}::int)`;
  return lignes[0]?.n ?? 0;
}

/**
 * Efface les cinq colonnes du PIN de tous les membres qui en ont un état, PUIS termine toutes les sessions vivantes du personnel, dans UNE transaction : les écritures, puis — SEULEMENT si elles ont fait quelque chose —
 * la ligne de journal. Un journal qui refuse, une fin de session refusée, ou un commit qui échoue, annule TOUT (rang 71 : une rotation interrompue au milieu ne laisse rien). `dryRun` COMPTE (dans la même
 * transaction) et n'écrit RIEN : ni colonne, ni session, ni ligne.
 */
export async function rotateStaffPins(db: RotationDb, options: { dryRun?: boolean } = {}): Promise<RotationResult> {
  return db.$transaction(async (tx): Promise<RotationResult> => {
    if (options.dryRun === true) {
      const cleared = await tx.proStaffMember.count({ where: PIN_STATE_WHERE });
      const sessionsEnded = await compterLesSessionsVivantes(tx);
      return cleared === 0 && sessionsEnded === 0 ? { outcome: "NOTHING" } : { outcome: "WOULD_ROTATE", cleared, sessionsEnded };
    }
    const { count } = await tx.proStaffMember.updateMany({ where: PIN_STATE_WHERE, data: PIN_CLEAR_DATA });
    const sessionsEnded = await terminerLesSessionsVivantes(tx);
    if (count === 0 && sessionsEnded === 0) return { outcome: "NOTHING" };
    await tx.auditLog.create({ data: pinRotationEntry(count, sessionsEnded) });
    return { outcome: "ROTATED", cleared: count, sessionsEnded };
  });
}

// ── Les arguments et la confirmation du script ─────────────────────────────────────────────────

export type RotationArgs = { ok: true; dryRun: boolean; confirm: string | null } | { ok: false };

/**
 * Lit les arguments du script : `--dry-run`, `--confirmer <nom de la base>` ou `--confirmer=<nom de la base>`. Un `--` seul (que `pnpm run` peut transmettre) n'est ni une option ni un argument. Une option inconnue, un
 * argument qui n'est pas une option, `--confirmer` sans nom, une option répétée : REFUSÉ — un mauvais appel n'écrit rien.
 */
export function parseRotationArgs(args: readonly string[]): RotationArgs {
  let dryRun = false;
  let confirm: string | null = null;
  const lus = args.filter((a) => a !== "--");
  for (let i = 0; i < lus.length; i += 1) {
    const a = lus[i] as string;
    if (a === "--dry-run") {
      if (dryRun) return { ok: false };
      dryRun = true;
    } else if (a === "--confirmer" || a.startsWith("--confirmer=")) {
      if (confirm !== null) return { ok: false };
      let nom: string | undefined;
      if (a === "--confirmer") {
        i += 1;
        nom = lus[i];
      } else {
        nom = a.slice("--confirmer=".length);
      }
      if (nom === undefined || nom === "" || nom.startsWith("--")) return { ok: false };
      confirm = nom;
    } else {
      return { ok: false };
    }
  }
  return { ok: true, dryRun, confirm };
}

export type RotationConfirmation = { ok: true } | { ok: false; reason: "CONFIRMATION_MISSING" | "CONFIRMATION_MISMATCH" | "DATABASE_UNREADABLE" };

/**
 * « Refus sans confirmation » (R-2 ; une règle NEUVE, le patron `admin:promote` n'en a pas — lecture adverse C-2, S-285) : toute ÉCRITURE exige que la personne retape le NOM de la base visée, que le script a déjà imprimé.
 * Effacer le PIN de tout le personnel sur la mauvaise base est le geste le plus coûteux du script ; un nom retapé l'arrête. `--dry-run` n'écrit rien : aucune confirmation. Une base dont le nom est illisible refuse toute écriture.
 */
export function judgeRotationConfirmation(args: { dryRun: boolean; confirm: string | null }, databaseName: string | null): RotationConfirmation {
  if (args.dryRun) return { ok: true };
  if (databaseName === null) return { ok: false, reason: "DATABASE_UNREADABLE" };
  if (args.confirm === null) return { ok: false, reason: "CONFIRMATION_MISSING" };
  if (args.confirm !== databaseName) return { ok: false, reason: "CONFIRMATION_MISMATCH" };
  return { ok: true };
}

/** Le nom de la base d'une adresse de connexion (le dernier segment du chemin, sans le paramétrage) — jamais l'identifiant ni le mot de passe. `null` si l'adresse est illisible ou ne nomme pas de base. */
export function databaseNameOf(url: string): string | null {
  try {
    const nom = new URL(url).pathname.replace(/^\/+/, "");
    return nom === "" ? null : decodeURIComponent(nom);
  } catch {
    return null;
  }
}
