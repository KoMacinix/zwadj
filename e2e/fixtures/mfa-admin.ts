import type { Page } from "@playwright/test";
import { Client } from "pg";
import { ADMIN_TEXTS } from "../../apps/pro/src/admin/admin-texts";
import { MFA_LIMITS } from "../../apps/api/src/mfa/mfa-attempts";
import { generateEnrollmentCode, hashMfaCode } from "../../apps/api/src/mfa/mfa-codes";
import { deriveMfaKeys, parseMfaMasterKey } from "../../apps/api/src/mfa/mfa-vault";
import { base32Decode, totpAt, totpStep } from "../../apps/api/src/mfa/totp";
import { DATABASE_URL, E2E_MFA_ENCRYPTION_KEY } from "../playwright.config";

/**
 * Rang 78 (D376, MFA-4, R-3, MD-18, MF-22, MF-24) — L'ASSISTANT PARTAGÉ D'ADMINISTRATEUR DE L'E2E.
 *
 * L'API de l'e2e tourne drapeau LEVÉ : un administrateur ne reçoit plus une session du seul mot de passe. Toute spec qui connecte un ADMIN passe par cet assistant — il ne dépend PAS du harnais (le harnais l'importe, jamais
 * l'inverse : aucun import circulaire) et ne contient que ce qui touche la base, la clé et le TOTP :
 *  · `promoteWithEnrollmentCode` : élève un compte vérifié à ADMIN en base e2e et y pose le code d'inscription, EXACTEMENT comme le script `admin:promote` (haché lié au compte et à l'usage par la clé DÉRIVÉE de
 *    `MFA_ENCRYPTION_KEY`, même durée de vie) ; aucun chemin du produit ne crée un ADMIN (décision n° 4) ;
 *  · `rememberFactor` / `nextTotpCode` : le secret du facteur d'un compte et le dernier pas TOTP employé. Le code est calculé par le module PUR de MFA-1 (`apps/api/src/mfa/totp.ts`, IMPORTÉ, jamais recopié).
 *
 * ⛔ Un pas TOTP ne sert qu'UNE fois (le rejeu est refusé par le serveur, S-467) : `nextTotpCode` rend un code d'un pas STRICTEMENT postérieur au dernier employé, dans la fenêtre de ±1 pas que le serveur accepte —
 * le code du pas SUIVANT se connecte donc aussitôt, sans attendre 30 s ; s'il n'y a plus de pas disponible (deux connexions du même compte dans le même pas), l'assistant ATTEND le pas suivant (honnête, jamais un rejeu).
 * ⛔ Un compte administrateur NEUF par test (MD-18). Les valeurs (secrets, codes de secours) vivent dans la mémoire du processus du worker, jamais dans un fichier ni dans une sortie.
 */

interface Facteur {
  secret: Buffer;
  dernierPas: number;
  codesDeSecours: string[];
}

const facteurs = new Map<string, Facteur>();

/** Élève `email` (un compte vérifié) à ADMIN et pose son code d'inscription, comme `admin:promote`. Rend le code, UNE fois. */
export async function promoteWithEnrollmentCode(email: string): Promise<string> {
  const cles = deriveMfaKeys(parseMfaMasterKey(E2E_MFA_ENCRYPTION_KEY));
  const code = generateEnrollmentCode();
  const db = new Client({ connectionString: DATABASE_URL });
  await db.connect();
  try {
    const promu = await db.query<{ id: string }>(`UPDATE users SET role = 'ADMIN' WHERE email = $1 RETURNING id`, [email]);
    const id = promu.rows[0]?.id;
    if (id === undefined) throw new Error(`promoteWithEnrollmentCode : aucun compte « ${email} »`);
    await db.query(`DELETE FROM admin_mfa_enrollment_codes WHERE user_id = $1::uuid AND consumed_at IS NULL`, [id]);
    await db.query(`INSERT INTO admin_mfa_enrollment_codes (user_id, code_hash, expires_at) VALUES ($1::uuid, $2, now() + make_interval(mins => $3::int))`, [
      id,
      hashMfaCode(cles.hashing, id, "ENROLLMENT", code),
      MFA_LIMITS.ENROLLMENT_CODE_TTL_MINUTES
    ]);
  } finally {
    await db.end();
  }
  return code;
}

/** Garde le secret du facteur (la clé Base32, groupée ou non) rendu par `enroll/start`, avant tout code employé. */
export function rememberFactor(email: string, secretBase32: string): void {
  facteurs.set(email, { secret: base32Decode(secretBase32), dernierPas: -1, codesDeSecours: [] });
}

/** Garde les dix codes de secours rendus par `enroll/confirm` (en mémoire, le temps de la spec). */
export function rememberBackupCodes(email: string, codes: string[]): void {
  facteur(email).codesDeSecours = [...codes];
}

function facteur(email: string): Facteur {
  const f = facteurs.get(email);
  if (f === undefined) throw new Error(`aucun facteur gardé pour « ${email} » : l'assistant ne l'a pas inscrit`);
  return f;
}

/** Le prochain code de secours NON employé de ce compte (il est retiré de la liste gardée) ; `undefined` s'il n'en reste aucun. */
export function takeBackupCode(email: string): string | undefined {
  return facteur(email).codesDeSecours.shift();
}

const dormir = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * Le prochain code TOTP de ce compte : le plus petit pas STRICTEMENT postérieur au dernier employé et non antérieur au pas courant, tant qu'il reste dans la fenêtre acceptée (pas courant + 1). Sinon, ATTEND le pas suivant.
 * Le pas est ENREGISTRÉ : un second appel rend un code d'un autre pas, jamais le même.
 */
export async function nextTotpCode(email: string): Promise<string> {
  const f = facteur(email);
  for (;;) {
    const courant = totpStep(Date.now());
    const candidat = Math.max(f.dernierPas + 1, courant);
    if (candidat <= courant + 1) {
      f.dernierPas = candidat;
      return totpAt(f.secret, candidat);
    }
    await dormir(500);
  }
}

/**
 * LE CHEMIN RÉEL dans le navigateur : l'étape du code, après le mot de passe. Les libellés viennent de `ADMIN_TEXTS` (l'autorité), jamais recopiés ; le code est celui de `nextTotpCode` (le pas SUIVANT : aucune attente).
 * À appeler juste après le clic de « Se connecter » d'un administrateur ; l'URL attendue ensuite (`/admin`) reste celle de la spec.
 */
export async function passerLEtapeDuCode(page: Page, email: string): Promise<void> {
  const T = ADMIN_TEXTS.mfa;
  await page.getByLabel(T.verify.codeLabel, { exact: true }).fill(await nextTotpCode(email));
  await page.getByRole("button", { name: T.verify.submit }).click();
}
