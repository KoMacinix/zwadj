import { z } from "zod";
import { deriveMfaKeys, parseMfaMasterKey, type MfaKeys } from "../mfa/mfa-vault";

/**
 * ⛔ Rang 74 (D372, MFA-1, LA-3) — l'IMPOSITION de la MFA ADMIN n'est PAS codée (MFA-2) : tant que cette constante vaut `false`, `ADMIN_MFA_ENFORCED=true` est REFUSÉ partout (le drapeau ne peut pas
 * dire « imposée » d'une MFA qui ne l'est pas), et la production — qui EXIGE `true` (S-418) — ne démarre pas : « la MFA BLOQUE tout déploiement » (D-7) devient MÉCANIQUE. Le lot qui codera
 * l'imposition passera cette constante à `true`, et rien d'autre ne l'allume.
 * ⛔ Rang 76 (D374, R-1, décision du relecteur déléguée par Ko) — MFA-2 code l'imposition côté serveur, mais la constante RESTE `false` jusqu'à MFA-4 (les écrans) : levé sans l'écran du code,
 * le drapeau fermerait `/admin` à tout administrateur (« la porte s'ouvre en dernier », S-424). Seuls les tests le lèvent, par l'option de `createTestApp`, jamais par l'environnement.
 * ⛔ Rang 78 (D376, MFA-4) — LEVÉE à `true` : les écrans du code et de l'inscription existent dans l'application Pro. Le drapeau `ADMIN_MFA_ENFORCED` se lève désormais par l'environnement (défaut : fermé) ;
 * la production, elle, reste fermée par `ADMIN_MFA_STEPUP_AVAILABLE` (ci-dessous). Les phrases ci-dessus disent ce qui était vrai AVANT ce lot.
 */
export const ADMIN_MFA_ENFORCEMENT_AVAILABLE = true;
/**
 * ⛔ Rang 78 (D376, MFA-4, R-1, décision du relecteur déléguée par Ko) — MFA-4 a levé la constante ci-dessus (les écrans du code et de l'inscription existent : « la porte s'ouvre en dernier », S-424), MAIS
 * la MFA comprend aussi MFA-5 (un code frais juste avant l'approbation irréversible d'une suppression de compte, Q2 (a)+(c)) : passer la première à `true` permettrait à la production de démarrer
 * (S-418 n'exige que `ADMIN_MFA_ENFORCED=true`). Cette SECONDE constante garde la production FERMÉE : tant qu'elle vaut `false`, `validateEnv` REFUSE de démarrer en production (le message nomme MFA-5
 * et D-7). MFA-5 la passera à `true`, et rien d'autre. Elle n'est exigée qu'en PRODUCTION : le développement et le test restent libres de lever le drapeau.
 * ⛔ Rang 79 (D377, MFA-5, R-5) — LEVÉE à `true` : `POST /admin/deletion-requests/:id/approve` exige `mfaCode` drapeau levé (vérifié par le MÊME vérificateur que la connexion) et l'écran d'approbation demande le code.
 * La production PEUT donc démarrer avec `ADMIN_MFA_ENFORCED=true`. ⚠ Cela ne lève PAS « la MFA bloque tout déploiement » (D-7) dans les fichiers : elle n'est levée qu'à la condition des gestes de Ko (cadrage § 6.3).
 * Les phrases ci-dessus disent ce qui était vrai AVANT ce lot.
 */
export const ADMIN_MFA_STEPUP_AVAILABLE = true;

