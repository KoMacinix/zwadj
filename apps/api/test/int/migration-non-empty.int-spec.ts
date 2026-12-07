/**
 * T3 / B9 — LA DERNIÈRE MIGRATION, APPLIQUÉE SUR UNE BASE NON VIDE (D123).
 *
 * ⚠ CE QUE `test:int` NE PEUT PAS VOIR.
 * Son `globalSetup` fait `DROP DATABASE` puis rejoue TOUTES les migrations sur
 * du VIDE.
 * ⛔ CE PASSAGE A PORTÉ « les 20 migrations » JUSQU'AU 09/09/2026 (D282). Il y en
 * avait 26 le jour du relevé. **Compteur RETIRÉ, pas rafraîchi** : un nombre qui
 * bouge à chaque lot se recopie longtemps après avoir cessé d'être vrai (D268,
 * puis trois lots consécutifs l'ont payé). Pour le compte du jour :
 * `ls apps/api/prisma/migrations`. Toute la classe de défauts qui n'existe qu'en présence de données lui
 * échappe par construction :
 *   - une colonne `NOT NULL` sans valeur par défaut ;
 *   - un `UNIQUE` que les lignes existantes violent ;
 *   - un `CHECK` que les lignes existantes ne passent pas ;
 *   - un `ALTER TYPE` sur une colonne déjà remplie.
 * Aucune ne se voit sur une table vide. Toutes se voient en production.
 *
 * MÉTHODE : appliquer les migrations SAUF LA DERNIÈRE, semer des données
 * réalistes, puis appliquer la dernière et vérifier que rien n'a bougé.
 *
 * ⚠ Base et cycle de vie SÉPARÉS de `zwadj_test` : cette suite manipule son
 * propre schéma migration par migration, elle n'a rien à faire dans la base que
 * les autres specs partagent.
 */
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { Client } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const API_DIR = join(__dirname, "../..");
// ⛔ Rang 39 (D333) — LA MIGRATION DE D282 EST ÉPINGLÉE PAR SON NOM. Ce fichier suivait « la dernière migration » ; deux migrations (la numérotation des salles et des devis) la suivent
// maintenant, et le semis d'agrégats FAUX de D282 ne peut vivre QUE tant qu'elle n'est pas appliquée. Les tests D282 restent donc pointés sur ELLE (préparation = tout ce qui la précède) ;
// les migrations du lot sont mesurées par le bloc « L35-3 » en bas de ce fichier, qui commence par rendre le semis cohérent et appliquer D282.
const NOM_D282 = "20260909120000_booking_quote_total_coherent";
const MIGRATIONS_DIR = join(API_DIR, "prisma/migrations");

const BASE_URL = process.env.DATABASE_URL ?? "postgresql://zwadj:zwadj@localhost:5432/zwadj_test?schema=public";
const DB = "zwadj_migration_test";
const POLYFILL_UUIDV7 = `CREATE OR REPLACE FUNCTION uuidv7() RETURNS uuid AS $$
        SELECT encode(set_bit(set_bit(overlay(uuid_send(gen_random_uuid())
          placing substring(int8send((extract(epoch FROM clock_timestamp())*1000)::bigint) FROM 3)
          FROM 1 FOR 6), 52, 1), 53, 1), 'hex')::uuid;
      $$ LANGUAGE sql VOLATILE;`;

const MIGRATION_URL = (() => {
  const u = new URL(BASE_URL);
  u.pathname = `/${DB}`;
  return u.toString();
})();

/** Toutes les migrations, dans l'ordre d'application. */
function migrationsOrdonnees(): string[] {
  return readdirSync(MIGRATIONS_DIR)
    .filter((d) => /^\d{14}_/.test(d))
    .sort();
}

/**
 * Applique les migrations, en SQL direct.
 *
 * ⚠ POURQUOI PAS `prisma migrate deploy`. Cette commande a besoin du
 * schema-engine, un binaire téléchargé depuis `binaries.prisma.sh` — absent des
 * environnements hors ligne, où elle sort alors en SUCCÈS sans rien appliquer.
 * Une base restée vide et un code de retour zéro : le pire des deux mondes pour
 * un test, qui deviendrait vert en n'ayant rien migré.
 *
 * Appliquer le SQL nous-mêmes est aussi plus proche de ce que B9 mesure : c'est
 * le SQL des migrations, confronté à de vraies données, qui nous intéresse.
 * ⚠ Ce que cela ne couvre PAS, en revanche : la tenue du journal
 * `_prisma_migrations` et le contrôle de somme, qui restent l'affaire de Prisma.
 */
async function appliquerMigrations(noms: string[]): Promise<void> {
  const c = new Client({ connectionString: MIGRATION_URL });
  await c.connect();
  try {
    // PG18 fournit `uuidv7()` nativement ; le bac à sable est en 16.
    await c.query(POLYFILL_UUIDV7);
    for (const nom of noms) {
      const sqlText = readFileSync(join(MIGRATIONS_DIR, nom, "migration.sql"), "utf8");
      await c.query(sqlText);
    }
  } finally {
    await c.end();
  }
}

async function sql<T = Record<string, unknown>>(query: string, params: unknown[] = []): Promise<T[]> {
  const c = new Client({ connectionString: MIGRATION_URL });
  await c.connect();
  try {
    const r = await c.query(query, params);
    return r.rows as T[];
  } finally {
    await c.end();
  }
}

async function recreerBase(): Promise<void> {
  const admin = new URL(MIGRATION_URL);
  admin.pathname = "/postgres";
  admin.search = "";
  const c = new Client({ connectionString: admin.toString() });
  await c.connect();
  try {
    // ⛔ UN `DROP DATABASE` BLOQUÉ MANGEAIT LES 60 s DU HOOK SANS RIEN DIRE,
    // et les sept tests de ce fichier étaient SAUTÉS — y compris la garde de
    // migration, qui est la seule à prouver qu'une migration passe sur une
    // base ayant déjà servi. Un échec muet coûte plus cher qu'un échec.
    await c.query("SET statement_timeout = '20s'");

    // ⚠ QUI OCCUPE LA BASE, relevé AVANT de la libérer : c'est cette liste
    // qui nommera le coupable au prochain blocage. `WITH (FORCE)` termine
    // déjà les sessions, mais il le fait en silence — et s'il n'y arrive pas,
    // il attend.
    const occupants = await c.query<{ pid: number; application_name: string; state: string }>(
      `SELECT pid, application_name, state FROM pg_stat_activity
        WHERE datname = $1 AND pid <> pg_backend_pid()`,
      [DB]
    );
    if (occupants.rows.length > 0) {
      await c.query(
        `SELECT pg_terminate_backend(pid) FROM pg_stat_activity
          WHERE datname = $1 AND pid <> pg_backend_pid()`,
        [DB]
      );
    }

    try {
      await c.query(`DROP DATABASE IF EXISTS "${DB}" WITH (FORCE)`);
    } catch (error) {
      throw new Error(
        `DROP DATABASE "${DB}" refusé ou expiré (statement_timeout 20 s). ` +
          `Occupants relevés juste avant : ${JSON.stringify(occupants.rows)}. ` +
          `Cause : ${(error as Error).message}`
      );
    }
    await c.query(`CREATE DATABASE "${DB}"`);
  } finally {
    await c.end();
  }
}

/**
 * Données RÉALISTES, pas un jeu minimal : une salle publiée, deux clients, des
 * demandes dans plusieurs états, et surtout plusieurs sessions par utilisateur
 * ⚠ CE SEMIS SUIT LA DERNIÈRE MIGRATION, il n'est pas figé une fois pour toutes.
 * Il visait `refresh_tokens` quand `20260804120000` fermait la marche, puis les
 * DEVIS pour `20260814120000_quote_sent_via`, puis LES DEUX CAS du tri D166 pour
 * `20260814140000_quote_delivery_switch`, puis Q4, puis E3d-1.
 * ⚠ LA DERNIÈRE MIGRATION N'EST PLUS NOMMÉE ICI, MÊME REMÈDE QUE CI-DESSUS
 * (D282) : ce nom changeait à chaque lot, et il était faux depuis deux. Elle se
 * relève — `ls apps/api/prisma/migrations | tail -1`.
 * Semer la mauvaise table laisserait le test vert sur une table vide — exactement
 * le défaut que D123 cherche à empêcher.
 *
 * ⚠ LE SEMIS DES DEUX CAS `SENT` EST CONSERVÉ, bien que le tri D166 ne soit plus
 * la dernière migration. Il s'applique désormais pendant la préparation, et sert
 * à autre chose : Q4 supprime une COLONNE, et le seul moyen de voir qu'elle ne
 * l'a pas fait en recréant la table est de compter des lignes qui existaient
 * avant. Un semis vide rendrait `expect(apres).toEqual(avant)` vrai sur deux
 * ensembles vides.
 */
async function semerDonnees(): Promise<void> {
  await sql(`
    INSERT INTO wilayas (id, code, name_fr, name_ar) VALUES (uuidv7(), 16, 'Alger', 'الجزائر');
    INSERT INTO cities (id, wilaya_id, name_fr, name_ar, lat, lng)
      SELECT uuidv7(), id, 'Hydra', 'حيدرة', 36.7, 3.0 FROM wilayas;
  `);
  for (const email of ["aya@example.dz", "yacine@example.dz", "pro@example.dz"]) {
    const role = email.startsWith("pro") ? "PRO" : "CLIENT";
    await sql(
      `INSERT INTO users (id, email, password_hash, role, status, email_verified_at, locale, created_at, updated_at)
       VALUES (uuidv7(), $1, '$argon2id$fake', $2::"UserRole", 'ACTIVE', now(), 'fr', now(), now())`,
      [email, role]
    );
  }
  // Plusieurs sessions vivantes ET révoquées par utilisateur : c'est la
  // configuration où une migration touchant `refresh_tokens` peut mordre.
  await sql(`
    INSERT INTO refresh_tokens (id, user_id, token_hash, expires_at, revoked_at, persistent, created_at)
    SELECT uuidv7(), u.id, encode(sha256((u.email || g.i::text)::bytea), 'hex'),
           now() + interval '30 days',
           CASE WHEN g.i % 2 = 0 THEN now() - interval '1 day' ELSE NULL END,
           true, now()
    FROM users u CROSS JOIN generate_series(1, 4) AS g(i)
  `);

  // Une salle publiée, puis des devis dans plusieurs états — dont des lignes
  // `SENT` avec un `sent_at` déjà posé. C'est la configuration où une colonne
  // ajoutée sans défaut, ou un CHECK trop strict, mordrait.
  await sql(`
    INSERT INTO pro_profiles (id, user_id, business_name, phone, created_at, updated_at)
    SELECT uuidv7(), u.id, 'Salles Réunies', '+213550000001', now(), now()
    FROM users u WHERE u.role = 'PRO'
  `);
  await sql(`
    INSERT INTO venues (id, owner_id, city_id, slug, name_fr, name_ar, capacity_max,
                        base_price_cents, publication_status, created_at, updated_at)
    SELECT uuidv7(), p.id, c.id, 'salle-test', 'Salle test', 'قاعة', 300,
           150000000, 'PUBLISHED', now(), now()
    FROM pro_profiles p CROSS JOIN cities c LIMIT 1
  `);
  await sql(`
    INSERT INTO quotes (id, venue_id, status, version, chain_id, event_date, guests,
                        base_price_cents, services_total_cents, total_cents, deposit_cents,
                        lines, sent_at, created_at)
    SELECT uuidv7(), v.id,
           (CASE WHEN g.i = 1 THEN 'DRAFT' ELSE 'SENT' END)::"QuoteStatus",
           1, uuidv7(), current_date + g.i, 100,
           150000000, 0, 150000000, 45000000, '[]'::jsonb,
           CASE WHEN g.i = 1 THEN NULL ELSE now() - interval '2 days' END,
           now()
    FROM venues v CROSS JOIN generate_series(1, 3) AS g(i)
  `);

  // ⛔ UN DEVIS DONT L'AGRÉGAT EST FAUX — SEMÉ EXPRÈS (D282).
  // `total_cents` vaut `base + services + 100`. Rien ne l'empêche à ce stade :
  // `quotes_amounts_valid` ne regarde que les signes et `deposit <= total`. C'est
  // le trou que MD2 nommait, et que la cible 8 de `neutralize-s11b.py` a fait
  // OBSERVER le 08/09 — des lignes incohérentes entrées en base, 36 fichiers
  // d'intégration verts.
  //
  // ⚠ IL EST `SENT`, ET CE N'EST PAS INDIFFÉRENT — MESURÉ, PAS SUPPOSÉ (D282).
  // Mon premier jet le posait en `DRAFT` sans `sent_at`, c'est-à-dire sur LA
  // ligne exacte que la garde R4 met à jour plus bas. La neutralisation de la
  // migration l'a montré : sous mutation, la contrainte existante refusait cet
  // `UPDATE`, et la campagne rendait DEUX rouges dont un collatéral. Une cible
  // qui produit deux rouges ne dit plus lequel mesure quoi (D209, « mesure
  // confondue »). Le devis violant est donc tenu à l'écart des lignes que les
  // autres gardes manipulent.
  await sql(`
    INSERT INTO quotes (id, venue_id, status, version, chain_id, event_date, guests,
                        base_price_cents, services_total_cents, total_cents, deposit_cents,
                        lines, sent_at, created_at)
    SELECT uuidv7(), v.id, 'SENT'::"QuoteStatus", 1, uuidv7(), current_date + 40, 100,
           150000000, 0, 150000100, 45000000, '[]'::jsonb, now() - interval '3 days', now()
      FROM venues v LIMIT 1
  `);

  // ⚠ UN des deux devis `SENT` reçoit une RÉSERVATION, et c'est ce qui rend le
  // test capable de mesurer quoi que ce soit. Le critère de D166 est
  // `booking_id IS NULL` : sans une ligne de chaque côté, un `UPDATE` sans
  // clause `WHERE` — le défaut exact que la migration doit éviter — passerait
  // parfaitement vert.
  await sql(`
    INSERT INTO bookings (id, venue_id, quote_id, source, status, payment_method,
                          event_date, starts_at, ends_at, guests,
                          base_price_cents, services_total_cents, total_cents, deposit_cents,
                          contact_first_name, contact_last_name, contact_phone, created_at, updated_at)
    SELECT uuidv7(), q.venue_id, q.id, 'WALK_IN', 'PENDING', 'CASH',
           q.event_date, q.event_date::timestamptz, q.event_date::timestamptz + interval '6 hours', q.guests,
           q.base_price_cents, q.services_total_cents, q.total_cents, q.deposit_cents,
           'Amina', 'Bensalem', '+213550000001', now(), now()
      FROM quotes q
     WHERE q.status = 'SENT'
     ORDER BY q.event_date
     LIMIT 1
  `);

  // ⛔ UNE RÉSERVATION DONT L'AGRÉGAT EST FAUX — SEMÉE EXPRÈS (D282).
  // Même écart de 100 centimes, côté réservation. C'est CETTE ligne qui doit
  // arrêter la dernière migration : elle est la raison d'être du semis, et le
  // contrôle de validité posé plus bas vérifie qu'elle viole RÉELLEMENT — un
  // semis qui ne viole rien rendrait le rouge attendu sans objet.
  // ⚠ Statut PENDING : l'EXCLUDE ne porte que sur ACCEPTED/CONFIRMED, cette ligne
  // ne peut donc pas entrer en conflit de plage avec la précédente.
  //
  // ⛔ CE SEMIS A UNE DURÉE DE VIE, ET ELLE SE TERMINE AU PROCHAIN LOT QUI
  // AJOUTERA UNE MIGRATION (écrit d'avance, D282). Ces deux lignes ne peuvent
  // être insérées que TANT QUE la contrainte d'agrégat n'est pas encore posée —
  // c'est-à-dire tant que `20260909120000` ferme la marche. Dès qu'une migration
  // la suit, celle-ci s'applique en PRÉPARATION et la base REJETTE ce semis, tout
  // comme elle rejette aujourd'hui le semis à trois `PENDING` d'E3d-1.
  // ⇒ Ce n'est pas une négligence de ce lot : c'est le défaut de conception du
  // harnais, rapporté au backlog (D282). Il est écrit ICI pour que la session
  // suivante le lise AVANT de chercher la cause dans son propre code.
  // ⚠ VALEURS RELEVÉES DANS `pg_enum`, PAS ÉCRITES DE MÉMOIRE (D282) : mon
  // premier jet posait `source = 'ONLINE'` et la base a répondu
  // « invalid input value for enum "BookingSource" ». Les valeurs réelles sont
  // `BookingSource = CLIENT | WALK_IN` et `PaymentMethod = ONLINE | CASH` — deux
  // énumérations voisines dont UNE SEULE porte `ONLINE`.
  await sql(`
    INSERT INTO bookings (id, venue_id, source, status, payment_method,
                          event_date, starts_at, ends_at, guests,
                          base_price_cents, services_total_cents, total_cents, deposit_cents,
                          contact_first_name, contact_last_name, contact_phone, created_at, updated_at)
    SELECT uuidv7(), v.id, 'CLIENT', 'PENDING', 'ONLINE',
           current_date + 60, (current_date + 60)::timestamptz,
           (current_date + 60)::timestamptz + interval '6 hours', 100,
           150000000, 0, 150000100, 45000000,
           'Nadia', 'Cherif', '+213550000002', now(), now()
      FROM venues v LIMIT 1
  `);

  // ⛔ LE SEMIS À TROIS INTENTIONS « EN ATTENTE » EST RETIRÉ — ÉCRIT ICI, PAS
  // DISPARU (D282, patron exact du retrait de la sonde D166 au lot R4).
  //
  // CE QU'IL SEMAIT : trois `payments` PENDING sur la MÊME réservation, à la
  // MÊME microseconde — l'état d'un déploiement où la course d'E3d-1 a déjà eu
  // lieu, et le seul sur lequel son `CREATE UNIQUE INDEX` pouvait échouer.
  //
  // POURQUOI IL NE PEUT PLUS VIVRE : E3d-1 n'est plus la dernière migration.
  // Elle s'applique désormais pendant la PRÉPARATION, donc AVANT ce semis, et
  // son index unique partiel `payments_one_pending_per_booking` REJETTE la
  // deuxième ligne. Ce semis ne devient pas inutile : il devient IMPOSSIBLE.
  //
  // ⛔ CE QU'ON PERD, ET IL FAUT LE DIRE : plus rien ne mesure le NETTOYAGE
  // d'E3d-1 — le départage sur le couple `(created_at, id)`, et les doublons
  // EXPIRÉS plutôt que supprimés. Cette garantie n'a plus de base non vide à
  // doublons où se prouver, et elle n'en aura plus JAMAIS dans ce harnais.
  // ⇒ La regagner demande un harnais qui sème AVANT une migration CHOISIE, pas
  // avant la dernière — autre chose que B9/D123. Ce fichier le dit déjà pour la
  // sonde D166 : « à inscrire au backlog, pas à improviser ici ». Fait (D282).
  //
  // ⚠ UNE SEULE INTENTION SUBSISTE, sur la réservation cohérente : elle sert aux
  // comptes de lignes, plus au départage.
  await sql(`
    INSERT INTO payments (id, booking_id, amount_cents, discount_applied_cents, status, updated_at, created_at)
    SELECT uuidv7(), b.id, b.deposit_cents, 0, 'PENDING', now(), now()
      FROM bookings b WHERE b.quote_id IS NOT NULL
  `);
}

