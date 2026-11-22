// Le SERVICE de la couche du personnel — rang 44, L36-3a-1 (D341). Joué avec des doubles du port (`satisfies`, D258) : la base n'est pas là, et argon2 non plus (D271 : le hachage réel vit en `test:int`).
// Ce que ce spec mesure : l'ORDRE des appels, le NOMBRE de vérifications de mot de passe (réelle / factice) — par ESPION, jamais par chronomètre (D290) —, l'identité à l'octet des refus,
// et ce que le service demande au magasin.
//
// ⛔ MP-8 / MP-17 / R-3 (D341) : un compte inconnu, un membre désactivé, une pause et un mauvais mot de passe rendent LE MÊME corps et paient UN argon2. Le VRAI hachage n'est vérifié que quand
// la tentative a été RÉSERVÉE par le magasin.
import { ConflictException, ForbiddenException } from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";
import { passwordSchema, StaffErrorCode, STAFF_DEVICE_DEFAULT_LABEL, type StaffLoginInput, type StaffPinLoginInput } from "@zwadj/types";
import { STAFF_COMMON_PASSWORDS } from "./staff-common-passwords";
import { StaffSessionService } from "./staff-session.service";
import type { StaffStore } from "./staff-store.types";

const SALLE = "018f0000-0000-7000-8000-0000000000b1";
const UTILISATEUR = "018f0000-0000-7000-8000-0000000000c1";
const user = { userId: UTILISATEUR, role: "PRO" } as const;
const ID_FRAIS = "018f0000-0000-7000-8000-0000000000f1";
const MEMBRE = { id: "m1", accountName: "Amine", role: "MANAGER", mustChangePassword: false } as const;
// Le membre TEL QUE LE MAGASIN LE RETROUVE : son état, l'échéance de son mot de passe et l'HEURE DE LA BASE (S-101, S-241) — `etatDuCompte` n'a pas d'autre horloge.
const HEURE_BASE = new Date("2026-11-19T10:00:00.000Z");
const ACTIF = { ...MEMBRE, status: "ACTIVE", passwordExpiresAt: new Date("2027-01-01T00:00:00.000Z"), now: HEURE_BASE } as const;
const ms = (n: number): Date => new Date(HEURE_BASE.getTime() + n);
const staff = { sessionId: "s1", memberId: "m1", role: "MANAGER", accountName: "Amine", mustChangePassword: false, proProfileId: SALLE } as const;

function monde(surcharge: Partial<StaffStore> = {}, hachage: { verify?: (hash: string, clair: string) => boolean } = {}, empreinte: { verify?: (membre: string, pin: string, hash: string) => boolean } = {}) {
  let n = 0;
  const jeton = () => `jeton-${String((n += 1)).padStart(36, "0")}`; // 42 + ... : une forme de jeton déterministe
  const defauts = {
    readLayer: vi.fn(async () => ({ proProfileId: SALLE, enabledAt: new Date("2026-11-01T10:00:00Z") })),
    // Rang 59 (D357, R-1) : l'identifiant du membre à l'ACTIVATION n'existe pas avant l'INSERT — le magasin en rend un frais (UUIDv7 tiré par la base), que le service passe au hacheur ET à l'INSERT.
    allocateMemberId: vi.fn<StaffStore["allocateMemberId"]>(async () => ID_FRAIS),
    activate: vi.fn<StaffStore["activate"]>(async () => ({ ok: true as const, member: MEMBRE, sessionId: "s1" })),
    findMember: vi.fn(async () => ACTIF),
    reservePasswordAttempt: vi.fn(async () => ({ reserved: true as const, passwordHash: "HASH-ACTUEL", failedCount: 1, pausedNow: false })),
    recordPasswordFailure: vi.fn(async () => undefined),
    resetPasswordAttempts: vi.fn(async () => undefined),
    openSession: vi.fn<StaffStore["openSession"]>(async () => ({ ok: true as const, member: MEMBRE, sessionId: "s1", deviceReused: false, pinIssued: false })),
    touchSession: vi.fn(async () => ({ ok: false as const })),
    peekSession: vi.fn(async () => ({ ok: false as const })),
    closeSession: vi.fn(async () => undefined),
    changePassword: vi.fn<StaffStore["changePassword"]>(async () => ({ ok: true as const, member: MEMBRE, otherSessionsEnded: 2, pinIssued: false })),
    listKnownMembers: vi.fn(async () => []),
    // Rang 58 (D356, L36-3b) : la connexion par PIN — le membre retrouvé par son identifiant, la RÉSERVATION atomique d'un essai (qui rend le haché lu), l'échec (qui pose le verrou au plafond), l'ouverture CONDITIONNÉE au haché lu.
    findMemberById: vi.fn(async () => ACTIF),
    reservePinAttempt: vi.fn<StaffStore["reservePinAttempt"]>(async () => ({ reserved: true as const, pinHash: "PIN-HASH-ACTUEL", failedCount: 1 })),
    recordPinFailure: vi.fn<StaffStore["recordPinFailure"]>(async () => ({ locked: false, sessionsEnded: 0 })),
    openSessionByPin: vi.fn<StaffStore["openSessionByPin"]>(async () => ({ ok: true as const, member: MEMBRE, sessionId: "s1" })),
    // Rang 56 (D354) : les quatre méthodes de gestion du personnel — le service de SESSION n'en appelle aucune ; le double doit seulement satisfaire le port.
    listMembers: vi.fn(async () => []),
    createMember: vi.fn<StaffStore["createMember"]>(async () => ({ ok: false as const, reason: "accountNameTaken" as const })),
    resetMemberPassword: vi.fn<StaffStore["resetMemberPassword"]>(async () => ({ ok: false as const, reason: "notFound" as const })),
    disableMember: vi.fn<StaffStore["disableMember"]>(async () => ({ ok: false as const, reason: "notFound" as const }))
  };
  // `satisfies` vérifie le double fusionné contre le port ; l'objet rendu garde les TYPES des espions par défaut (`.mock.calls` typé) — une union avec `Partial<StaffStore>` les aurait perdus.
  const magasin = { ...defauts, ...surcharge } satisfies StaffStore;
  const mots = {
    hash: vi.fn(async (clair: string) => `HACHE(${clair})`),
    verify: vi.fn(async (hash: string, clair: string) => hachage.verify?.(hash, clair) ?? false),
    verifyAgainstDummy: vi.fn(async (): Promise<false> => false)
  };
  const jetons = { generate: vi.fn(jeton), hash: vi.fn((t: string) => `sha(${t})`) };
  // Le HACHEUR DU PIN : le tirage est fixe (« 4821 »), le haché est lisible (`PIN(<identifiant>|4821)` : l'identifiant du membre est DANS le haché, rang 59, R-1), la vérification est celle que le test choisit — et le FACTICE est un espion (le coût d'un refus se COMPTE, D290).
  const pins = {
    generate: vi.fn(() => "4821"),
    hash: vi.fn((membre: string, pin: string) => `PIN(${membre}|${pin})`),
    verify: vi.fn((membre: string, pin: string, hash: string) => empreinte.verify?.(membre, pin, hash) ?? false),
    verifyAgainstDummy: vi.fn<(membre: string, pin: string) => void>()
  };
  return { service: new StaffSessionService(magasin, mots, jetons, pins), magasin: magasin as typeof defauts, mots, jetons, pins };
}

const CORPS_CONNEXION: StaffLoginInput = { accountName: "Amine", password: "Motdepasse1" };
const SANS_COOKIE = { session: undefined, devices: [] } as const;

async function corpsDuRefus(promesse: Promise<unknown>): Promise<{ status: number; corps: unknown }> {
  try {
    await promesse;
  } catch (e) {
    const h = e as { getStatus(): number; getResponse(): unknown };
    return { status: h.getStatus(), corps: h.getResponse() };
  }
  // Un refus attendu qui n'arrive pas est un ÉCHEC D'ASSERTION (`expect.fail`), pas une `Error` quelconque : sous une mutation du code, c'est ce qui rougit, et la campagne de neutralisation ne sait lire
  // comme une morsure qu'une assertion (R1, D304/D305).
  return expect.fail("un refus était attendu");
}