// Schéma Zod des variables d'environnement — validées au démarrage :
// l'API refuse de booter avec une config invalide (invariant : entrées validées).
export const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(3001),
  DATABASE_URL: z
    .string()
    .min(1)
    .refine((v) => v.startsWith("postgresql://") || v.startsWith("postgres://"), {
      message: "DATABASE_URL doit être une URL PostgreSQL"
    }),
  CORS_ORIGINS: z
    .string()
    .default("http://localhost:3000,http://localhost:5173")
    .transform((v) => v.split(",").map((s) => s.trim()).filter(Boolean)),

  // ── Auth (Lot 0) ───────────────────────────────────────────────────────────
  /** Secret HS256 du JWT d'accès — ≥ 32 caractères. Générer : openssl rand -base64 48 */
  JWT_ACCESS_SECRET: z.string().min(32, "JWT_ACCESS_SECRET doit faire au moins 32 caractères"),
  /**
   * Rang 58 (D356, R-2, MP-12) — le secret du HMAC-SHA-256 qui STOCKE les PIN du personnel (« 10 000 valeurs se cassent hors ligne en une seconde sans secret », DR5) : ≥ 32 caractères, SANS valeur par défaut,
   * OBLIGATOIRE PARTOUT (le schéma refuse de booter sans lui) ET dans `PROD_REQUIRED_EXPLICIT`. Générer : `openssl rand -base64 48`, ou la commande PowerShell de `docs/preuves/D356/secret-pin-ko.md` — JAMAIS une valeur
   * écrite dans le dépôt, dans un fichier d'exemple ni dans un rapport. ⛔ FAIRE TOURNER ce secret (rang 59, D357, R-2) : les PIN stockés ne se vérifient plus (leur haché dépend du secret) et on ne peut pas les RÉÉMETTRE (un PIN n'est rendu qu'UNE fois) — la rotation se fait par EFFACEMENT : `pnpm --filter @zwadj/api run staff:rotate-pins` efface les cinq colonnes du PIN de TOUS les membres (`--dry-run` pour compter, `--confirmer <nom de la base>` pour écrire) ; chaque membre se reconnecte ensuite UNE fois par nom de compte et mot de passe et reçoit un PIN neuf (la connexion par mot de passe en émet un quand celui du membre est absent, expiré ou verrouillé). ⚠ Arrêter l'API AVANT de changer la variable, la relancer APRÈS le script. ⛔ Rang 71 (D369, L36-3c) : le script FERME AUSSI toutes les sessions ouvertes du personnel (raison `PIN_SECRET_ROTATED`) ; il ne révoque aucun appareil. Procédure pas à pas pour Ko : `docs/preuves/D369/rotation-secret-pin-ko.md` (celle de D357 est périmée sur les sessions).
   */
  STAFF_PIN_HMAC_SECRET: z.string().min(32, "STAFF_PIN_HMAC_SECRET doit faire au moins 32 caractères"),
  /**
   * Rang 74 (D372, MFA-1, R-1, S-419, LA-4) — la clé maîtresse de la MFA des comptes ADMIN : le base64 CANONIQUE de 32 octets exactement. Deux clés en sont dérivées (chiffrer le secret TOTP, hacher les codes).
   * OBLIGATOIRE PARTOUT (le schéma refuse de démarrer sans elle), SANS défaut, ET dans `PROD_REQUIRED_EXPLICIT`. Générer : la commande PowerShell de `docs/preuves/D372/cle-mfa-ko.md` — JAMAIS une valeur
   * écrite dans le dépôt, un fichier d'exemple ni un rapport. Le refus ne répète jamais la valeur reçue. ⚠ La CHANGER rend illisibles les secrets scellés (aucune rotation n'est codée en MFA-1).
   */
  MFA_ENCRYPTION_KEY: z.string().refine(
    (v) => {
      try {
        parseMfaMasterKey(v);
        return true;
      } catch {
        return false;
      }
    },
    { message: "MFA_ENCRYPTION_KEY doit être le base64 canonique de 32 octets exactement" }
  ),
  /** Rang 74 (D372, S-418, LA-3) — le drapeau qui IMPOSERA la MFA aux comptes ADMIN. Seule la chaîne exacte « true » l'ouvrirait ; aujourd'hui « true » est refusé (voir `ADMIN_MFA_ENFORCEMENT_AVAILABLE`). */
  ADMIN_MFA_ENFORCED: z
    .string()
    .optional()
    .transform((v) => v === "true"),
  /** Durée de vie du JWT d'accès (format @nestjs/jwt : 900s, 15m, 1h…) */
  JWT_ACCESS_TTL: z
    .string()
    .regex(/^\d+(s|m|h|d)$/, "JWT_ACCESS_TTL doit être de la forme 900s / 15m / 1h")
    .default("15m"),
  /** Durée de vie du refresh token opaque, en jours (persisté hashé en base). */
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().min(1).max(365).default(30),
  /** URLs publiques des fronts — utilisées pour les liens des emails (vérif/reset). */
  CLIENT_URL: z.string().url().default("http://localhost:3000"),
  PRO_URL: z.string().url().default("http://localhost:5173"),
  /** Secure sur le cookie refresh (true en prod derrière HTTPS). */
  AUTH_COOKIE_SECURE: z
    .string()
    .default("false")
    .transform((v) => v === "true" || v === "1"),
  /** Expéditeur affiché par la primitive email. */
  EMAIL_FROM: z.string().default("Zwadj <no-reply@zwadj.dz>"),

  // ── Paiement (Phase 7, lot E3a) ────────────────────────────────────────────
  /**
   * DRAPEAU MAÎTRE DU CHEMIN DE L'ARGENT. Éteint, aucune route de paiement n'est
   * exposée et aucun webhook n'est accepté.
   *
   * ⚠ POURQUOI IL EXISTE AVANT LA MOINDRE LIGNE DE PAIEMENT (D126). Les
   * sous-lots E3b→E3e se livrent l'un après l'autre, chacun derrière ses six
   * portes. Sans drapeau, chaque livraison intermédiaire exposerait une moitié
   * de chemin de règlement en production — une session de paiement sans webhook,
   * ou un webhook sans bascule de statut. Le drapeau permet de LIVRER sans
   * ACTIVER, ce qui est la seule façon de découper un chemin monétaire.
   *
   * ⚠ DÉFAUT `false`, ET C'EST LE POINT. Un drapeau de paiement dont l'absence
   * vaut « activé » s'allumerait tout seul le jour d'un déploiement où la
   * variable manque. Le sens du défaut est ici une décision de sécurité, pas une
   * commodité : le seul défaut acceptable sur le chemin de l'argent est celui
   * qui ne fait rien.
   *
   * ⚠ Même transformation que `AUTH_COOKIE_SECURE` — relevée sur ce fichier, pas
   * écrite de mémoire : les variables d'environnement sont des CHAÎNES, et
   * `Boolean("false")` vaut `true`.
   */
  PAYMENTS_ENABLED: z
    .string()
    .default("false")
    .transform((v) => v === "true" || v === "1"),
  /** OAuth Google (Lot 8) : audience de vérification des ID tokens GIS
   *  (client ID « Web » du projet Google Cloud). ABSENTE hors production :
   *  l'API boote, /auth/google répond 503 GOOGLE_AUTH_DISABLED — un poste de
   *  dev sans projet Google Cloud reste pleinement fonctionnel. Exigée
   *  EXPLICITEMENT en production (PROD_REQUIRED_EXPLICIT ci-dessous). */
  GOOGLE_CLIENT_ID: z.string().min(1).optional(),
  /** Flux A (Lot A0) — racine DISQUE des médias (adapter dev/local du port
   *  MEDIA_STORAGE), résolue relativement au cwd de l'API. L'adapter
   *  S3-compatible de prod est différé (cadrage Flux A : bloque le
   *  déploiement, pas le code) — quand il arrivera, son driver et ses
   *  identifiants rejoindront PROD_REQUIRED_EXPLICIT ; d'ici là, aucune
   *  variable média n'est exigée au boot. */
  MEDIA_DISK_ROOT: z.string().min(1).default("var/media"),

  // ── Chargily (Phase 7, lot E3b) ────────────────────────────────────────────
  /**
   * Base COMPLÈTE de l'API Chargily, jusqu'à la version incluse.
   *
   * ⚠ AUCUN DÉFAUT, ET C'EST LE POINT. Seule la base de TEST a été observée en
   * bac à sable ; celle de production n'a jamais été capturée. Un défaut pointant
   * le test ferait qu'une production mal configurée encaisserait dans le vide :
   * des sessions qui s'ouvrent, un parcours qui semble marcher, et aucun dinar.
   * C'est le symétrique de `PAYMENTS_ENABLED` — là un drapeau qui s'allume seul,
   * ici une cible qui se choisit seule. Les deux erreurs coûtent.
   * Elle se relève du tableau de bord, elle ne se déduit pas de l'URL de test.
   */
  CHARGILY_BASE_URL: z.string().url().optional(),
  /** Clé secrète du marchand. ⚠ Jamais journalisée, jamais renvoyée par une
   *  route de diagnostic — elle n'apparaît que dans l'en-tête `Authorization`
   *  construit par `chargily.gateway.ts`. */
  CHARGILY_SECRET_KEY: z.string().min(1).optional(),
  /**
   * Délai d'attente de l'appel sortant, en millisecondes.
   *
   * ⚠ C'est un CHOIX, pas une mesure — assumé comme tel et rendu réglable.
   * Trop court, on abandonne des sessions que Chargily a réellement créées
   * (mode de défaillance E3a-4, la pire des deux) ; trop long, un fournisseur
   * lent retient nos requêtes entrantes. La borne basse à 1 s interdit une
   * valeur qui échouerait à tous les coups.
   */
  CHARGILY_TIMEOUT_MS: z.coerce.number().int().min(1_000).max(60_000).default(10_000)
})
  /**
   * ⚠ ACTIVER LES PAIEMENTS SANS FOURNISSEUR EST UNE CONFIGURATION IMPOSSIBLE,
   * PAS UNE DÉGRADATION.
   *
   * `PAYMENTS_ENABLED=true` sans clé ni URL bootait jusqu'ici sur
   * `UnavailablePaymentGateway` : l'exploitant croyait les paiements ouverts,
   * l'application répondait 503 à chaque tentative, et rien dans les journaux de
   * démarrage ne disait pourquoi. Le boot échoue désormais, en nommant la
   * variable manquante.
   *
   * ⚠ Ce contrôle ne vit PAS dans `PROD_REQUIRED_EXPLICIT` : il ne dépend pas de
   * l'environnement mais du drapeau. Un bac de recette avec les paiements
   * allumés et sans clé est exactement aussi cassé qu'une production.
   */
  .superRefine((env, ctx) => {
    if (!env.PAYMENTS_ENABLED) return;
    for (const key of ["CHARGILY_BASE_URL", "CHARGILY_SECRET_KEY"] as const) {
      if (env[key] === undefined || env[key] === "") {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [key],
          message: `${key} est obligatoire quand PAYMENTS_ENABLED vaut true`
        });
      }
    }
  });

