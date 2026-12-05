// Intégration — rang 59 (D357, R-2) : LA ROTATION DU SECRET DU PIN PAR EFFACEMENT, sur PostgreSQL réel. CHEMIN D'IDENTITÉ : méthode RENFORCÉE.
//
// ⛔ CE QUE CE FICHIER MESURE (consigne, R-2 ; lecture adverse, C-1 à C-3) :
//   · le script efface les CINQ colonnes du PIN de TOUS les membres qui en ont un état, dans toutes les salles ; il écrit UNE ligne `audit_logs` d'acteur `SCRIPT`, sans nom, numéro, haché ni PIN ;
//   · `--dry-run` n'écrit RIEN (ni colonne, ni `updated_at`, ni ligne) ;
//   · ~~il ne touche NI une session NI un appareil~~ ⛔ RANG 71 (D369, L36-3c, (B)) : il TERMINE toutes les sessions VIVANTES du personnel, avec la valeur NEUVE `PIN_SECRET_ROTATED` (Ko, D358 1 c et 1 d) — une session
//     ouverte avant la rotation ne sert PLUS après ; une session déjà morte (inactive, au plafond) ou déjà terminée garde son état ; il ne touche AUCUN appareil (S-399) ; un membre qui se reconnecte PENDANT la rotation
//     voit sa session neuve terminée (entrelacement FORCÉ) ; une fin de session refusée annule tout (MD-B1 à MD-B10 de `docs/preuves/D369/modes-de-defaillance.md` ; fichier MODIFIÉ, déclaré) ;
//   · l'action et sa trace sont UNE transaction : un journal qui refuse, ou un commit qui échoue, ne laisse NI effacement NI ligne (échec FORCÉ par un déclencheur, patron de D349 : une ligne écrite hors transaction y survivrait) ;
//   · C-1 : un PIN de l'ANCIEN format (le HMAC du PIN seul), non expiré, reste VALIDE pour la règle d'émission — la connexion par mot de passe n'en émet pas, la connexion par PIN le refuse ; APRÈS la rotation, le même membre se
//     reconnecte par mot de passe et reçoit un PIN neuf, qui fonctionne ; un PIN verrouillé et un PIN expiré aussi sont remis à zéro ;
//   · l'ENVELOPPE du script (arguments, nom de la base, codes de sortie) : jouée pour de vrai, en sous-processus, contre la base de TEST seulement (le nom de la base est vérifié AVANT le lancement).
// ⚠ Le script n'est JAMAIS joué sur la base de développement de Ko : ce fichier ne peut viser que `zwadj_test` (garde au lancement du sous-processus).
// ⚠ Les verdicts passent par `expect` de vitest (assertions natives), jamais par `.expect(<statut>)` de supertest (D305, D352).
import { spawnSync } from "node:child_process";
import { createHmac } from "node:crypto";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { STAFF_LIMITS } from "@zwadj/types";
import { databaseNameOf, rotateStaffPins, type RotationDb } from "../../src/staff/staff-pin-rotation";
import { TEST_DB } from "./db-url";
import { createTestApp, truncateAll, type TestContext } from "./helpers";
import { holdRow, waitBlocked } from "./row-lock";
import {
  AUTRE_PIN_DE_TEST,
  PIN_DE_TEST,
  Jar,
  appeler,
  atteindrePlafond,
  codeDe,
  connecter,
  connecterParPin,
  effacerPin,
  lignesAudit,
  membreActif,
  pinRendu,
  poserPin,
  posteDe,
  proActive,
  rendreInactive,
  sessionParJeton,
  sha256,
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
  await ctx.prisma.$executeRawUnsafe("DROP TRIGGER IF EXISTS pin_rotate_fail_sessions ON pro_staff_sessions");
  await ctx.prisma.$executeRawUnsafe("DROP FUNCTION IF EXISTS pin_rotate_fail_sessions()");
}

