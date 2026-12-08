// Rang 77 (D375, MFA-3) — l'ADAPTATEUR de l'inscription d'un administrateur à la MFA (port : `AdminMfaEnrollmentStore`, `mfa-enroll.ts`). Il lit et écrit ; il ne DÉCIDE rien — le secret, les codes et le verdict
// du code sont décidés par `mfa-enroll.ts` (pur), qu'il appelle (le juge) SOUS le verrou du compte.
// ⛔ ORDRE FIXE DES VERROUS (compte → défi → inscription → code d'inscription), le MÊME pour `start` et `confirm` : aucune paire de requêtes ne se bloque en croix. Le premier verrou est celui de la ligne du COMPTE
// (`users … FOR UPDATE`) : le rôle et le statut sont RELUS dessous (MD-7) — une relecture faite avant lui laisserait une rétrogradation écrite non validée passer.
// ⛔ LE SECRET EN ATTENTE EST LIÉ AU DÉFI QUI L'A FAIT NAÎTRE (lecture adverse LA-1, S-465) : `admin_mfa_enrollments.expires_at` est posée ÉGALE à l'`expires_at` du défi de `start`, et `confirm` exige cette égalité.
// Sans elle, un second login (un nouveau défi `ENROLL`) pourrait deviner le premier code TOTP et obtenir une session avec le seul mot de passe. Aucune colonne neuve (R-5).
// ⛔ Le TEMPS est celui de la BASE (`now()`) ; l'échéance d'un défi est lue, jamais calculée ici. Toute écriture de `confirm` est dans UNE transaction : un refus n'écrit rien, une panne (journal, commit) n'écrit rien.
// ⛔ Les compteurs de lignes (consommation du code, du défi, naissance du facteur, dix codes) sont VÉRIFIÉS : sous les verrous ci-dessus ils ne peuvent différer ; s'ils diffèrent, la transaction LÈVE (500, rien
// d'écrit) plutôt que de laisser un état à demi écrit.
// Ce n'est PAS un fournisseur Nest (la garde de source de `src/mfa/` l'interdit) : `AuthModule` le construit par une fabrique.
import type { AdminMfaDb } from "./admin-mfa-store.prisma";
import { mfaEnrollEntry } from "./mfa-audit";
import type { AdminMfaEnrollmentStore } from "./mfa-enroll";

type ResultatStart = Awaited<ReturnType<AdminMfaEnrollmentStore["start"]>>;
type ResultatConfirm = Awaited<ReturnType<AdminMfaEnrollmentStore["confirm"]>>;

interface LigneCompte {
  role: string;
  status: string;
  email: string;
  now_ms: number;
}
interface LigneInscription {
  secret_ciphertext: Uint8Array;
  secret_nonce: Uint8Array;
  key_version: number;
}

export class PrismaAdminMfaEnrollment implements AdminMfaEnrollmentStore {
  private readonly db: AdminMfaDb;

  constructor(prisma: unknown) {
    // ⚠ Le client Prisma n'est pas assignable à l'interface minimale (délégués génériques surchargés) : le cast est à la FRONTIÈRE, une seule fois (patron de `admin-mfa-store.prisma.ts`).
    this.db = prisma as AdminMfaDb;
  }

