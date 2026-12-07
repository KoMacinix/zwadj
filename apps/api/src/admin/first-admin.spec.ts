// ADM-1 (D349, rang 51, R-6, D-3) — le script du PREMIER admin : « promeut un compte EXISTANT, vérifié et actif, refuse sinon. Aucun mot de passe manipulé. »
// Module pur : la décision (`judgePromotion`) et l'écriture sur une base abstraite (`promoteFirstAdmin`). Le script lui-même (`prisma/promote-first-admin.ts`) n'est qu'une enveloppe.
//
// ⛔ Ce script n'est JAMAIS joué sur la base de développement de Ko par ce lot (R-6) : les tests passent par un double ici, et par la base d'INTÉGRATION dans `first-admin.int-spec.ts`.
import { describe, expect, it, vi } from "vitest";
import { AdminAuditAction, UserRole, UserStatus } from "@zwadj/types";
import { promoteAdminEntry } from "../common/admin-audit";
import { MFA_LIMITS } from "../mfa/mfa-attempts";
import { mfaEnrollmentCodeIssueEntry } from "../mfa/mfa-audit";
import { hashMfaCode } from "../mfa/mfa-codes";
import { judgePromotion, normalizeAdminEmail, promoteFirstAdmin, type PromotableUser, type PromotionDb } from "./first-admin";

const ID = "018f0000-0000-7000-8000-00000000aaaa";
const VERIFIE = new Date("2026-11-01T10:00:00.000Z");

const compte = (o: Partial<PromotableUser> = {}): PromotableUser => ({
  id: ID,
  role: UserRole.CLIENT,
  status: UserStatus.ACTIVE,
  emailVerifiedAt: VERIFIE,
  ...o
});

describe("judgePromotion — qui peut être promu", () => {
  it("un compte CLIENT, actif, à l'e-mail vérifié : promu", () => {
    expect(judgePromotion(compte())).toEqual({ ok: true, action: "PROMOTE" });
  });

  it("aucun compte : refus NOT_FOUND", () => {
    expect(judgePromotion(null)).toEqual({ ok: false, reason: "NOT_FOUND" });
  });

  it("un compte suspendu ou anonymisé : refus NOT_ACTIVE — pour CHAQUE statut autre que ACTIVE (dérivé de l'énumération)", () => {
    for (const status of Object.values(UserStatus).filter((s) => s !== UserStatus.ACTIVE)) {
      expect(judgePromotion(compte({ status })), status).toEqual({ ok: false, reason: "NOT_ACTIVE" });
    }
  });

  it("un compte dont l'e-mail n'est pas vérifié : refus EMAIL_NOT_VERIFIED (il ne pourrait de toute façon pas se connecter, D1)", () => {
    expect(judgePromotion(compte({ emailVerifiedAt: null }))).toEqual({ ok: false, reason: "EMAIL_NOT_VERIFIED" });
  });

  it("MD-ADM-3 « le mauvais compte » — un compte PRO est refusé (IS_PRO) : il perdrait l'accès à ses salles", () => {
    expect(judgePromotion(compte({ role: UserRole.PRO }))).toEqual({ ok: false, reason: "IS_PRO" });
  });

  it("un compte déjà ADMIN : rien à faire (ALREADY_ADMIN), pas un refus", () => {
    expect(judgePromotion(compte({ role: UserRole.ADMIN }))).toEqual({ ok: true, action: "ALREADY_ADMIN" });
  });

  it("l'ordre des refus : un compte suspendu ET non vérifié est refusé pour son statut ; un admin suspendu n'est PAS « déjà admin »", () => {
    expect(judgePromotion(compte({ status: UserStatus.SUSPENDED, emailVerifiedAt: null }))).toEqual({ ok: false, reason: "NOT_ACTIVE" });
    expect(judgePromotion(compte({ role: UserRole.ADMIN, status: UserStatus.SUSPENDED }))).toEqual({ ok: false, reason: "NOT_ACTIVE" });
  });
});

