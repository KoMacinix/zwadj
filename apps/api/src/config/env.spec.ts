import { ADMIN_MFA_ENFORCEMENT_AVAILABLE, ADMIN_MFA_STEPUP_AVAILABLE, validateEnv } from "./env";

const baseEnv = {
  DATABASE_URL: "postgresql://u:p@localhost:5432/db",
  JWT_ACCESS_SECRET: "s".repeat(40),
  // Rang 58 (D356, R-2, MP-12) : le secret du HMAC du PIN suit le précédent du secret JWT — OBLIGATOIRE partout, ≥ 32 caractères, SANS défaut. Une valeur JETABLE de test : jamais une valeur réelle.
  STAFF_PIN_HMAC_SECRET: "p".repeat(40),
  // Rang 74 (D372, R-1) : la clé maîtresse de la MFA des administrateurs — OBLIGATOIRE partout, 32 octets en base64 canonique, SANS défaut. Valeur JETABLE de test (32 octets identiques) : jamais une valeur réelle.
  MFA_ENCRYPTION_KEY: Buffer.alloc(32, 0x6b).toString("base64")
};

// ⚠ E3b : allumer les paiements EXIGE désormais une configuration Chargily.
// Ces deux valeurs ne sont pas un décor : les fixtures qui allument le drapeau
// sans elles ont ROUGI à l'ajout de la règle, et c'est ce qu'on attend d'elle.
const chargilyEnv = {
  CHARGILY_BASE_URL: "https://pay.chargily.net/test/api/v2",
  CHARGILY_SECRET_KEY: "test_sk_JETON_DE_TEST_SANS_VALEUR"
};