/** Le HMAC du PIN SEUL — le format d'AVANT le rang 59, écrit ici à la main (l'oracle de l'ancien format). */
const hacheAncienFormat = (pin: string): string => createHmac("sha256", process.env.STAFF_PIN_HMAC_SECRET ?? "").update(pin).digest("hex");

interface Membre {
  id: string;
  jar: Jar;
  password: string;
}

/**
 * Deux salles, sept membres, chacun dans un état de PIN différent — chaque état est celui qu'un lot réel peut laisser derrière lui. ⛔ Rang 71 : et leurs SESSIONS, dans chaque état qu'un lot réel peut laisser —
 * quatre VIVANTES (Amine, Bilal, Lina, Omar), une INACTIVE au-delà de la limite (Nora), une au PLAFOND (Sami), une TERMINÉE par K-16 (Karim). L'oracle des vivantes est cette liste, écrite ici : jamais la formule du module.
 */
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
  // Rang 71 — les sessions qui ne sont PLUS vivantes : Nora inactive au-delà de la limite, Sami au plafond, Karim sorti par K-16.
  await rendreInactive(ctx.prisma, (await sessionParJeton(ctx.prisma, nora.jar.session()!)).id, STAFF_LIMITS.IDLE_TIMEOUT_MINUTES * 60 + 60);
  await atteindrePlafond(ctx.prisma, (await sessionParJeton(ctx.prisma, sami.jar.session()!)).id);
  const sortie = await appeler(ctx, a.pro.token, karim.jar, "post", "/api/v1/pro/staff/logout");
  if (sortie.status !== 200) throw new Error(`K-16 de test échoué (${sortie.status}) : ${JSON.stringify(sortie.body)}`);
  const vivantes = [a.jar, b.jar, lina.jar, omar.jar].map((j) => sha256(j.session()!));
  return { a, b, karim, lina, sami, nora, omar, vivantes };
}

/** Rang 71 — la fin et la raison de chaque session, par son jeton haché. */
async function finsParJeton(): Promise<Map<string, { ended: boolean; reason: string | null }>> {
  const lignes = await ctx.prisma.$queryRaw<Array<{ h: string; ended: boolean; reason: string | null }>>`
    SELECT token_hash AS h, (ended_at IS NOT NULL) AS ended, end_reason::text AS reason FROM pro_staff_sessions`;
  return new Map(lignes.map((l) => [l.h, { ended: l.ended, reason: l.reason }]));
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
  it("le résultat dit combien de membres seraient effacés (compté par SQL) et combien de sessions VIVANTES seraient fermées (rang 71) ; membres, sessions, appareils et journal sont IDENTIQUES avant et après, `updated_at` compris", async () => {
    const w = await monde();
    const attendu = await avecEtatDePin();
    expect(attendu, "précondition : des membres ont un état de PIN, mais pas tous").toBeGreaterThan(0);
    const avant = await instantane();
    expect(await rotateStaffPins(db(), { dryRun: true })).toEqual({ outcome: "WOULD_ROTATE", cleared: attendu, sessionsEnded: w.vivantes.length });
    expect(await instantane()).toEqual(avant);
    expect(await lignesAudit(ctx.prisma, "staff.pin_rotate")).toEqual([]);
  });
});