  start: AdminMfaEnrollmentStore["start"] = (input) =>
    this.db.$transaction(async (tx): Promise<ResultatStart> => {
      // 1. le COMPTE, verrouillé, relu : ADMIN et actif.
      const comptes = await tx.$queryRaw<LigneCompte[]>`
        SELECT role::text AS role, status::text AS status, email, (extract(epoch FROM now()) * 1000)::float8 AS now_ms
        FROM users WHERE id = ${input.userId}::uuid FOR UPDATE`;
      const compte = comptes[0];
      if (compte === undefined || compte.role !== "ADMIN" || compte.status !== "ACTIVE") return { ok: false };
      // 2. un administrateur qui a DÉJÀ un facteur ne s'inscrit pas (et un facteur n'est jamais remplacé par cette route).
      const facteur = await tx.$queryRaw<{ un: number }[]>`SELECT 1 AS un FROM admin_mfa_factors WHERE user_id = ${input.userId}::uuid`;
      if (facteur.length > 0) return { ok: false };
      // 3. le code d'inscription : vivant (non consommé, non périmé À L'HEURE DE LA BASE) et celui-ci. Il n'est PAS consommé ici : il l'est à la confirmation.
      const code = await tx.$queryRaw<{ un: number }[]>`
        SELECT 1 AS un FROM admin_mfa_enrollment_codes
        WHERE user_id = ${input.userId}::uuid AND code_hash = ${input.codeHash} AND consumed_at IS NULL AND expires_at > now()`;
      if (code.length === 0) return { ok: false };
      // 4. le secret en attente, scellé, lié au défi (même échéance). Un second `start` du même compte REMPLACE le premier (la clé primaire : un seul vivant). `0` ligne : le défi n'est plus vivant.
      const ecrites = await tx.$executeRaw`
        INSERT INTO admin_mfa_enrollments (user_id, secret_ciphertext, secret_nonce, key_version, expires_at)
        SELECT ${input.userId}::uuid, ${input.sealed.ciphertext}::bytea, ${input.sealed.nonce}::bytea, ${input.sealed.keyVersion}::smallint, c.expires_at
        FROM admin_mfa_challenges c
        WHERE c.id = ${input.challengeId}::uuid AND c.user_id = ${input.userId}::uuid AND c.purpose = 'ENROLL'::"AdminMfaChallengePurpose" AND c.consumed_at IS NULL AND c.expires_at > now()
        ON CONFLICT (user_id) DO UPDATE SET secret_ciphertext = EXCLUDED.secret_ciphertext, secret_nonce = EXCLUDED.secret_nonce, key_version = EXCLUDED.key_version, expires_at = EXCLUDED.expires_at`;
      if (ecrites !== 1) return { ok: false };
      return { ok: true, label: compte.email };
    });