beforeAll(async () => {
  await recreerBase();
});

describe("B9 — la dernière migration sur une base NON VIDE (D123)", () => {
  it("prépare une base à l'avant-dernière migration, puis la sème", async () => {
    expect(migrationsOrdonnees().length).toBeGreaterThan(1);

    const toutes = migrationsOrdonnees();
    expect(toutes.includes(NOM_D282), "la migration de D282 a changé de nom ou disparu").toBe(true);
    await appliquerMigrations(toutes.slice(0, toutes.indexOf(NOM_D282)));

    await semerDonnees();
    const semees = await sql<{ n: string }>(`SELECT count(*)::text AS n FROM refresh_tokens`);
    expect(Number(semees[0]!.n)).toBe(12);
    const devis = await sql<{ n: string }>(`SELECT count(*)::text AS n FROM quotes`);
    // ⚠ QUATRE, ET NON TROIS DEPUIS D282 : le quatrième est le devis dont
    // l'agrégat est faux. Le compte est écrit en clair plutôt que `> 0` — un
    // semis qui perdrait une ligne se verrait ici, pas trois lots plus tard.
    expect(Number(devis[0]!.n), "sans devis semés, la migration s'appliquerait sur du vide").toBe(4);

    // ⚠ GARDE-FOU : sans lui, une erreur de préparation laisserait une base
    // DÉJÀ à jour, et le test suivant vérifierait une migration déjà appliquée
    // — vert, et sans objet.
    //
    // ⚠ IL A DÛ CHANGER DE SONDE **ET** DE PLACE. De sonde, parce que `sent_via`
    // est créée par l'AVANT-DERNIÈRE migration : à ce stade elle EXISTE
    // désormais, et l'ancienne assertion « la colonne est absente » aurait
    // échoué. La nouvelle migration ne crée AUCUN objet — elle trie des lignes —
    // donc la sonde porte sur son EFFET. De place, parce qu'un effet sur des
    // lignes ne se mesure qu'APRÈS le semis : posée avant, elle comptait zéro
    // sur une base vide et rendait le garde-fou impossible à satisfaire.
    //
    // ⚠ ET ELLE EXIGE LES DEUX CAS. `> 0` sur les SENT à trier ne suffirait pas
    // à prouver que le semis couvre aussi le SENT CONSERVÉ : sans lui, la clause
    // `NOT EXISTS` de la migration ne serait mesurée que d'un côté.
    // ⚠ TROISIÈME CHANGEMENT DE SONDE EN QUATRE LOTS, et ce n'est pas un défaut
    // du harnais : c'est ce qu'il coûte de rester honnête. Chaque sonde doit
    // décrire ce que fait LA dernière migration, et celle-ci change à chaque
    // lot. Elle a porté sur l'existence de `sent_via`, puis sur l'EFFET du tri
    // D166 — qui s'applique désormais pendant la PRÉPARATION, donc ne prouverait
    // plus rien ici. Q4 supprimant une colonne, la sonde redevient structurelle :
    // à l'avant-dernière migration, `valid_until` existe ENCORE.
    // ⚠ QUATRIÈME CHANGEMENT DE SONDE EN CINQ LOTS, et toujours pour la même
    // raison : la sonde doit décrire ce que fait LA dernière migration, et
    // celle-ci change à chaque lot. R4 ajoute `CANCELLED` au TYPE — donc à
    // l'avant-dernière migration, la valeur n'existe PAS encore.
    // ⚠ CINQUIÈME CHANGEMENT DE SONDE EN SIX LOTS, même raison que les quatre
    // précédents : la sonde décrit ce que fait LA dernière migration, et
    // celle-ci change à chaque lot. E3d-1 crée un index unique partiel — donc
    // à l'avant-dernière migration, il n'existe PAS.
    // ⚠ SIXIÈME CHANGEMENT DE SONDE EN SEPT LOTS (D282), même raison que les
    // cinq précédents : la sonde décrit ce que fait LA dernière migration, et
    // celle-ci change à chaque lot. L'ancienne portait sur l'index d'E3d-1, qui
    // s'applique désormais pendant la PRÉPARATION — il EXISTE ici, et la sonde
    // aurait rougi sans rien mesurer.
    // ⛔ CE N'EST PLUS UN ACCIDENT, C'EST UN DÉFAUT DE CONCEPTION du harnais :
    // rapporté au backlog comme tel, PAS corrigé ici (un seul lot à la fois).
    const contrainte = await sql<{ conname: string }>(`
      SELECT conname FROM pg_constraint WHERE conname = 'bookings_total_coherent'
    `);
    expect(
      contrainte,
      "la contrainte de D282 existe déjà : la dernière migration est appliquée, le test ne prouverait rien"
    ).toHaveLength(0);

    // ⛔ CONTRÔLE DE VALIDITÉ DU SEMIS — ET IL NE REMPLACE PAS LE ROUGE ATTENDU.
    // Posé sur arbitrage de Ko, avec son motif écrit : poser le prédicat à la
    // main et exiger que PostgreSQL refuse est VERT DÈS AUJOURD'HUI, avant
    // qu'aucune migration n'existe — un `ADD CONSTRAINT CHECK` sur une table
    // portant une ligne incohérente lève TOUJOURS. Ce contrôle mesure donc le
    // SEMIS, jamais la garantie.
    // ⇒ Sa vertu est unique et décisive : s'il devenait vert-muet — l'ajout
    // PASSE — c'est que plus rien ne viole, et le rouge de la migration plus bas
    // ne prouverait alors plus rien.
    const violantes = await sql<{ n: string }>(
      `SELECT count(*)::text AS n FROM bookings
        WHERE total_cents <> base_price_cents + services_total_cents`
    );
    expect(Number(violantes[0]!.n), "le semis ne porte AUCUNE ligne incohérente").toBeGreaterThan(0);

    let refus: (Error & { code?: string }) | null = null;
    try {
      await sql(
        `ALTER TABLE bookings ADD CONSTRAINT tmp_controle_semis_d282
           CHECK (total_cents = base_price_cents + services_total_cents)`
      );
    } catch (error) {
      refus = error as Error & { code?: string };
    }
    // ⚠ Le refus est attendu, donc rien n'est laissé derrière : une contrainte
    // rejetée n'est pas créée. Le nom `tmp_` ne survit à aucun cas de figure.
    expect(refus, "PostgreSQL a ACCEPTÉ la contrainte : le semis ne viole rien").not.toBeNull();
    expect(refus!.code, "refus obtenu, mais PAS par une violation de CHECK (23514)").toBe("23514");

    // ⚠ LA SONDE D166 A ÉTÉ RETIRÉE, ET C'EST DÉLIBÉRÉ (lot R4).
    // Elle exigeait `1` devis `SENT` après le semis, c'est-à-dire l'EFFET du
    // tri D166 sur les lignes semées. Or ce tri s'applique désormais pendant la
    // PRÉPARATION — donc sur une base encore VIDE, avant le semis. Il ne peut
    // plus rien trier, et `2` est la valeur juste. La garde survivait à son
    // objet : elle ne mesurait plus le tri, elle mesurait un monde disparu.
    // Le semis des deux cas `SENT` reste, lui : il sert au comptage de lignes
    // ci-dessous, comme l'annonce déjà le commentaire de `semerDonnees`.
  });

  it("⛔ D282 — la dernière migration REFUSE une base incohérente, et ne laisse RIEN", async () => {
    const avant = await sql<{ table_name: string; n: string }>(`
      SELECT 'users' AS table_name, count(*)::text AS n FROM users
      UNION ALL SELECT 'refresh_tokens', count(*)::text FROM refresh_tokens
      UNION ALL SELECT 'quotes', count(*)::text FROM quotes
      UNION ALL SELECT 'wilayas', count(*)::text FROM wilayas
      UNION ALL SELECT 'cities', count(*)::text FROM cities
      ORDER BY 1
    `);
    const revoquesAvant = await sql<{ n: string }>(
      `SELECT count(*)::text AS n FROM refresh_tokens WHERE revoked_at IS NOT NULL`
    );
    const envoyesAvant = await sql<{ n: string }>(
      `SELECT count(*)::text AS n FROM quotes WHERE sent_at IS NOT NULL`
    );

    // ⛔ C'EST ICI QUE LE LOT SE MESURE, ET LE ROUGE VIENT DE L'ABSENCE DE LA
    // MIGRATION — pas d'un prédicat qu'on poserait soi-même.
    // Tant que la contrainte d'agrégat n'est pas écrite, la dernière migration
    // s'applique sans broncher sur une base portant une réservation dont
    // `total <> base + services` : `erreur` reste nulle et CE TEST TOMBE. C'est
    // le rouge demandé, et il dit exactement ce qui manque.
    // ⚠ Une fois la migration écrite, le refus doit venir d'une VIOLATION DE
    // CHECK (SQLSTATE 23514) et NOMMER la contrainte — un refus obtenu pour une
    // autre raison (table absente, syntaxe) serait un vert creux déguisé en
    // rouge utile.
    let erreur: (Error & { code?: string }) | null = null;
    try {
      await appliquerMigrations([NOM_D282]);
    } catch (error) {
      erreur = error as Error & { code?: string };
    }
    expect(
      erreur,
      "la dernière migration s'est APPLIQUÉE sur une base portant une ligne incohérente"
    ).not.toBeNull();
    expect(erreur!.code, "refus obtenu, mais PAS par une violation de CHECK (23514)").toBe("23514");
    expect(
      erreur!.message,
      "le refus ne nomme pas la contrainte : impossible de dire ce qui a arrêté le déploiement"
    ).toContain("bookings_total_coherent");

    const apres = await sql<{ table_name: string; n: string }>(`
      SELECT 'users' AS table_name, count(*)::text AS n FROM users
      UNION ALL SELECT 'refresh_tokens', count(*)::text FROM refresh_tokens
      UNION ALL SELECT 'quotes', count(*)::text FROM quotes
      UNION ALL SELECT 'wilayas', count(*)::text FROM wilayas
      UNION ALL SELECT 'cities', count(*)::text FROM cities
      ORDER BY 1
    `);
    // ⛔ ET LA MIGRATION REFUSÉE NE LAISSE RIEN DERRIÈRE ELLE. C'est la seconde
    // moitié de la garantie, et elle vaut autant que la première : un fichier de
    // migration s'exécute dans une transaction implicite, donc un `ALTER TABLE`
    // rejeté doit rendre la base EXACTEMENT dans l'état où il l'a trouvée. Une
    // migration qui échoue à mi-course en ayant déjà supprimé quelque chose est
    // le cas que `AGENTS.md` décrit sur `migrate dev` — « ce qu'elle a supprimé
    // AVANT l'échec n'est pas rendu ».
    // ⚠ Une migration qui recrée une table au lieu de l'altérer se voit aussi
    // ICI, et nulle part ailleurs dans le dépôt.
    expect(apres).toEqual(avant);

    // Les états antérieurs sont préservés : une reprise de données involontaire
    // (un `UPDATE` de trop dans la migration) se verrait sur ce compte.
    const revoquesApres = await sql<{ n: string }>(
      `SELECT count(*)::text AS n FROM refresh_tokens WHERE revoked_at IS NOT NULL`
    );
    expect(revoquesApres).toEqual(revoquesAvant);

    // ⚠ L'ENTONNOIR NE DOIT PAS BOUGER. Q4 supprime une colonne sans rapport
    // avec lui ; si ce compte changeait, c'est que la migration a fait autre
    // chose que ce qu'elle annonce.
    const envoyesApres = await sql<{ n: string }>(
      `SELECT count(*)::text AS n FROM quotes WHERE sent_at IS NOT NULL`
    );
    expect(envoyesApres).toEqual(envoyesAvant);

    // ⛔ ET AUCUNE DES DEUX CONTRAINTES N'A SURVÉCU À L'ÉCHEC. Si celle des
    // devis était posée pendant que celle des réservations tombe, la base
    // sortirait à moitié migrée — l'état qu'aucune reprise ne sait diagnostiquer.
    const posees = await sql<{ conname: string }>(`
      SELECT conname FROM pg_constraint
       WHERE conname IN ('bookings_total_coherent', 'quotes_total_coherent')
    `);
    expect(posees, "une contrainte a survécu à une migration refusée").toHaveLength(0);
  });

  it("⚠ E3d-1 — l'index EXISTE ; son départage n'est plus mesurable ici (D282)", async () => {
    // ⚠ CE COMMENTAIRE ÉTAIT EXACT JUSQU'AU 09/09/2026, IL NE L'EST PLUS QU'À
    // MOITIÉ (D282). Il disait : « c'est la VRAIE migration qui s'applique, sur
    // des données semées, par le même chemin qu'en production ; si son nettoyage
    // ne départage pas complètement, le `CREATE UNIQUE INDEX` échoue et ce test
    // tombe ». ⛔ La seconde moitié est morte avec le semis à doublons : E3d-1
    // s'applique désormais en PRÉPARATION, sur une table `payments` vide, donc
    // son `CREATE UNIQUE INDEX` ne peut plus échouer ici quoi qu'il arrive.
    // ⚠ CE QUI RESTE VRAI, et c'est pour cela que le test survit : c'est bien la
    // VRAIE migration qui pose cet index, pas un `CREATE INDEX` écrit à la main
    // dans un test — ce que `payment-intent-race` ne peut pas dire. La FORME de
    // l'index reste donc mesurée par le chemin de production ; son EFFET, non.
    const idxPaiement = await sql<{ indexdef: string }>(`
      SELECT indexdef FROM pg_indexes WHERE indexname = 'payments_one_pending_per_booking'
    `);
    expect(idxPaiement, "l'index de E3d-1 n'a pas été créé").toHaveLength(1);
    expect(idxPaiement[0]!.indexdef).toContain("UNIQUE");
    expect(idxPaiement[0]!.indexdef).toContain("PENDING");

    // ⛔ TROIS ASSERTIONS ONT ÉTÉ RETIRÉES ICI LE 09/09/2026 (D282), PAR ÉCRIT ET
    // NON PAR SOURDINE — patron du retrait de la sonde D166 au lot R4.
    //
    // CE QU'ELLES MESURAIENT : le NETTOYAGE d'E3d-1 sur une base ayant déjà
    // couru — `1` intention survivante (le départage sur le couple
    // `(created_at, id)`, nécessaire parce que trois lignes partageaient la même
    // microseconde), `2` doublons EXPIRÉS et non supprimés (un `DELETE` au lieu
    // d'un `UPDATE` effacerait des traces de paiement), `3` lignes au total
    // (aucune disparue).
    //
    // POURQUOI ELLES NE MESURENT PLUS RIEN : E3d-1 n'est plus la dernière
    // migration. Elle s'applique pendant la PRÉPARATION, sur une table
    // `payments` encore VIDE — son nettoyage n'a plus rien à départager, et son
    // index rend le semis à doublons impossible (voir `semerDonnees`). Les
    // garder les rendrait vertes en ne mesurant rien : c'est le vert creux que
    // ce fichier existe pour attraper.
    //
    // ⛔ CE N'EST PAS UN NETTOYAGE, C'EST UNE PERTE, ET ELLE EST DÉFINITIVE DANS
    // CE HARNAIS. La garantie de nettoyage d'E3d-1 n'aura plus jamais de base
    // non vide à doublons où se prouver. Ce qui la regagnerait — semer avant une
    // migration CHOISIE plutôt qu'avant la dernière — est autre chose que
    // B9/D123 : rapporté au backlog (D282), pas improvisé ici.
    // ⚠ Ce qui reste mesuré ci-dessus est la FORME de l'index (unique, partiel
    // sur PENDING), pas l'effet de son nettoyage. Les deux ne se remplacent pas.
  });

  it("⚠ Q4 — la colonne a disparu, et RIEN d'autre", async () => {
    const colonne = await sql<{ column_name: string }>(`
      SELECT column_name FROM information_schema.columns
       WHERE table_name = 'quotes' AND column_name = 'valid_until'
    `);
    expect(colonne, "valid_until survit : le DROP COLUMN n'a pas eu lieu").toHaveLength(0);

    // ⚠ LES DEUX INDEX PARTIELS RESTENT, et l'assertion le fige. D165 les
    // inscrivait à ce lot ; ils y ont échappé pour deux raisons distinctes.
    // `quotes_one_sent_per_chain` contraint encore les lignes héritées de D166
    // et sert de TÉMOIN — le voir tomber signale un `prisma migrate dev` égaré,
    // lequel emporterait aussi l'anti-double-booking et la FK composite B2.
    // `quotes_one_accepted_per_chain` va REDEVENIR actif avec E3.
    const idx = await sql<{ indexname: string }>(`
      SELECT indexname FROM pg_indexes
       WHERE indexname IN ('quotes_one_sent_per_chain', 'quotes_one_accepted_per_chain')
       ORDER BY indexname
    `);
    expect(idx.map((r) => r.indexname)).toEqual([
      "quotes_one_accepted_per_chain",
      "quotes_one_sent_per_chain"
    ]);

    // ⚠ ET LE VERSIONNEMENT EST INTACT. D165 condamnait `chain_id`, `version` et
    // `parent_quote_id` avec `valid_until` ; la DÉCISION A les a retirées de ce
    // lot. Les voir disparaître signifierait qu'une migration a suivi la
    // doctrine périmée plutôt que la décision.
    const versionnement = await sql<{ column_name: string }>(`
      SELECT column_name FROM information_schema.columns
       WHERE table_name = 'quotes' AND column_name IN ('chain_id', 'version', 'parent_quote_id')
       ORDER BY column_name
    `);
    expect(versionnement.map((r) => r.column_name)).toEqual(["chain_id", "parent_quote_id", "version"]);
  });

  it("⚠ R4 — un BROUILLON JAMAIS REMIS peut être clos : les DEUX défauts sont fermés", async () => {
    // Deux défauts empilés fermés par deux migrations, et cette garde les
    // mesure ensemble parce qu'ils se manifestaient par le MÊME 500 :
    //   1. `CANCELLED` absent du type PostgreSQL (22P02) ;
    //   2. `quotes_sent_at_coherent` refusant un CANCELLED sans `sent_at`.
    const labels = await sql<{ labels: string }>(`
      SELECT string_agg(e.enumlabel, ',' ORDER BY e.enumsortorder) AS labels
        FROM pg_type t JOIN pg_enum e ON e.enumtypid = t.oid
       WHERE t.typname = 'QuoteStatus'
    `);
    expect(labels[0]!.labels.split(","), "défaut 1 — le type ignore encore CANCELLED").toContain("CANCELLED");

    // ⚠ PRÉSENT NE SUFFIT PAS. On ÉCRIT la valeur, et sur LE cas qui tombait :
    // le devis semé en DRAFT a `sent_at` NUL — un brouillon jamais remis, ce
    // que la borne d'origine tenait pour impossible. Écrire sur une ligne
    // « propre » aurait laissé le second défaut intact et la garde verte.
    const brouillons = await sql<{ n: string }>(
      `SELECT count(*)::text AS n FROM quotes WHERE status = 'DRAFT' AND sent_at IS NULL`
    );
    expect(Number(brouillons[0]!.n), "sans brouillon NON REMIS semé, cette garde ne mesure rien").toBeGreaterThan(0);

    await sql(`UPDATE quotes SET status = 'CANCELLED' WHERE status = 'DRAFT' AND sent_at IS NULL`);
    const clos = await sql<{ n: string }>(
      `SELECT count(*)::text AS n FROM quotes WHERE status = 'CANCELLED' AND sent_at IS NULL`
    );
    expect(Number(clos[0]!.n), "défaut 2 — le CHECK refuse encore la clôture d'un brouillon").toBeGreaterThan(0);
  });

  // ⚠ LA GARDE D166 A ÉTÉ RETIRÉE ICI AU LOT R4, PAR ÉCRIT ET NON PAR SOURDINE.
  //
  // Elle mesurait l'effet du tri D166 sur des lignes semées : `1` SENT conservé
  // (celui qui adosse une réservation), `2` redevenus DRAFT. Ce que ce harnais
  // mesure, c'est la DERNIÈRE migration appliquée à une base non vide — et
  // D166 a cessé d'être la dernière. Elle s'exécute désormais pendant la
  // préparation, sur une base encore VIDE : elle ne trie plus rien, et la
  // garde exigeait un écart que plus aucune migration ne produit.
  //
  // Elle a été mise en `skip` un instant pendant ce lot : c'était une erreur.
  // Une garde en sourdine se lit comme une garde, se compte comme un fichier,
  // et ne mesure rien — le pire des trois états. L'objet a disparu, la garde
  // part avec lui.
  //
  // ⚠ CE QU'ON PERD, et il faut le dire : plus rien ne vérifie que la clause
  // `NOT EXISTS` de D166 épargne les devis convertis. Le regagner demanderait
  // un harnais qui sème AVANT une migration choisie, pas avant la dernière —
  // autre chose que B9/D123. À inscrire au backlog, pas à improviser ici.

  it("les objets du lot PRÉCÉDENT n'ont pas bougé, et aucun canal n'a été inventé", async () => {
    const colonne = await sql<{ is_nullable: string; data_type: string }>(
      `SELECT is_nullable, data_type FROM information_schema.columns
        WHERE table_name = 'quotes' AND column_name = 'sent_via'`
    );
    expect(colonne).toHaveLength(1);
    expect(colonne[0]!.is_nullable).toBe("YES");
    expect(colonne[0]!.data_type).toBe("text");

    // ⚠ AUCUNE REPRISE DE DONNÉES, ET C'EST LA DÉCISION LA PLUS VISIBLE DU LOT.
    // Les devis conservés en `SENT` gardent un canal NUL, donc SORTENT du
    // nouvel entonnoir (D162 compte sur `sent_via`). L'indicateur repart de
    // zéro. On ne sait pas par quoi ces devis sont partis, et le deviner
    // produirait un entonnoir qui a l'air juste — le pire des deux (D168).
    const remplis = await sql<{ n: string }>(`SELECT count(*)::text AS n FROM quotes WHERE sent_via IS NOT NULL`);
    expect(Number(remplis[0]!.n), "la migration a inventé un canal sur des devis anciens").toBe(0);

    // Le CHECK, invisible de Prisma : sans lui, une chaîne vide passerait pour
    // un canal et fausserait le dénominateur sans jamais lever d'erreur.
    const check = await sql<{ conname: string }>(
      `SELECT conname FROM pg_constraint WHERE conname = 'quotes_sent_via_not_blank'`
    );
    expect(check).toHaveLength(1);
    await expect(
      sql(`UPDATE quotes SET sent_via = '   ' WHERE sent_at IS NOT NULL`)
    ).rejects.toThrow();
  });

  it("⚠ l'index partiel des SENT tient encore — la migration ne l'a pas emporté", async () => {
    // `quotes_one_sent_per_chain` devient INERTE (plus rien n'écrit SENT) mais
    // ne tombe qu'en Q4 (D165). Le voir disparaître ici signalerait qu'un
    // `prisma migrate dev` s'est glissé dans le dépôt.
    const idx = await sql<{ indexname: string }>(
      `SELECT indexname FROM pg_indexes WHERE indexname = 'quotes_one_sent_per_chain'`
    );
    expect(idx, "index partiel disparu : un migrate dev est passé par là").toHaveLength(1);
  });
});