describe("validateEnv (schéma Zod des variables d'environnement)", () => {
  it("accepte une config minimale et applique les défauts auth", () => {
    const env = validateEnv(baseEnv);
    expect(env.PORT).toBe(3001);
    expect(env.JWT_ACCESS_TTL).toBe("15m");
    expect(env.REFRESH_TOKEN_TTL_DAYS).toBe(30);
    expect(env.CLIENT_URL).toBe("http://localhost:3000");
    expect(env.AUTH_COOKIE_SECURE).toBe(false);
  });

  it("refuse un JWT_ACCESS_SECRET trop court (< 32) en nommant la variable", () => {
    expect(() => validateEnv({ ...baseEnv, JWT_ACCESS_SECRET: "court" })).toThrow(/JWT_ACCESS_SECRET/);
  });

  it("refuse un JWT_ACCESS_TTL mal formé", () => {
    expect(() => validateEnv({ ...baseEnv, JWT_ACCESS_TTL: "15x" })).toThrow(/JWT_ACCESS_TTL/);
  });

  it("refuse l'absence totale de JWT_ACCESS_SECRET (l'API ne boote pas sans)", () => {
    expect(() => validateEnv({ DATABASE_URL: baseEnv.DATABASE_URL })).toThrow(/JWT_ACCESS_SECRET/);
  });

  // ── Rang 58 (D356, R-2, MP-12) — le secret du HMAC du PIN : obligatoire PARTOUT, ≥ 32 caractères, sans défaut, nommé au refus ──
  describe("STAFF_PIN_HMAC_SECRET (L36-3b : le secret HORS base du HMAC du PIN)", () => {
    it("⛔ MP-12 — ABSENT, même hors production : le boot est REFUSÉ en nommant la variable (aucun défaut : un secret par défaut serait le même chez tous)", () => {
      const { STAFF_PIN_HMAC_SECRET: _retiree, ...sansSecret } = baseEnv;
      void _retiree;
      expect(() => validateEnv(sansSecret)).toThrow(/STAFF_PIN_HMAC_SECRET/);
    });

    it("⛔ trop COURT (31 caractères) : refusé en nommant la variable ; la borne réelle — 32 caractères — est ACCEPTÉE (D55 : la borne se dérive du cas réel)", () => {
      expect(() => validateEnv({ ...baseEnv, STAFF_PIN_HMAC_SECRET: "p".repeat(31) })).toThrow(/STAFF_PIN_HMAC_SECRET/);
      expect(validateEnv({ ...baseEnv, STAFF_PIN_HMAC_SECRET: "p".repeat(32) }).STAFF_PIN_HMAC_SECRET).toBe("p".repeat(32));
    });

    it("la valeur fournie est celle que la config rend (rien ne la transforme, rien ne la remplace par un défaut)", () => {
      expect(validateEnv(baseEnv).STAFF_PIN_HMAC_SECRET).toBe("p".repeat(40));
    });

    it("le message du refus ne recopie PAS la valeur fournie (un secret trop court qu'on a tapé ne se retrouve pas dans un journal de démarrage)", () => {
      let message = "";
      try {
        validateEnv({ ...baseEnv, STAFF_PIN_HMAC_SECRET: "valeur-secrete-trop-courte" });
      } catch (e) {
        message = (e as Error).message;
      }
      expect(message).toMatch(/STAFF_PIN_HMAC_SECRET/);
      expect(message.includes("valeur-secrete-trop-courte")).toBe(false);
    });
  });

  // ── Rang 74 (D372, R-1, LA-3, LA-4) — la clé de la MFA et le drapeau qui l'imposera ──
  describe("MFA_ENCRYPTION_KEY (MFA-1 : la clé maîtresse HORS base du coffre et des hachés de la MFA)", () => {
    it("⛔ ABSENTE, même hors production : le boot est REFUSÉ en nommant la variable", () => {
      const { MFA_ENCRYPTION_KEY: _retiree, ...sansCle } = baseEnv;
      void _retiree;
      expect(() => validateEnv(sansCle)).toThrow(/MFA_ENCRYPTION_KEY/);
    });

    it("⛔ LA-4 — 31 et 33 octets, une chaîne qui n'est pas du base64 canonique : refusés ; 32 octets : acceptés, et la config rend la valeur telle quelle", () => {
      for (const mauvaise of [Buffer.alloc(31, 1).toString("base64"), Buffer.alloc(33, 1).toString("base64"), "pas-du-base64!", Buffer.alloc(32, 1).toString("base64").replace(/=+$/, "")]) {
        expect(() => validateEnv({ ...baseEnv, MFA_ENCRYPTION_KEY: mauvaise }), mauvaise.length.toString()).toThrow(/MFA_ENCRYPTION_KEY/);
      }
      expect(validateEnv(baseEnv).MFA_ENCRYPTION_KEY).toBe(baseEnv.MFA_ENCRYPTION_KEY);
    });

    it("⛔ LA-4 — le message du refus ne recopie PAS la valeur fournie", () => {
      const fournie = Buffer.alloc(31, 0x33).toString("base64");
      let message = "";
      try {
        validateEnv({ ...baseEnv, MFA_ENCRYPTION_KEY: fournie });
      } catch (e) {
        message = (e as Error).message;
      }
      expect(message).toMatch(/MFA_ENCRYPTION_KEY/);
      expect(message.includes(fournie)).toBe(false);
    });
  });

  describe("ADMIN_MFA_ENFORCED (le drapeau qui imposera la MFA ADMIN — FERMÉ en MFA-1)", () => {
    it("ABSENT ⇒ fermé ; seule la chaîne exacte « true » l'ouvrirait", () => {
      expect(validateEnv(baseEnv).ADMIN_MFA_ENFORCED).toBe(false);
      expect(validateEnv({ ...baseEnv, ADMIN_MFA_ENFORCED: "false" }).ADMIN_MFA_ENFORCED).toBe(false);
      for (const valeur of ["TRUE", "1", "oui", " true "]) {
        // Même quand l'imposition EXISTERA : la lecture du drapeau ne s'ouvre que sur « true » (ajouté APRÈS les rouges, déclaré — EN PREMIER : sans ce bras, une lecture lâche se lisait en exception, pas en assertion).
        expect(validateEnv({ ...baseEnv, ADMIN_MFA_ENFORCED: valeur }, { mfaEnforcementAvailable: true }).ADMIN_MFA_ENFORCED, valeur).toBe(false);
        expect(validateEnv({ ...baseEnv, ADMIN_MFA_ENFORCED: valeur }).ADMIN_MFA_ENFORCED, valeur).toBe(false);
      }
    });

    it("⛔ LA-3 — « true » est REFUSÉ partout tant que l'imposition n'est pas utilisable : le drapeau ne peut pas mentir (le bras FERMÉ de la constante, passé en paramètre)", () => {
      expect(() => validateEnv({ ...baseEnv, ADMIN_MFA_ENFORCED: "true" }, { mfaEnforcementAvailable: false })).toThrow(/ADMIN_MFA_ENFORCED/);
      expect(() => validateEnv({ ...baseEnv, NODE_ENV: "development", ADMIN_MFA_ENFORCED: "true" }, { mfaEnforcementAvailable: false })).toThrow(/ADMIN_MFA_ENFORCED/);
    });

    // Le verdict s'écrit en ASSERTION (jamais « la fonction a levé » : un refus qui lève est une exception, pas une morsure lisible — D304, R1) : on lit la valeur, ou « refusé : <message> ».
    const drapeau = (config: Record<string, unknown>, options?: Parameters<typeof validateEnv>[1]): boolean | string => {
      try {
        return validateEnv(config, options).ADMIN_MFA_ENFORCED;
      } catch (e) {
        return `refusé : ${(e as Error).message}`;
      }
    };

    it("⛔ Rang 78 (D376, MF-20) — MFA-4 a rendu l'imposition utilisable : SANS paramètre (les constantes réelles), « true » est ADMIS en développement et en test, et rendu vrai ; absent ou « false », fermé", () => {
      expect(drapeau({ ...baseEnv, NODE_ENV: "development", ADMIN_MFA_ENFORCED: "true" })).toBe(true);
      expect(drapeau({ ...baseEnv, NODE_ENV: "test", ADMIN_MFA_ENFORCED: "true" })).toBe(true);
      expect(drapeau({ ...baseEnv, NODE_ENV: "development" })).toBe(false);
      expect(drapeau({ ...baseEnv, NODE_ENV: "development", ADMIN_MFA_ENFORCED: "false" })).toBe(false);
    });

    it("quand l'imposition EXISTERA (paramètre de test), « true » est accepté et rendu vrai", () => {
      expect(validateEnv({ ...baseEnv, ADMIN_MFA_ENFORCED: "true" }, { mfaEnforcementAvailable: true }).ADMIN_MFA_ENFORCED).toBe(true);
    });
  });

  it("parse CORS_ORIGINS en liste et AUTH_COOKIE_SECURE en booléen", () => {
    const env = validateEnv({ ...baseEnv, CORS_ORIGINS: "https://a.dz, https://b.dz", AUTH_COOKIE_SECURE: "true" });
    expect(env.CORS_ORIGINS).toEqual(["https://a.dz", "https://b.dz"]);
    expect(env.AUTH_COOKIE_SECURE).toBe(true);
  });

  // ── Garde production (finding Lot 0) : plus de défaut silencieux en prod ──
  describe("NODE_ENV=production : CINQ variables exigées explicitement (E3a en ajoute une)", () => {
    const prodEnv = {
      ...baseEnv,
      NODE_ENV: "production",
      CLIENT_URL: "https://zwadj.dz",
      PRO_URL: "https://pro.zwadj.dz",
      AUTH_COOKIE_SECURE: "true",
      GOOGLE_CLIENT_ID: "1234567890-abc.apps.googleusercontent.com", // Lot 8
      // ⚠ AJOUTÉE PAR E3a, et son ajout a fait ROUGIR deux tests existants —
      // « boote quand les quatre sont fournies » et celui de JWT_ACCESS_SECRET,
      // qui attendait une erreur nommant une AUTRE variable. C'est exactement ce
      // qu'on veut d'une liste d'exigences de production : l'étendre doit se
      // voir. Une fixture qu'on aurait complétée sans lire l'échec aurait masqué
      // le changement.
      // ⚠ ELLE A ROUGI À NOUVEAU À L'ARRIVÉE D'E3b : allumer le drapeau sans
      // clé Chargily ne boote plus. Fixture complétée APRÈS lecture de l'échec,
      // jamais avant — une fixture rafistolée sans lire ce qu'elle dit masque
      // précisément le changement qu'elle aurait dû signaler.
      PAYMENTS_ENABLED: "true",
      ...chargilyEnv,
      // Rang 74 (D372, S-418) — la production EXIGE la MFA ADMIN imposée.
      ADMIN_MFA_ENFORCED: "true"
    };
    // ⛔ Rang 74 (D372, LA-3) : AUJOURD'HUI aucune production ne démarre (l'imposition n'est pas codée — D-7 BLOQUE tout déploiement, mécaniquement). Les tests
    // qui exigent un démarrage RÉUSSI en production passent donc le paramètre du monde d'après ; ceux qui exigent un REFUS restent sur le défaut.
    // ⛔ Rang 78 (D376, R-1) : MFA-4 a levé la première constante, MAIS la production reste fermée par la SECONDE (`ADMIN_MFA_STEPUP_AVAILABLE`, MFA-5) : « le monde d'après » est celui où les DEUX sont levées.
    const plusTard = { mfaEnforcementAvailable: true, mfaStepupAvailable: true } as const;
    const omit = (obj: Record<string, unknown>, key: string): Record<string, unknown> => {
      const copy = { ...obj };
      delete copy[key];
      return copy;
    };

    it("boote quand les quatre sont fournies (et l'imposition de la MFA existe)", () => {
      expect(validateEnv(prodEnv, plusTard).AUTH_COOKIE_SECURE).toBe(true);
    });

    it("⛔ Rang 79 (D377, R-5, U5-6) — MFA-5 existe : les DEUX constantes valent `true`, et la production démarre avec les valeurs par DÉFAUT du module (le monde d'après est arrivé)", () => {
      expect(ADMIN_MFA_ENFORCEMENT_AVAILABLE).toBe(true);
      expect(ADMIN_MFA_STEPUP_AVAILABLE).toBe(true);
      expect(validateEnv(prodEnv).NODE_ENV).toBe("production");
    });

    it("⛔ Rang 78 (D376, R-1, MF-19) — LES DEUX BRAS : la production refuse tant que la seconde constante est fermée (même la première levée) ; elle démarre quand les deux sont levées ; le DÉVELOPPEMENT et le TEST ne l'exigent pas", () => {
      const verdict = (config: Record<string, unknown>, options: Parameters<typeof validateEnv>[1]): string => {
        try {
          return `démarre : ${validateEnv(config, options).NODE_ENV}`;
        } catch (e) {
          return `refusé : ${(e as Error).message}`;
        }
      };
      const refusDeLaSeconde = verdict(prodEnv, { mfaEnforcementAvailable: true, mfaStepupAvailable: false });
      expect(refusDeLaSeconde).toMatch(/^refusé : /);
      expect(refusDeLaSeconde).toMatch(/MFA-5/);
      expect(refusDeLaSeconde).toMatch(/D-7/);
      expect(refusDeLaSeconde).toMatch(/ADMIN_MFA_STEPUP_AVAILABLE/);
      expect(verdict(prodEnv, { mfaEnforcementAvailable: false, mfaStepupAvailable: true })).toMatch(/^refusé : .*ADMIN_MFA_ENFORCED/s);
      // Rang 79 (D377) : l'option OMISE se lit sur la constante du module, désormais levée.
      expect(verdict(prodEnv, { mfaEnforcementAvailable: true })).toBe("démarre : production");
      expect(verdict(prodEnv, { mfaEnforcementAvailable: true, mfaStepupAvailable: true })).toBe("démarre : production");
      for (const env of ["development", "test"]) {
        expect(verdict({ ...baseEnv, NODE_ENV: env, ADMIN_MFA_ENFORCED: "true" }, { mfaEnforcementAvailable: true, mfaStepupAvailable: false }), env).toBe(`démarre : ${env}`);
      }
    });

    it("⛔ Rang 74 (D372, S-418) — en production, ADMIN_MFA_ENFORCED est EXPLICITE et doit valoir « true » : absent ou « false », le boot est refusé", () => {
      expect(() => validateEnv(omit(prodEnv, "ADMIN_MFA_ENFORCED"), plusTard)).toThrow(/EXPLICITEMENT[\s\S]*ADMIN_MFA_ENFORCED/);
      expect(() => validateEnv({ ...prodEnv, ADMIN_MFA_ENFORCED: "false" }, plusTard)).toThrow(/ADMIN_MFA_ENFORCED/);
    });

    it("⛔ Rang 74 (D372, R-1) — MFA_ENCRYPTION_KEY est EXPLICITE en production, nommée par la LISTE des variables explicites", () => {
      expect(() => validateEnv(omit(prodEnv, "MFA_ENCRYPTION_KEY"), plusTard)).toThrow(/EXPLICITEMENT[\s\S]*MFA_ENCRYPTION_KEY/);
    });

    it.each(["CLIENT_URL", "PRO_URL", "AUTH_COOKIE_SECURE", "GOOGLE_CLIENT_ID"] as const)(
      "refuse de booter sans %s en nommant la variable",
      (key) => {
        expect(() => validateEnv(omit(prodEnv, key))).toThrow(new RegExp(key));
      }
    );

    it("refuse une valeur vide (une chaîne vide n'est pas « définie »)", () => {
      expect(() => validateEnv({ ...prodEnv, AUTH_COOKIE_SECURE: "" })).toThrow(/AUTH_COOKIE_SECURE/);
    });

    it("liste TOUTES les manquantes d'un coup (pas une découverte au compte-gouttes)", () => {
      expect(() => validateEnv({ ...baseEnv, NODE_ENV: "production" })).toThrow(
        /CLIENT_URL[\s\S]*PRO_URL[\s\S]*AUTH_COOKIE_SECURE[\s\S]*GOOGLE_CLIENT_ID/
      );
    });

    it("hors prod, les défauts dev restent intacts (aucune friction ajoutée)", () => {
      const env = validateEnv({ ...baseEnv, NODE_ENV: "development" });
      expect(env.CLIENT_URL).toBe("http://localhost:3000");
      expect(env.AUTH_COOKIE_SECURE).toBe(false);
    });

    it("GOOGLE_CLIENT_ID hors prod : ABSENTE = toléré (undefined), l'API boote — /auth/google répondra 503 (Lot 8)", () => {
      const env = validateEnv({ ...baseEnv, NODE_ENV: "development" });
      expect(env.GOOGLE_CLIENT_ID).toBeUndefined();
    });

    it("⛔ MP-12 — STAFF_PIN_HMAC_SECRET est EXPLICITE en production : l'oublier fait REFUSER le boot par la LISTE des variables explicites (pas seulement par le schéma), en nommant la variable", () => {
      expect(() => validateEnv(omit(prodEnv, "STAFF_PIN_HMAC_SECRET"))).toThrow(/EXPLICITEMENT[\s\S]*STAFF_PIN_HMAC_SECRET/);
    });

    it("JWT_ACCESS_SECRET : comportement inchangé (déjà requis partout, jamais de défaut)", () => {
      expect(() => validateEnv(omit(prodEnv, "JWT_ACCESS_SECRET"))).toThrow(/JWT_ACCESS_SECRET/);
    });

    it("⚠ PAYMENTS_ENABLED est EXPLICITE en production : l'oublier fait REFUSER le boot", () => {
      // Le défaut `false` protège de l'allumage accidentel ; cette exigence-ci
      // protège de l'INVERSE — croire les paiements actifs alors que la variable
      // a été oubliée au déploiement. Sur le chemin de l'argent, les deux
      // erreurs coûtent, et aucune ne doit pouvoir se produire en silence.
      expect(() => validateEnv(omit(prodEnv, "PAYMENTS_ENABLED"))).toThrow(/PAYMENTS_ENABLED/);
    });
  });

  // ── E3a — le drapeau maître du chemin de l'argent ─────────────────────────
  describe("PAYMENTS_ENABLED (E3a)", () => {
    it("⚠ ABSENT ⇒ ÉTEINT. Le seul défaut acceptable sur le chemin de l'argent", () => {
      // Un drapeau de paiement dont l'absence vaudrait « activé » s'allumerait
      // tout seul le jour d'un déploiement où la variable manque. Le sens du
      // défaut est une décision de sécurité, pas une commodité.
      expect(validateEnv({ ...baseEnv, NODE_ENV: "development" }).PAYMENTS_ENABLED).toBe(false);
    });

    it('⚠ la chaîne "false" vaut FAUX — `Boolean("false")` vaut vrai', () => {
      // Le piège des variables d'environnement : ce sont des CHAÎNES. Une
      // conversion naïve allumerait les paiements sur la valeur qui dit de ne
      // pas les allumer.
      expect(validateEnv({ ...baseEnv, PAYMENTS_ENABLED: "false" }).PAYMENTS_ENABLED).toBe(false);
      expect(validateEnv({ ...baseEnv, PAYMENTS_ENABLED: "0" }).PAYMENTS_ENABLED).toBe(false);
      // Et l'ÉCART : les deux seules valeurs qui allument. ⚠ Elles exigent
      // maintenant la config Chargily — sans quoi le boot échoue (E3b).
      expect(validateEnv({ ...baseEnv, ...chargilyEnv, PAYMENTS_ENABLED: "true" }).PAYMENTS_ENABLED).toBe(true);
      expect(validateEnv({ ...baseEnv, ...chargilyEnv, PAYMENTS_ENABLED: "1" }).PAYMENTS_ENABLED).toBe(true);
    });

    it("⚠ une valeur INATTENDUE n'allume pas — « oui », « yes », « on » restent éteints", () => {
      // Le cas qui distingue « la variable est renseignée » de « elle dit oui ».
      for (const valeur of ["oui", "yes", "on", "TRUE", "enabled", " true "]) {
        expect(
          validateEnv({ ...baseEnv, PAYMENTS_ENABLED: valeur }).PAYMENTS_ENABLED,
          `« ${valeur} » ne doit pas allumer les paiements`
        ).toBe(false);
      }
    });

  });

  // ── Configuration Chargily (E3b) ─────────────────────────────────────────
  describe("Chargily : la clé et l'URL sont exigées DÈS QUE le drapeau est allumé", () => {
    it("⚠ drapeau ALLUMÉ sans clé ⇒ le boot ÉCHOUE, en nommant la variable", () => {
      // Avant cette règle, cette configuration bootait : l'exploitant croyait
      // les paiements ouverts, chaque tentative rendait 503, et rien au
      // démarrage ne disait pourquoi. Une panne muette coûte plus qu'un refus
      // de démarrer.
      expect(() =>
        validateEnv({ ...baseEnv, PAYMENTS_ENABLED: "true", CHARGILY_BASE_URL: chargilyEnv.CHARGILY_BASE_URL })
      ).toThrow(/CHARGILY_SECRET_KEY/);
    });

    it("⚠ drapeau ALLUMÉ sans URL ⇒ le boot ÉCHOUE aussi", () => {
      // Et il n'y a AUCUN défaut sur l'URL : seule celle du bac à sable a été
      // observée. Un défaut pointant le test ferait qu'une production mal
      // configurée encaisserait dans le vide, sans erreur nulle part.
      expect(() =>
        validateEnv({ ...baseEnv, PAYMENTS_ENABLED: "true", CHARGILY_SECRET_KEY: chargilyEnv.CHARGILY_SECRET_KEY })
      ).toThrow(/CHARGILY_BASE_URL/);
    });

    it("drapeau ÉTEINT ⇒ ni l'une ni l'autre n'est exigée (poste de dev inchangé)", () => {
      const env = validateEnv({ ...baseEnv, NODE_ENV: "development" });
      expect(env.PAYMENTS_ENABLED).toBe(false);
      expect(env.CHARGILY_SECRET_KEY).toBeUndefined();
    });

    it("⚠ le contrôle NE DÉPEND PAS de NODE_ENV : une recette allumée sans clé est aussi cassée", () => {
      // Il ne vit donc pas dans PROD_REQUIRED_EXPLICIT, qui ne regarde que la
      // production. Le drapeau, lui, s'allume partout.
      expect(() => validateEnv({ ...baseEnv, NODE_ENV: "development", PAYMENTS_ENABLED: "true" })).toThrow(
        /CHARGILY/
      );
    });

    it("refuse une URL Chargily qui n'en est pas une", () => {
      expect(() =>
        validateEnv({ ...baseEnv, ...chargilyEnv, PAYMENTS_ENABLED: "true", CHARGILY_BASE_URL: "pas-une-url" })
      ).toThrow(/CHARGILY_BASE_URL/);
    });

    it("délai d'attente : défaut appliqué, bornes tenues", () => {
      expect(validateEnv({ ...baseEnv, ...chargilyEnv, PAYMENTS_ENABLED: "true" }).CHARGILY_TIMEOUT_MS).toBe(10_000);
      expect(() =>
        validateEnv({ ...baseEnv, ...chargilyEnv, PAYMENTS_ENABLED: "true", CHARGILY_TIMEOUT_MS: "10" })
      ).toThrow(/CHARGILY_TIMEOUT_MS/);
    });
  });
});
