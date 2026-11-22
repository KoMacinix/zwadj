// Intégration — rang 59 (D357, R-2) : LA ROTATION DU SECRET DU PIN PAR EFFACEMENT, sur PostgreSQL réel. CHEMIN D'IDENTITÉ : méthode RENFORCÉE.
//
// ⛔ CE QUE CE FICHIER MESURE (consigne, R-2 ; lecture adverse, C-1 à C-3) :
//   · le script efface les CINQ colonnes du PIN de TOUS les membres qui en ont un état, dans toutes les salles ; il écrit UNE ligne `audit_logs` d'acteur `SCRIPT`, sans nom, numéro, haché ni PIN ;
//   · `--dry-run` n'écrit RIEN (ni colonne, ni `updated_at`, ni ligne) ;
//   · il ne touche NI une session NI un appareil (aucune notion de « session ouverte par PIN » n'existe : C-3) — une session déjà ouverte continue de servir ;
//   · l'action et sa trace sont UNE transaction : un journal qui refuse, ou un commit qui échoue, ne laisse NI effacement NI ligne (échec FORCÉ par un déclencheur, patron de D349 : une ligne écrite hors transaction y survivrait) ;
//   · C-1 : un PIN de l'ANCIEN format (le HMAC du PIN seul), non expiré, reste VALIDE pour la règle d'émission — la connexion par mot de passe n'en émet pas, la connexion par PIN le refuse ; APRÈS la rotation, le même membre se
//     reconnecte par mot de passe et reçoit un PIN neuf, qui fonctionne ; un PIN verrouillé et un PIN expiré aussi sont remis à zéro ;
//   · l'ENVELOPPE du script (arguments, nom de la base, codes de sortie) : jouée pour de vrai, en sous-processus, contre la base de TEST seulement (le nom de la base est vérifié AVANT le lancement).
// ⚠ Le script n'est JAMAIS joué sur la base de développement de Ko : ce fichier ne peut viser que `zwadj_test` (garde au lancement du sous-processus).
// ⚠ Les verdicts passent par `expect` de vitest (assertions natives), jamais par `.expect(<statut>)` de supertest (D305, D352).
import { spawnSync } from "node:child_process";
import { createHmac } from "node:crypto";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { databaseNameOf, rotateStaffPins, type RotationDb } from "../../src/staff/staff-pin-rotation";
import { TEST_DB } from "./db-url";
import { createTestApp, truncateAll, type TestContext } from "./helpers";
import {
  AUTRE_PIN_DE_TEST,
  PIN_DE_TEST,
  Jar,
  appeler,
  connecter,
  connecterParPin,
  effacerPin,
  lignesAudit,
  membreActif,
  pinRendu,
  poserPin,
  posteDe,
  proActive,
  texteDeTousLesAudits
} from "./staff-helpers";

let ctx: TestContext;
beforeAll(async () => {
  ctx = await createTestApp();
});
afterAll(async () => {
  await retirerLesDeclencheurs();
  await ctx.app.close();
});
afterEach(async () => {
  await retirerLesDeclencheurs();
});

const db = () => ctx.prisma as unknown as RotationDb;

async function retirerLesDeclencheurs(): Promise<void> {
  await ctx.prisma.$executeRawUnsafe("DROP TRIGGER IF EXISTS pin_rotate_fail_audit ON audit_logs");
  await ctx.prisma.$executeRawUnsafe("DROP FUNCTION IF EXISTS pin_rotate_fail_audit()");
  await ctx.prisma.$executeRawUnsafe("DROP TRIGGER IF EXISTS pin_rotate_fail_commit ON pro_staff_members");
  await ctx.prisma.$executeRawUnsafe("DROP FUNCTION IF EXISTS pin_rotate_fail_commit()");
}

/** Le HMAC du PIN SEUL — le format d'AVANT le rang 59, écrit ici à la main (l'oracle de l'ancien format). */
const hacheAncienFormat = (pin: string): string => createHmac("sha256", process.env.STAFF_PIN_HMAC_SECRET ?? "").update(pin).digest("hex");