  confirm: AdminMfaEnrollmentStore["confirm"] = (input) =>
    this.db.$transaction(async (tx): Promise<ResultatConfirm> => {
      // 1. le COMPTE, verrouillé, relu (MD-7) : ADMIN et actif ; l'instant de la BASE.
      const comptes = await tx.$queryRaw<LigneCompte[]>`
        SELECT role::text AS role, status::text AS status, email, (extract(epoch FROM now()) * 1000)::float8 AS now_ms
        FROM users WHERE id = ${input.userId}::uuid FOR UPDATE`;
      const compte = comptes[0];
      if (compte === undefined || compte.role !== "ADMIN" || compte.status !== "ACTIVE") return { ok: false };
      // 2. pas de facteur (un facteur né entre `start` et `confirm` ferme la route).
      const facteur = await tx.$queryRaw<{ un: number }[]>`SELECT 1 AS un FROM admin_mfa_factors WHERE user_id = ${input.userId}::uuid`;
      if (facteur.length > 0) return { ok: false };
      // 3. le DÉFI, verrouillé : vivant, de finalité `ENROLL`, de ce compte.
      const defi = await tx.$queryRaw<{ un: number }[]>`
        SELECT 1 AS un FROM admin_mfa_challenges
        WHERE id = ${input.challengeId}::uuid AND user_id = ${input.userId}::uuid AND purpose = 'ENROLL'::"AdminMfaChallengePurpose" AND consumed_at IS NULL AND expires_at > now()
        FOR UPDATE`;
      if (defi.length === 0) return { ok: false };
      // 4. l'inscription en attente, verrouillée, LIÉE À CE DÉFI (même échéance) et non périmée.
      const attente = await tx.$queryRaw<LigneInscription[]>`
        SELECT e.secret_ciphertext, e.secret_nonce, e.key_version
        FROM admin_mfa_enrollments e JOIN admin_mfa_challenges c ON c.id = ${input.challengeId}::uuid
        WHERE e.user_id = ${input.userId}::uuid AND e.expires_at = c.expires_at AND e.expires_at > now()
        FOR UPDATE OF e`;
      const inscription = attente[0];
      if (inscription === undefined) return { ok: false };
      // 5. un code d'inscription VIVANT, verrouillé.
      const code = await tx.$queryRaw<{ un: number }[]>`
        SELECT 1 AS un FROM admin_mfa_enrollment_codes WHERE user_id = ${input.userId}::uuid AND consumed_at IS NULL AND expires_at > now() FOR UPDATE`;
      if (code.length === 0) return { ok: false };
      // 6. le JUGE (le premier code TOTP du secret en attente, les dix codes de secours) — calcul pur, à l'instant de la base.
      const verdict = input.judge({
        secretCiphertext: Buffer.from(inscription.secret_ciphertext),
        secretNonce: Buffer.from(inscription.secret_nonce),
        keyVersion: inscription.key_version,
        nowMs: Number(compte.now_ms)
      });
      if (!verdict.ok) return { ok: false };
      // 7. les écritures, solidaires.
      const codeConsomme = await tx.$executeRaw`UPDATE admin_mfa_enrollment_codes SET consumed_at = now() WHERE user_id = ${input.userId}::uuid AND consumed_at IS NULL`;
      const defiConsomme = await tx.$executeRaw`UPDATE admin_mfa_challenges SET consumed_at = now() WHERE id = ${input.challengeId}::uuid AND consumed_at IS NULL`;
      if (codeConsomme !== 1 || defiConsomme !== 1) throw new Error("mfa-enroll : la consommation du code ou du défi n'a pas touché exactement une ligne");
      // `last_used_step` = le pas du code qui confirme : ce code ne sert pas deux fois (MD-1E) ; `version` et `enrolled_at` ont leurs défauts (1, `now()`), relus par RETURNING.
      const facteurs = await tx.$queryRaw<{ version: number; enrolled_at: Date }[]>`
        INSERT INTO admin_mfa_factors (user_id, secret_ciphertext, secret_nonce, key_version, last_used_step)
        SELECT user_id, secret_ciphertext, secret_nonce, key_version, ${verdict.step}::bigint FROM admin_mfa_enrollments WHERE user_id = ${input.userId}::uuid
        RETURNING version, enrolled_at`;
      const ne = facteurs[0];
      if (facteurs.length !== 1 || ne === undefined) throw new Error("mfa-enroll : le facteur n'est pas né exactement une fois");
      await tx.$executeRaw`DELETE FROM admin_mfa_enrollments WHERE user_id = ${input.userId}::uuid`;
      // D'anciens codes de secours d'un compte sans facteur (base restaurée, SQL à la main) ne survivent jamais à un facteur neuf (MD-S).
      await tx.$executeRaw`DELETE FROM admin_mfa_backup_codes WHERE user_id = ${input.userId}::uuid`;
      const codes = await tx.$executeRaw`INSERT INTO admin_mfa_backup_codes (user_id, code_hash) SELECT ${input.userId}::uuid, h FROM unnest(${verdict.backupCodeHashes}::text[]) AS h`;
      if (codes !== verdict.backupCodeHashes.length) throw new Error("mfa-enroll : les codes de secours ne sont pas tous écrits");
      // La session : la preuve (`mfa_verified_at`) est celle de la naissance du facteur — le MÊME `now()` de la transaction — donc jamais antérieure à `enrolled_at` (MD-R).
      await tx.$executeRaw`
        INSERT INTO refresh_tokens (user_id, token_hash, expires_at, persistent, mfa_verified_at)
        VALUES (${input.userId}::uuid, ${input.session.refreshTokenHash}, ${input.session.expiresAt}, ${input.persistent}, now())`;
      await tx.auditLog.create({ data: mfaEnrollEntry(input.userId) });
      return { ok: true, claim: { v: ne.version, at: ne.enrolled_at.getTime() } };
    });
}