describe("normalizeAdminEmail — la saisie du terminal", () => {
  it("rogne les espaces et passe en minuscules (l'inscription stocke l'e-mail en minuscules)", () => {
    expect(normalizeAdminEmail("  Ko@Example.DZ \n")).toBe("ko@example.dz");
  });
});

// Rang 74 (D372, MFA-1, Q4 c, LA-7) — la promotion DÉLIVRE le code d'inscription à la MFA : à usage unique, 30 minutes, montré UNE fois par l'enveloppe, SEUL son haché en base, UN vivant par compte.
// La clé de hachage est passée en paramètre (dérivée de `MFA_ENCRYPTION_KEY` par l'enveloppe) ; l'aléa aussi, pour les tests.
const CLE = Buffer.alloc(32, 0x41);
const OPTIONS = { hashingKey: CLE } as const;

function build(user: PromotableUser | null, count = 1, opts: { factor?: boolean } = {}) {
  const tx = {
    user: { findUnique: vi.fn().mockResolvedValue(user), updateMany: vi.fn().mockResolvedValue({ count }) },
    auditLog: { create: vi.fn().mockResolvedValue({}) },
    adminMfaFactor: { findUnique: vi.fn().mockResolvedValue(opts.factor === true ? { userId: ID } : null) },
    adminMfaEnrollmentCode: { deleteMany: vi.fn().mockResolvedValue({ count: 0 }) },
    $queryRaw: vi.fn().mockResolvedValue([{ id: ID }]),
    $executeRaw: vi.fn().mockResolvedValue(1)
  };
  const db = { ...tx, $transaction: vi.fn(async (fn: (t: typeof tx) => unknown) => fn(tx)) } as unknown as PromotionDb;
  return { db, tx };
}

/** Les valeurs liées d'un appel à `$executeRaw` (gabarit étiqueté : le premier argument est le tableau des fragments). */
const valeurs = (appel: unknown[] | undefined) => (appel ?? []).slice(1);
const sql = (appel: unknown[] | undefined) => ((appel?.[0] ?? []) as string[]).join("?");