interface Membre {
  id: string;
  jar: Jar;
  password: string;
}

/** Deux salles, sept membres, chacun dans un état de PIN différent — chaque état est celui qu'un lot réel peut laisser derrière lui. */
async function monde() {
  await truncateAll(ctx.prisma);
  const a = await proActive(ctx, "Amine"); // Manager de A : PIN rendu par K-14
  const b = await proActive(ctx, "Bilal"); // Manager de B : PIN rendu par K-14
  const karim: Membre = await membreActif(ctx, a.pro, a.jar, "Karim"); // PIN connu
  await poserPin(ctx, karim.id);
  const lina: Membre = await membreActif(ctx, a.pro, a.jar, "Lina"); // PIN VERROUILLÉ (trois échecs)
  await poserPin(ctx, lina.id, AUTRE_PIN_DE_TEST, { verrouille: true });
  const sami: Membre = await membreActif(ctx, b.pro, b.jar, "Sami"); // PIN EXPIRÉ, deux échecs
  await poserPin(ctx, sami.id, PIN_DE_TEST, { valideSecondes: -10, echecs: 2 });
  const nora: Membre = await membreActif(ctx, a.pro, a.jar, "Nora"); // AUCUN PIN
  await effacerPin(ctx.prisma, nora.id);
  const omar: Membre = await membreActif(ctx, b.pro, b.jar, "Omar"); // PIN d'ANCIEN format, valide, jamais expiré (C-1)
  await poserPin(ctx, omar.id, PIN_DE_TEST);
  await ctx.prisma.$executeRaw`UPDATE pro_staff_members SET pin_hash = ${hacheAncienFormat(PIN_DE_TEST)} WHERE id = ${omar.id}::uuid`;
  return { a, b, karim, lina, sami, nora, omar };
}

/** Le nombre de membres qui ont un ÉTAT de PIN, compté par SQL (jamais recopié) — la quantité que le script déclare effacer. */
async function avecEtatDePin(): Promise<number> {
  const l = await ctx.prisma.$queryRaw<Array<{ n: number }>>`
    SELECT count(*)::int AS n FROM pro_staff_members WHERE pin_hash IS NOT NULL OR pin_generated_at IS NOT NULL OR pin_expires_at IS NOT NULL OR pin_failed_count > 0 OR pin_locked_at IS NOT NULL`;
  return l[0]!.n;
}

/** Tout ce que la rotation ne doit PAS toucher, ou doit toucher exactement : les membres (cinq colonnes ET `updated_at`), les sessions, les appareils. Une chaîne JSON : l'égalité est celle de la base. */
async function instantane(): Promise<{ membres: string; sessions: string; appareils: string; audits: number }> {
  const membres = await ctx.prisma.$queryRawUnsafe<unknown[]>(
    "SELECT id::text, pin_hash, pin_generated_at, pin_expires_at, pin_failed_count, pin_locked_at, updated_at FROM pro_staff_members ORDER BY id"
  );
  const sessions = await ctx.prisma.$queryRawUnsafe<unknown[]>("SELECT id::text, last_activity_at, ended_at, end_reason::text FROM pro_staff_sessions ORDER BY id");
  const appareils = await ctx.prisma.$queryRawUnsafe<unknown[]>("SELECT id::text, expires_at, revoked_at, last_used_at FROM pro_staff_devices ORDER BY id");
  const audits = await ctx.prisma.$queryRaw<Array<{ n: number }>>`SELECT count(*)::int AS n FROM audit_logs`;
  return { membres: JSON.stringify(membres), sessions: JSON.stringify(sessions), appareils: JSON.stringify(appareils), audits: audits[0]!.n };
}

