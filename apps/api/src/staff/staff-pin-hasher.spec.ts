// LE HACHEUR DU PIN — rang 58, L36-3b (D356, DR5, MP-11, R-2) ; rang 59 (D357, R-1) : le haché est LIÉ AU MEMBRE. Le SEUL fichier qui connaît le secret : le PIN se stocke en HMAC-SHA-256 avec un secret serveur HORS base
// (« 10 000 valeurs se cassent hors ligne en une seconde sans secret », DR5) ET avec l'identifiant du membre dans l'entrée (deux membres de même PIN n'ont pas le même haché : qui lit la base sans le secret ne voit pas
// qui partage un PIN avec qui). Joué sans Nest ni base : le secret est un paramètre du constructeur.
// ⛔ L'ORACLE N'EST PAS LE CODE : le test recalcule le HMAC avec `node:crypto` lui-même (la norme est l'autorité) sur l'entrée ÉCRITE ici — il ne confronte pas le hacheur à une copie de lui. Le format de l'entrée
// (`["zwadj.staff-pin.v2", identifiant, PIN]` sérialisé en JSON) est donc FIGÉ par ce fichier : le changer fait rougir « la valeur est celle de la norme » et invalide tous les PIN stockés (voir R-2 : la rotation).
// ⛔ MÊME COÛT, MESURÉ PAR ESPION (D290, jamais un chronomètre) : vérifier, hacher et vérifier contre le factice paient UN calcul de HMAC chacun — c'est ce qui permet à la connexion par PIN de rendre un refus
// au même coût quelle qu'en soit la cause (R-3).
// ⚠ UNE ASSERTION NATIVE par cas (D304, D352).
import { createHmac } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { isTrivialPin } from "./staff-pin";
import { StaffPinHasher } from "./staff-pin-hasher";

const SECRET = "secret-de-test-jetable-sans-valeur-0123456789";
const AUTRE_SECRET = "autre-secret-de-test-jetable-sans-valeur-9876";
const MEMBRE_A = "018f0000-0000-7000-8000-00000000000a";
const MEMBRE_B = "018f0000-0000-7000-8000-00000000000b";
/** L'oracle : l'entrée du HMAC est le JSON d'un tableau de trois chaînes — étiquette de version, identifiant, PIN. Écrit ICI, recalculé par `node:crypto`. */
const hmac = (secret: string, membre: string, pin: string): string =>
  createHmac("sha256", secret).update(JSON.stringify(["zwadj.staff-pin.v2", membre, pin])).digest("hex");

describe("hash — HMAC-SHA-256 du PIN, avec le secret ET l'identifiant du membre", () => {
  it("⛔ la valeur est celle de la NORME : le HMAC-SHA-256 hexadécimal de l'entrée écrite, recalculé par `node:crypto`", () => {
    const h = new StaffPinHasher(SECRET);
    expect(h.hash(MEMBRE_A, "4821")).toBe(hmac(SECRET, MEMBRE_A, "4821"));
  });

  it("64 caractères hexadécimaux en minuscules, qui ne contiennent pas le PIN en clair", () => {
    const h = new StaffPinHasher(SECRET).hash(MEMBRE_A, "4821");
    expect(/^[0-9a-f]{64}$/.test(h)).toBe(true);
  });

  it("déterministe : le même membre, le même PIN et le même secret donnent le même hachage (sans quoi on ne pourrait pas vérifier)", () => {
    const h = new StaffPinHasher(SECRET);
    expect(h.hash(MEMBRE_A, "4821")).toBe(h.hash(MEMBRE_A, "4821"));
  });

  it("⛔ le SECRET compte : le même membre et le même PIN avec un autre secret donnent un autre hachage (les dix mille valeurs ne se cassent pas sans lui)", () => {
    expect(new StaffPinHasher(SECRET).hash(MEMBRE_A, "4821")).not.toBe(new StaffPinHasher(AUTRE_SECRET).hash(MEMBRE_A, "4821"));
  });

  it("le PIN compte : deux PIN différents pour le même membre, deux hachages différents", () => {
    const h = new StaffPinHasher(SECRET);
    expect(h.hash(MEMBRE_A, "4821")).not.toBe(h.hash(MEMBRE_A, "4822"));
  });

  it("⛔ R-1 — LE MEMBRE COMPTE : deux membres qui ont le MÊME PIN n'ont PAS le même hachage (qui lit la base sans le secret ne voit pas qui partage un PIN avec qui)", () => {
    const h = new StaffPinHasher(SECRET);
    expect(h.hash(MEMBRE_A, "4821")).not.toBe(h.hash(MEMBRE_B, "4821"));
  });

  it("⛔ l'encodage est SANS AMBIGUÏTÉ : deux couples (identifiant, PIN) dont la simple concaténation est la même donnent des hachages différents", () => {
    const h = new StaffPinHasher(SECRET);
    expect(h.hash("ab", "c")).not.toBe(h.hash("a", "bc"));
    expect(h.hash("ab", "c")).not.toBe(h.hash("abc", ""));
  });
});