// ══ RANG 39 (D333, L35-3) — LA NUMÉROTATION, SUR UNE BASE NON VIDE (D123) ═════════════════════════════════════════════════════════════════════════════
// Les deux migrations du lot (`venue_number`, `quote_reference`) suivent celle de D282. Le semis de D282 (des lignes d'agrégat FAUX) ne peut plus vivre « avant la dernière migration » :
// D282 s'applique désormais pendant la PRÉPARATION de CES tests-ci. Ce bloc commence donc par RENDRE COHÉRENTES les deux lignes fautives, applique D282 (qui doit ALORS passer — un
// second cas, jamais mesuré), sème les salles et les devis du lot, puis applique les migrations de numérotation UNE PAR UNE.
// ⚠ L'ATTENDU EST DÉRIVÉ DU SEMIS, par un algorithme écrit ICI et indépendant du SQL de la migration (un `row_number()` recopié se validerait lui-même) : l'ordre `created_at, id`,
// l'année d'ALGER (UTC + 1) de la date de création, le départage par identifiant sur des dates identiques.

/** L'année d'Alger d'un instant (D48 : UTC + 1, sans heure d'été) — l'algorithme du TEST, volontairement distinct de `algiersYear` et du SQL de la migration. */
const anneeAlger = (instant: Date): number => new Date(instant.getTime() + 3_600_000).getUTCFullYear();