describe("⛔ R-2 — `--dry-run` : il COMPTE, il n'écrit RIEN", () => {
  it("le résultat dit combien de membres seraient effacés (compté par SQL) ; membres, sessions, appareils et journal sont IDENTIQUES avant et après, `updated_at` compris", async () => {
    await monde();
    const attendu = await avecEtatDePin();
    expect(attendu, "précondition : des membres ont un état de PIN, mais pas tous").toBeGreaterThan(0);
    const avant = await instantane();
    expect(await rotateStaffPins(db(), { dryRun: true })).toEqual({ outcome: "WOULD_ROTATE", cleared: attendu });
    expect(await instantane()).toEqual(avant);
    expect(await lignesAudit(ctx.prisma, "staff.pin_rotate")).toEqual([]);
  });
});

describe("⛔ R-2 — la rotation : tout est effacé, UNE ligne, rien d'autre ne bouge", () => {
  it("les cinq colonnes de TOUS les membres des DEUX salles sont remises à zéro ; le résultat dit combien ; une seule ligne de journal, d'acteur `SCRIPT`, sans aucune donnée personnelle", async () => {
    const w = await monde();
    const attendu = await avecEtatDePin();
    expect(await rotateStaffPins(db(), {})).toEqual({ outcome: "ROTATED", cleared: attendu });

    expect(await avecEtatDePin(), "plus aucun membre n'a le moindre état de PIN").toBe(0);
    const colonnes = await ctx.prisma.$queryRaw<Array<{ n: number }>>`
      SELECT count(*)::int AS n FROM pro_staff_members
       WHERE pin_hash IS NULL AND pin_generated_at IS NULL AND pin_expires_at IS NULL AND pin_failed_count = 0 AND pin_locked_at IS NULL`;
    const membres = await ctx.prisma.$queryRaw<Array<{ n: number }>>`SELECT count(*)::int AS n FROM pro_staff_members`;
    expect(colonnes[0]!.n, "tous les membres, dans toutes les salles, y compris ceux qui n'avaient aucun PIN").toBe(membres[0]!.n);

    const lignes = await lignesAudit(ctx.prisma, "staff.pin_rotate");
    expect(lignes).toHaveLength(1);
    expect(lignes[0]).toEqual({
      action: "staff.pin_rotate",
      actor_id: null,
      actor_role: "SCRIPT",
      actor_member_id: null,
      entity_type: "staff_member",
      entity_id: null,
      before: { membersWithPinState: attendu },
      after: { membersWithPinState: 0 }
    });
    const texte = await texteDeTousLesAudits(ctx.prisma);
    for (const secret of [PIN_DE_TEST, AUTRE_PIN_DE_TEST]) expect(texte.includes(`"${secret}"`), `le PIN ${secret} n'est pas dans le journal`).toBe(false);
    expect(texte.includes(w.karim.password), "ni mot de passe").toBe(false);
  });

  it("⛔ ni session ni appareil n'est touché (C-3 : aucune notion de « session ouverte par PIN ») : mêmes lignes, mêmes dates, `last_activity_at` compris ; une session ouverte AVANT la rotation sert APRÈS", async () => {
    const w = await monde();
    const lecture = await appeler(ctx, w.a.pro.token, w.a.jar, "get", "/api/v1/pro/staff/members");
    expect(lecture.status, "précondition : la session du Manager sert avant la rotation").toBe(200);
    // L'instantané est pris APRÈS cette lecture, qui prolonge la session : on mesure la rotation, pas la lecture.
    const avant = await instantane();

    await rotateStaffPins(db(), {});
    const apres = await instantane();
    expect(apres.sessions, "les sessions sont IDENTIQUES à l'instantané pris juste avant la rotation").toBe(avant.sessions);
    expect(apres.appareils, "les appareils sont IDENTIQUES").toBe(avant.appareils);
    expect(apres.audits, "UNE ligne de journal de plus, rien d'autre").toBe(avant.audits + 1);

    const apresSession = await appeler(ctx, w.a.pro.token, w.a.jar, "get", "/api/v1/pro/staff/members");
    expect(apresSession.status, "la session ouverte avant la rotation sert encore après").toBe(200);
  });

  it("une SECONDE rotation n'a rien à effacer : `NOTHING`, aucune seconde ligne de journal", async () => {
    await monde();
    await rotateStaffPins(db(), {});
    const issue = await rotateStaffPins(db(), {}).then(
      (r) => ({ rejetee: false as const, r }),
      () => ({ rejetee: true as const, r: null })
    );
    expect(issue.r, "un résultat « rien à effacer », pas une exception").toEqual({ outcome: "NOTHING" });
    expect(await lignesAudit(ctx.prisma, "staff.pin_rotate")).toHaveLength(1);
  });
});