describe("promoteFirstAdmin — ce que le script écrit", () => {
  it("promeut : UN updateMany conditionné (CLIENT, ACTIF, e-mail vérifié) qui n'écrit QUE le rôle — AUCUN mot de passe n'est lu ni écrit", async () => {
    const { db, tx } = build(compte());
    const r = await promoteFirstAdmin(db, " Ko@Example.dz ", OPTIONS);

    expect(r).toMatchObject({ outcome: "PROMOTED", userId: ID });
    expect(tx.user.findUnique).toHaveBeenCalledWith(expect.objectContaining({ where: { email: "ko@example.dz" } }));
    // la lecture ne SÉLECTIONNE pas le hachage : le script ne peut pas le manipuler
    const select = (tx.user.findUnique.mock.calls[0]?.[0] as { select: Record<string, boolean> }).select;
    expect(Object.keys(select).sort()).toEqual(["emailVerifiedAt", "id", "role", "status"].sort());
    expect(tx.user.updateMany).toHaveBeenCalledWith({
      where: { id: ID, role: UserRole.CLIENT, status: UserStatus.ACTIVE, emailVerifiedAt: { not: null } },
      data: { role: UserRole.ADMIN }
    });
    expect(Object.keys((tx.user.updateMany.mock.calls[0]?.[0] as { data: object }).data)).toEqual(["role"]);
  });

  it("R-5/D-8 — la ligne de promotion dans la MÊME transaction, après l'écriture, sans e-mail", async () => {
    const { db, tx } = build(compte());
    await promoteFirstAdmin(db, "ko@example.dz", OPTIONS);

    expect((db as unknown as { $transaction: { mock: { calls: unknown[] } } }).$transaction.mock.calls).toHaveLength(1);
    expect(tx.auditLog.create.mock.calls[0]?.[0]).toEqual({ data: promoteAdminEntry(ID, UserRole.CLIENT) });
    expect(tx.auditLog.create.mock.calls[0]?.[0]).toMatchObject({ data: { action: AdminAuditAction.USER_PROMOTE_ADMIN } });
    expect(JSON.stringify(tx.auditLog.create.mock.calls)).not.toContain("ko@example.dz");
    expect(tx.user.updateMany.mock.invocationCallOrder[0]).toBeLessThan(tx.auditLog.create.mock.invocationCallOrder[0]!);
  });

  it("Rang 74 — PROMU : un code d'inscription est rendu, au format, et SEUL son haché est écrit (jamais le code), avec une échéance de base de 30 minutes", async () => {
    const { db, tx } = build(compte());
    const r = await promoteFirstAdmin(db, "ko@example.dz", OPTIONS);
    expect(r.outcome).toBe("PROMOTED");
    const code = (r as { enrollmentCode: string | null }).enrollmentCode;
    expect(code).toMatch(/^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{4}-[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{4}-[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{4}$/u);

    expect(tx.$executeRaw.mock.calls.length).toBe(1);
    const appel = tx.$executeRaw.mock.calls[0] as unknown[];
    expect(sql(appel)).toMatch(/INSERT INTO admin_mfa_enrollment_codes/);
    expect(sql(appel)).toMatch(/now\(\)/); // l'échéance est calculée par la BASE (MD-5)
    expect(valeurs(appel)).toContain(hashMfaCode(CLE, ID, "ENROLLMENT", code as string));
    expect(valeurs(appel)).toContain(MFA_LIMITS.ENROLLMENT_CODE_TTL_MINUTES);
    expect(JSON.stringify(valeurs(appel))).not.toContain((code as string).replace(/-/g, ""));
    expect(JSON.stringify(valeurs(appel))).not.toContain(code as string);
  });

  it("Rang 74 (LA-7) — UN vivant par compte : les codes NON consommés du compte sont effacés AVANT l'insertion, sous le verrou de la ligne du compte", async () => {
    const { db, tx } = build(compte());
    await promoteFirstAdmin(db, "ko@example.dz", OPTIONS);
    expect(tx.adminMfaEnrollmentCode.deleteMany.mock.calls).toEqual([[{ where: { userId: ID, consumedAt: null } }]]);
    expect(tx.adminMfaEnrollmentCode.deleteMany.mock.invocationCallOrder[0]!).toBeLessThan(tx.$executeRaw.mock.invocationCallOrder[0]!);
    expect(sql(tx.$queryRaw.mock.calls[0] as unknown[])).toMatch(/FOR UPDATE/);
    expect(tx.$queryRaw.mock.invocationCallOrder[0]!).toBeLessThan(tx.adminMfaEnrollmentCode.deleteMany.mock.invocationCallOrder[0]!);
  });

  it("Rang 74 (LA-7) — UNE ligne `mfa.enrollment_code_issue` d'acteur SCRIPT, APRÈS l'insertion, qui ne porte ni le code ni son haché", async () => {
    const { db, tx } = build(compte());
    const r = await promoteFirstAdmin(db, "ko@example.dz", OPTIONS);
    const code = (r as { enrollmentCode: string }).enrollmentCode;
    expect(tx.auditLog.create.mock.calls.length).toBe(2);
    expect(tx.auditLog.create.mock.calls[1]?.[0]).toEqual({ data: mfaEnrollmentCodeIssueEntry(ID) });
    expect(tx.$executeRaw.mock.invocationCallOrder[0]!).toBeLessThan(tx.auditLog.create.mock.invocationCallOrder[1]!);
    const journal = JSON.stringify(tx.auditLog.create.mock.calls);
    expect(journal.includes(code)).toBe(false);
    expect(journal.includes(hashMfaCode(CLE, ID, "ENROLLMENT", code))).toBe(false);
  });

  it("Rang 74 — l'aléa passé en paramètre fait le code (deux tirages identiques ⇒ deux codes identiques)", async () => {
    const tirage = () => {
      let n = 0;
      return (max: number) => (n++ * 7) % max;
    };
    const a = await promoteFirstAdmin(build(compte()).db, "ko@example.dz", { ...OPTIONS, random: tirage() });
    const b = await promoteFirstAdmin(build(compte()).db, "ko@example.dz", { ...OPTIONS, random: tirage() });
    expect((a as { enrollmentCode: string }).enrollmentCode).toBe((b as { enrollmentCode: string }).enrollmentCode);
  });

  it("chaque refus : AUCUNE écriture, AUCUNE ligne de journal, AUCUN code", async () => {
    for (const user of [null, compte({ status: UserStatus.SUSPENDED }), compte({ emailVerifiedAt: null }), compte({ role: UserRole.PRO })]) {
      const { db, tx } = build(user);
      const r = await promoteFirstAdmin(db, "ko@example.dz", OPTIONS);
      expect(r.outcome).toBe("REFUSED");
      expect(tx.user.updateMany).not.toHaveBeenCalled();
      expect(tx.auditLog.create).not.toHaveBeenCalled();
      expect(tx.adminMfaEnrollmentCode.deleteMany).not.toHaveBeenCalled();
      expect(tx.$executeRaw).not.toHaveBeenCalled();
    }
  });

  it("Rang 74 (R-5) — un compte déjà ADMIN SANS facteur : ALREADY_ADMIN, le rôle n'est pas réécrit, un code NEUF est délivré (UNE ligne : l'émission)", async () => {
    const { db, tx } = build(compte({ role: UserRole.ADMIN }));
    const r = await promoteFirstAdmin(db, "ko@example.dz", OPTIONS);
    expect(r).toMatchObject({ outcome: "ALREADY_ADMIN", userId: ID });
    expect((r as { enrollmentCode: string | null }).enrollmentCode).not.toBeNull();
    expect(tx.user.updateMany).not.toHaveBeenCalled();
    expect(tx.auditLog.create.mock.calls).toEqual([[{ data: mfaEnrollmentCodeIssueEntry(ID) }]]);
  });

  it("Rang 74 (LA-7) — un compte déjà ADMIN AVEC un facteur : aucun code, aucune écriture, aucune ligne (relancer le script est sans danger)", async () => {
    const { db, tx } = build(compte({ role: UserRole.ADMIN }), 1, { factor: true });
    await expect(promoteFirstAdmin(db, "ko@example.dz", OPTIONS)).resolves.toEqual({ outcome: "ALREADY_ADMIN", userId: ID, enrollmentCode: null });
    expect(tx.user.updateMany).not.toHaveBeenCalled();
    expect(tx.auditLog.create).not.toHaveBeenCalled();
    expect(tx.adminMfaEnrollmentCode.deleteMany).not.toHaveBeenCalled();
    expect(tx.$executeRaw).not.toHaveBeenCalled();
  });

  it("--dry-run : rend ce qui SERAIT fait, n'écrit RIEN, ne délivre AUCUN code", async () => {
    const { db, tx } = build(compte());
    await expect(promoteFirstAdmin(db, "ko@example.dz", { ...OPTIONS, dryRun: true })).resolves.toEqual({ outcome: "WOULD_PROMOTE", userId: ID, enrollmentCode: null });
    expect(tx.user.updateMany).not.toHaveBeenCalled();
    expect(tx.auditLog.create).not.toHaveBeenCalled();
    expect(tx.adminMfaEnrollmentCode.deleteMany).not.toHaveBeenCalled();
    expect(tx.$executeRaw).not.toHaveBeenCalled();
  });

  it("la course perdue : le compte a changé entre la lecture et l'écriture (compte 0) ⇒ refus CHANGED, AUCUNE ligne de journal, AUCUN code", async () => {
    const { db, tx } = build(compte(), 0);
    await expect(promoteFirstAdmin(db, "ko@example.dz", OPTIONS)).resolves.toEqual({ outcome: "REFUSED", reason: "CHANGED" });
    expect(tx.auditLog.create).not.toHaveBeenCalled();
    expect(tx.$executeRaw).not.toHaveBeenCalled();
  });

  it("un journal qui échoue fait ÉCHOUER la promotion (l'erreur remonte : la transaction l'annule)", async () => {
    const { db, tx } = build(compte());
    tx.auditLog.create.mockRejectedValue(new Error("journal indisponible"));
    await expect(promoteFirstAdmin(db, "ko@example.dz", OPTIONS)).rejects.toThrow("journal indisponible");
  });
});
