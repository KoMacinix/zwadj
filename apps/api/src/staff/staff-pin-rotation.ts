// LA ROTATION DU SECRET DU PIN, PAR EFFACEMENT — rang 59 (D357, R-2 ; décision du relecteur adoptée par Ko, 1 c). Module PUR (aucune dépendance, aucun Nest, aucun Prisma) : la décision et l'écriture sur une base
// ABSTRAITE, à la manière de `src/admin/first-admin.ts` (le patron `admin:promote` de D349). Le script (`prisma/rotate-staff-pins.ts`) n'est qu'une enveloppe : arguments, connexion, impression.
//
// ⛔ POURQUOI PAR EFFACEMENT, ET PAS PAR RÉÉMISSION : on ne peut pas « réémettre » un PIN que personne n'a vu — un PIN n'est rendu qu'UNE fois, le serveur n'en garde que le haché, et un haché calculé avec l'ancien
// secret ne se vérifie plus avec le nouveau. Effacer les cinq colonnes du PIN de TOUS les membres les oblige à se reconnecter UNE fois par nom de compte et mot de passe ; K-15 leur donne alors un PIN neuf, par la règle
// d'émission déjà codée (« PIN neuf si absent », `etatDuPin` sous le verrou du membre). Le script efface EXACTEMENT les colonnes que K-21 et K-22 effacent déjà (réinitialisation, désactivation).
//
// ⛔ CE QUE LE SCRIPT NE FAIT PAS (écrit, lecture adverse de D357, C-3) : il ne révoque AUCUNE session et AUCUN appareil. `pro_staff_sessions` ne dit pas comment une session a été OUVERTE (`end_reason` dit comment elle a
// FINI) : il n'existe pas de notion de « session ouverte par PIN », et en créer une demande une colonne, donc une migration (R-1 de la consigne : arrêt). Une session déjà ouverte vit jusqu'à ses 10 minutes d'inactivité ou
// ses 12 heures ; elle n'a pas besoin du PIN. Ce module ne nomme ni les sessions ni les appareils (garde de SOURCE).
// ⛔ La ligne de journal est d'acteur `SCRIPT` (aucun compte n'agit : le patron de `promoteAdminEntry`), UNE seule, écrite DANS la transaction de l'effacement et SEULEMENT si des PIN ont vraiment été effacés : une action
// sans trace, ou une trace sans action, est MD-ADM-6. Elle ne porte aucune donnée personnelle — des nombres.
// ⚠ Le temps est celui de la BASE (`@updatedAt` du modèle) : aucune horloge de l'API dans ce module.

/** L'action journalisée. Elle n'est PAS dans `AdminAuditAction` : ce n'est pas une action d'un admin, c'est celle d'un script de mise en service. */
export const PIN_ROTATE_ACTION = "staff.pin_rotate";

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

/** La ligne de journal d'une rotation : `cleared` membres avaient un état de PIN, plus aucun. LÈVE sur un nombre qui n'est pas un entier positif (une ligne incomprise ne s'écrit pas à moitié). */
export function pinRotationEntry(cleared: number): PinRotationAuditEntry {
  if (!Number.isInteger(cleared) || cleared < 1) throw new Error(`pinRotationEntry : un nombre de membres entier et positif est exigé, reçu ${String(cleared)}`);
  return {
    actorId: null,
    actorRole: "SCRIPT",
    action: PIN_ROTATE_ACTION,
    entityType: "staff_member",
    entityId: null,
    before: { membersWithPinState: cleared },
    after: { membersWithPinState: 0 }
  };
}

/** La transaction, vue par ce module : les trois opérations dont il a besoin sur les membres et le journal, et pas une de plus — ni session, ni appareil. */
export interface RotationTx {
  proStaffMember: {
    count(args: { where: typeof PIN_STATE_WHERE }): Promise<number>;
    updateMany(args: { where: typeof PIN_STATE_WHERE; data: typeof PIN_CLEAR_DATA }): Promise<{ count: number }>;
  };
  auditLog: { create(args: { data: PinRotationAuditEntry }): Promise<unknown> };
}

export interface RotationDb extends RotationTx {
  $transaction<T>(fn: (tx: RotationTx) => Promise<T>): Promise<T>;
}

export type RotationResult =
  | { outcome: "ROTATED"; cleared: number }
  | { outcome: "WOULD_ROTATE"; cleared: number }
  | { outcome: "NOTHING" };

/**
 * Efface les cinq colonnes du PIN de tous les membres qui en ont un état, dans UNE transaction : l'écriture, puis — SEULEMENT si elle a touché quelqu'un — la ligne de journal. Un journal qui refuse, ou un commit qui échoue,
 * annule l'effacement. `dryRun` COMPTE (dans la même transaction) et n'écrit RIEN : ni colonne, ni ligne.
 */
export async function rotateStaffPins(db: RotationDb, options: { dryRun?: boolean } = {}): Promise<RotationResult> {
  return db.$transaction(async (tx): Promise<RotationResult> => {
    if (options.dryRun === true) {
      const cleared = await tx.proStaffMember.count({ where: PIN_STATE_WHERE });
      return cleared === 0 ? { outcome: "NOTHING" } : { outcome: "WOULD_ROTATE", cleared };
    }
    const { count } = await tx.proStaffMember.updateMany({ where: PIN_STATE_WHERE, data: PIN_CLEAR_DATA });
    if (count === 0) return { outcome: "NOTHING" };
    await tx.auditLog.create({ data: pinRotationEntry(count) });
    return { outcome: "ROTATED", cleared: count };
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