describe("⛔ R-2 — l'action et sa trace sont UNE transaction (échec FORCÉ, MD-ADM-6)", () => {
  it("un journal qui REFUSE la ligne : la rotation échoue, AUCUN PIN n'est effacé, AUCUNE ligne n'existe", async () => {
    await monde();
    await ctx.prisma.$executeRawUnsafe(
      "CREATE OR REPLACE FUNCTION pin_rotate_fail_audit() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'échec forcé du journal (test rang 59)'; END; $$"
    );
    await ctx.prisma.$executeRawUnsafe(
      "CREATE TRIGGER pin_rotate_fail_audit BEFORE INSERT ON audit_logs FOR EACH ROW WHEN (NEW.action = 'staff.pin_rotate') EXECUTE FUNCTION pin_rotate_fail_audit()"
    );
    const avant = await instantane();
    await expect(rotateStaffPins(db(), {})).rejects.toThrow();
    expect(await instantane(), "rien n'a bougé : ni colonne, ni session, ni journal").toEqual(avant);
  });

  it("un COMMIT qui échoue (déclencheur DIFFÉRÉ sur les membres) : la ligne écrite dans la transaction n'y survit pas — aucun PIN effacé, aucune ligne", async () => {
    await monde();
    await ctx.prisma.$executeRawUnsafe(
      "CREATE OR REPLACE FUNCTION pin_rotate_fail_commit() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'échec forcé au commit (test rang 59)'; END; $$"
    );
    await ctx.prisma.$executeRawUnsafe(
      "CREATE CONSTRAINT TRIGGER pin_rotate_fail_commit AFTER UPDATE ON pro_staff_members DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION pin_rotate_fail_commit()"
    );
    const avant = await instantane();
    await expect(rotateStaffPins(db(), {})).rejects.toThrow();
    expect(await instantane(), "une ligne écrite hors de la transaction survivrait : celle-ci n'existe pas").toEqual(avant);
  });
});

describe("⛔ R-2 / C-1 — après la rotation, chaque membre se reconnecte par mot de passe et reçoit un PIN NEUF qui fonctionne", () => {
  it("C-1 : AVANT — un PIN d'ancien format valide : la connexion par mot de passe n'en émet PAS (`pin: null`) et la connexion par PIN le REFUSE ; APRÈS — un PIN neuf est rendu et ouvre une session", async () => {
    const w = await monde();
    const avant = await connecter(ctx, w.b.pro, new Jar(), "Omar", w.omar.password);
    expect(avant.status, JSON.stringify(avant.body)).toBe(200);
    expect((avant.body as { pin?: string | null }).pin ?? null, "avant la rotation : le PIN d'ancien format est VALIDE pour la règle d'émission, aucun PIN neuf n'est rendu").toBeNull();
    const refus = await connecterParPin(ctx, w.b.pro, posteDe(w.omar.jar), w.omar.id, PIN_DE_TEST);
    expect(refus.status, "avant la rotation : l'ancien PIN, vérifié avec l'identifiant, ne vaut plus rien").toBe(401);

    await rotateStaffPins(db(), {});

    const jar = new Jar();
    const apres = await connecter(ctx, w.b.pro, jar, "Omar", w.omar.password);
    expect(apres.status, JSON.stringify(apres.body)).toBe(200);
    const neuf = pinRendu(apres);
    const ouverture = await connecterParPin(ctx, w.b.pro, posteDe(jar), w.omar.id, neuf);
    expect(ouverture.status, JSON.stringify(ouverture.body)).toBe(200);
  });

  it("un PIN VERROUILLÉ et un PIN EXPIRÉ sont remis à zéro : leur membre se reconnecte par mot de passe et reçoit un PIN neuf (compteur et verrou à zéro)", async () => {
    const w = await monde();
    await rotateStaffPins(db(), {});
    for (const [membre, pro, nom] of [[w.lina, w.a.pro, "Lina"], [w.sami, w.b.pro, "Sami"], [w.nora, w.a.pro, "Nora"]] as const) {
      const jar = new Jar();
      const res = await connecter(ctx, pro, jar, nom, membre.password);
      expect(res.status, JSON.stringify(res.body)).toBe(200);
      const neuf = pinRendu(res);
      const ligne = await ctx.prisma.$queryRaw<Array<{ pin_failed_count: number; pin_locked_at: Date | null }>>`
        SELECT pin_failed_count, pin_locked_at FROM pro_staff_members WHERE id = ${membre.id}::uuid`;
      expect(ligne[0], `${nom} : compteur et verrou à zéro`).toEqual({ pin_failed_count: 0, pin_locked_at: null });
      const ouverture = await connecterParPin(ctx, pro, posteDe(jar), membre.id, neuf);
      expect(ouverture.status, `${nom} : le PIN neuf ouvre une session — ${JSON.stringify(ouverture.body)}`).toBe(200);
    }
  });
});

