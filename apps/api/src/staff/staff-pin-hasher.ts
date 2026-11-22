// LE HACHEUR DU PIN — rang 58, L36-3b (D356, DR5, R-2, MP-11) ; rang 59 (D357, R-1) : le haché est LIÉ AU MEMBRE. Le SEUL fichier qui connaît le secret du HMAC et le SEUL qui calcule un HMAC : le PIN se stocke en
// HMAC-SHA-256 avec un secret serveur HORS base, jamais en clair (« 10 000 valeurs se cassent hors ligne en une seconde sans secret », DR5). Le secret arrive par le fournisseur `STAFF_PIN_SECRET` de `staff.module.ts` (la SEULE lecture de la variable, avec le schéma de
// `config/env.ts`) : ce fichier ne lit aucune variable d'environnement.
//
// ⛔ CE QUE CE FICHIER TIENT, chacun avec sa garde :
//   · UN calcul de HMAC par chemin (`digest`) : hacher, vérifier et vérifier contre le FACTICE coûtent la même chose — c'est ce qui rend le refus de la connexion par PIN identique quelle qu'en soit la cause (R-3,
//     compté par espion dans `staff-pin-hasher.spec.ts`) ;
//   · la comparaison est À TEMPS CONSTANT (`timingSafeEqual`), jamais `===` sur des hachés (garde de SOURCE de `staff-source-guards.spec.ts`) ;
//   · un haché MAL FORMÉ (vide, trop court, non hexadécimal) rend `false` et ne lève pas : la base peut contenir n'importe quoi, la connexion n'en fait pas une panne ;
//   · l'aléa est celui du système (`randomInt`, jamais `Math.random`).
//
// ⛔ LE HMAC PORTE SUR UNE ENTRÉE QUI LIE LE MEMBRE (R-1 de D357, qui REFUSE S-271 de D356). Avant : `update(pin)` — le haché ne dépendait que du PIN, donc deux membres de même PIN avaient le même haché, et qui lit la
// base SANS le secret voyait qui partage un PIN avec qui (sur 10 000 valeurs, c'est courant dans une salle) ; il pouvait aussi recopier le haché d'un membre dans la ligne d'un autre. Un secret serveur protège contre le
// cassage hors ligne, pas contre cette égalité. Maintenant : l'entrée est `JSON.stringify([ÉTIQUETTE, identifiant du membre, PIN])` — un tableau de TROIS chaînes sérialisé.
//   · POURQUOI JSON ET PAS UNE CONCATÉNATION (le motif, écrit) : une concaténation (`identifiant + pin`, ou avec un séparateur) est AMBIGUË — deux couples distincts peuvent donner le même texte (« ab » + « c » et
//     « a » + « bc »). La sérialisation JSON d'un tableau de chaînes est INJECTIVE : deux listes distinctes ne donnent jamais le même texte, quels que soient les caractères (guillemets et barres obliques échappés).
//     Un identifiant est aujourd'hui un UUID de longueur fixe et un PIN quatre chiffres, donc la concaténation ne se tromperait pas AUJOURD'HUI : elle se tromperait le jour où l'une des deux formes bougerait, en silence.
//   · L'ÉTIQUETTE (`zwadj.staff-pin.v2`) sépare ce format de l'ancien (le HMAC du PIN seul, « v1 ») : un haché d'avant ne se vérifie plus — les PIN stockés avant ce lot sont INVÉRIFIABLES, d'où la rotation par
//     effacement (`staff-pin-rotation.ts`, R-2). ⚠ Un PIN d'ancien format non expiré reste « valable » pour la règle d'émission : seule l'exécution du script le remet à zéro (lecture adverse de D357, C-1).
//   · L'IDENTIFIANT est celui de la LIGNE du membre, lu en base (jamais la chaîne d'un corps de requête : un UUID en majuscules est accepté par le schéma et par `::uuid`, et hacher la chaîne reçue refuserait le bon PIN).
//     À l'activation, l'identifiant n'existe pas avant l'insertion : le magasin le tire d'avance (`allocateMemberId`, un UUIDv7 de la base) et l'insertion l'écrit.
import { Inject, Injectable } from "@nestjs/common";
import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { generatePin } from "./staff-pin";

/** Le jeton d'injection du secret du HMAC (une chaîne, jamais journalisée). */
export const STAFF_PIN_SECRET = Symbol("STAFF_PIN_SECRET");

/** L'étiquette de version de l'entrée du HMAC (R-1, D357) : ce qui sépare le format lié au membre de l'ancien (le PIN seul). Une donnée du FORMAT, pas un secret. */
const STAFF_PIN_HMAC_LABEL = "zwadj.staff-pin.v2";

/** Le « haché » contre lequel `verifyAgainstDummy` compare : trente-deux octets nuls, jamais le haché d'un PIN — l'objet est de PAYER la comparaison, pas d'en tirer un verdict. */
const FACTICE = Buffer.alloc(32);

@Injectable()
export class StaffPinHasher {
  constructor(@Inject(STAFF_PIN_SECRET) private readonly secret: string) {}

  /** L'UNIQUE calcul de HMAC du module : les trois chemins qui hachent ou vérifient passent par lui. L'entrée LIE le membre (voir l'en-tête). */
  private digest(memberId: string, pin: string): Buffer {
    return createHmac("sha256", this.secret).update(JSON.stringify([STAFF_PIN_HMAC_LABEL, memberId, pin])).digest();
  }

  /** Le HMAC-SHA-256 du couple (membre, PIN), en hexadécimal (64 caractères) — ce que la base stocke. */
  hash(memberId: string, pin: string): string {
    return this.digest(memberId, pin).toString("hex");
  }

  /** Le PIN présenté est-il celui de CE membre, dont `stored` est le haché ? À temps constant ; un haché mal formé rend `false`. */
  verify(memberId: string, pin: string, stored: string): boolean {
    const calcule = this.digest(memberId, pin);
    const lu = Buffer.from(stored, "hex");
    if (lu.length !== calcule.length) return false;
    return timingSafeEqual(calcule, lu);
  }

  /** Paie le MÊME coût qu'une vérification, pour un refus qui ne doit pas se distinguer d'un PIN faux (membre inconnu, PIN verrouillé…). Ne rend rien : jamais un verdict. */
  verifyAgainstDummy(memberId: string, pin: string): void {
    timingSafeEqual(this.digest(memberId, pin), FACTICE);
  }

  /** Un PIN neuf, non trivial, tiré par l'aléa du système. */
  generate(): string {
    return generatePin(randomInt);
  }
}