describe("login — la connexion par nom de compte et mot de passe (K-15)", () => {
  it("⛔ MP-8 — un mot de passe juste : UN seul hachage réel, AUCUN factice ; le membre est rendu, une session s'ouvre, le jeton de session est posé", async () => {
    const m = monde({}, { verify: () => true });
    const r = await m.service.login(user, CORPS_CONNEXION, SANS_COOKIE);
    expect(m.mots.verify).toHaveBeenCalledTimes(1);
    expect(m.mots.verify).toHaveBeenCalledWith("HASH-ACTUEL", "Motdepasse1");
    expect(m.mots.verifyAgainstDummy).not.toHaveBeenCalled();
    expect(r.body).toEqual({ member: MEMBRE, pin: null });
    expect(r.cookies.session).toBeTypeOf("string");
    expect(m.magasin.openSession).toHaveBeenCalledTimes(1);
  });

  it("la recherche du membre se fait par la CLÉ normalisée du nom, dans la salle du Bearer (jamais par le nom tel que tapé)", async () => {
    const m = monde({}, { verify: () => true });
    await m.service.login(user, { accountName: "  ÉMILIE  ", password: "Motdepasse1" }, SANS_COOKIE);
    expect(m.magasin.findMember).toHaveBeenCalledWith(SALLE, "emilie");
  });

  it("⛔ un compte INCONNU : un seul hachage FACTICE, JAMAIS le réel, aucune réservation, aucune ligne d'échec — et le refus est `STAFF_INVALID_CREDENTIALS` (401)", async () => {
    const m = monde({ findMember: vi.fn(async () => null) });
    const { status, corps } = await corpsDuRefus(m.service.login(user, CORPS_CONNEXION, SANS_COOKIE));
    expect(status).toBe(401);
    expect(corps).toEqual({ code: StaffErrorCode.STAFF_INVALID_CREDENTIALS, message: "staff.errors.invalidCredentials" });
    expect(m.mots.verifyAgainstDummy).toHaveBeenCalledTimes(1);
    expect(m.mots.verify).not.toHaveBeenCalled();
    expect(m.magasin.reservePasswordAttempt).not.toHaveBeenCalled();
    expect(m.magasin.recordPasswordFailure).not.toHaveBeenCalled();
    expect(m.magasin.openSession).not.toHaveBeenCalled();
  });

  it("un PRO sans profil (aucune salle) est traité comme un compte inconnu : factice, même refus", async () => {
    const m = monde({ readLayer: vi.fn(async () => null) });
    const { status } = await corpsDuRefus(m.service.login(user, CORPS_CONNEXION, SANS_COOKIE));
    expect(status).toBe(401);
    expect(m.mots.verifyAgainstDummy).toHaveBeenCalledTimes(1);
    expect(m.magasin.findMember).not.toHaveBeenCalled();
  });

  it("⛔ un membre DÉSACTIVÉ est un compte inconnu pour la connexion : factice, AUCUNE réservation (on ne compte pas d'échec sur un compte éteint), même refus", async () => {
    const m = monde({ findMember: vi.fn(async () => ({ ...ACTIF, status: "DISABLED" as const })) });
    const { status, corps } = await corpsDuRefus(m.service.login(user, CORPS_CONNEXION, SANS_COOKIE));
    expect(status).toBe(401);
    expect(corps).toEqual({ code: "STAFF_INVALID_CREDENTIALS", message: "staff.errors.invalidCredentials" });
    expect(m.mots.verifyAgainstDummy).toHaveBeenCalledTimes(1);
    expect(m.mots.verify).not.toHaveBeenCalled();
    expect(m.magasin.reservePasswordAttempt).not.toHaveBeenCalled();
  });

  it("⛔ MP-8 — un MAUVAIS mot de passe : un seul hachage réel (contre le hachage RENDU par la réservation), l'échec est consigné avec son compte, le refus est le même", async () => {
    const m = monde({}, { verify: () => false });
    const { status, corps } = await corpsDuRefus(m.service.login(user, CORPS_CONNEXION, SANS_COOKIE));
    expect(status).toBe(401);
    expect(corps).toEqual({ code: "STAFF_INVALID_CREDENTIALS", message: "staff.errors.invalidCredentials" });
    expect(m.mots.verify).toHaveBeenCalledTimes(1);
    expect(m.mots.verifyAgainstDummy).not.toHaveBeenCalled();
    expect(m.magasin.recordPasswordFailure).toHaveBeenCalledWith({ actor: user, memberId: "m1", failedCount: 1, pausedNow: false, action: "staff.login_failed" });
    expect(m.magasin.openSession).not.toHaveBeenCalled();
  });

  it("⛔ MP-16 — l'échec qui FRANCHIT le seuil est consigné tel que la réservation le rend : le compte d'échecs ET `pausedNow: true` (c'est ce booléen qui fait écrire la ligne de pause)", async () => {
    const m = monde({ reservePasswordAttempt: vi.fn(async () => ({ reserved: true as const, passwordHash: "HASH-ACTUEL", failedCount: 5, pausedNow: true })) }, { verify: () => false });
    await corpsDuRefus(m.service.login(user, CORPS_CONNEXION, SANS_COOKIE));
    expect(m.magasin.recordPasswordFailure).toHaveBeenCalledWith({ actor: user, memberId: "m1", failedCount: 5, pausedNow: true, action: "staff.login_failed" });
  });

  it("⛔ R-3 (D341) — PENDANT LA PAUSE (réservation refusée) : le FACTICE, JAMAIS le vrai hachage (même avec le bon mot de passe), AUCUN échec consigné — et le MÊME corps que le mauvais mot de passe", async () => {
    const m = monde({ reservePasswordAttempt: vi.fn(async () => ({ reserved: false as const })) }, { verify: () => true });
    const { status, corps } = await corpsDuRefus(m.service.login(user, CORPS_CONNEXION, SANS_COOKIE));
    expect(status).toBe(401);
    expect(corps).toEqual({ code: "STAFF_INVALID_CREDENTIALS", message: "staff.errors.invalidCredentials" });
    expect(m.mots.verifyAgainstDummy).toHaveBeenCalledTimes(1);
    expect(m.mots.verify, "le bon mot de passe n'est PAS vérifié pendant la pause").not.toHaveBeenCalled();
    expect(m.magasin.recordPasswordFailure).not.toHaveBeenCalled();
    expect(m.magasin.openSession).not.toHaveBeenCalled();
  });

  it("⛔ MP-8 / R-3 — inconnu, désactivé, en pause et mauvais mot de passe : QUATRE refus au corps IDENTIQUE à l'octet et au statut identique", async () => {
    const cas: Array<[string, Partial<StaffStore>, boolean]> = [
      ["inconnu", { findMember: vi.fn(async () => null) }, false],
      ["désactivé", { findMember: vi.fn(async () => ({ ...ACTIF, status: "DISABLED" as const })) }, false],
      ["en pause", { reservePasswordAttempt: vi.fn(async () => ({ reserved: false as const })) }, true],
      ["mauvais mot de passe", {}, false]
    ];
    const rendus = new Set<string>();
    for (const [, surcharge, verifieOk] of cas) {
      const m = monde(surcharge, { verify: () => verifieOk });
      const r = await corpsDuRefus(m.service.login(user, CORPS_CONNEXION, SANS_COOKIE));
      rendus.add(JSON.stringify(r));
    }
    expect(rendus.size).toBe(1);
  });

  it("⛔ un mot de passe juste mais un membre devenu inactif entre la réservation et l'ouverture (désactivation concurrente) : le MÊME refus, aucune session", async () => {
    const m = monde({ openSession: vi.fn(async () => ({ ok: false as const, reason: "memberChanged" as const })) }, { verify: () => true });
    const { status, corps } = await corpsDuRefus(m.service.login(user, CORPS_CONNEXION, SANS_COOKIE));
    expect(status).toBe(401);
    expect(corps).toEqual({ code: "STAFF_INVALID_CREDENTIALS", message: "staff.errors.invalidCredentials" });
  });

  // ── R-1 (D355) : « connexion ‖ réinitialisation » — l'ouverture est CONDITIONNÉE au hachage lu à la réservation ───────────────────────────────────────────────────────────────────────────────────────
  it("⛔ R-1 — l'ouverture est CONDITIONNÉE au hachage LU PAR LA RÉSERVATION : `openSession` reçoit `expectedPasswordHash`, et c'est CE hachage-là qui a été vérifié", async () => {
    const m = monde({ reservePasswordAttempt: vi.fn(async () => ({ reserved: true as const, passwordHash: "HASH-LU-A-LA-RESERVATION", failedCount: 1, pausedNow: false })) }, { verify: () => true });
    await m.service.login(user, CORPS_CONNEXION, SANS_COOKIE);
    expect(m.mots.verify).toHaveBeenCalledWith("HASH-LU-A-LA-RESERVATION", "Motdepasse1");
    expect(m.magasin.openSession).toHaveBeenCalledTimes(1);
    expect(m.magasin.openSession).toHaveBeenCalledWith(expect.objectContaining({ expectedPasswordHash: "HASH-LU-A-LA-RESERVATION" }));
  });

  it("⛔ R-1 — un mot de passe REMPLACÉ entre la réservation et l'ouverture (le magasin refuse l'ouverture) : le MÊME refus qu'un mauvais mot de passe, à l'octet — UN seul hachage réel, AUCUN factice, AUCUNE ligne d'échec, aucun cookie", async () => {
    const remplace = monde({ openSession: vi.fn(async () => ({ ok: false as const, reason: "memberChanged" as const })) }, { verify: () => true });
    const refusDOuverture = await corpsDuRefus(remplace.service.login(user, CORPS_CONNEXION, SANS_COOKIE));
    const mauvais = monde({}, { verify: () => false });
    const refusDeMotDePasse = await corpsDuRefus(mauvais.service.login(user, CORPS_CONNEXION, SANS_COOKIE));
    expect(refusDOuverture.status).toBe(401);
    expect(refusDOuverture, "même statut, même corps, à l'octet : aucune fuite d'état (R-3 de D341)").toEqual(refusDeMotDePasse);
    expect(remplace.mots.verify, "UN seul argon2 sur le vrai hachage : le coût d'un mauvais mot de passe").toHaveBeenCalledTimes(1);
    expect(mauvais.mots.verify).toHaveBeenCalledTimes(1);
    expect(remplace.mots.verifyAgainstDummy, "aucun hachage factice : la vraie vérification a déjà été payée").not.toHaveBeenCalled();
    expect(remplace.magasin.recordPasswordFailure, "S-253 : un refus d'ouverture n'est pas un échec de mot de passe — rien n'est consigné").not.toHaveBeenCalled();
    expect(remplace.magasin.openSession).toHaveBeenCalledTimes(1);
  });

  it("⛔ R-1 — le refus d'ouverture ne pose AUCUN cookie : l'exception remonte avant tout jeton rendu au contrôleur", async () => {
    const m = monde({ openSession: vi.fn(async () => ({ ok: false as const, reason: "memberChanged" as const })) }, { verify: () => true });
    const issue = await m.service.login(user, CORPS_CONNEXION, SANS_COOKIE).then(
      (reponse) => ({ refusee: false as const, cookies: reponse.cookies }),
      () => ({ refusee: true as const, cookies: null })
    );
    expect(issue.refusee, "la connexion est refusée").toBe(true);
    expect(issue.cookies, "aucune réponse, donc aucun cookie à poser").toBeNull();
  });

  it("la clé de la tentative est réservée AVANT toute vérification : l'ordre des appels est findMember, reservePasswordAttempt, verify, openSession", async () => {
    const ordre: string[] = [];
    const m = monde(
      {
        findMember: vi.fn(async () => { ordre.push("findMember"); return ACTIF; }),
        reservePasswordAttempt: vi.fn(async () => { ordre.push("reserve"); return { reserved: true as const, passwordHash: "H", failedCount: 1, pausedNow: false }; }),
        openSession: vi.fn(async () => { ordre.push("openSession"); return { ok: true as const, member: MEMBRE, sessionId: "s1", deviceReused: false, pinIssued: false }; })
      },
      { verify: () => { ordre.push("verify"); return true; } }
    );
    await m.service.login(user, CORPS_CONNEXION, SANS_COOKIE);
    expect(ordre).toEqual(["findMember", "reserve", "verify", "openSession"]);
  });

  // ── S-104 (R-3, D354) : le mot de passe À CHANGER et le TEMPORAIRE EXPIRÉ ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  it("⛔ S-104 — un mot de passe ORDINAIRE de 90 jours EXPIRÉ : la connexion est ADMISE (vrai hachage vérifié, session ouverte), et le membre rendu dit `mustChangePassword: true`", async () => {
    const m = monde({ findMember: vi.fn(async () => ({ ...ACTIF, passwordExpiresAt: ms(-1) })) }, { verify: () => true });
    const issue = await m.service.login(user, CORPS_CONNEXION, SANS_COOKIE).then((corps) => ({ admise: true as const, corps }), () => ({ admise: false as const, corps: null }));
    expect(issue.admise, "la connexion est ADMISE (un 401 ne doit pas remonter comme une exception que R1 lirait en plantage)").toBe(true);
    const r = issue.corps!;
    expect(m.mots.verify).toHaveBeenCalledTimes(1);
    expect(m.magasin.openSession).toHaveBeenCalledTimes(1);
    expect(r.body.member.mustChangePassword).toBe(true);
  });

  it("⛔ S-104 — un TEMPORAIRE non expiré (must_change_password) : la connexion est admise, et le membre rendu dit `mustChangePassword: true`", async () => {
    const m = monde({ findMember: vi.fn(async () => ({ ...ACTIF, mustChangePassword: true, passwordExpiresAt: ms(7 * 24 * 60 * 60_000) })) }, { verify: () => true });
    const issue = await m.service.login(user, CORPS_CONNEXION, SANS_COOKIE).then((corps) => ({ admise: true as const, corps }), () => ({ admise: false as const, corps: null }));
    expect(issue.admise, "la connexion est ADMISE (un 401 ne doit pas remonter comme une exception que R1 lirait en plantage)").toBe(true);
    const r = issue.corps!;
    expect(m.magasin.openSession).toHaveBeenCalledTimes(1);
    expect(r.body.member.mustChangePassword).toBe(true);
  });

  it("⛔ S-104 — un mot de passe valable : `mustChangePassword: false` (l'état est jugé, il n'est pas copié de la colonne)", async () => {
    const m = monde({}, { verify: () => true });
    expect((await m.service.login(user, CORPS_CONNEXION, SANS_COOKIE)).body.member.mustChangePassword).toBe(false);
  });

  it("⛔ S-104 — un TEMPORAIRE EXPIRÉ : la connexion est REFUSÉE comme un compte inconnu — le FACTICE, JAMAIS le vrai hachage (même avec le bon mot de passe), AUCUNE réservation (rien à compter), aucune session — et le MÊME corps", async () => {
    const m = monde({ findMember: vi.fn(async () => ({ ...ACTIF, mustChangePassword: true, passwordExpiresAt: ms(0) })) }, { verify: () => true });
    const { status, corps } = await corpsDuRefus(m.service.login(user, CORPS_CONNEXION, SANS_COOKIE));
    expect(status).toBe(401);
    expect(corps).toEqual({ code: StaffErrorCode.STAFF_INVALID_CREDENTIALS, message: "staff.errors.invalidCredentials" });
    expect(m.mots.verifyAgainstDummy).toHaveBeenCalledTimes(1);
    expect(m.mots.verify).not.toHaveBeenCalled();
    expect(m.magasin.reservePasswordAttempt).not.toHaveBeenCalled();
    expect(m.magasin.recordPasswordFailure).not.toHaveBeenCalled();
    expect(m.magasin.openSession).not.toHaveBeenCalled();
  });

  it("⛔ S-104 — le temporaire expiré rend EXACTEMENT le corps d'un compte inconnu, d'un désactivé et d'un mauvais mot de passe (aucun refus ne dit pourquoi)", async () => {
    const refus = async (surcharge: Partial<StaffStore>, verify: boolean) => JSON.stringify(await corpsDuRefus(monde(surcharge, { verify: () => verify }).service.login(user, CORPS_CONNEXION, SANS_COOKIE)));
    const inconnu = await refus({ findMember: vi.fn(async () => null) }, true);
    const desactive = await refus({ findMember: vi.fn(async () => ({ ...ACTIF, status: "DISABLED" as const })) }, true);
    const faux = await refus({}, false);
    const expire = await refus({ findMember: vi.fn(async () => ({ ...ACTIF, mustChangePassword: true, passwordExpiresAt: ms(-1) })) }, true);
    expect(new Set([inconnu, desactive, faux, expire]).size).toBe(1);
  });

  it("⛔ MP-41 — l'état est jugé à l'HEURE DE LA BASE rendue avec le membre : une échéance future de l'horloge réelle mais passée de la base est expirée", async () => {
    const m = monde({ findMember: vi.fn(async () => ({ ...ACTIF, mustChangePassword: true, passwordExpiresAt: new Date("2099-01-01T00:00:00.000Z"), now: new Date("2099-06-01T00:00:00.000Z") })) }, { verify: () => true });
    await corpsDuRefus(m.service.login(user, CORPS_CONNEXION, SANS_COOKIE));
    expect(m.magasin.openSession).not.toHaveBeenCalled();
  });

  it("l'appareil : sans cookie d'appareil, un jeton neuf est offert (le magasin le crée) et le cookie d'appareil est posé", async () => {
    const m = monde({}, { verify: () => true });
    const r = await m.service.login(user, CORPS_CONNEXION, SANS_COOKIE);
    expect(r.cookies.device).toBeDefined();
    expect(r.cookies.device!.suffix).toMatch(/^[A-Za-z0-9_-]{8}$/);
    expect(r.cookies.device!.token).toBeTypeOf("string");
    const entree = m.magasin.openSession.mock.calls[0]![0];
    expect(entree.candidateDeviceHashes).toEqual([]);
    expect(entree.deviceLabel).toBe(STAFF_DEVICE_DEFAULT_LABEL);
  });

  it("⛔ MP-3 — les cookies d'appareil présentés sont transmis HACHÉS (jamais en clair), et quand le magasin RÉUTILISE un appareil reconnu, aucun cookie d'appareil neuf n'est posé", async () => {
    const m = monde({ openSession: vi.fn(async () => ({ ok: true as const, member: MEMBRE, sessionId: "s1", deviceReused: true, pinIssued: false })) }, { verify: () => true });
    const r = await m.service.login(user, CORPS_CONNEXION, { session: undefined, devices: [{ name: "zwadj_dv_abcd1234", value: "valeur-claire-1" }, { name: "zwadj_dv_wxyz9876", value: "valeur-claire-2" }] });
    const entree = m.magasin.openSession.mock.calls[0]![0];
    expect(entree.candidateDeviceHashes).toEqual(["sha(valeur-claire-1)", "sha(valeur-claire-2)"]);
    // Le double de hachage écrit `sha(<valeur>)` : les formes HACHÉES attendues contiennent donc le mot « valeur-claire ». On les retire, puis la valeur CLAIRE ne doit plus figurer NULLE PART dans ce que reçoit le magasin.
    const sansLesHaches = JSON.stringify(entree).replaceAll("sha(valeur-claire-1)", "").replaceAll("sha(valeur-claire-2)", "");
    expect(sansLesHaches).not.toContain("valeur-claire");
    expect(r.cookies.device).toBeUndefined();
  });

  it("les jetons de session et d'appareil sont transmis HACHÉS, et le jeton de session posé en cookie est le jeton en clair dont le hachage a été donné", async () => {
    const m = monde({}, { verify: () => true });
    const r = await m.service.login(user, CORPS_CONNEXION, SANS_COOKIE);
    const entree = m.magasin.openSession.mock.calls[0]![0];
    expect(entree.sessionTokenHash).toBe(`sha(${r.cookies.session as string})`);
    expect(entree.newDeviceTokenHash).toBe(`sha(${r.cookies.device!.token})`);
    expect(entree.actor).toEqual(user);
    expect(entree.proProfileId).toBe(SALLE);
    expect(entree.memberId).toBe("m1");
  });
});