describe("⛔ R-2 — l'ENVELOPPE du script, jouée pour de vrai contre la base de TEST (jamais celle de développement)", () => {
  /** Lance `prisma/rotate-staff-pins.ts` en sous-processus. La base visée est vérifiée AVANT : seule `zwadj_test` est permise. */
  function lancer(args: string[]): { status: number | null; sortie: string } {
    const url = process.env.DATABASE_URL ?? "";
    expect(databaseNameOf(url), "GARDE : ce test ne vise QUE la base de test").toBe(TEST_DB);
    const r = spawnSync(process.execPath, ["--import", "tsx", "prisma/rotate-staff-pins.ts", ...args], {
      cwd: process.cwd(),
      env: { ...process.env, DATABASE_URL: url },
      encoding: "utf8",
      timeout: 90_000
    });
    return { status: r.status, sortie: `${r.stdout}\n${r.stderr}` };
  }

  it("sans confirmation, avec le nom d'une AUTRE base, ou avec une option inconnue : REFUSÉ (code 1 ou 2) et RIEN n'est écrit ; `--dry-run` : code 0, rien n'est écrit", async () => {
    await monde();
    const avant = await instantane();

    const sans = lancer([]);
    expect(sans.status, sans.sortie).toBe(1);
    expect(sans.sortie).toContain(`Base visée : `);

    const autre = lancer(["--confirmer", "zwadj"]);
    expect(autre.status, autre.sortie).toBe(1);

    const inconnue = lancer(["--force"]);
    expect(inconnue.status, inconnue.sortie).toBe(2);

    const essai = lancer(["--dry-run"]);
    expect(essai.status, essai.sortie).toBe(0);
    expect(essai.sortie).toContain("--dry-run");

    expect(await instantane(), "aucun de ces appels n'a écrit").toEqual(avant);
  }, 240_000);

  it("avec le nom de la base, retapé : code 0, tout est effacé, UNE ligne `staff.pin_rotate` ; la sortie ne contient NI identifiant de connexion, NI mot de passe de base, NI secret", async () => {
    await monde();
    const attendu = await avecEtatDePin();
    const r = lancer(["--confirmer", TEST_DB]);
    expect(r.status, r.sortie).toBe(0);
    expect(await avecEtatDePin()).toBe(0);
    const lignes = await lignesAudit(ctx.prisma, "staff.pin_rotate");
    expect(lignes).toHaveLength(1);
    expect(lignes[0]!.before).toEqual({ membersWithPinState: attendu });
    expect(r.sortie, "le script le dit : aucune session n'est touchée").toMatch(/session/i);
    expect(r.sortie.includes("zwadj:zwadj"), "jamais l'identifiant ni le mot de passe de connexion").toBe(false);
    expect(r.sortie.includes(process.env.STAFF_PIN_HMAC_SECRET ?? "#"), "jamais le secret").toBe(false);
  }, 120_000);
});