describe("L35-3 — la numérotation des salles et des devis sur une base NON VIDE", () => {
  interface SalleSemee { id: string; slug: string; creeLe: string; supprimee: boolean }
  interface DevisSeme { id: string; salle: string; creeLe: string; chaine: string | null; version: number }
  const ID = (n: number) => `018f0000-0000-7000-8000-${String(n).padStart(12, "0")}`;
  // Trois salles (dont une SUPPRIMÉE) ; deux ont la MÊME date de création (le départage se fait par identifiant, et l'identifiant le plus PETIT est écrit en DEUXIÈME exprès : un
  // départage oublié ou inversé s'y verrait).
  const SALLES: SalleSemee[] = [
    { id: ID(300), slug: "s-la-plus-ancienne", creeLe: "2026-01-10T09:00:00Z", supprimee: true },
    { id: ID(902), slug: "s-egalite-b", creeLe: "2026-03-01T08:00:00Z", supprimee: false },
    { id: ID(901), slug: "s-egalite-a", creeLe: "2026-03-01T08:00:00Z", supprimee: false }
  ];
  // Les devis : têtes (version 1, `chaine` = null ⇒ chain_id = id) et révisions. Dates aux BORNES de l'année d'Alger : 22 h 59 UTC (2026) et 23 h 00 UTC (2027) le 31/12 ; deux têtes à la
  // même seconde (départage par id) ; une chaîne de trois versions dont la v2 est écrite l'année SUIVANTE.
  const DEVIS: DevisSeme[] = [
    { id: ID(1002), salle: ID(901), creeLe: "2026-12-31T22:59:59Z", chaine: null, version: 1 },
    { id: ID(1001), salle: ID(901), creeLe: "2026-12-31T22:59:59Z", chaine: null, version: 1 },
    { id: ID(1003), salle: ID(901), creeLe: "2026-12-31T23:00:00Z", chaine: null, version: 1 },
    { id: ID(1004), salle: ID(901), creeLe: "2026-05-04T10:00:00Z", chaine: null, version: 1 },
    { id: ID(1005), salle: ID(901), creeLe: "2027-01-10T10:00:00Z", chaine: ID(1004), version: 2 },
    { id: ID(1006), salle: ID(901), creeLe: "2027-02-10T10:00:00Z", chaine: ID(1004), version: 3 },
    { id: ID(1007), salle: ID(902), creeLe: "2026-06-01T10:00:00Z", chaine: null, version: 1 },
    { id: ID(1008), salle: ID(300), creeLe: "2026-02-01T10:00:00Z", chaine: null, version: 1 }
  ];
  let suite: string[] = [];

  it("prépare : rend cohérentes les deux lignes fautives de D282, applique D282 (qui PASSE désormais), sème les salles et les devis du lot", async () => {
    const toutes = migrationsOrdonnees();
    const i282 = toutes.indexOf(NOM_D282);
    suite = toutes.slice(i282 + 1);
    // ⛔ Rang 44 (D341) : la migration de L36-3a-1 (`staff_layer`) SUIT celle de L36-2 ; elle est mesurée par son propre bloc, en bas de ce fichier — et ce bloc-ci n'en applique aucune.
    // ⛔ Rang 43 (D339) : la migration de L36-2 (`quote_unofficial_draft`) SUIT celle de L36-1 ; elle est mesurée par son propre bloc, en bas de ce fichier — et ce bloc-ci n'en applique aucune.
    // ⛔ Rang 42 (D337) : la migration de L36-1 (`booking_contact_phone_optional`) SUIT celle de L35-4 ; elle est mesurée par son propre bloc, en bas de ce fichier — et ce bloc-ci n'en applique aucune.
    // ⛔ Rang 41 (D336) : la migration de L35-4 (`pro_client_records`) SUIT celles de L35-3 — elle est mesurée par son propre bloc, en bas de ce fichier ; ce bloc-ci n'applique que `suite[0]` et `suite[1]`.
    // ⚠ `expect.soft` : le test ROUGIT si un lot de plus arrive, mais la préparation CONTINUE — sinon M-A et M-B, dont le comportement ne change pas, tomberaient en cascade.
    // ⛔ Rang 71 (D369) : la migration de L36-3c (`staff_session_pin_secret_rotated`) SUIT celle de L36-3a-1 ; elle est mesurée par son propre bloc, en bas de ce fichier — et ce bloc-ci n'en applique aucune.
    expect.soft(suite.map((n) => n.replace(/^\d+_/u, "")), "les migrations qui SUIVENT D282 sont celles de L35-3, de L35-4, de L36-1, de L36-2, de L36-3a-1, de L36-3c puis de MFA-1 : un lot de plus doit re-pointer ce bloc").toEqual(["venue_number", "quote_reference", "pro_client_records", "booking_contact_phone_optional", "quote_unofficial_draft", "staff_layer", "staff_session_pin_secret_rotated", "admin_mfa"]);

    // D282 refusait l'agrégat faux (test précédent) : on rend les deux lignes cohérentes, puis on l'applique — le chemin FAVORABLE, que ce fichier n'avait jamais joué.
    await sql(`UPDATE bookings SET total_cents = base_price_cents + services_total_cents WHERE total_cents <> base_price_cents + services_total_cents`);
    await sql(`UPDATE quotes SET total_cents = base_price_cents + services_total_cents WHERE total_cents <> base_price_cents + services_total_cents`);
    await appliquerMigrations([NOM_D282]);
    const posees = await sql<{ conname: string }>(`SELECT conname FROM pg_constraint WHERE conname IN ('bookings_total_coherent', 'quotes_total_coherent') ORDER BY conname`);
    expect(posees.map((r) => r.conname), "D282 s'est appliquée sur une base cohérente").toEqual(["bookings_total_coherent", "quotes_total_coherent"]);

    // Le semis du lot : on SUPPRIME les salles et devis du semis général (ils ne portent pas les dates voulues), puis on sème les nôtres.
    await sql(`DELETE FROM payments; DELETE FROM bookings; DELETE FROM quotes; DELETE FROM venues;`);
    for (const s of SALLES) {
      await sql(
        `INSERT INTO venues (id, owner_id, city_id, slug, name_fr, name_ar, capacity_max, base_price_cents, publication_status, created_at, updated_at, deleted_at)
         SELECT $1::uuid, p.id, c.id, $2, 'Salle', 'قاعة', 300, 150000000, 'PUBLISHED', $3::timestamptz, $3::timestamptz, CASE WHEN $4::boolean THEN now() ELSE NULL END
           FROM pro_profiles p CROSS JOIN cities c LIMIT 1`,
        [s.id, s.slug, s.creeLe, s.supprimee]
      );
    }
    for (const d of DEVIS) {
      await sql(
        `INSERT INTO quotes (id, venue_id, status, version, chain_id, parent_quote_id, event_date, guests, base_price_cents, services_total_cents, total_cents, deposit_cents, lines, created_at)
         VALUES ($1::uuid, $2::uuid, 'DRAFT', $3, COALESCE($4::uuid, $1::uuid), $4::uuid, current_date + 30, 100, 150000000, 0, 150000000, 45000000, '[]'::jsonb, $5::timestamptz)`,
        [d.id, d.salle, d.version, d.chaine, d.creeLe]
      );
    }
    const n = await sql<{ salles: string; devis: string; supprimees: string }>(
      `SELECT (SELECT count(*) FROM venues)::text AS salles, (SELECT count(*) FROM quotes)::text AS devis, (SELECT count(*) FROM venues WHERE deleted_at IS NOT NULL)::text AS supprimees`
    );
    expect(n[0], "sans salles (dont une SUPPRIMÉE) ni devis semés, la migration s'appliquerait sur du vide").toEqual({ salles: String(SALLES.length), devis: String(DEVIS.length), supprimees: "1" });
    // garde-fou : les migrations du lot ne sont PAS encore appliquées
    const colonne = await sql(`SELECT 1 FROM information_schema.columns WHERE table_name = 'venues' AND column_name = 'number'`);
    expect(colonne, "la colonne `number` existe déjà : le test ne prouverait rien").toHaveLength(0);
  });

  it("⛔ M-A — toutes les salles, SUPPRIMÉES comprises, sont numérotées dans l'ordre de création, départage par identifiant ; la séquence repart du maximum", async () => {
    await appliquerMigrations([suite[0]!]);
    const attendu = [...SALLES]
      .sort((a, b) => new Date(a.creeLe).getTime() - new Date(b.creeLe).getTime() || (a.id < b.id ? -1 : 1))
      .map((s, i) => ({ id: s.id, number: i + 1 }));
    const lu = await sql<{ id: string; number: number }>(`SELECT id, number FROM venues ORDER BY number`);
    expect(lu.map((r) => ({ id: r.id, number: r.number }))).toEqual(attendu);
    // la salle supprimée porte bien un numéro, et c'est le premier (la plus ancienne)
    expect(attendu[0]!.id).toBe(ID(300));
    // …et l'égalité de dates est départagée par l'identifiant : 901 avant 902, alors que 902 est écrit avant dans le semis
    expect(attendu.map((a) => a.id)).toEqual([ID(300), ID(901), ID(902)]);

    // la séquence repart du MAXIMUM : la prochaine salle prend max + 1, sans heurter une salle existante
    // `resolves` : un `setval` en retard ferait entrer la salle neuve en collision (23505) ; sous `resolves` ce refus est une ASSERTION, pas une erreur de requête (D305).
    await expect(
      sql(
        `INSERT INTO venues (id, owner_id, city_id, slug, name_fr, name_ar, capacity_max, base_price_cents, publication_status, created_at, updated_at)
         SELECT uuidv7(), owner_id, city_id, 'neuve', 'Neuve', 'جديدة', 100, 100, 'PUBLISHED', now(), now() FROM venues LIMIT 1`
      )
    ).resolves.toBeDefined();
    const neuve = await sql<{ number: number }>(`SELECT number FROM venues WHERE slug = 'neuve'`);
    expect(neuve[0]!.number).toBe(SALLES.length + 1);
    await sql(`DELETE FROM venues WHERE slug = 'neuve'`);

    // les garanties : NOT NULL, défaut, unicité, immuabilité
    const col = await sql<{ is_nullable: string; column_default: string | null }>(`SELECT is_nullable, column_default FROM information_schema.columns WHERE table_name = 'venues' AND column_name = 'number'`);
    expect(col[0]!.is_nullable).toBe("NO");
    expect(col[0]!.column_default ?? "").toContain("venue_number_seq");
    await expect(sql(`UPDATE venues SET number = number + 100`)).rejects.toThrow(/immuable/iu);
  });

  it("⛔ M-B — les devis existants sont numérotés par (salle, ANNÉE D'ALGER) dans l'ordre de création ; les révisions recopient leur tête ; les compteurs valent le maximum", async () => {
    await appliquerMigrations([suite[1]!]);
    const tetes = DEVIS.filter((d) => d.version === 1);
    const groupes = new Map<string, DevisSeme[]>();
    for (const d of tetes) {
      const cle = `${d.salle}|${anneeAlger(new Date(d.creeLe))}`;
      groupes.set(cle, [...(groupes.get(cle) ?? []), d]);
    }
    const attendu = new Map<string, { annee: number; numero: number }>();
    for (const [cle, liste] of groupes) {
      liste.sort((a, b) => new Date(a.creeLe).getTime() - new Date(b.creeLe).getTime() || (a.id < b.id ? -1 : 1));
      liste.forEach((d, i) => attendu.set(d.id, { annee: Number(cle.split("|")[1]), numero: i + 1 }));
    }
    for (const d of DEVIS.filter((x) => x.version > 1)) attendu.set(d.id, attendu.get(d.chaine!)!);

    const lu = await sql<{ id: string; reference_year: number; reference_number: number }>(`SELECT id, reference_year, reference_number FROM quotes`);
    const obtenu = new Map(lu.map((r) => [r.id, { annee: r.reference_year, numero: r.reference_number }]));
    expect(Object.fromEntries(obtenu)).toEqual(Object.fromEntries(attendu));

    // les cas qui comptent, nommés (l'attendu ci-dessus les contient, ceci les rend lisibles à l'échec)
    expect(obtenu.get(ID(1001)), "à égalité de date : l'identifiant le plus petit prend le numéro le plus petit").toEqual({ annee: 2026, numero: 2 });
    expect(obtenu.get(ID(1002))).toEqual({ annee: 2026, numero: 3 });
    expect(obtenu.get(ID(1003)), "23 h 00 UTC le 31/12 est déjà l'ANNÉE SUIVANTE à Alger").toEqual({ annee: 2027, numero: 1 });
    expect(obtenu.get(ID(1005)), "une révision écrite l'année suivante garde l'année de sa tête").toEqual(obtenu.get(ID(1004)));
    expect(obtenu.get(ID(1006))).toEqual(obtenu.get(ID(1004)));

    // les compteurs = le maximum par (salle, année) ; une ligne par groupe, et AUCUNE de plus
    const compteurs = await sql<{ venue_id: string; year: number; last_number: number }>(`SELECT venue_id, year, last_number FROM quote_number_counters ORDER BY venue_id, year`);
    const maxi = new Map<string, number>();
    for (const [id, v] of attendu) {
      const d = DEVIS.find((x) => x.id === id)!;
      if (d.version !== 1) continue;
      const cle = `${d.salle}|${v.annee}`;
      maxi.set(cle, Math.max(maxi.get(cle) ?? 0, v.numero));
    }
    expect(compteurs.map((c) => `${c.venue_id}|${c.year}|${c.last_number}`)).toEqual([...maxi].map(([cle, m]) => `${cle}|${m}`).sort());

    // les garanties : NOT NULL, unicité de la première version, clé composite vers la tête
    const nonNul = await sql<{ column_name: string; is_nullable: string }>(`SELECT column_name, is_nullable FROM information_schema.columns WHERE table_name = 'quotes' AND column_name IN ('reference_year', 'reference_number') ORDER BY 1`);
    expect(nonNul.map((c) => c.is_nullable)).toEqual(["NO", "NO"]);
    const gardes = await sql<{ conname: string }>(`SELECT conname FROM pg_constraint WHERE conrelid = 'quotes'::regclass AND conname IN ('quotes_chain_head_fkey', 'quotes_head_reference_key') ORDER BY 1`);
    expect(gardes.map((g) => g.conname)).toEqual(["quotes_chain_head_fkey", "quotes_head_reference_key"]);
    const idx = await sql<{ indexdef: string }>(`SELECT indexdef FROM pg_indexes WHERE indexname = 'quotes_reference_head_unique'`);
    expect(idx).toHaveLength(1);
    expect(idx[0]!.indexdef).toContain("UNIQUE");
    expect(idx[0]!.indexdef).toMatch(/WHERE \(?\(?version = 1/u);
  });

  it("⛔ la migration de numérotation des devis LÈVE si une ligne resterait sans numéro (une révision orpheline) — et ne laisse RIEN derrière elle", async () => {
    // On repart d'une base RECRÉÉE, migrée jusqu'à AVANT la numérotation des salles, avec UNE révision dont la tête n'existe pas.
    await recreerBase();
    const toutes = migrationsOrdonnees();
    await appliquerMigrations(toutes.slice(0, toutes.indexOf(suite[0]!)));
    await sql(`INSERT INTO wilayas (id, code, name_fr, name_ar) VALUES (uuidv7(), 16, 'Alger', 'الجزائر')`);
    await sql(`INSERT INTO cities (id, wilaya_id, name_fr, name_ar, lat, lng) SELECT uuidv7(), id, 'Hydra', 'حيدرة', 36.7, 3.0 FROM wilayas`);
    await sql(`INSERT INTO users (id, email, password_hash, role, status, email_verified_at, locale, created_at, updated_at) VALUES (uuidv7(), 'p@example.dz', '$argon2id$fake', 'PRO', 'ACTIVE', now(), 'fr', now(), now())`);
    await sql(`INSERT INTO pro_profiles (id, user_id, business_name, phone, created_at, updated_at) SELECT uuidv7(), id, 'P', '+213550000001', now(), now() FROM users`);
    await sql(`INSERT INTO venues (id, owner_id, city_id, slug, name_fr, name_ar, capacity_max, base_price_cents, publication_status, created_at, updated_at) SELECT uuidv7(), p.id, c.id, 's', 'S', 'ق', 100, 100, 'PUBLISHED', now(), now() FROM pro_profiles p CROSS JOIN cities c LIMIT 1`);
    await sql(
      `INSERT INTO quotes (id, venue_id, status, version, chain_id, event_date, guests, base_price_cents, services_total_cents, total_cents, deposit_cents, lines)
       SELECT uuidv7(), v.id, 'DRAFT', 1, uuidv7(), current_date + 5, 100, 150000000, 0, 150000000, 45000000, '[]'::jsonb FROM venues v LIMIT 1`
    );
    // …et une révision ORPHELINE : sa tête (`chain_id`) n'existe pas ; son parent, lui, existe (le `CHECK` exige un parent à toute version ≥ 2).
    await sql(
      `INSERT INTO quotes (id, venue_id, status, version, chain_id, parent_quote_id, event_date, guests, base_price_cents, services_total_cents, total_cents, deposit_cents, lines)
       SELECT uuidv7(), q.venue_id, 'DRAFT', 2, uuidv7(), q.id, current_date + 5, 100, 150000000, 0, 150000000, 45000000, '[]'::jsonb FROM quotes q WHERE q.version = 1 LIMIT 1`
    );
    await appliquerMigrations([suite[0]!]);
    const avant = await sql<{ n: string }>(`SELECT count(*)::text AS n FROM quotes`);
    let erreur: Error | null = null;
    try {
      await appliquerMigrations([suite[1]!]);
    } catch (e) {
      erreur = e as Error;
    }
    expect(erreur, "la migration s'est APPLIQUÉE avec une révision sans tête : une ligne resterait sans numéro").not.toBeNull();
    const apres = await sql<{ n: string }>(`SELECT count(*)::text AS n FROM quotes`);
    expect(apres).toEqual(avant);
    const colonne = await sql(`SELECT 1 FROM information_schema.columns WHERE table_name = 'quotes' AND column_name = 'reference_number'`);
    expect(colonne, "la migration refusée a laissé une colonne derrière elle").toHaveLength(0);
    const table = await sql(`SELECT 1 FROM information_schema.tables WHERE table_name = 'quote_number_counters'`);
    expect(table, "la migration refusée a laissé la table des compteurs").toHaveLength(0);
  });
});


describe("⛔ L35-4 (D336, MD-13) — la fiche client et la copie du nom sur une base NON VIDE", () => {
  const NOM = "pro_client_records";
  let derniere = "";
  const colonnesDuDevis = `SELECT id, status, version, chain_id, parent_quote_id, total_cents, deposit_cents, reference_year, reference_number, client_id::text AS client_id FROM quotes ORDER BY id`;

  it("prépare : une base RECRÉÉE, migrée jusqu'à AVANT la migration du lot, semée d'un pro, d'un compte client, d'une salle et de devis (une tête, une révision, un devis hérité lié à un compte)", async () => {
    await recreerBase();
    // ⛔ Rang 42 (D337) — CE BLOC EST POINTÉ SUR SA MIGRATION PAR SON NOM, plus sur « la dernière » : `booking_contact_phone_optional` la suit désormais (précédent de D333,
    // qui a épinglé D282). Tout ce qui précède s'applique en préparation ; la sienne reste à appliquer.
    const toutes = migrationsOrdonnees();
    const rang = toutes.findIndex((m) => m.replace(/^\d+_/u, "") === NOM);
    expect(rang, "la migration du lot L35-4 existe").toBeGreaterThanOrEqual(0);
    derniere = toutes[rang]!;
    await appliquerMigrations(toutes.slice(0, rang));

    await sql(`INSERT INTO wilayas (id, code, name_fr, name_ar) VALUES (uuidv7(), 16, 'Alger', 'الجزائر')`);
    await sql(`INSERT INTO cities (id, wilaya_id, name_fr, name_ar, lat, lng) SELECT uuidv7(), id, 'Hydra', 'حيدرة', 36.7, 3.0 FROM wilayas`);
    await sql(
      `INSERT INTO users (id, email, password_hash, role, status, email_verified_at, locale, created_at, updated_at) VALUES
         (uuidv7(), 'p@example.dz', '$argon2id$fake', 'PRO', 'ACTIVE', now(), 'fr', now(), now()),
         (uuidv7(), 'c@example.dz', '$argon2id$fake', 'CLIENT', 'ACTIVE', now(), 'ar', now(), now())`
    );
    await sql(`INSERT INTO pro_profiles (id, user_id, business_name, phone, created_at, updated_at) SELECT uuidv7(), id, 'P', '+213550000001', now(), now() FROM users WHERE role = 'PRO'`);
    await sql(
      `INSERT INTO venues (id, owner_id, city_id, slug, name_fr, name_ar, capacity_max, base_price_cents, publication_status, created_at, updated_at)
       SELECT uuidv7(), p.id, c.id, 's', 'S', 'ق', 100, 100, 'PUBLISHED', now(), now() FROM pro_profiles p CROSS JOIN cities c LIMIT 1`
    );
    // Une tête (v1), sa révision (v2), et un devis HÉRITÉ lié à un compte (`client_id`, accepté avant D336) : trois lignes que la migration doit traverser intactes.
    await sql(
      `INSERT INTO quotes (id, venue_id, status, version, chain_id, event_date, guests, base_price_cents, services_total_cents, total_cents, deposit_cents, lines, reference_year, reference_number)
       SELECT '018f0000-0000-7000-8000-000000004101'::uuid, v.id, 'DRAFT', 1, '018f0000-0000-7000-8000-000000004101'::uuid, current_date + 30, 100, 150000000, 0, 150000000, 45000000, '[]'::jsonb, 2026, 1 FROM venues v`
    );
    await sql(
      `INSERT INTO quotes (id, venue_id, status, version, chain_id, parent_quote_id, event_date, guests, base_price_cents, services_total_cents, total_cents, deposit_cents, lines, reference_year, reference_number)
       SELECT '018f0000-0000-7000-8000-000000004102'::uuid, q.venue_id, 'DRAFT', 2, q.id, q.id, current_date + 30, 120, 150000000, 0, 150000000, 45000000, '[]'::jsonb, 2026, 1 FROM quotes q WHERE q.version = 1`
    );
    await sql(
      `INSERT INTO quotes (id, venue_id, client_id, status, version, chain_id, event_date, guests, base_price_cents, services_total_cents, total_cents, deposit_cents, lines, reference_year, reference_number)
       SELECT '018f0000-0000-7000-8000-000000004103'::uuid, v.id, u.id, 'CANCELLED', 1, '018f0000-0000-7000-8000-000000004103'::uuid, current_date + 40, 80, 150000000, 0, 150000000, 45000000, '[]'::jsonb, 2026, 2
         FROM venues v CROSS JOIN users u WHERE u.role = 'CLIENT'`
    );
    const n = await sql<{ n: string }>(`SELECT count(*)::text AS n FROM quotes`);
    expect(n[0], "sans devis semés, la migration s'appliquerait sur du vide").toEqual({ n: "3" });
    // Garde-fou : la migration du lot n'est PAS encore appliquée, sinon le test ne prouverait rien.
    expect(await sql(`SELECT 1 FROM information_schema.tables WHERE table_name = 'pro_client_records'`), "la table existe déjà").toHaveLength(0);
    expect(await sql(`SELECT 1 FROM information_schema.columns WHERE table_name = 'quotes' AND column_name = 'client_record_id'`), "la colonne existe déjà").toHaveLength(0);
  });

  it("⛔ la migration passe sur la base NON VIDE : les devis existants la traversent INCHANGÉS, leurs trois colonnes neuves sont NULLES, la table neuve est VIDE", async () => {
    const avant = await sql(colonnesDuDevis);
    expect(avant, "le semis du test précédent a disparu").toHaveLength(3);
    await appliquerMigrations([derniere]);
    expect(await sql(colonnesDuDevis)).toEqual(avant);
    const nuls = await sql<{ id: string; client_record_id: string | null; client_name_ar: string | null; client_name_latin: string | null }>(
      `SELECT id, client_record_id::text AS client_record_id, client_name_ar, client_name_latin FROM quotes ORDER BY id`
    );
    expect(nuls.map((q) => [q.client_record_id, q.client_name_ar, q.client_name_latin])).toEqual([
      [null, null, null],
      [null, null, null],
      [null, null, null]
    ]);
    expect(await sql(`SELECT count(*)::text AS n FROM pro_client_records`)).toEqual([{ n: "0" }]);
    // Aucune colonne neuve n'est obligatoire : une base de production a des devis, et une colonne `NOT NULL` sans défaut y échouerait (D123).
    const obligatoires = await sql<{ column_name: string; is_nullable: string }>(
      `SELECT column_name, is_nullable FROM information_schema.columns WHERE table_name = 'quotes' AND column_name IN ('client_record_id', 'client_name_ar', 'client_name_latin') ORDER BY 1`
    );
    expect(obligatoires).toEqual([
      { column_name: "client_name_ar", is_nullable: "YES" },
      { column_name: "client_name_latin", is_nullable: "YES" },
      { column_name: "client_record_id", is_nullable: "YES" }
    ]);
  });

  it("⛔ les garanties que la migration pose (D186) : quatre CHECK, deux unicités PARTIELLES par pro, et l'action de chaque clé étrangère", async () => {
    const checks = await sql<{ conname: string }>(`SELECT conname FROM pg_constraint WHERE conrelid = 'pro_client_records'::regclass AND contype = 'c' ORDER BY conname`);
    expect(checks.map((c) => c.conname)).toEqual([
      "pro_client_records_identifier_present",
      "pro_client_records_link_coherent",
      "pro_client_records_name_present",
      "pro_client_records_phone_canonical"
    ]);
    // `r` = RESTRICT (S-56 pour le compte lié ; le schéma ratifié pour le pro), `n` = SET NULL (le devis garde sa copie quand la fiche part).
    const cles = await sql<{ conname: string; confdeltype: string }>(
      `SELECT conname, confdeltype FROM pg_constraint WHERE contype = 'f' AND conname IN ('pro_client_records_pro_profile_id_fkey', 'pro_client_records_linked_user_id_fkey', 'quotes_client_record_id_fkey') ORDER BY conname`
    );
    expect(cles).toEqual([
      { conname: "pro_client_records_linked_user_id_fkey", confdeltype: "r" },
      { conname: "pro_client_records_pro_profile_id_fkey", confdeltype: "r" },
      { conname: "quotes_client_record_id_fkey", confdeltype: "n" }
    ]);
    const index = await sql<{ indexname: string; indexdef: string }>(
      `SELECT indexname, indexdef FROM pg_indexes WHERE indexname IN ('pro_client_records_pro_phone_unique', 'pro_client_records_pro_email_unique') ORDER BY indexname`
    );
    expect(index.map((i) => i.indexname)).toEqual(["pro_client_records_pro_email_unique", "pro_client_records_pro_phone_unique"]);
    expect(index[0]!.indexdef).toMatch(/^CREATE UNIQUE INDEX .*\(pro_profile_id, email\) WHERE \(email IS NOT NULL\)$/u);
    expect(index[1]!.indexdef).toMatch(/^CREATE UNIQUE INDEX .*\(pro_profile_id, phone\) WHERE \(phone IS NOT NULL\)$/u);
  });

  it("après la migration : une fiche s'écrit, un devis EXISTANT s'y rattache ; supprimer la fiche remet son lien à NULL et le devis garde sa COPIE du nom", async () => {
    await sql(`INSERT INTO pro_client_records (id, pro_profile_id, phone, name_latin) SELECT '018f0000-0000-7000-8000-000000004199'::uuid, id, '+213555123456', 'Amina Bensalem' FROM pro_profiles`);
    await sql(`UPDATE quotes SET client_record_id = '018f0000-0000-7000-8000-000000004199'::uuid, client_name_latin = 'Amina Bensalem' WHERE id = '018f0000-0000-7000-8000-000000004101'::uuid`);
    await sql(`DELETE FROM pro_client_records WHERE id = '018f0000-0000-7000-8000-000000004199'::uuid`);
    const q = await sql<{ client_record_id: string | null; client_name_latin: string | null }>(
      `SELECT client_record_id::text AS client_record_id, client_name_latin FROM quotes WHERE id = '018f0000-0000-7000-8000-000000004101'::uuid`
    );
    expect(q).toEqual([{ client_record_id: null, client_name_latin: "Amina Bensalem" }]);
  });
});

// ══ L36-1 (D337) — `bookings.contact_phone` FACULTATIF et le CHECK « un numéro OU un e-mail », sur une base NON VIDE (D123) ═══════════════════════════════════════
// Tranche [L36-1] du schéma ratifié (DR3). ML-4 (les réservations existantes passent INTACTES, ligne à ligne), ML-11 (la base refuse ce que l'API ne verrait pas), ML-12.
describe("⛔ L36-1 (D337, ML-12) — le numéro facultatif et le CHECK, sur une base NON VIDE", () => {
  const NOM_L36 = "booking_contact_phone_optional";
  let derniere = "";
  const lignes = `SELECT id, venue_id, status, guests, total_cents, deposit_cents, contact_first_name, contact_last_name, contact_phone, contact_email FROM bookings ORDER BY id`;
  const inserer = (id: string, jour: number, phone: string | null, email: string | null) =>
    sql(
      `INSERT INTO bookings (id, venue_id, source, status, payment_method, event_date, starts_at, ends_at, guests,
                             base_price_cents, services_total_cents, total_cents, deposit_cents,
                             contact_first_name, contact_last_name, contact_phone, contact_email, created_at, updated_at)
       SELECT $1::uuid, v.id, 'CLIENT', 'PENDING', 'CASH', current_date + $2::int, (current_date + $2::int)::timestamptz,
              (current_date + $2::int)::timestamptz + interval '6 hours', 100, 150000000, 0, 150000000, 45000000,
              'Amina', 'Bensalem', $3, $4, now(), now()
         FROM venues v LIMIT 1`,
      [id, jour, phone, email]
    );

  it("prépare : une base RECRÉÉE, migrée jusqu'à AVANT la migration du lot, semée de deux réservations (numéro + e-mail ; numéro seul) — où `contact_phone` est encore NOT NULL", async () => {
    await recreerBase();
    const toutes = migrationsOrdonnees();
    const rang = toutes.findIndex((m) => m.replace(/^\d+_/u, "") === NOM_L36);
    expect(rang, "la migration du lot L36-1 existe").toBeGreaterThanOrEqual(0);
    derniere = toutes[rang]!;
    await appliquerMigrations(toutes.slice(0, rang));

    await sql(`INSERT INTO wilayas (id, code, name_fr, name_ar) VALUES (uuidv7(), 16, 'Alger', 'الجزائر')`);
    await sql(`INSERT INTO cities (id, wilaya_id, name_fr, name_ar, lat, lng) SELECT uuidv7(), id, 'Hydra', 'حيدرة', 36.7, 3.0 FROM wilayas`);
    await sql(
      `INSERT INTO users (id, email, password_hash, role, status, email_verified_at, locale, created_at, updated_at)
       VALUES (uuidv7(), 'p@example.dz', '$argon2id$fake', 'PRO', 'ACTIVE', now(), 'fr', now(), now())`
    );
    await sql(`INSERT INTO pro_profiles (id, user_id, business_name, phone, created_at, updated_at) SELECT uuidv7(), id, 'P', '+213550000001', now(), now() FROM users`);
    await sql(
      `INSERT INTO venues (id, owner_id, city_id, slug, name_fr, name_ar, capacity_max, base_price_cents, publication_status, created_at, updated_at)
       SELECT uuidv7(), p.id, c.id, 's', 'S', 'ق', 200, 100, 'PUBLISHED', now(), now() FROM pro_profiles p CROSS JOIN cities c LIMIT 1`
    );
    await inserer("018f0000-0000-7000-8000-000000004201", 30, "+213550000011", "amina@example.dz");
    await inserer("018f0000-0000-7000-8000-000000004202", 31, "+213550000012", null);
    expect(await sql(lignes), "sans réservations semées, la migration s'appliquerait sur du vide").toHaveLength(2);
    // Garde-fou : la migration du lot N'EST PAS encore appliquée — la colonne est obligatoire, le CHECK n'existe pas.
    const col = await sql<{ is_nullable: string }>(`SELECT is_nullable FROM information_schema.columns WHERE table_name = 'bookings' AND column_name = 'contact_phone'`);
    expect(col, "la colonne est déjà facultative").toEqual([{ is_nullable: "NO" }]);
    expect(await sql(`SELECT 1 FROM pg_constraint WHERE conname = 'bookings_contact_reachable'`), "le CHECK existe déjà").toHaveLength(0);
  });

  it("⛔ ML-4 — la migration passe sur la base NON VIDE : les deux réservations la traversent INTACTES, ligne à ligne, les trois colonnes de contact comprises", async () => {
    const avant = await sql(lignes);
    expect(avant, "le semis du test précédent a disparu").toHaveLength(2);
    await appliquerMigrations([derniere]);
    expect(await sql(lignes)).toEqual(avant);
  });

  it("⛔ la colonne est FACULTATIVE et la contrainte est posée (D186) : le CHECK porte les DEUX colonnes, sous son nom", async () => {
    const col = await sql<{ is_nullable: string }>(`SELECT is_nullable FROM information_schema.columns WHERE table_name = 'bookings' AND column_name = 'contact_phone'`);
    expect(col).toEqual([{ is_nullable: "YES" }]);
    const mail = await sql<{ is_nullable: string }>(`SELECT is_nullable FROM information_schema.columns WHERE table_name = 'bookings' AND column_name = 'contact_email'`);
    expect(mail, "`contact_email` n'a pas bougé").toEqual([{ is_nullable: "YES" }]);
    const ck = await sql<{ def: string }>(`SELECT pg_get_constraintdef(oid) AS def FROM pg_constraint WHERE conname = 'bookings_contact_reachable' AND conrelid = 'bookings'::regclass`);
    expect(ck).toHaveLength(1);
    expect(ck[0]?.def).toContain("contact_phone IS NOT NULL");
    expect(ck[0]?.def).toContain("contact_email IS NOT NULL");
  });

  it("⛔ ML-11 — après la migration : un e-mail SEUL s'écrit ; ni numéro ni e-mail est REFUSÉ (23514) ; retirer le dernier canal d'une ligne existante aussi, sans rien écrire", async () => {
    await inserer("018f0000-0000-7000-8000-000000004203", 32, null, "seul@example.dz");
    const seul = await sql<{ contact_phone: string | null; contact_email: string | null }>(`SELECT contact_phone, contact_email FROM bookings WHERE id = '018f0000-0000-7000-8000-000000004203'`);
    expect(seul).toEqual([{ contact_phone: null, contact_email: "seul@example.dz" }]);

    await expect(inserer("018f0000-0000-7000-8000-000000004204", 33, null, null)).rejects.toThrow(/bookings_contact_reachable/);
    await expect(sql(`UPDATE bookings SET contact_email = NULL WHERE id = '018f0000-0000-7000-8000-000000004203'`)).rejects.toThrow(/bookings_contact_reachable/);
    await expect(sql(`UPDATE bookings SET contact_phone = NULL, contact_email = NULL WHERE id = '018f0000-0000-7000-8000-000000004201'`)).rejects.toThrow(/bookings_contact_reachable/);

    expect(await sql(`SELECT count(*)::text AS n FROM bookings`), "le refus n'a rien écrit").toEqual([{ n: "3" }]);
    const intacte = await sql<{ contact_phone: string | null; contact_email: string | null }>(`SELECT contact_phone, contact_email FROM bookings WHERE id = '018f0000-0000-7000-8000-000000004201'`);
    expect(intacte).toEqual([{ contact_phone: "+213550000011", contact_email: "amina@example.dz" }]);
    // Retirer le NUMÉRO d'une ligne qui a un e-mail est permis : c'est la règle, pas une interdiction.
    await sql(`UPDATE bookings SET contact_phone = NULL WHERE id = '018f0000-0000-7000-8000-000000004201'`);
    expect(await sql(`SELECT contact_phone FROM bookings WHERE id = '018f0000-0000-7000-8000-000000004201'`)).toEqual([{ contact_phone: null }]);
  });

  it("ML-15 — `visit_bookings.contact_phone` n'a pas bougé (nullable depuis D61, hors lot) et ne porte aucun CHECK de ce lot", async () => {
    const col = await sql<{ is_nullable: string }>(`SELECT is_nullable FROM information_schema.columns WHERE table_name = 'visit_bookings' AND column_name = 'contact_phone'`);
    expect(col).toEqual([{ is_nullable: "YES" }]);
    expect(await sql(`SELECT 1 FROM pg_constraint WHERE conname = 'bookings_contact_reachable' AND conrelid = 'visit_bookings'::regclass`)).toHaveLength(0);
  });
});

describe("⛔ L36-2 (D339, D-10) — le devis brouillon (`is_official`, la CHECK, le déclencheur) sur une base NON VIDE", () => {
  const NOM_L36_2 = "quote_unofficial_draft";
  let derniere = "";
  const DEVIS = {
    brouillon: "018f0000-0000-7000-8000-000000004301",
    brouillonRemis: "018f0000-0000-7000-8000-000000004302",
    envoye: "018f0000-0000-7000-8000-000000004303",
    accepte: "018f0000-0000-7000-8000-000000004304",
    decline: "018f0000-0000-7000-8000-000000004305",
    annule: "018f0000-0000-7000-8000-000000004306",
    remplace: "018f0000-0000-7000-8000-000000004307",
    avecFiche: "018f0000-0000-7000-8000-000000004308"
  } as const;
  const RESERVATION_LIEE = "018f0000-0000-7000-8000-000000004311";
  const RESERVATION_LIBRE = "018f0000-0000-7000-8000-000000004312";
  /** Les colonnes que la migration ne doit pas toucher — TOUTES celles que la CHECK ou le déclencheur lisent, plus l'identité du devis. */
  const colonnesDuDevis = `SELECT id, status, version, chain_id, total_cents, deposit_cents, reference_year, reference_number, sent_via, sent_at, accepted_at,
                                  client_record_id::text AS client_record_id, client_name_ar, client_name_latin FROM quotes ORDER BY id`;
  const colonnesDeLaReservation = `SELECT id, venue_id, quote_id, status, guests, total_cents, deposit_cents, contact_first_name, contact_phone FROM bookings ORDER BY id`;
  /** Un devis DRAFT sans rien d'autre (tête de sa propre chaîne) ; l'état voulu s'écrit ensuite par UN `UPDATE` — la CHECK `quotes_sent_at_coherent` juge une ligne entière, pas une colonne. */
  const devis = (id: string, rang: number) =>
    sql(
      `INSERT INTO quotes (id, venue_id, status, version, chain_id, event_date, guests, base_price_cents, services_total_cents, total_cents, deposit_cents, lines, reference_year, reference_number)
       SELECT $1::uuid, v.id, 'DRAFT', 1, $1::uuid, current_date + $2::int, 100, 150000000, 0, 150000000, 45000000, '[]'::jsonb, 2026, $2::int FROM venues v`,
      [id, rang]
    );

  it("prépare : une base RECRÉÉE, migrée jusqu'à AVANT la migration du lot, semée de huit devis dans CHAQUE état (hérités compris), d'une fiche, et de deux réservations (l'une rattachée à un devis)", async () => {
    await recreerBase();
    const toutes = migrationsOrdonnees();
    const rang = toutes.findIndex((m) => m.replace(/^\d+_/u, "") === NOM_L36_2);
    expect(rang, "la migration du lot L36-2 existe").toBeGreaterThanOrEqual(0);
    derniere = toutes[rang]!;
    await appliquerMigrations(toutes.slice(0, rang));

    await sql(`INSERT INTO wilayas (id, code, name_fr, name_ar) VALUES (uuidv7(), 16, 'Alger', 'الجزائر')`);
    await sql(`INSERT INTO cities (id, wilaya_id, name_fr, name_ar, lat, lng) SELECT uuidv7(), id, 'Hydra', 'حيدرة', 36.7, 3.0 FROM wilayas`);
    await sql(
      `INSERT INTO users (id, email, password_hash, role, status, email_verified_at, locale, created_at, updated_at)
       VALUES (uuidv7(), 'p@example.dz', '$argon2id$fake', 'PRO', 'ACTIVE', now(), 'fr', now(), now())`
    );
    await sql(`INSERT INTO pro_profiles (id, user_id, business_name, phone, created_at, updated_at) SELECT uuidv7(), id, 'P', '+213550000001', now(), now() FROM users`);
    await sql(
      `INSERT INTO venues (id, owner_id, city_id, slug, name_fr, name_ar, capacity_max, base_price_cents, publication_status, created_at, updated_at)
       SELECT uuidv7(), p.id, c.id, 's', 'S', 'ق', 200, 100, 'PUBLISHED', now(), now() FROM pro_profiles p CROSS JOIN cities c LIMIT 1`
    );
    await sql(
      `INSERT INTO pro_client_records (id, pro_profile_id, phone, name_latin, created_at, updated_at)
       SELECT '018f0000-0000-7000-8000-000000004321'::uuid, p.id, '+213550000011', 'Amina Bensalem', now(), now() FROM pro_profiles p`
    );
    await devis(DEVIS.brouillon, 1);
    await devis(DEVIS.brouillonRemis, 2);
    await sql(`UPDATE quotes SET sent_via = 'PRINT', sent_at = now() WHERE id = $1::uuid`, [DEVIS.brouillonRemis]);
    await devis(DEVIS.envoye, 3);
    await sql(`UPDATE quotes SET status = 'SENT', sent_via = 'IN_PERSON', sent_at = now() WHERE id = $1::uuid`, [DEVIS.envoye]);
    await devis(DEVIS.accepte, 4);
    await sql(`UPDATE quotes SET status = 'ACCEPTED', sent_via = 'PRINT', sent_at = now(), accepted_at = now() WHERE id = $1::uuid`, [DEVIS.accepte]);
    await devis(DEVIS.decline, 5);
    await sql(`UPDATE quotes SET status = 'DECLINED', sent_at = now() WHERE id = $1::uuid`, [DEVIS.decline]);
    await devis(DEVIS.annule, 6);
    await sql(`UPDATE quotes SET status = 'CANCELLED' WHERE id = $1::uuid`, [DEVIS.annule]);
    await devis(DEVIS.remplace, 7);
    await sql(`UPDATE quotes SET status = 'SUPERSEDED', sent_via = 'SMS', sent_at = now() WHERE id = $1::uuid`, [DEVIS.remplace]);
    await devis(DEVIS.avecFiche, 8);
    await sql(`UPDATE quotes SET client_record_id = '018f0000-0000-7000-8000-000000004321', client_name_ar = 'آمنة بن سالم', client_name_latin = 'Amina Bensalem' WHERE id = $1::uuid`, [DEVIS.avecFiche]);
    const reservation = (id: string, jour: number, quoteId: string | null) =>
      sql(
        `INSERT INTO bookings (id, venue_id, quote_id, source, status, payment_method, event_date, starts_at, ends_at, guests,
                               base_price_cents, services_total_cents, total_cents, deposit_cents,
                               contact_first_name, contact_last_name, contact_phone, contact_email, created_at, updated_at)
         SELECT $1::uuid, v.id, $3::uuid, 'WALK_IN', 'PENDING', 'CASH', current_date + $2::int, (current_date + $2::int)::timestamptz,
                (current_date + $2::int)::timestamptz + interval '6 hours', 100, 150000000, 0, 150000000, 45000000,
                'Amina', 'Bensalem', '+213550000011', NULL, now(), now() FROM venues v LIMIT 1`,
        [id, jour, quoteId]
      );
    await reservation(RESERVATION_LIEE, 50, DEVIS.envoye);
    await reservation(RESERVATION_LIBRE, 51, null);
    expect(await sql<{ n: string }>(`SELECT count(*)::text AS n FROM quotes`), "sans devis semés, la migration s'appliquerait sur du vide").toEqual([{ n: "8" }]);
    expect(await sql<{ n: string }>(`SELECT count(*)::text AS n FROM bookings`)).toEqual([{ n: "2" }]);
    // Garde-fou : la migration du lot N'EST PAS encore appliquée — la colonne n'existe pas, le déclencheur non plus.
    expect(await sql(`SELECT 1 FROM information_schema.columns WHERE table_name = 'quotes' AND column_name = 'is_official'`), "la colonne existe déjà").toHaveLength(0);
    expect(await sql(`SELECT 1 FROM pg_trigger WHERE tgname = 'bookings_quote_must_be_official'`), "le déclencheur existe déjà").toHaveLength(0);
  });

  it("⛔ la migration passe sur la base NON VIDE : les huit devis et les deux réservations la traversent INTACTS, ligne à ligne, et CHAQUE devis existant est OFFICIEL", async () => {
    const devisAvant = await sql(colonnesDuDevis);
    const reservationsAvant = await sql(colonnesDeLaReservation);
    expect(devisAvant, "le semis du test précédent a disparu").toHaveLength(8);
    expect(reservationsAvant).toHaveLength(2);
    await appliquerMigrations([derniere]);
    expect(await sql(colonnesDuDevis), "les devis ont bougé").toEqual(devisAvant);
    expect(await sql(colonnesDeLaReservation), "les réservations ont bougé").toEqual(reservationsAvant);
    const drapeaux = await sql<{ id: string; is_official: boolean }>(`SELECT id, is_official FROM quotes ORDER BY id`);
    expect(drapeaux.map((d) => d.is_official), "aucune donnée n'est réécrite : tout devis d'avant est officiel").toEqual(Array(8).fill(true));
  });

  it("⛔ les garanties que la migration pose (D186) : la colonne est un booléen OBLIGATOIRE de défaut `true`, la CHECK porte les sept colonnes sous son nom, le déclencheur est actif sur INSERT et UPDATE OF quote_id", async () => {
    const col = await sql<{ data_type: string; is_nullable: string; column_default: string }>(
      `SELECT data_type, is_nullable, column_default FROM information_schema.columns WHERE table_name = 'quotes' AND column_name = 'is_official'`
    );
    expect(col).toEqual([{ data_type: "boolean", is_nullable: "NO", column_default: "true" }]);
    const ck = await sql<{ def: string }>(`SELECT pg_get_constraintdef(oid) AS def FROM pg_constraint WHERE conname = 'quotes_unofficial_inert' AND conrelid = 'quotes'::regclass`);
    expect(ck).toHaveLength(1);
    for (const morceau of ["is_official", "sent_via IS NULL", "sent_at IS NULL", "accepted_at IS NULL", "client_record_id IS NULL", "client_name_ar IS NULL", "client_name_latin IS NULL", "DRAFT", "CANCELLED"]) {
      expect(ck[0]!.def, morceau).toContain(morceau);
    }
    const dec = await sql<{ def: string; enabled: string }>(
      `SELECT pg_get_triggerdef(oid) AS def, tgenabled AS enabled FROM pg_trigger WHERE tgname = 'bookings_quote_must_be_official' AND tgrelid = 'bookings'::regclass AND NOT tgisinternal`
    );
    expect(dec).toHaveLength(1);
    expect(dec[0]!.enabled, "le déclencheur est actif").toBe("O");
    expect(dec[0]!.def).toContain("BEFORE INSERT OR UPDATE OF quote_id ON");
    expect(dec[0]!.def).toContain("FOR EACH ROW");
  });

  it("⛔ après la migration : un devis neuf peut être un BROUILLON ; ce qu'un brouillon ne peut pas porter est REFUSÉ (23514) — et les devis HÉRITÉS qui porteraient ces états n'ont pas été touchés", async () => {
    // un devis hérité qui porte un canal / un statut hérité / une fiche ne peut PAS être rendu non officiel : la CHECK le refuse
    for (const id of [DEVIS.brouillonRemis, DEVIS.envoye, DEVIS.accepte, DEVIS.decline, DEVIS.remplace, DEVIS.avecFiche]) {
      await expect(sql(`UPDATE quotes SET is_official = false WHERE id = $1::uuid`, [id]), id).rejects.toThrow(/quotes_unofficial_inert/);
    }
    // un devis inerte (DRAFT ou CANCELLED, sans canal ni client) PEUT l'être
    await sql(`UPDATE quotes SET is_official = false WHERE id = $1::uuid`, [DEVIS.brouillon]);
    expect(await sql(`SELECT is_official FROM quotes WHERE id = $1::uuid`, [DEVIS.brouillon])).toEqual([{ is_official: false }]);
    // et ce brouillon, désormais non officiel, ne peut plus rien porter
    await expect(sql(`UPDATE quotes SET sent_via = 'PRINT', sent_at = now() WHERE id = $1::uuid`, [DEVIS.brouillon])).rejects.toThrow(/quotes_unofficial_inert/);
    await expect(sql(`UPDATE quotes SET client_name_latin = 'Amina' WHERE id = $1::uuid`, [DEVIS.brouillon])).rejects.toThrow(/quotes_unofficial_inert/);
  });

  it("⛔ la CHECK refuse un brouillon COLONNE PAR COLONNE (M-3, M-4, M-6, M-7 de `neutralize-r43.py`) : chacune, ÉCRITE SEULE sur un brouillon qui sinon est valide — le test du dessus en écrit deux à la fois et ne sépare pas la fautive", async () => {
    expect(await sql(`SELECT is_official FROM quotes WHERE id = $1::uuid`, [DEVIS.brouillon]), "le brouillon du test précédent").toEqual([{ is_official: false }]);
    const seules: ReadonlyArray<readonly [string, string]> = [
      ["sent_via", `sent_via = 'PRINT'`],
      ["sent_at", `sent_at = now()`],
      ["client_record_id", `client_record_id = '018f0000-0000-7000-8000-000000004321'::uuid`],
      ["client_name_ar", `client_name_ar = 'آمنة بن سالم'`],
      ["client_name_latin", `client_name_latin = 'Amina Bensalem'`]
    ];
    for (const [colonne, ecriture] of seules) {
      await expect(sql(`UPDATE quotes SET ${ecriture} WHERE id = $1::uuid`, [DEVIS.brouillon]), colonne).rejects.toThrow(/quotes_unofficial_inert/);
    }
    // Rien n'a été écrit par les cinq refus.
    expect(await sql(`SELECT sent_via, sent_at, client_record_id, client_name_ar, client_name_latin FROM quotes WHERE id = $1::uuid`, [DEVIS.brouillon])).toEqual([
      { sent_via: null, sent_at: null, client_record_id: null, client_name_ar: null, client_name_latin: null }
    ]);
    // ⚠ Le statut ACCEPTED et `accepted_at` ne sont PAS isolables : `quotes_sent_at_coherent` (hors DRAFT/CANCELLED, une remise est exigée) et `quotes_accepted_at_coherent` (`accepted_at`
    // exige ACCEPTED ou SUPERSEDED) les couvrent déjà, avec `sent_at`. Retirer l'un des deux de `quotes_unofficial_inert` ne change AUCUN état admis — mutations ÉQUIVALENTES, mesurées par
    // `neutralize-r43.py` (M-2, M-5) puis retirées PAR ÉCRIT. Ce qui se mesure ici est le résultat : un brouillon ne devient jamais ACCEPTED.
    await expect(sql(`UPDATE quotes SET status = 'ACCEPTED', sent_at = now(), accepted_at = now() WHERE id = $1::uuid`, [DEVIS.brouillon])).rejects.toThrow(/check constraint/);
    expect(await sql(`SELECT status FROM quotes WHERE id = $1::uuid`, [DEVIS.brouillon])).toEqual([{ status: "DRAFT" }]);
  });

  it("⚠ LIMITE ÉCRITE (cadrage D339, 2.1) : la base n'interdit PAS `true → false` d'un devis INERTE, même rattaché à une réservation — aucun code n'écrit ce sens (le fermer est une entrée de backlog)", async () => {
    await sql(`UPDATE quotes SET is_official = false WHERE id = $1::uuid`, [DEVIS.annule]);
    expect(await sql(`SELECT is_official FROM quotes WHERE id = $1::uuid`, [DEVIS.annule])).toEqual([{ is_official: false }]);
    await sql(`UPDATE quotes SET is_official = true WHERE id = $1::uuid`, [DEVIS.annule]);
  });

  it("⛔ après la migration, le déclencheur : les deux réservations existantes sont intactes ; rattacher une réservation à un BROUILLON est refusé à l'INSERT et à l'UPDATE de `quote_id` (R-4), sans rien écrire", async () => {
    await expect(sql(`UPDATE bookings SET quote_id = $1::uuid WHERE id = $2::uuid`, [DEVIS.brouillon, RESERVATION_LIBRE])).rejects.toThrow(/devis non officiel/);
    expect(await sql(`SELECT quote_id FROM bookings WHERE id = $1::uuid`, [RESERVATION_LIBRE]), "la réservation n'a pas bougé").toEqual([{ quote_id: null }]);
    await expect(
      sql(
        `INSERT INTO bookings (id, venue_id, quote_id, source, status, payment_method, event_date, starts_at, ends_at, guests,
                               base_price_cents, services_total_cents, total_cents, deposit_cents,
                               contact_first_name, contact_last_name, contact_phone, contact_email, created_at, updated_at)
         SELECT uuidv7(), v.id, $1::uuid, 'WALK_IN', 'PENDING', 'CASH', current_date + 60, (current_date + 60)::timestamptz,
                (current_date + 60)::timestamptz + interval '6 hours', 100, 150000000, 0, 150000000, 45000000,
                'Amina', 'Bensalem', '+213550000011', NULL, now(), now() FROM venues v LIMIT 1`,
        [DEVIS.brouillon]
      )
    ).rejects.toThrow(/devis non officiel/);
    expect(await sql<{ n: string }>(`SELECT count(*)::text AS n FROM bookings`)).toEqual([{ n: "2" }]);
    // ce que le déclencheur laisse passer : un UPDATE d'une AUTRE colonne d'une réservation déjà rattachée à un devis officiel
    await sql(`UPDATE bookings SET guests = 120 WHERE id = $1::uuid`, [RESERVATION_LIEE]);
    expect(await sql(`SELECT guests FROM bookings WHERE id = $1::uuid`, [RESERVATION_LIEE])).toEqual([{ guests: 120 }]);
  });
});

describe("⛔ L36-3a-1 (D341, MP-38) — la couche du personnel (trois tables, trois énumérations, deux colonnes) sur une base NON VIDE", () => {
  const NOM_L36_3 = "staff_layer";
  let derniere = "";
  const PROFIL_A = "018f0000-0000-7000-8000-000000004401";
  const PROFIL_B = "018f0000-0000-7000-8000-000000004402";
  /** Les profils, MOINS la colonne que la migration ajoute : une ligne d'avant ne doit pas bouger d'un octet (`updated_at` compris). */
  const profils = `SELECT to_jsonb(p) - 'staff_layer_enabled_at' AS ligne FROM pro_profiles p ORDER BY id`;
  /** Le journal, MOINS la colonne que la migration ajoute. */
  const journal = `SELECT to_jsonb(a) - 'actor_member_id' AS ligne FROM audit_logs a ORDER BY id`;

  it("prépare : une base RECRÉÉE, migrée jusqu'à AVANT la migration du lot, semée de deux profils de pros (dont un avec un second numéro) et de trois lignes d'audit (dont une avec auteur)", async () => {
    await recreerBase();
    const toutes = migrationsOrdonnees();
    const rang = toutes.findIndex((m) => m.replace(/^\d+_/u, "") === NOM_L36_3);
    expect(rang, "la migration du lot L36-3a-1 existe").toBeGreaterThanOrEqual(0);
    derniere = toutes[rang]!;
    // ⛔ Rang 71 (D369) — RE-POINTÉ : la migration de L36-3c la SUIT (son propre bloc, en bas de ce fichier) ; `expect.soft` : la préparation continue si un lot de plus arrive.
    expect.soft(toutes.slice(rang + 1).map((n) => n.replace(/^\d+_/u, "")), "la migration de L36-3a-1 est suivie de celle de L36-3c puis de celle de MFA-1 (rang 74), et d'aucune autre : un lot de plus doit re-pointer ce bloc").toEqual(["staff_session_pin_secret_rotated", "admin_mfa"]);
    await appliquerMigrations(toutes.slice(0, rang));

    for (const [n, profil, courriel] of [[1, PROFIL_A, "a@example.dz"], [2, PROFIL_B, "b@example.dz"]] as const) {
      await sql(
        `INSERT INTO users (id, email, password_hash, role, status, email_verified_at, locale, created_at, updated_at)
         VALUES ('018f0000-0000-7000-8000-00000000440${n + 2}'::uuid, $1, '$argon2id$fake', 'PRO', 'ACTIVE', now(), 'fr', now(), now())`,
        [courriel]
      );
      await sql(
        `INSERT INTO pro_profiles (id, user_id, business_name, phone, phone2, created_at, updated_at)
         VALUES ($1::uuid, '018f0000-0000-7000-8000-00000000440${n + 2}'::uuid, $2, '+213550000001', $3, now(), now())`,
        [profil, `Salle ${n}`, n === 2 ? "+213550000002" : null]
      );
    }
    await sql(`INSERT INTO audit_logs (action, entity_type, entity_id, actor_id, actor_role, after) VALUES ('quote.promote', 'quote', 'q1', '018f0000-0000-7000-8000-000000004403'::uuid, 'PRO', '{"isOfficial": true}'::jsonb)`);
    await sql(`INSERT INTO audit_logs (action, entity_type, entity_id) VALUES ('venue.publish', 'venue', 'v1')`);
    await sql(`INSERT INTO audit_logs (action, entity_type, entity_id, before) VALUES ('commission_rate.update', 'venue', 'v2', '{"rate": 2}'::jsonb)`);
    expect(await sql<{ n: string }>(`SELECT count(*)::text AS n FROM pro_profiles`), "sans profils semés, la migration s'appliquerait sur du vide").toEqual([{ n: "2" }]);
    expect(await sql<{ n: string }>(`SELECT count(*)::text AS n FROM audit_logs`)).toEqual([{ n: "3" }]);
    // Garde-fou : la migration du lot N'EST PAS encore appliquée.
    expect(await sql(`SELECT 1 FROM information_schema.tables WHERE table_name LIKE 'pro_staff_%'`), "les tables existent déjà").toHaveLength(0);
    expect(await sql(`SELECT 1 FROM information_schema.columns WHERE column_name IN ('staff_layer_enabled_at', 'actor_member_id')`), "les colonnes existent déjà").toHaveLength(0);
  });

  it("⛔ la migration passe sur la base NON VIDE : les deux profils et les trois lignes d'audit la traversent INTACTS, ligne à ligne ; AUCUN profil n'est activé (avant toute activation, rien ne change) et aucune ligne d'audit n'a d'auteur-membre", async () => {
    const profilsAvant = await sql(profils);
    const journalAvant = await sql(journal);
    expect(profilsAvant, "le semis du test précédent a disparu").toHaveLength(2);
    expect(journalAvant).toHaveLength(3);
    await appliquerMigrations([derniere]);
    expect(await sql(profils), "les profils ont bougé").toEqual(profilsAvant);
    expect(await sql(journal), "le journal a bougé").toEqual(journalAvant);
    expect(await sql<{ actif: boolean }>(`SELECT (staff_layer_enabled_at IS NOT NULL) AS actif FROM pro_profiles ORDER BY id`), "la migration n'active aucune salle").toEqual([{ actif: false }, { actif: false }]);
    expect(await sql(`SELECT 1 FROM audit_logs WHERE actor_member_id IS NOT NULL`)).toHaveLength(0);
    for (const t of ["pro_staff_members", "pro_staff_devices", "pro_staff_sessions"]) {
      expect(await sql<{ n: string }>(`SELECT count(*)::text AS n FROM ${t}`), `${t} naît vide`).toEqual([{ n: "0" }]);
    }
  });

  it("⛔ les garanties que la migration pose (D186), par nom et par nature : les CHECK de la tranche et des six garanties adoptées, les trois uniques, les clés étrangères avec leur action de suppression (RESTRICT, et SET NULL pour l'audit)", async () => {
    const attendues: ReadonlyArray<readonly [string, string, string]> = [
      // [nom, nature (c = CHECK, f = clé étrangère, u = unique), action de suppression (f seulement : r = RESTRICT, n = SET NULL)]
      ["pro_staff_members_pin_failed_count_range", "c", ""],
      ["pro_staff_members_status_disabled_coherent", "c", ""],
      ["pro_staff_members_pin_triple_coherent", "c", ""],
      ["pro_staff_members_password_failed_count_nonneg", "c", ""],
      ["pro_staff_members_account_name_key_present", "c", ""],
      ["pro_staff_devices_expires_after_created", "c", ""],
      ["pro_staff_sessions_ended_coherent", "c", ""],
      ["pro_staff_sessions_expires_after_created", "c", ""],
      ["pro_staff_members_pro_profile_id_fkey", "f", "r"],
      ["pro_staff_members_created_by_member_id_fkey", "f", "r"],
      ["pro_staff_devices_member_id_fkey", "f", "r"],
      ["pro_staff_sessions_member_id_fkey", "f", "r"],
      ["pro_staff_sessions_device_id_fkey", "f", "r"],
      ["audit_logs_actor_member_id_fkey", "f", "n"]
    ];
    const lues = await sql<{ conname: string; contype: string; confdeltype: string }>(`SELECT conname, contype, confdeltype FROM pg_constraint WHERE conname = ANY($1::text[])`, [attendues.map((a) => a[0])]);
    const parNom = new Map(lues.map((l) => [l.conname, l]));
    for (const [nom, nature, suppression] of attendues) {
      const l = parNom.get(nom);
      expect(l, `la contrainte ${nom} existe`).toBeDefined();
      expect(l!.contype, nom).toBe(nature);
      if (nature === "f") expect(l!.confdeltype, `${nom} : action à la suppression`).toBe(suppression);
    }
    const uniques = await sql<{ indexname: string }>(
      `SELECT indexname FROM pg_indexes WHERE indexname = ANY($1::text[]) AND indexdef LIKE 'CREATE UNIQUE INDEX%'`,
      [["pro_staff_members_pro_profile_id_account_name_key_key", "pro_staff_devices_token_hash_key", "pro_staff_sessions_token_hash_key"]]
    );
    expect(uniques.map((u) => u.indexname).sort()).toEqual(["pro_staff_devices_token_hash_key", "pro_staff_members_pro_profile_id_account_name_key_key", "pro_staff_sessions_token_hash_key"]);
    const index = await sql<{ indexname: string }>(`SELECT indexname FROM pg_indexes WHERE indexname = 'audit_logs_actor_member_id_idx'`);
    expect(index, "l'audit est indexé par auteur-membre (la tranche : « indexé »)").toHaveLength(1);
  });

  it("après la migration : un membre se rattache à un profil d'AVANT la migration (les clés étrangères tiennent sur des lignes anciennes) et sa suppression-par-profil est refusée", async () => {
    await sql(
      `INSERT INTO pro_staff_members (pro_profile_id, account_name, account_name_key, role, password_hash, password_changed_at, password_expires_at)
       VALUES ($1::uuid, 'Amine', 'amine', 'MANAGER', 'h', now(), now() + interval '90 days')`,
      [PROFIL_A]
    );
    expect(await sql<{ n: string }>(`SELECT count(*)::text AS n FROM pro_staff_members`)).toEqual([{ n: "1" }]);
    await expect(sql(`DELETE FROM pro_profiles WHERE id = $1::uuid`, [PROFIL_A])).rejects.toThrow(/pro_staff_members_pro_profile_id_fkey/);
  });
});

// ⛔ Rang 71 (D369, L36-3c, (B), MD-B13, MD-B14) — UNE valeur de plus à `StaffSessionEndReason` : la migration se mesure sur une base qui porte DÉJÀ des sessions, dans chacune des cinq raisons et ouvertes. Une valeur
// ajoutée ne réécrit aucune ligne (consigne, R-3 : aucune donnée réécrite) — c'est ce que ce bloc prouve ligne à ligne ; et la valeur arrive EN QUEUE, comme dans `schema.prisma`.
describe("⛔ L36-3c (D369, MD-B13, MD-B14) — la valeur NEUVE `PIN_SECRET_ROTATED` de `StaffSessionEndReason`, sur une base NON VIDE", () => {
  const NOM_L36_3C = "staff_session_pin_secret_rotated";
  let derniere = "";
  const UTILISATEUR = "018f0000-0000-7000-8000-000000007101";
  const PROFIL = "018f0000-0000-7000-8000-000000007102";
  const MEMBRE = "018f0000-0000-7000-8000-000000007103";
  const APPAREIL = "018f0000-0000-7000-8000-000000007104";
  // ⚠ Corrigé après le rouge (D369) : `…7110` est l'identifiant de la PREMIÈRE session terminée du semis (`…711${i}`) — la session ouverte en a un à elle.
  const SESSION_OUVERTE = "018f0000-0000-7000-8000-000000007120";
  const RAISONS = ["IDLE", "LOGOUT", "DISABLED", "PASSWORD_CHANGED", "PIN_LOCKED"] as const;
  /** Les sessions, ligne ENTIÈRE : la migration ne doit pas en bouger un octet. */
  const sessions = `SELECT to_jsonb(s) AS ligne FROM pro_staff_sessions s ORDER BY id`;
  const valeurs = `SELECT string_agg(e.enumlabel, ',' ORDER BY e.enumsortorder) AS v FROM pg_type t JOIN pg_enum e ON e.enumtypid = t.oid WHERE t.typname = 'StaffSessionEndReason'`;

  it("prépare : une base RECRÉÉE, migrée jusqu'à AVANT la migration du lot, semée d'un profil, d'un membre, d'un appareil et de SIX sessions — une par raison de fin existante, et une OUVERTE", async () => {
    await recreerBase();
    const toutes = migrationsOrdonnees();
    const rang = toutes.findIndex((m) => m.replace(/^\d+_/u, "") === NOM_L36_3C);
    expect(rang, "la migration du lot L36-3c existe").toBeGreaterThanOrEqual(0);
    derniere = toutes[rang]!;
    // ⛔ Rang 74 (D372) : la migration de MFA-1 (`admin_mfa`) SUIT celle-ci ; elle est mesurée par son propre bloc, en bas de ce fichier — et ce bloc-ci n'en applique aucune.
    expect.soft(toutes.slice(rang + 1).map((n) => n.replace(/^\d+_/u, "")), "la migration de L36-3c est suivie de celle de MFA-1, et d'aucune autre : un lot de plus doit re-pointer ce bloc").toEqual(["admin_mfa"]);
    await appliquerMigrations(toutes.slice(0, rang));

    await sql(
      `INSERT INTO users (id, email, password_hash, role, status, email_verified_at, locale, created_at, updated_at)
       VALUES ($1::uuid, 'l36-3c@example.dz', '$argon2id$fake', 'PRO', 'ACTIVE', now(), 'fr', now(), now())`,
      [UTILISATEUR]
    );
    await sql(`INSERT INTO pro_profiles (id, user_id, business_name, phone, created_at, updated_at) VALUES ($1::uuid, $2::uuid, 'Salle L36-3c', '+213550000071', now(), now())`, [PROFIL, UTILISATEUR]);
    await sql(`UPDATE pro_profiles SET staff_layer_enabled_at = now() WHERE id = $1::uuid`, [PROFIL]);
    await sql(
      `INSERT INTO pro_staff_members (id, pro_profile_id, account_name, account_name_key, role, password_hash, password_changed_at, password_expires_at)
       VALUES ($1::uuid, $2::uuid, 'Amine', 'amine', 'MANAGER', 'h', now(), now() + interval '90 days')`,
      [MEMBRE, PROFIL]
    );
    await sql(`INSERT INTO pro_staff_devices (id, member_id, token_hash, label, expires_at) VALUES ($1::uuid, $2::uuid, 'appareil-l36-3c', 'Poste', now() + interval '90 days')`, [APPAREIL, MEMBRE]);
    for (const [i, raison] of RAISONS.entries()) {
      await sql(
        `INSERT INTO pro_staff_sessions (id, member_id, device_id, token_hash, expires_at, ended_at, end_reason)
         VALUES ($1::uuid, $2::uuid, $3::uuid, $4, now() + interval '1 hour', now(), $5::"StaffSessionEndReason")`,
        [`018f0000-0000-7000-8000-00000000711${i}`, MEMBRE, APPAREIL, `session-terminee-${raison}`, raison]
      );
    }
    await sql(`INSERT INTO pro_staff_sessions (id, member_id, device_id, token_hash, expires_at) VALUES ($1::uuid, $2::uuid, $3::uuid, 'session-ouverte', now() + interval '1 hour')`, [SESSION_OUVERTE, MEMBRE, APPAREIL]);
    expect(await sql<{ n: string }>(`SELECT count(*)::text AS n FROM pro_staff_sessions`), "sans sessions semées, la migration s'appliquerait sur du vide").toEqual([{ n: "6" }]);
    // Garde-fou : la migration du lot N'EST PAS encore appliquée.
    expect(await sql(valeurs), "la valeur existe déjà").toEqual([{ v: RAISONS.join(",") }]);
  });

  it("⛔ MD-B14 — la migration passe sur la base NON VIDE : les six sessions la traversent INTACTES, ligne à ligne ; la valeur neuve est EN QUEUE", async () => {
    expect(derniere, "la préparation a trouvé la migration du lot").not.toBe("");
    const avant = await sql(sessions);
    expect(avant, "le semis du test précédent a disparu").toHaveLength(6);
    await appliquerMigrations([derniere]);
    expect(await sql(sessions), "des sessions ont bougé").toEqual(avant);
    expect(await sql(valeurs)).toEqual([{ v: [...RAISONS, "PIN_SECRET_ROTATED"].join(",") }]);
  });

  it("⛔ MD-B13 — après la migration : une session OUVERTE d'avant se termine par la valeur neuve ; une valeur inconnue reste refusée par le type", async () => {
    expect(derniere, "la préparation a trouvé la migration du lot").not.toBe("");
    await sql(`UPDATE pro_staff_sessions SET ended_at = now(), end_reason = 'PIN_SECRET_ROTATED' WHERE id = $1::uuid`, [SESSION_OUVERTE]);
    expect(await sql(`SELECT end_reason::text AS r FROM pro_staff_sessions WHERE id = $1::uuid`, [SESSION_OUVERTE])).toEqual([{ r: "PIN_SECRET_ROTATED" }]);
    await expect(sql(`UPDATE pro_staff_sessions SET end_reason = 'SECRET_ROTATED' WHERE id = $1::uuid`, [SESSION_OUVERTE])).rejects.toThrow(/invalid input value for enum/);
  });
});

// ⛔ Rang 74 (D372, MFA-1, R-4, D123) — cinq tables NEUVES et UNE colonne nullable (`refresh_tokens.mfa_verified_at`), sur une base qui porte DÉJÀ un administrateur et ses jetons de
// rafraîchissement : la migration ne réécrit AUCUNE donnée (DR8 : autorisé tel quel). Les garanties que Prisma ne voit pas (CHECK, index unique PARTIEL) se mesurent ici, en base.
describe("⛔ MFA-1 (D372, R-4) — les tables de la MFA ADMIN et `refresh_tokens.mfa_verified_at`, sur une base NON VIDE", () => {
  const NOM_MFA1 = "admin_mfa";
  let derniere = "";
  const ADMIN = "018f0000-0000-7000-8000-000000007401";
  const CLIENT = "018f0000-0000-7000-8000-000000007402";
  /** Les jetons, ligne ENTIÈRE, SANS la colonne neuve : la migration ne doit pas en bouger un octet. */
  const jetons = `SELECT to_jsonb(r) - 'mfa_verified_at' AS ligne FROM refresh_tokens r ORDER BY id`;
  const tables = ["admin_mfa_backup_codes", "admin_mfa_challenges", "admin_mfa_enrollment_codes", "admin_mfa_enrollments", "admin_mfa_factors"];
  const facteur = (champs: Record<string, string> = {}) => {
    const c = { secret_ciphertext: "decode(repeat('ab', 36), 'hex')", secret_nonce: "decode(repeat('cd', 12), 'hex')", key_version: "1", failed_count: "0", paused_until: "NULL", locked_at: "NULL", ...champs };
    return `INSERT INTO admin_mfa_factors (user_id, secret_ciphertext, secret_nonce, key_version, failed_count, paused_until, locked_at)
            VALUES ('${ADMIN}'::uuid, ${c.secret_ciphertext}, ${c.secret_nonce}, ${c.key_version}, ${c.failed_count}, ${c.paused_until}, ${c.locked_at})`;
  };

  it("prépare : une base RECRÉÉE, migrée jusqu'à AVANT la migration du lot, semée d'un ADMIN, d'un CLIENT et de quatre jetons de rafraîchissement (vivant, révoqué, tourné, de session)", async () => {
    await recreerBase();
    const toutes = migrationsOrdonnees();
    const rang = toutes.findIndex((m) => m.replace(/^\d+_/u, "") === NOM_MFA1);
    expect(rang, "la migration du lot MFA-1 existe").toBeGreaterThanOrEqual(0);
    derniere = toutes[rang]!;
    expect(rang, "c'est la DERNIÈRE migration au moment du lot : un lot de plus doit re-pointer ce bloc").toBe(toutes.length - 1);
    await appliquerMigrations(toutes.slice(0, rang));

    for (const [id, email, role] of [[ADMIN, "mfa1-admin@example.dz", "ADMIN"], [CLIENT, "mfa1-client@example.dz", "CLIENT"]] as const) {
      await sql(
        `INSERT INTO users (id, email, password_hash, role, status, email_verified_at, locale, created_at, updated_at)
         VALUES ($1::uuid, $2, '$argon2id$fake', $3::"UserRole", 'ACTIVE', now(), 'fr', now(), now())`,
        [id, email, role]
      );
    }
    await sql(`INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES ($1::uuid, 'mfa1-vivant', now() + interval '30 days')`, [ADMIN]);
    await sql(`INSERT INTO refresh_tokens (user_id, token_hash, expires_at, revoked_at) VALUES ($1::uuid, 'mfa1-revoque', now() + interval '30 days', now())`, [ADMIN]);
    await sql(`INSERT INTO refresh_tokens (user_id, token_hash, expires_at, revoked_at, rotated_at) VALUES ($1::uuid, 'mfa1-tourne', now() + interval '30 days', now(), now())`, [ADMIN]);
    await sql(`INSERT INTO refresh_tokens (user_id, token_hash, expires_at, persistent) VALUES ($1::uuid, 'mfa1-session', now() + interval '1 day', false)`, [CLIENT]);
    expect(await sql<{ n: string }>(`SELECT count(*)::text AS n FROM refresh_tokens`), "sans jetons semés, la migration s'appliquerait sur du vide").toEqual([{ n: "4" }]);
    // Garde-fou : la migration du lot N'EST PAS encore appliquée.
    expect(await sql(`SELECT 1 FROM information_schema.columns WHERE table_name = 'refresh_tokens' AND column_name = 'mfa_verified_at'`), "la colonne existe déjà").toEqual([]);
  });

  it("⛔ la migration passe sur la base NON VIDE : les quatre jetons la traversent INTACTS, ligne à ligne ; la colonne neuve est NULLABLE et NULLE partout ; les cinq tables existent, VIDES", async () => {
    expect(derniere, "la préparation a trouvé la migration du lot").not.toBe("");
    const avant = await sql(jetons);
    expect(avant, "le semis du test précédent a disparu").toHaveLength(4);
    await appliquerMigrations([derniere]);
    expect(await sql(jetons), "des jetons ont bougé").toEqual(avant);
    expect(await sql(`SELECT count(*)::text AS n FROM refresh_tokens WHERE mfa_verified_at IS NOT NULL`)).toEqual([{ n: "0" }]);
    expect(
      await sql(`SELECT is_nullable, data_type FROM information_schema.columns WHERE table_name = 'refresh_tokens' AND column_name = 'mfa_verified_at'`)
    ).toEqual([{ is_nullable: "YES", data_type: "timestamp with time zone" }]);
    for (const t of tables) expect(await sql(`SELECT count(*)::text AS n FROM ${t}`), t).toEqual([{ n: "0" }]);
    const presentes = await sql<{ table_name: string }>(`SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_name LIKE 'admin_mfa%' ORDER BY table_name`);
    expect(presentes.map((r) => r.table_name)).toEqual(tables);
  });

  it("⛔ les CHECK du facteur tiennent en base : nonce de 12 octets, compteur dans [0, 10], pas « verrouillé ET en pause », chiffré plus long que l'étiquette, version de clé ≥ 1", async () => {
    expect(derniere, "la préparation a trouvé la migration du lot").not.toBe("");
    await expect(sql(facteur({ secret_nonce: "decode(repeat('cd', 11), 'hex')" }))).rejects.toThrow(/check/i);
    await expect(sql(facteur({ failed_count: "11" }))).rejects.toThrow(/check/i);
    await expect(sql(facteur({ failed_count: "-1" }))).rejects.toThrow(/check/i);
    await expect(sql(facteur({ paused_until: "now()", locked_at: "now()" }))).rejects.toThrow(/check/i);
    await expect(sql(facteur({ secret_ciphertext: "decode(repeat('ab', 16), 'hex')" }))).rejects.toThrow(/check/i);
    await expect(sql(facteur({ key_version: "0" }))).rejects.toThrow(/check/i);
    await sql(facteur());
    expect(await sql(`SELECT version, failed_count, last_used_step FROM admin_mfa_factors`)).toEqual([{ version: 1, failed_count: 0, last_used_step: null }]);
  });

  it("⛔ un défi ne compte pas plus de cinq essais ; une inscription porte un nonce de 12 octets", async () => {
    expect(derniere, "la préparation a trouvé la migration du lot").not.toBe("");
    const defi = (n: number) =>
      `INSERT INTO admin_mfa_challenges (user_id, token_hash, purpose, persistent, expires_at, attempts) VALUES ('${ADMIN}'::uuid, 'defi-${n}', 'VERIFY', true, now(), ${n})`;
    await expect(sql(defi(6))).rejects.toThrow(/check/i);
    await sql(defi(5));
    await expect(
      sql(`INSERT INTO admin_mfa_enrollments (user_id, secret_ciphertext, secret_nonce, key_version, expires_at) VALUES ('${ADMIN}'::uuid, decode(repeat('ab', 36), 'hex'), decode(repeat('cd', 13), 'hex'), 1, now())`)
    ).rejects.toThrow(/check/i);
  });

  it("⛔ l'index unique PARTIEL : UN seul code d'inscription vivant par compte ; un code consommé ne compte pas ; un même code de secours ne s'écrit pas deux fois pour un compte", async () => {
    expect(derniere, "la préparation a trouvé la migration du lot").not.toBe("");
    await sql(`INSERT INTO admin_mfa_enrollment_codes (user_id, code_hash, expires_at) VALUES ($1::uuid, 'vivant-1', now())`, [CLIENT]);
    await expect(sql(`INSERT INTO admin_mfa_enrollment_codes (user_id, code_hash, expires_at) VALUES ($1::uuid, 'vivant-2', now())`, [CLIENT])).rejects.toThrow(/unique|duplicate/i);
    await sql(`INSERT INTO admin_mfa_enrollment_codes (user_id, code_hash, expires_at, consumed_at) VALUES ($1::uuid, 'consomme-1', now(), now())`, [CLIENT]);
    const partiel = await sql<{ indexdef: string }>(`SELECT indexdef FROM pg_indexes WHERE tablename = 'admin_mfa_enrollment_codes' AND indexdef ILIKE '%WHERE%'`);
    expect(partiel.length, "l'unicité est PARTIELLE (WHERE consumed_at IS NULL)").toBe(1);
    expect(partiel[0]!.indexdef).toMatch(/consumed_at IS NULL/);
    await sql(`INSERT INTO admin_mfa_backup_codes (user_id, code_hash) VALUES ($1::uuid, 'secours-1')`, [ADMIN]);
    await expect(sql(`INSERT INTO admin_mfa_backup_codes (user_id, code_hash) VALUES ($1::uuid, 'secours-1')`, [ADMIN])).rejects.toThrow(/unique|duplicate/i);
  });
});
