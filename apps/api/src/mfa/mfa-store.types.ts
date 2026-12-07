// Rang 74 (D372, MFA-1) — le PORT du magasin de la MFA ADMIN : ce que le vérificateur (`mfa-verifier.ts`, pur) demande à la base, et rien de plus. L'adaptateur est `admin-mfa-store.prisma.ts`.
// ⛔ Le TEMPS est celui de la BASE (MD-5) : la réservation rend `nowMs`, l'instant `now()` lu dans la MÊME transaction que la ligne verrouillée ; aucune horloge de l'API n'entre dans la décision.

export type MfaReserveResult =
  | { reserved: false; reason: "NO_FACTOR" | "PAUSED" | "LOCKED" }
  | {
      reserved: true;
      secretCiphertext: Buffer;
      secretNonce: Buffer;
      keyVersion: number;
      /** La version du facteur LUE à la réservation : le succès et la consommation d'un code de secours sont conditionnés à elle (un facteur remplacé entre-temps ne passe pas). */
      version: number;
      /** Rang 76 (D374, LA-1 b) — la date d'inscription du facteur LUE à la réservation, en millisecondes : avec `version`, c'est la claim du jeton de la session ouverte. */
      enrolledAtMs: number;
      lastUsedStep: number | null;
      /** Le compteur APRÈS la réservation. */
      failedCount: number;
      /** L'instant de la BASE, en millisecondes. */
      nowMs: number;
    };

export interface AdminMfaStore {
  /** Réserve une tentative sous verrou (MD-3, LA-2) : la décision est celle de `mfa-attempts.ts`. */
  reserveAttempt(userId: string): Promise<MfaReserveResult>;
  /** Écrit le pas accepté par check-and-set (`last_used_step < pas`, même version, non verrouillé) et remet le compteur à zéro. `false` : une autre requête a pris ce pas (MD-1). */
  recordTotpSuccess(userId: string, version: number, step: number): Promise<boolean>;
  /** Consomme un code de secours (non utilisé, même version, non verrouillé), remet le compteur à zéro et écrit `mfa.backup_used`, dans UNE transaction (LA-6). `false` : inconnu ou déjà consommé. */
  consumeBackupCode(userId: string, version: number, codeHash: string): Promise<boolean>;
  /** Enregistre un échec : écrit `mfa.verify_failed`, et au dixième pose le verrou dur et écrit `mfa.lock`, dans UNE transaction. */
  recordFailure(userId: string): Promise<{ locked: boolean }>;
}