describe("activate — K-14 : le propriétaire crée le Manager", () => {
  const corps = { accountName: "Émilie B.", password: "Zq7!xvn3-Pk2" };

  it("crée le Manager : hachage du mot de passe, clé normalisée du nom, session ET appareil dans la même demande au magasin, libellé d'appareil constant", async () => {
    const m = monde();
    const r = await m.service.activate(user, corps);
    expect(m.mots.hash).toHaveBeenCalledWith("Zq7!xvn3-Pk2");
    const entree = m.magasin.activate.mock.calls[0]![0];
    expect(entree).toMatchObject({
      actor: user,
      accountName: "Émilie B.",
      accountNameKey: "emilie b.",
      passwordHash: "HACHE(Zq7!xvn3-Pk2)",
      memberId: ID_FRAIS,
      pinHash: `PIN(${ID_FRAIS}|4821)`,
      deviceLabel: STAFF_DEVICE_DEFAULT_LABEL
    });
    expect(entree.sessionTokenHash).toBe(`sha(${r.cookies.session as string})`);
    expect(entree.deviceTokenHash).toBe(`sha(${r.cookies.device!.token})`);
    expect(r.body, "K-14 rend le PIN UNE fois, avec le membre").toEqual({ member: MEMBRE, pin: "4821" });
  });

  it("⛔ rang 58 — le PIN tiré est HACHÉ avant d'atteindre le magasin : le magasin reçoit `PIN(<identifiant>|4821)`, JAMAIS « 4821 » (R-2, MP-11) ; UN tirage, UN hachage", async () => {
    const m = monde();
    await m.service.activate(user, corps);
    const entree = m.magasin.activate.mock.calls[0]![0];
    expect(m.pins.generate).toHaveBeenCalledTimes(1);
    expect(m.pins.hash).toHaveBeenCalledTimes(1);
    expect(m.pins.hash).toHaveBeenCalledWith(ID_FRAIS, "4821");
    expect(JSON.stringify(entree).includes('"4821"'), "le PIN en clair n'est nulle part dans ce que reçoit le magasin").toBe(false);
  });

  it("⛔ rang 59, R-1 — l'identifiant du membre est demandé au magasin AVANT le hachage, passé à l'INSERT (`memberId`) ET au hacheur : le haché que le magasin reçoit LIE le membre qui sera écrit", async () => {
    const ordre: string[] = [];
    const m = monde({ allocateMemberId: vi.fn(async () => { ordre.push("allocateMemberId"); return ID_FRAIS; }), activate: vi.fn(async () => { ordre.push("activate"); return { ok: true as const, member: MEMBRE, sessionId: "s1" }; }) });
    await m.service.activate(user, corps);
    expect(m.magasin.allocateMemberId).toHaveBeenCalledTimes(1);
    expect(m.pins.hash).toHaveBeenCalledWith(ID_FRAIS, "4821");
    expect(ordre, "l'identifiant est connu avant l'écriture du membre").toEqual(["allocateMemberId", "activate"]);
  });

  it("⛔ rang 58 — un refus du magasin (déjà activée, nom pris…) ne rend AUCUN PIN : l'exception remonte, aucune réponse", async () => {
    const m = monde({ activate: vi.fn(async () => ({ ok: false as const, reason: "alreadyActivated" as const })) });
    const issue = await m.service.activate(user, corps).then(
      (reponse) => ({ refusee: false as const, reponse }),
      () => ({ refusee: true as const, reponse: null })
    );
    expect(issue.refusee).toBe(true);
    expect(issue.reponse).toBeNull();
  });

  it("⛔ MP-24 — un mot de passe COURANT est refusé (400 `STAFF_PASSWORD_COMMON`) AVANT tout hachage et tout appel au magasin — la valeur est DÉRIVÉE de la liste (une entrée qui passe déjà le schéma), jamais écrite de mémoire", async () => {
    const m = monde();
    const courant = STAFF_COMMON_PASSWORDS.find((p) => passwordSchema.safeParse(p).success);
    expect(courant, "la liste doit contenir une entrée que le schéma laisse passer, sinon ce test ne mesure rien").toBeDefined();
    const { status, corps: c } = await corpsDuRefus(m.service.activate(user, { accountName: "Amine", password: courant! }));
    expect(status).toBe(400);
    expect(c).toEqual({ code: StaffErrorCode.STAFF_PASSWORD_COMMON, message: "staff.errors.passwordCommon" });
    expect(m.mots.hash).not.toHaveBeenCalled();
    expect(m.magasin.activate).not.toHaveBeenCalled();
  });

  it("les quatre refus du magasin sont traduits en erreurs MÉTIER : 409 déjà activée, 403 e-mail non vérifié, 403 `FORBIDDEN` sans profil, 409 nom déjà pris", async () => {
    const cas: Array<[string, "alreadyActivated" | "emailNotVerified" | "profileMissing" | "accountNameTaken", number, string]> = [
      ["déjà activée", "alreadyActivated", 409, "STAFF_ALREADY_ACTIVATED"],
      ["e-mail non vérifié", "emailNotVerified", 403, "STAFF_EMAIL_NOT_VERIFIED"],
      ["sans profil", "profileMissing", 403, "FORBIDDEN"],
      ["nom déjà pris", "accountNameTaken", 409, "STAFF_ACCOUNT_NAME_TAKEN"]
    ];
    for (const [nom, raison, statut, code] of cas) {
      const m = monde({ activate: vi.fn(async () => ({ ok: false as const, reason: raison })) });
      const r = await corpsDuRefus(m.service.activate(user, corps));
      expect(r.status, nom).toBe(statut);
      expect((r.corps as { code: string }).code, nom).toBe(code);
    }
  });

  it("les erreurs sont du bon type Nest (BadRequest / Conflict / Forbidden) : la couche HTTP ne traduit rien d'autre", async () => {
    const m = monde({ activate: vi.fn(async () => ({ ok: false as const, reason: "alreadyActivated" as const })) });
    await expect(m.service.activate(user, corps)).rejects.toBeInstanceOf(ConflictException);
    const m2 = monde({ activate: vi.fn(async () => ({ ok: false as const, reason: "emailNotVerified" as const })) });
    await expect(m2.service.activate(user, corps)).rejects.toBeInstanceOf(ForbiddenException);
  });
});