describe("verify — compare le PIN présenté au hachage stocké, pour CE membre", () => {
  const h = new StaffPinHasher(SECRET);

  it("le bon PIN du bon membre contre son hachage : vrai", () => {
    expect(h.verify(MEMBRE_A, "4821", h.hash(MEMBRE_A, "4821"))).toBe(true);
  });

  it("⛔ un MAUVAIS PIN contre le hachage : faux", () => {
    expect(h.verify(MEMBRE_A, "4822", h.hash(MEMBRE_A, "4821"))).toBe(false);
  });

  it("⛔ R-1 — le hachage d'un membre ne se vérifie PAS avec l'identifiant d'un autre, même avec le bon PIN", () => {
    expect(h.verify(MEMBRE_B, "4821", h.hash(MEMBRE_A, "4821"))).toBe(false);
  });

  it("⛔ le hachage fait avec un AUTRE secret ne vérifie pas (un hachage volé à une autre installation ne sert à rien)", () => {
    expect(h.verify(MEMBRE_A, "4821", new StaffPinHasher(AUTRE_SECRET).hash(MEMBRE_A, "4821"))).toBe(false);
  });

  it("⛔ un hachage MAL FORMÉ (vide, trop court, non hexadécimal, trop long) rend faux et ne lève PAS : la base peut contenir n'importe quoi, la connexion n'en fait pas une panne", () => {
    const bon = h.hash(MEMBRE_A, "4821");
    for (const mal of ["", "zz", "ab", bon.slice(0, 62), `${bon}00`, "x".repeat(64)]) {
      expect(h.verify(MEMBRE_A, "4821", mal), JSON.stringify(mal)).toBe(false);
    }
  });

  it("⛔ un hachage de l'ANCIEN format (le HMAC du PIN SEUL, d'avant le rang 59) ne se vérifie plus : les PIN stockés avant ce lot sont invérifiables — c'est pourquoi la rotation les EFFACE (R-2)", () => {
    const ancien = createHmac("sha256", SECRET).update("4821").digest("hex");
    expect(h.verify(MEMBRE_A, "4821", ancien)).toBe(false);
  });
});

describe("même COÛT : un calcul de HMAC par chemin, mesuré par espion", () => {
  /** Le nombre de HMAC calculés pendant `action` (l'espion est sur la méthode interne que les trois chemins partagent). */
  function calculs(action: (h: StaffPinHasher) => unknown): number {
    const h = new StaffPinHasher(SECRET);
    const espion = vi.spyOn(h as unknown as { digest: (membre: string, pin: string) => Buffer }, "digest");
    action(h);
    return espion.mock.calls.length;
  }

  it("⛔ hacher : un calcul", () => {
    expect(calculs((h) => h.hash(MEMBRE_A, "4821"))).toBe(1);
  });

  it("⛔ vérifier (vrai comme faux) : un calcul", () => {
    const stocke = new StaffPinHasher(SECRET).hash(MEMBRE_A, "4821");
    expect(calculs((h) => h.verify(MEMBRE_A, "4821", stocke))).toBe(1);
    expect(calculs((h) => h.verify(MEMBRE_A, "0000", stocke))).toBe(1);
  });

  it("⛔ vérifier contre le FACTICE : un calcul, et RIEN n'est rendu (jamais un vrai) — c'est ce qui rend le refus d'un compte inconnu aussi coûteux que celui d'un mauvais PIN", () => {
    expect(calculs((h) => h.verifyAgainstDummy(MEMBRE_A, "4821"))).toBe(1);
    expect(new StaffPinHasher(SECRET).verifyAgainstDummy(MEMBRE_A, "4821")).toBeUndefined();
  });

  it("⛔ le calcul du factice porte sur l'identifiant ET le PIN reçus (le MÊME calcul qu'une vérification, pas un calcul sur le PIN seul)", () => {
    const h = new StaffPinHasher(SECRET);
    const espion = vi.spyOn(h as unknown as { digest: (membre: string, pin: string) => Buffer }, "digest");
    h.verifyAgainstDummy(MEMBRE_B, "4821");
    expect(espion.mock.calls).toEqual([[MEMBRE_B, "4821"]]);
  });
});

describe("generate — un PIN tiré par l'aléa du système, jamais trivial", () => {
  it("⛔ 300 PIN : tous de la bonne forme (quatre chiffres), aucun trivial, et pas toujours le même", () => {
    const h = new StaffPinHasher(SECRET);
    const pins = Array.from({ length: 300 }, () => h.generate());
    expect(pins.filter((p) => !/^\d{4}$/.test(p))).toEqual([]);
    expect(pins.filter((p) => isTrivialPin(p))).toEqual([]);
    expect(new Set(pins).size, "des PIN distincts : un générateur constant ne passerait pas").toBeGreaterThan(100);
  });
});