export type Env = z.infer<typeof envSchema>;

/**
 * Variables SANS filet en production (finding Lot 0) : leurs défauts sont des
 * valeurs de dev (localhost, cookie non Secure) — les laisser s'appliquer
 * silencieusement en prod serait un incident (liens d'emails cassés, refresh
 * token sur HTTP). Le contrôle porte sur les valeurs BRUTES : une fois le
 * `.default()` Zod appliqué, l'absence n'est plus détectable.
 * `JWT_ACCESS_SECRET` n'est pas listé : il n'a jamais eu de défaut, le schéma
 * l'exige déjà partout.
 * `GOOGLE_CLIENT_ID` (Lot 8) est un cas voisin : pas de défaut, mais son
 * ABSENCE est tolérée hors prod (503 sur /auth/google). En prod, le bouton
 * Google est visible côté Client — une absence silencieuse serait un incident
 * visible, donc même traitement fail-fast au boot.
 */
const PROD_REQUIRED_EXPLICIT = [
  "CLIENT_URL",
  "PRO_URL",
  "AUTH_COOKIE_SECURE",
  "GOOGLE_CLIENT_ID",
  // ⚠ EXPLICITE EN PRODUCTION, alors qu'il a déjà un défaut sûr. Le défaut
  // protège contre l'allumage accidentel ; cette liste-ci protège contre
  // l'inverse — croire les paiements actifs alors que la variable a été oubliée
  // au déploiement. Sur le chemin de l'argent, les deux erreurs coûtent, et
  // aucune ne doit pouvoir se produire en silence.
  "PAYMENTS_ENABLED",
  // Rang 58 (D356, R-2, MP-12) — le secret du HMAC du PIN : le schéma l'exige déjà partout (`min(32)`, sans défaut) ; cette liste fait NOMMER la variable par le refus de démarrage de la PRODUCTION comme les
  // autres variables explicites, avec toutes les manquantes d'un coup.
  "STAFF_PIN_HMAC_SECRET",
  // Rang 74 (D372, R-1, S-418) — la clé de la MFA ADMIN (déjà exigée partout par le schéma) et le drapeau qui l'impose : la production les NOMME au refus avec les autres.
  "MFA_ENCRYPTION_KEY",
  "ADMIN_MFA_ENFORCED"
] as const;