describe("changePassword — K-18 : le compteur est PARTAGÉ avec la connexion (S-102)", () => {
  const entree = { currentPassword: "Ancien1motdepasse", newPassword: "Zq7!xvn3-Pk2" };

  it("un mot de passe actuel juste : réserve, vérifie le réel, compare à l'actuel pour la réutilisation, hache le nouveau, remplace SOUS la condition du hachage lu, et rend le membre", async () => {
    const m = monde({}, { verify: (hash, clair) => hash === "HASH-ACTUEL" && clair === "Ancien1motdepasse" });
    const r = await m.service.changePassword(user, staff, entree);
    expect(m.magasin.reservePasswordAttempt).toHaveBeenCalledWith("m1");
    expect(m.mots.hash).toHaveBeenCalledWith("Zq7!xvn3-Pk2");
    expect(m.magasin.changePassword).toHaveBeenCalledWith({
      actor: user,
      memberId: "m1",
      currentSessionId: "s1",
      expectedPasswordHash: "HASH-ACTUEL",
      newPasswordHash: "HACHE(Zq7!xvn3-Pk2)",
      newPinHash: "PIN(m1|4821)"
    });
    expect(r.body).toEqual({ member: MEMBRE, pin: null });
  });

  it("⛔ MP-5 — la session COURANTE est transmise : le magasin termine les AUTRES, pas celle-ci", async () => {
    // Le vérificateur DISCRIMINE (comme celui du premier cas) : « valide tout contre le hachage courant » ferait aussi passer le NOUVEAU mot de passe pour identique à l'actuel (la réutilisation est un second `verify`).
    const m = monde({}, { verify: (hash, clair) => hash === "HASH-ACTUEL" && clair === "Ancien1motdepasse" });
    await m.service.changePassword(user, staff, entree);
    expect(m.magasin.changePassword.mock.calls[0]![0].currentSessionId).toBe("s1");
  });

  it("⛔ un mot de passe actuel FAUX : 400 `STAFF_CURRENT_PASSWORD_INVALID`, l'échec est consigné et compté, rien n'est remplacé", async () => {
    const m = monde({}, { verify: () => false });
    const { status, corps } = await corpsDuRefus(m.service.changePassword(user, staff, entree));
    expect(status).toBe(400);
    expect(corps).toEqual({ code: StaffErrorCode.STAFF_CURRENT_PASSWORD_INVALID, message: "staff.errors.currentPasswordInvalid" });
    expect(m.magasin.recordPasswordFailure).toHaveBeenCalledWith({ actor: user, memberId: "m1", failedCount: 1, pausedNow: false, action: "staff.password_change_failed" });
    expect(m.magasin.changePassword).not.toHaveBeenCalled();
  });

  it("⛔ PENDANT LA PAUSE : le factice, jamais le vrai hachage, le MÊME refus, aucun échec consigné", async () => {
    const m = monde({ reservePasswordAttempt: vi.fn(async () => ({ reserved: false as const })) }, { verify: () => true });
    const { status, corps } = await corpsDuRefus(m.service.changePassword(user, staff, entree));
    expect(status).toBe(400);
    expect((corps as { code: string }).code).toBe("STAFF_CURRENT_PASSWORD_INVALID");
    expect(m.mots.verifyAgainstDummy).toHaveBeenCalledTimes(1);
    expect(m.mots.verify).not.toHaveBeenCalled();
    expect(m.magasin.recordPasswordFailure).not.toHaveBeenCalled();
  });

  it("⛔ MP-24 — un nouveau mot de passe IDENTIQUE à l'actuel : 400 `STAFF_PASSWORD_REUSED`, le compteur est remis à zéro (le bon mot de passe actuel n'est pas un échec), rien n'est remplacé", async () => {
    const m = monde({}, { verify: () => true });
    const { status, corps } = await corpsDuRefus(m.service.changePassword(user, staff, entree));
    expect(status).toBe(400);
    expect(corps).toEqual({ code: StaffErrorCode.STAFF_PASSWORD_REUSED, message: "staff.errors.passwordReused" });
    expect(m.mots.verify).toHaveBeenCalledTimes(2);
    expect(m.mots.verify).toHaveBeenNthCalledWith(2, "HASH-ACTUEL", "Zq7!xvn3-Pk2");
    expect(m.magasin.resetPasswordAttempts).toHaveBeenCalledWith("m1");
    expect(m.magasin.changePassword).not.toHaveBeenCalled();
  });

  it("⛔ MP-24 — un nouveau mot de passe COURANT est refusé AVANT toute réservation : un refus qui ne dit rien de l'actuel ne consomme pas d'essai", async () => {
    const m = monde();
    const courant = STAFF_COMMON_PASSWORDS.find((p) => passwordSchema.safeParse(p).success)!;
    const { status, corps } = await corpsDuRefus(m.service.changePassword(user, staff, { currentPassword: "Ancien1motdepasse", newPassword: courant }));
    expect(status).toBe(400);
    expect(corps).toEqual({ code: StaffErrorCode.STAFF_PASSWORD_COMMON, message: "staff.errors.passwordCommon" });
    expect(m.magasin.reservePasswordAttempt).not.toHaveBeenCalled();
    expect(m.mots.hash).not.toHaveBeenCalled();
  });

  it("un remplacement qui a perdu une course (le hachage lu n'est plus le courant) : le même refus que le mot de passe actuel faux", async () => {
    const m = monde({ changePassword: vi.fn(async () => ({ ok: false as const, reason: "changedConcurrently" as const })) }, { verify: (hash, clair) => hash === "HASH-ACTUEL" && clair === "Ancien1motdepasse" });
    const { status, corps } = await corpsDuRefus(m.service.changePassword(user, staff, entree));
    expect(status).toBe(400);
    expect((corps as { code: string }).code).toBe("STAFF_CURRENT_PASSWORD_INVALID");
  });
});

