-- Rang 74 (D372, MFA-1) — la base de la MFA des comptes ADMIN. Écrite À LA MAIN (D186 : l'autorité sur les garanties est la migration) ; appliquée par `prisma migrate deploy`, jamais `migrate dev`.
-- Autorisée telle quelle par Ko (DR8, consigne du rang 74, § 1) : CINQ tables neuves et UNE colonne nullable de `refresh_tokens` ; AUCUNE donnée existante n'est réécrite.
-- ⚠ Garanties que Prisma ne voit pas (à ne pas « réparer » par `migrate dev`) : les CHECK de chaque table et l'index unique PARTIEL `admin_mfa_enrollment_codes_one_live` (UN code d'inscription vivant par compte).

CREATE TYPE "AdminMfaChallengePurpose" AS ENUM ('VERIFY', 'ENROLL');

-- Le facteur TOTP d'un administrateur : le secret CHIFFRÉ (AES-256-GCM, étiquette concaténée au chiffré), son nonce, la version de la clé qui l'a scellé ; la version du facteur ; le dernier pas
-- utilisé (anti-rejeu, MD-1) ; le compteur d'échecs, la pause et le verrou (MD-3, S-417).
CREATE TABLE "admin_mfa_factors" (
    "user_id" UUID NOT NULL,
    "secret_ciphertext" BYTEA NOT NULL,
    "secret_nonce" BYTEA NOT NULL,
    "key_version" SMALLINT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "enrolled_at" TIMESTAMPTZ(6) NOT NULL DEFAULT now(),
    "last_used_step" BIGINT,
    "failed_count" SMALLINT NOT NULL DEFAULT 0,
    "paused_until" TIMESTAMPTZ(6),
    "locked_at" TIMESTAMPTZ(6),
    CONSTRAINT "admin_mfa_factors_pkey" PRIMARY KEY ("user_id"),
    CONSTRAINT "admin_mfa_factors_nonce_length" CHECK (octet_length("secret_nonce") = 12),
    CONSTRAINT "admin_mfa_factors_ciphertext_length" CHECK (octet_length("secret_ciphertext") > 16),
    CONSTRAINT "admin_mfa_factors_key_version_positive" CHECK ("key_version" >= 1),
    CONSTRAINT "admin_mfa_factors_version_positive" CHECK ("version" >= 1),
    CONSTRAINT "admin_mfa_factors_last_used_step_positive" CHECK ("last_used_step" IS NULL OR "last_used_step" >= 0),
    CONSTRAINT "admin_mfa_factors_failed_count_range" CHECK ("failed_count" BETWEEN 0 AND 10),
    CONSTRAINT "admin_mfa_factors_locked_or_paused" CHECK ("locked_at" IS NULL OR "paused_until" IS NULL)
);

-- Une inscription EN COURS (MFA-3) : le secret proposé, chiffré, jusqu'à sa confirmation.
CREATE TABLE "admin_mfa_enrollments" (
    "user_id" UUID NOT NULL,
    "secret_ciphertext" BYTEA NOT NULL,
    "secret_nonce" BYTEA NOT NULL,
    "key_version" SMALLINT NOT NULL,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    CONSTRAINT "admin_mfa_enrollments_pkey" PRIMARY KEY ("user_id"),
    CONSTRAINT "admin_mfa_enrollments_nonce_length" CHECK (octet_length("secret_nonce") = 12),
    CONSTRAINT "admin_mfa_enrollments_ciphertext_length" CHECK (octet_length("secret_ciphertext") > 16),
    CONSTRAINT "admin_mfa_enrollments_key_version_positive" CHECK ("key_version" >= 1)
);

-- Les codes de secours (S-420) : leur HACHÉ seulement ; `used_at` à leur consommation (usage unique).
CREATE TABLE "admin_mfa_backup_codes" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "user_id" UUID NOT NULL,
    "code_hash" TEXT NOT NULL,
    "used_at" TIMESTAMPTZ(6),
    CONSTRAINT "admin_mfa_backup_codes_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "admin_mfa_backup_codes_user_id_code_hash_key" ON "admin_mfa_backup_codes"("user_id", "code_hash");

-- Les défis de connexion (MFA-2) : le HACHÉ du jeton opaque, sa finalité, la persistance demandée, l'échéance, la consommation, les essais (cinq au plus).
CREATE TABLE "admin_mfa_challenges" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "user_id" UUID NOT NULL,
    "token_hash" TEXT NOT NULL,
    "purpose" "AdminMfaChallengePurpose" NOT NULL,
    "persistent" BOOLEAN NOT NULL,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "consumed_at" TIMESTAMPTZ(6),
    "attempts" SMALLINT NOT NULL DEFAULT 0,
    CONSTRAINT "admin_mfa_challenges_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "admin_mfa_challenges_attempts_range" CHECK ("attempts" BETWEEN 0 AND 5)
);
CREATE UNIQUE INDEX "admin_mfa_challenges_token_hash_key" ON "admin_mfa_challenges"("token_hash");
CREATE INDEX "admin_mfa_challenges_user_id_idx" ON "admin_mfa_challenges"("user_id");

-- Les codes d'inscription (Q4 c) : leur HACHÉ, l'échéance (30 minutes, calculée par la base), la consommation.
CREATE TABLE "admin_mfa_enrollment_codes" (
    "user_id" UUID NOT NULL,
    "code_hash" TEXT NOT NULL,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "consumed_at" TIMESTAMPTZ(6),
    CONSTRAINT "admin_mfa_enrollment_codes_pkey" PRIMARY KEY ("user_id", "code_hash")
);
-- ⚠ Index unique PARTIEL : UN code VIVANT par compte. Prisma ne l'exprime pas (pas de `@@unique` dans le schéma : ce serait un second index, complet).
CREATE UNIQUE INDEX "admin_mfa_enrollment_codes_one_live" ON "admin_mfa_enrollment_codes"("user_id") WHERE "consumed_at" IS NULL;

ALTER TABLE "admin_mfa_factors" ADD CONSTRAINT "admin_mfa_factors_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "admin_mfa_enrollments" ADD CONSTRAINT "admin_mfa_enrollments_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "admin_mfa_backup_codes" ADD CONSTRAINT "admin_mfa_backup_codes_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "admin_mfa_challenges" ADD CONSTRAINT "admin_mfa_challenges_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "admin_mfa_enrollment_codes" ADD CONSTRAINT "admin_mfa_enrollment_codes_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- La colonne de `refresh_tokens` (MFA-2 l'écrira) : NULL pour toute ligne existante ; aucune ligne n'est réécrite.
ALTER TABLE "refresh_tokens" ADD COLUMN "mfa_verified_at" TIMESTAMPTZ(6);