/**
 * Rang 76 (D374, LA-11) — les deux clés DÉRIVÉES de la MFA ADMIN, depuis la configuration VALIDÉE. Le NOM de la variable n'est lu qu'ICI dans `src` (garde de source de D372) :
 * le module d'authentification appelle cette fonction, il ne nomme pas la variable.
 */
export function readMfaKeys(config: { getOrThrow<T>(name: string): T }): MfaKeys {
  return deriveMfaKeys(parseMfaMasterKey(config.getOrThrow<string>("MFA_ENCRYPTION_KEY")));
}

export function validateEnv(
  config: Record<string, unknown>,
  options: { mfaEnforcementAvailable: boolean; mfaStepupAvailable?: boolean } = { mfaEnforcementAvailable: ADMIN_MFA_ENFORCEMENT_AVAILABLE, mfaStepupAvailable: ADMIN_MFA_STEPUP_AVAILABLE }
): Env {
  if (config.NODE_ENV === "production") {
    const missing = PROD_REQUIRED_EXPLICIT.filter((key) => {
      const value = config[key];
      return value === undefined || value === null || value === "";
    });
    if (missing.length > 0) {
      throw new Error(
        `Variables d'environnement à définir EXPLICITEMENT en production (aucun défaut appliqué) :\n` +
          missing.map((k) => `  - ${k}`).join("\n")
      );
    }
  }

  const parsed = envSchema.safeParse(config);
  if (!parsed.success) {
    const details = parsed.error.issues.map((i) => `  - ${i.path.join(".")}: ${i.message}`).join("\n");
    throw new Error(`Variables d'environnement invalides :\n${details}`);
  }
  // Rang 74 (D372, LA-3) — un drapeau qui dirait « imposée » d'une MFA qui ne l'est pas est refusé, partout.
  if (parsed.data.ADMIN_MFA_ENFORCED && !options.mfaEnforcementAvailable) {
    throw new Error("ADMIN_MFA_ENFORCED vaut true, mais la MFA ADMIN n'est pas utilisable (ADMIN_MFA_ENFORCEMENT_AVAILABLE vaut false : aucun écran du code, R-1 de D374) : la MFA bloque tout déploiement (D-7).");
  }
  // Rang 74 (D372, S-418) — la production EXIGE la MFA ADMIN imposée.
  if (parsed.data.NODE_ENV === "production" && !parsed.data.ADMIN_MFA_ENFORCED) {
    throw new Error("ADMIN_MFA_ENFORCED doit valoir true en production (S-418) : la MFA des comptes ADMIN est exigée.");
  }
  // Rang 78 (D376, R-1) — la production reste FERMÉE tant que MFA-5 (le code avant l'approbation irréversible) n'existe pas : la seconde constante, `false`, la refuse, même drapeau levé et tout fourni.
  // L'option absente retombe sur la CONSTANTE (jamais sur « admis ») : un appelant qui ne la passe pas ne rouvre rien.
  if (parsed.data.NODE_ENV === "production" && !(options.mfaStepupAvailable ?? ADMIN_MFA_STEPUP_AVAILABLE)) {
    throw new Error("La production ne démarre pas : MFA-5 (le code de la MFA demandé juste avant l'approbation d'une suppression de compte) n'existe pas encore — ADMIN_MFA_STEPUP_AVAILABLE vaut false. La MFA bloque tout déploiement (D-7).");
  }
  return parsed.data;
}