describe("logout — K-16", () => {
  it("termine la session COURANTE (celle du contexte posé par le garde) et demande l'effacement du cookie de session ; l'appareil reste", async () => {
    const m = monde();
    const r = await m.service.logout(user, staff);
    expect(m.magasin.closeSession).toHaveBeenCalledWith({ actor: user, sessionId: "s1", memberId: "m1" });
    expect(r.body).toEqual({ status: "ok" });
    expect(r.cookies.session).toBeNull();
    expect(r.cookies.device).toBeUndefined();
  });
});

describe("state — K-17 : exemptée, jamais un refus", () => {
  it("couche éteinte : `enabled: false`, aucun membre, et AUCUNE autre lecture", async () => {
    const m = monde({ readLayer: vi.fn(async () => ({ proProfileId: SALLE, enabledAt: null })) });
    const r = await m.service.state(user, { session: "x".repeat(43), devices: [] });
    expect(r).toEqual({ enabled: false, member: null, knownMembers: [] });
    expect(m.magasin.peekSession).not.toHaveBeenCalled();
    expect(m.magasin.listKnownMembers).not.toHaveBeenCalled();
  });

  it("couche activée, sans cookie de session : `member: null` (jamais un 401), les membres reconnus sur ce poste sont listés par le hachage de leurs cookies d'appareil", async () => {
    const m = monde({ listKnownMembers: vi.fn(async () => [{ id: "m1", accountName: "Amine", role: "MANAGER" as const }]) });
    const r = await m.service.state(user, { session: undefined, devices: [{ name: "zwadj_dv_abcd1234", value: "claire" }] });
    expect(r).toEqual({ enabled: true, member: null, knownMembers: [{ id: "m1", accountName: "Amine", role: "MANAGER" }] });
    expect(m.magasin.listKnownMembers).toHaveBeenCalledWith({ proProfileId: SALLE, deviceTokenHashes: ["sha(claire)"] });
    expect(m.magasin.peekSession).not.toHaveBeenCalled();
  });

  it("⛔ la lecture de l'état ne PROLONGE JAMAIS la session : elle passe par `peekSession` (lecture seule), jamais par `touchSession`", async () => {
    const m = monde({ peekSession: vi.fn(async () => ({ ok: true as const, session: { sessionId: "s1", memberId: "m1", role: "MANAGER" as const, accountName: "Amine", mustChangePassword: false, status: "ACTIVE" as const, passwordExpiresAt: ACTIF.passwordExpiresAt, now: HEURE_BASE } })) });
    const r = await m.service.state(user, { session: "y".repeat(43), devices: [] });
    expect(m.magasin.peekSession).toHaveBeenCalledWith({ tokenHash: `sha(${"y".repeat(43)})`, proProfileId: SALLE });
    expect(m.magasin.touchSession).not.toHaveBeenCalled();
    expect(r.member).toEqual({ id: "m1", accountName: "Amine", role: "MANAGER", mustChangePassword: false });
  });

  it("⛔ S-104 — l'état d'un membre dont le mot de passe est À CHANGER (temporaire, ou ordinaire expiré) dit `mustChangePassword: true` — jugé par `etatDuCompte`, pas copié de la colonne", async () => {
    const session = (surcharge: Record<string, unknown>) => ({ sessionId: "s1", memberId: "m1", role: "MANAGER" as const, accountName: "Amine", mustChangePassword: false, status: "ACTIVE" as const, passwordExpiresAt: ACTIF.passwordExpiresAt, now: HEURE_BASE, ...surcharge });
    const temporaire = monde({ peekSession: vi.fn(async () => ({ ok: true as const, session: session({ mustChangePassword: true, passwordExpiresAt: ms(1) }) })) });
    expect((await temporaire.service.state(user, { session: "y".repeat(43), devices: [] })).member?.mustChangePassword).toBe(true);
    const ordinaireExpire = monde({ peekSession: vi.fn(async () => ({ ok: true as const, session: session({ passwordExpiresAt: ms(0) }) })) });
    expect((await ordinaireExpire.service.state(user, { session: "y".repeat(43), devices: [] })).member?.mustChangePassword).toBe(true);
  });

  it("⛔ S-104 — un TEMPORAIRE EXPIRÉ n'a pas de session : l'état rend `member: null` (comme le garde le refuse), jamais un membre « connecté » qu'aucune route n'acceptera", async () => {
    const m = monde({ peekSession: vi.fn(async () => ({ ok: true as const, session: { sessionId: "s1", memberId: "m1", role: "MANAGER" as const, accountName: "Amine", mustChangePassword: true, status: "ACTIVE" as const, passwordExpiresAt: ms(0), now: HEURE_BASE } })) });
    const r = await m.service.state(user, { session: "y".repeat(43), devices: [] });
    expect(r.enabled).toBe(true);
    expect(r.member).toBeNull();
  });

  it("sans profil : couche éteinte, sans erreur", async () => {
    const m = monde({ readLayer: vi.fn(async () => null) });
    expect(await m.service.state(user, SANS_COOKIE)).toEqual({ enabled: false, member: null, knownMembers: [] });
  });
});