describe("⛔ R-2 — la rotation : tout est effacé, UNE ligne, rien d'autre ne bouge", () => {
  it("les cinq colonnes de TOUS les membres des DEUX salles sont remises à zéro ; le résultat dit combien ; une seule ligne de journal, d'acteur `SCRIPT`, sans aucune donnée personnelle", async () => {
    const w = await monde();
    const attendu = await avecEtatDePin();
    expect(await rotateStaffPins(db(), {})).toEqual({ outcome: "ROTATED", cleared: attendu, sessionsEnded: w.vivantes.length });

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
      before: { membersWithPinState: attendu, liveSessions: w.vivantes.length },
      after: { membersWithPinState: 0, liveSessions: 0 }
    });
    const texte = await texteDeTousLesAudits(ctx.prisma);
    for (const secret of [PIN_DE_TEST, AUTRE_PIN_DE_TEST]) expect(texte.includes(`"${secret}"`), `le PIN ${secret} n'est pas dans le journal`).toBe(false);
    expect(texte.includes(w.karim.password), "ni mot de passe").toBe(false);
  });

  it("⛔ MD-B1 à MD-B4, MD-B12 (rang 71) — TOUTES les sessions VIVANTES, des deux salles, sont terminées `PIN_SECRET_ROTATED` ; l'inactive, la plafonnée et la terminée gardent leur état ; les appareils sont IDENTIQUES ; une session ouverte AVANT la rotation ne sert PLUS après (401)", async () => {
    const w = await monde();
    const lecture = await appeler(ctx, w.a.pro.token, w.a.jar, "get", "/api/v1/pro/staff/members");
    expect(lecture.status, "précondition : la session du Manager sert avant la rotation").toBe(200);
    const avant = await instantane();
    const finsAvant = await finsParJeton();

    await rotateStaffPins(db(), {});
    const apres = await instantane();
    const finsApres = await finsParJeton();
    expect(apres.appareils, "les appareils sont IDENTIQUES").toBe(avant.appareils);
    expect(apres.audits, "UNE ligne de journal de plus, rien d'autre").toBe(avant.audits + 1);
    for (const [hache, fin] of finsApres) {
      const vivante = w.vivantes.includes(hache);
      expect(fin, vivante ? "une session VIVANTE est terminée par la rotation" : "une session morte ou terminée garde son état").toEqual(vivante ? { ended: true, reason: "PIN_SECRET_ROTATED" } : finsAvant.get(hache));
    }
    expect(finsApres.size, "aucune session n'est créée ni supprimée").toBe(finsAvant.size);

    const apresSession = await appeler(ctx, w.a.pro.token, w.a.jar, "get", "/api/v1/pro/staff/members");
    expect(apresSession.status, "la session ouverte avant la rotation ne sert PLUS après").toBe(401);
    expect(codeDe(apresSession)).toBe("STAFF_SESSION_REQUIRED");
  });

  it("⛔ MD-B8 (rang 71) — des sessions vivantes mais AUCUN état de PIN : la rotation les termine ET écrit sa ligne (0 membre, n sessions)", async () => {
    const w = await monde();
    await ctx.prisma.$executeRaw`UPDATE pro_staff_members SET pin_hash = NULL, pin_generated_at = NULL, pin_expires_at = NULL, pin_failed_count = 0, pin_locked_at = NULL`;
    expect(await avecEtatDePin(), "précondition : plus aucun état de PIN").toBe(0);
    expect(await rotateStaffPins(db(), {})).toEqual({ outcome: "ROTATED", cleared: 0, sessionsEnded: w.vivantes.length });
    const lignes = await lignesAudit(ctx.prisma, "staff.pin_rotate");
    expect(lignes.map((l) => l.before)).toEqual([{ membersWithPinState: 0, liveSessions: w.vivantes.length }]);
  });

  it("⛔ MD-B7 (rang 71) — une rotation SANS MEMBRE : `NOTHING`, aucune ligne de journal", async () => {
    await truncateAll(ctx.prisma);
    expect(await rotateStaffPins(db(), { dryRun: true })).toEqual({ outcome: "NOTHING" });
    expect(await rotateStaffPins(db(), {})).toEqual({ outcome: "NOTHING" });
    expect(await lignesAudit(ctx.prisma, "staff.pin_rotate")).toEqual([]);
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

  it("⛔ MD-B5 (rang 71) — une rotation INTERROMPUE au milieu : la base REFUSE la fin des sessions, APRÈS l'effacement des PIN — rien ne reste : ni PIN effacé, ni session terminée, ni ligne", async () => {
    await monde();
    await ctx.prisma.$executeRawUnsafe(
      "CREATE OR REPLACE FUNCTION pin_rotate_fail_sessions() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'échec forcé de la fin des sessions (test rang 71)'; END; $$"
    );
    await ctx.prisma.$executeRawUnsafe(
      "CREATE TRIGGER pin_rotate_fail_sessions BEFORE UPDATE ON pro_staff_sessions FOR EACH ROW WHEN (OLD.ended_at IS NULL AND NEW.ended_at IS NOT NULL) EXECUTE FUNCTION pin_rotate_fail_sessions()"
    );
    const avant = await instantane();
    const issue = await rotateStaffPins(db(), {}).then(
      () => "aboutie",
      () => "refusée"
    );
    expect(issue, "la rotation dit qu'elle a échoué").toBe("refusée");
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

describe("⛔ MD-B9 (rang 71) — un membre se RECONNECTE pendant la rotation", () => {
  it("sa ligne est verrouillée et sa session NEUVE écrite (une connexion en cours, pas encore validée) : la rotation L'ATTEND ; la session validée avant la fin des sessions est TERMINÉE `PIN_SECRET_ROTATED` — entrelacement FORCÉ, jamais un délai", async () => {
    const w = await monde();
    const [appareil] = await ctx.prisma.$queryRaw<Array<{ id: string }>>`SELECT id::text AS id FROM pro_staff_devices WHERE member_id = ${w.omar.id}::uuid AND revoked_at IS NULL ORDER BY created_at LIMIT 1`;
    expect(appareil, "précondition : Omar a un appareil reconnu").toBeDefined();
    const jetonNeuf = sha256("session-neuve-pendant-la-rotation-rang-71");
    const verrou = holdRow(ctx.prisma, "pro_staff_members", w.omar.id, async (tx) => {
      await tx.$executeRaw`INSERT INTO pro_staff_sessions (member_id, device_id, token_hash, expires_at) VALUES (${w.omar.id}::uuid, ${appareil!.id}::uuid, ${jetonNeuf}, now() + make_interval(hours => ${STAFF_LIMITS.SESSION_MAX_HOURS}::int))`;
    });
    await verrou.ready;
    const enCours = rotateStaffPins(db(), {});
    try {
      await waitBlocked(ctx.prisma, 1);
    } finally {
      verrou.release();
      await verrou.done;
    }
    const r = await enCours;
    expect(r.outcome).toBe("ROTATED");
    expect((await finsParJeton()).get(jetonNeuf), "la session ouverte pendant la rotation, validée avant la fin des sessions, est terminée").toEqual({ ended: true, reason: "PIN_SECRET_ROTATED" });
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
    const w = await monde();
    const attendu = await avecEtatDePin();
    const r = lancer(["--confirmer", TEST_DB]);
    expect(r.status, r.sortie).toBe(0);
    expect(await avecEtatDePin()).toBe(0);
    const lignes = await lignesAudit(ctx.prisma, "staff.pin_rotate");
    expect(lignes).toHaveLength(1);
    // ⚠ Corrigé après le rouge (D369) : la ligne de journal du rang 71 porte AUSSI le nombre de sessions fermées.
    expect(lignes[0]!.before).toEqual({ membersWithPinState: attendu, liveSessions: w.vivantes.length });
    expect(r.sortie, "le script dit combien de sessions il a fermées (rang 71)").toMatch(new RegExp(`et ${w.vivantes.length} session\\(s\\) ouverte\\(s\\) du personnel ont été fermées`));
    expect(r.sortie.includes("zwadj:zwadj"), "jamais l'identifiant ni le mot de passe de connexion").toBe(false);
    expect(r.sortie.includes(process.env.STAFF_PIN_HMAC_SECRET ?? "#"), "jamais le secret").toBe(false);
  }, 120_000);
});