// ══ RANG 58, L36-3b (D356) — l'ÉMISSION du PIN par la connexion (K-15) et le changement de mot de passe (K-18) : UNE règle, celle du magasin sous verrou ════════════════════════════════════════════════════════
// Le service tire TOUJOURS un PIN candidat et le hache (un tirage ne coûte rien) ; c'est le MAGASIN, sous le verrou du membre, qui décide s'il l'installe (le PIN n'est pas valable : absent, expiré, verrouillé) et
// qui le dit (`pinIssued`). Le service ne rend le PIN en clair QUE si le magasin l'a installé : un PIN montré qui n'est pas celui qui est stocké est pire qu'un PIN non montré.
describe("rang 58 — K-15 et K-18 rendent le PIN UNE fois, quand le magasin l'a installé", () => {
  it("⛔ la connexion : le PIN candidat est tiré et HACHÉ, le haché est passé à l'ouverture (`newPinHash`), le clair n'y est PAS", async () => {
    const m = monde({}, { verify: () => true });
    await m.service.login(user, CORPS_CONNEXION, SANS_COOKIE);
    expect(m.pins.generate).toHaveBeenCalledTimes(1);
    expect(m.pins.hash).toHaveBeenCalledWith("m1", "4821");
    expect(m.magasin.openSession).toHaveBeenCalledWith(expect.objectContaining({ newPinHash: "PIN(m1|4821)" }));
    expect(JSON.stringify(m.magasin.openSession.mock.calls[0]![0]).includes('"4821"')).toBe(false);
  });

  it("⛔ la connexion, PIN INSTALLÉ par le magasin (`pinIssued: true`) : le corps porte le PIN en clair, une fois", async () => {
    const m = monde({ openSession: vi.fn(async () => ({ ok: true as const, member: MEMBRE, sessionId: "s1", deviceReused: false, pinIssued: true })) }, { verify: () => true });
    const r = await m.service.login(user, CORPS_CONNEXION, SANS_COOKIE);
    expect(r.body).toEqual({ member: MEMBRE, pin: "4821" });
  });

  it("⛔ la connexion, PIN DÉJÀ VALABLE (`pinIssued: false`) : `pin: null` — le PIN n'est jamais relisible, aucune route ne le rend une seconde fois", async () => {
    const m = monde({}, { verify: () => true });
    expect((await m.service.login(user, CORPS_CONNEXION, SANS_COOKIE)).body.pin).toBeNull();
  });

  it("⛔ une connexion REFUSÉE ne rend aucun PIN : un mauvais mot de passe n'ouvre ni session ni PIN (le candidat tiré n'est jamais montré)", async () => {
    const m = monde({}, { verify: () => false });
    const issue = await m.service.login(user, CORPS_CONNEXION, SANS_COOKIE).then(
      (r) => ({ refusee: false as const, r }),
      () => ({ refusee: true as const, r: null })
    );
    expect(issue.refusee).toBe(true);
    expect(issue.r).toBeNull();
  });

  it("⛔ le changement de mot de passe : le candidat haché est passé au magasin (`newPinHash`) ; PIN installé → il est rendu, sinon `pin: null`", async () => {
    const entree = { currentPassword: "Ancien1motdepasse", newPassword: "Zq7!xvn3-Pk2" };
    const verifie = { verify: (hash: string, clair: string) => hash === "HASH-ACTUEL" && clair === "Ancien1motdepasse" };
    const installe = monde({ changePassword: vi.fn(async () => ({ ok: true as const, member: MEMBRE, otherSessionsEnded: 0, pinIssued: true })) }, verifie);
    expect((await installe.service.changePassword(user, staff, entree)).body).toEqual({ member: MEMBRE, pin: "4821" });
    expect(installe.magasin.changePassword).toHaveBeenCalledWith(expect.objectContaining({ newPinHash: "PIN(m1|4821)" }));
    const valable = monde({}, verifie);
    expect((await valable.service.changePassword(user, staff, entree)).body.pin).toBeNull();
  });
});

// ══ RANG 58, L36-3b (D356, K-23, R-3) — LA CONNEXION PAR PIN ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// ⛔ UN REFUS, UN CORPS, UN COÛT (R-3) : membre inconnu, couche éteinte, membre désactivé, temporaire expiré, appareil absent ou PIN non valable (la réservation refusée), PIN faux, ouverture refusée sous verrou
// rendent le MÊME 401 `STAFF_INVALID_CREDENTIALS` et paient UN calcul de HMAC chacun — compté par espion (D290), jamais par chronomètre.
const CORPS_PIN: StaffPinLoginInput = { memberId: "018f0000-0000-7000-8000-0000000000a1", pin: "4821" };
const AVEC_APPAREIL = { session: undefined, devices: [{ name: "zwadj_dv_abcd1234", value: "cookie-appareil-clair" }] } as const;

describe("pinLogin — la connexion par PIN (K-23)", () => {
  it("⛔ un PIN juste : UN calcul de HMAC (la vraie vérification, contre le haché RENDU par la réservation), AUCUN factice, une session s'ouvre, le cookie de session est posé et AUCUN cookie d'appareil neuf (l'appareil est celui du poste)", async () => {
    const m = monde({}, {}, { verify: (membre, pin, hash) => membre === "m1" && pin === "4821" && hash === "PIN-HASH-ACTUEL" });
    // Les arguments de `verify` se lisent AVANT le résultat : un service qui les échange rend un 401 (la vérification échoue) — l'assertion d'arguments doit être atteinte, pas masquée par l'exception (cible S-5 de r58, muette sinon).
    const appel = m.service.pinLogin(user, CORPS_PIN, AVEC_APPAREIL);
    await appel.catch(() => undefined);
    expect(m.pins.verify).toHaveBeenCalledTimes(1);
    expect(m.pins.verify).toHaveBeenCalledWith("m1", "4821", "PIN-HASH-ACTUEL");
    const r = await appel;
    expect(m.pins.verifyAgainstDummy).not.toHaveBeenCalled();
    expect(r.body).toEqual({ member: MEMBRE });
    expect(r.cookies.session).toBeTypeOf("string");
    expect(r.cookies.device, "aucun cookie d'appareil neuf : le poste est déjà reconnu").toBeUndefined();
    expect(m.magasin.openSessionByPin).toHaveBeenCalledTimes(1);
    expect(m.mots.verify, "le PIN ne passe jamais par argon2").not.toHaveBeenCalled();
  });

  it("⛔ rang 59, R-1 — la VÉRIFICATION utilise l'identifiant LU EN BASE (`member.id`), jamais la chaîne du corps : un identifiant en MAJUSCULES (accepté par le schéma et par `::uuid`) vérifie le bon PIN", async () => {
    const enMajuscules = { ...CORPS_PIN, memberId: CORPS_PIN.memberId.toUpperCase() };
    const m = monde({}, {}, { verify: (membre, pin, hash) => membre === "m1" && pin === "4821" && hash === "PIN-HASH-ACTUEL" });
    // Les arguments de `verify` se lisent AVANT le résultat : un service qui hache la chaîne du corps rend un 401 (la vérification échoue), et l'exception masquerait l'assertion (même piège que la cible S-5 de r58).
    const issue = await m.service.pinLogin(user, enMajuscules, AVEC_APPAREIL).then(
      (r) => ({ refuse: false as const, r }),
      () => ({ refuse: true as const, r: null })
    );
    expect(m.pins.verify).toHaveBeenCalledWith("m1", "4821", "PIN-HASH-ACTUEL");
    expect(issue.refuse, "le bon PIN ouvre la session").toBe(false);
    expect(issue.r?.body).toEqual({ member: MEMBRE });
  });

  it("⛔ rang 59, R-1 — le refus FACTICE paie le calcul sur l'identifiant ET le PIN REÇUS (le même calcul qu'une vérification) : couche éteinte, appareil absent", async () => {
    const eteinte = monde({ readLayer: vi.fn(async () => ({ proProfileId: SALLE, enabledAt: null })) });
    await corpsDuRefus(eteinte.service.pinLogin(user, CORPS_PIN, AVEC_APPAREIL));
    expect(eteinte.pins.verifyAgainstDummy).toHaveBeenCalledWith(CORPS_PIN.memberId, "4821");
    const sansAppareil = monde({}, {}, { verify: () => true });
    await corpsDuRefus(sansAppareil.service.pinLogin(user, CORPS_PIN, SANS_COOKIE));
    expect(sansAppareil.pins.verifyAgainstDummy).toHaveBeenCalledWith(CORPS_PIN.memberId, "4821");
  });

  it("⛔ l'ORDRE est la règle : la salle, le membre, la RÉSERVATION de l'essai, ENSUITE la vérification du PIN, puis l'ouverture", async () => {
    const ordre: string[] = [];
    const m = monde(
      {
        readLayer: vi.fn(async () => { ordre.push("readLayer"); return { proProfileId: SALLE, enabledAt: new Date("2026-11-01T10:00:00Z") }; }),
        findMemberById: vi.fn(async () => { ordre.push("findMemberById"); return ACTIF; }),
        reservePinAttempt: vi.fn(async () => { ordre.push("reserve"); return { reserved: true as const, pinHash: "H", failedCount: 1 }; }),
        openSessionByPin: vi.fn(async () => { ordre.push("openSessionByPin"); return { ok: true as const, member: MEMBRE, sessionId: "s1" }; })
      },
      {},
      { verify: () => { ordre.push("verify"); return true; } }
    );
    await m.service.pinLogin(user, CORPS_PIN, AVEC_APPAREIL);
    expect(ordre).toEqual(["readLayer", "findMemberById", "reserve", "verify", "openSessionByPin"]);
  });

  it("⛔ MP-2 — la réservation reçoit la salle du BEARER, le membre visé et les cookies d'appareil HACHÉS (jamais en clair)", async () => {
    const m = monde({}, {}, { verify: () => true });
    await m.service.pinLogin(user, CORPS_PIN, AVEC_APPAREIL);
    expect(m.magasin.reservePinAttempt).toHaveBeenCalledWith({ proProfileId: SALLE, memberId: CORPS_PIN.memberId, deviceTokenHashes: ["sha(cookie-appareil-clair)"] });
    expect(m.magasin.reservePinAttempt.mock.calls[0]![0].deviceTokenHashes, "la valeur claire du cookie n'est AUCUN des éléments transmis (le double `sha` enveloppe la valeur : on compare les éléments, pas une sous-chaîne)").not.toContain("cookie-appareil-clair");
  });

  it("⛔ MP-2 — SANS cookie d'appareil, la réservation n'est PAS demandée : aucun essai n'est consommé (un porteur du seul Bearer ne verrouille pas un membre) — refus, UN calcul de HMAC factice", async () => {
    const m = monde({}, {}, { verify: () => true });
    const { status } = await corpsDuRefus(m.service.pinLogin(user, CORPS_PIN, SANS_COOKIE));
    expect(status).toBe(401);
    expect(m.magasin.reservePinAttempt).not.toHaveBeenCalled();
    expect(m.pins.verifyAgainstDummy).toHaveBeenCalledTimes(1);
    expect(m.pins.verify).not.toHaveBeenCalled();
  });

  it("⛔ le jeton de session posé est celui dont le HACHAGE a été donné à l'ouverture ; l'ouverture est CONDITIONNÉE au haché lu par la réservation (R-3, patron de D355), pour CE membre, dans CETTE salle", async () => {
    const m = monde({ reservePinAttempt: vi.fn(async () => ({ reserved: true as const, pinHash: "PIN-HASH-LU", failedCount: 2 })) }, {}, { verify: () => true });
    const r = await m.service.pinLogin(user, CORPS_PIN, AVEC_APPAREIL);
    expect(m.magasin.openSessionByPin).toHaveBeenCalledWith({
      actor: user,
      proProfileId: SALLE,
      memberId: CORPS_PIN.memberId,
      expectedPinHash: "PIN-HASH-LU",
      sessionTokenHash: `sha(${r.cookies.session as string})`,
      candidateDeviceHashes: ["sha(cookie-appareil-clair)"]
    });
  });

  it("⛔ un PIN FAUX : UN calcul de HMAC réel, l'échec est consigné avec le compte de la réservation ET le haché lu (le verrou ne se pose que sur CE PIN), aucune session — même refus", async () => {
    const m = monde({ reservePinAttempt: vi.fn(async () => ({ reserved: true as const, pinHash: "PIN-HASH-LU", failedCount: 2 })) }, {}, { verify: () => false });
    const { status, corps } = await corpsDuRefus(m.service.pinLogin(user, CORPS_PIN, AVEC_APPAREIL));
    expect(status).toBe(401);
    expect(corps).toEqual({ code: "STAFF_INVALID_CREDENTIALS", message: "staff.errors.invalidCredentials" });
    expect(m.pins.verify).toHaveBeenCalledTimes(1);
    expect(m.pins.verifyAgainstDummy).not.toHaveBeenCalled();
    expect(m.magasin.recordPinFailure).toHaveBeenCalledWith({ actor: user, memberId: CORPS_PIN.memberId, failedCount: 2, expectedPinHash: "PIN-HASH-LU" });
    expect(m.magasin.openSessionByPin).not.toHaveBeenCalled();
  });

  it("⛔ la réservation REFUSÉE (essais épuisés, PIN verrouillé, expiré ou absent, appareil non reconnu) : le FACTICE, JAMAIS la vraie vérification (même avec le bon PIN), AUCUN échec consigné", async () => {
    const m = monde({ reservePinAttempt: vi.fn(async () => ({ reserved: false as const })) }, {}, { verify: () => true });
    const { status } = await corpsDuRefus(m.service.pinLogin(user, CORPS_PIN, AVEC_APPAREIL));
    expect(status).toBe(401);
    expect(m.pins.verifyAgainstDummy).toHaveBeenCalledTimes(1);
    expect(m.pins.verify, "le bon PIN n'est PAS vérifié quand l'essai n'a pas été réservé : trois vérifications au plus").not.toHaveBeenCalled();
    expect(m.magasin.recordPinFailure).not.toHaveBeenCalled();
    expect(m.magasin.openSessionByPin).not.toHaveBeenCalled();
  });

  it("⛔ le membre DÉSACTIVÉ et le TEMPORAIRE EXPIRÉ sont des comptes inconnus pour la connexion par PIN : aucune réservation (rien à compter), le factice, aucune session", async () => {
    for (const membre of [{ ...ACTIF, status: "DISABLED" as const }, { ...ACTIF, mustChangePassword: true, passwordExpiresAt: ms(0) }]) {
      const m = monde({ findMemberById: vi.fn(async () => membre) }, {}, { verify: () => true });
      const { status } = await corpsDuRefus(m.service.pinLogin(user, CORPS_PIN, AVEC_APPAREIL));
      expect(status).toBe(401);
      expect(m.magasin.reservePinAttempt).not.toHaveBeenCalled();
      expect(m.pins.verifyAgainstDummy).toHaveBeenCalledTimes(1);
      expect(m.magasin.openSessionByPin).not.toHaveBeenCalled();
    }
  });

  it("un membre dont le mot de passe est À CHANGER (un temporaire valable, ou un mot de passe de 90 jours expiré) SE CONNECTE par PIN : la session n'ouvrira que le changement de mot de passe, et le corps le dit (`mustChangePassword: true`)", async () => {
    const m = monde({ findMemberById: vi.fn(async () => ({ ...ACTIF, passwordExpiresAt: ms(-1) })) }, {}, { verify: () => true });
    const r = await m.service.pinLogin(user, CORPS_PIN, AVEC_APPAREIL);
    expect(r.body.member.mustChangePassword).toBe(true);
    expect(m.magasin.openSessionByPin).toHaveBeenCalledTimes(1);
  });

  it("⛔ R-3 — une ouverture REFUSÉE sous verrou (PIN remplacé, verrou posé, membre désactivé, appareil révoqué entre la vérification et l'ouverture) : le MÊME refus, UN calcul de HMAC, aucun cookie, aucune ligne d'échec", async () => {
    const m = monde({ openSessionByPin: vi.fn(async () => ({ ok: false as const, reason: "memberChanged" as const })) }, {}, { verify: () => true });
    const issue = await m.service.pinLogin(user, CORPS_PIN, AVEC_APPAREIL).then(
      (r) => ({ refusee: false as const, r }),
      () => ({ refusee: true as const, r: null })
    );
    expect(issue.refusee).toBe(true);
    expect(m.pins.verify).toHaveBeenCalledTimes(1);
    expect(m.magasin.recordPinFailure, "un refus d'ouverture n'est pas un échec de PIN : rien n'est consigné").not.toHaveBeenCalled();
  });

  it("⛔ R-3 — la couche ÉTEINTE, le membre inconnu, la salle sans profil, le membre désactivé, le temporaire expiré, l'appareil absent, la réservation refusée, le PIN faux et l'ouverture refusée : NEUF refus, UN SEUL corps, à l'octet — et UN calcul de HMAC chacun", async () => {
    const mauvais = { verify: () => false };
    const cas: Array<[string, Partial<StaffStore>, typeof AVEC_APPAREIL | typeof SANS_COOKIE, { verify: () => boolean }]> = [
      ["couche éteinte", { readLayer: vi.fn(async () => ({ proProfileId: SALLE, enabledAt: null })) }, AVEC_APPAREIL, mauvais],
      ["membre inconnu", { findMemberById: vi.fn(async () => null) }, AVEC_APPAREIL, mauvais],
      ["salle sans profil", { readLayer: vi.fn(async () => null) }, AVEC_APPAREIL, mauvais],
      ["membre désactivé", { findMemberById: vi.fn(async () => ({ ...ACTIF, status: "DISABLED" as const })) }, AVEC_APPAREIL, mauvais],
      ["temporaire expiré", { findMemberById: vi.fn(async () => ({ ...ACTIF, mustChangePassword: true, passwordExpiresAt: ms(-1) })) }, AVEC_APPAREIL, mauvais],
      ["appareil absent", {}, SANS_COOKIE, mauvais],
      ["réservation refusée", { reservePinAttempt: vi.fn(async () => ({ reserved: false as const })) }, AVEC_APPAREIL, { verify: () => true }],
      ["PIN faux", {}, AVEC_APPAREIL, mauvais],
      ["ouverture refusée", { openSessionByPin: vi.fn(async () => ({ ok: false as const, reason: "memberChanged" as const })) }, AVEC_APPAREIL, { verify: () => true }]
    ];
    const rendus = new Set<string>();
    for (const [nom, surcharge, cookies, empreinte] of cas) {
      const m = monde(surcharge, {}, empreinte);
      rendus.add(JSON.stringify(await corpsDuRefus(m.service.pinLogin(user, CORPS_PIN, cookies))));
      expect(m.pins.verify.mock.calls.length + m.pins.verifyAgainstDummy.mock.calls.length, `${nom} : un calcul de HMAC, ni plus ni moins`).toBe(1);
    }
    expect(rendus.size, "tous les refus sont identiques à l'octet").toBe(1);
  });

  it("⛔ la couche ÉTEINTE n'ouvre aucune autre lecture : ni membre, ni réservation (la route sert à rouvrir une session, pas à sonder)", async () => {
    const m = monde({ readLayer: vi.fn(async () => ({ proProfileId: SALLE, enabledAt: null })) });
    await corpsDuRefus(m.service.pinLogin(user, CORPS_PIN, AVEC_APPAREIL));
    expect(m.magasin.findMemberById).not.toHaveBeenCalled();
    expect(m.magasin.reservePinAttempt).not.toHaveBeenCalled();
  });

  it("le membre est cherché dans la salle du BEARER, par l'identifiant du corps (jamais une salle venue du corps)", async () => {
    const m = monde({}, {}, { verify: () => true });
    await m.service.pinLogin(user, CORPS_PIN, AVEC_APPAREIL);
    expect(m.magasin.findMemberById).toHaveBeenCalledWith(SALLE, CORPS_PIN.memberId);
  });
});
