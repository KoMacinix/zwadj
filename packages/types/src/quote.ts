// Devis — Flux E, Lot E2b ; machine à états refondue au lot Q2 (ex-C1c).
//
// ── Pourquoi une table à part, alors que `BookingService` détaille déjà ───────
// Parce que `BookingService` n'existe QUE si une réservation existe. Quatre
// choses en découlaient, toutes impossibles :
//   1. un devis remis AVANT qu'une réservation existe ;
//   2. plusieurs VERSIONS négociées (v1 → v2 → v3) avant acceptation ;
//   3. un devis qui n'aboutit JAMAIS — donc aucun taux de transformation
//      calculable, pas « pas encore mesuré » : structurellement impossible ;
//   4. un cycle de vie propre, qui n'a aucun sens pour une réservation.
//
// ── ⚠ CE QUE Q2 CHANGE, ET LA RAISON ────────────────────────────────────────
// `SENT` décrivait un parcours qui n'existe pas. Le pro algérien ne « envoie »
// pas un devis à distance : il l'imprime, l'annonce au comptoir, l'accorde par
// téléphone. Le statut servait donc de PÉAGE arbitraire — il fallait cliquer
// « Envoyer » pour pouvoir convertir, ce qui faisait cliquer sans envoyer, ce
// qui rendait l'entonnoir faux dans le seul sens qui compte.
//
// D160 le remplace par un PARTAGE, qui ne bloque rien : `sentVia` dit PAR QUOI
// le devis a été remis, `sentAt` dit QUAND, et le devis reste `DRAFT` tant que
// rien d'autre ne le ferme. Aucun état « remis ».
import { z } from "zod";
import { bookingServiceChoiceSchema, type BookingServiceDTO } from "./service";
import { dzPhoneSchema } from "./auth";
import { contactEmailSchema, hasContactChannel, personNameSchema } from "./contact";
import { isRealCivilDate } from "./venue";

export const QuoteStatus = {
  DRAFT: "DRAFT",
  /** ⚠ LEGACY — PLUS JAMAIS ÉCRIT DEPUIS Q2, mais toujours LU.
   *
   *  La migration `20260814140000` a ramené en `DRAFT` les `SENT` **sans
   *  réservation**. Ceux qui en portaient une sont restés `SENT` (D166) : les
   *  basculer aurait rendu éditable un devis qui adosse une réservation vivante,
   *  c'est-à-dire violé D163 par la migration elle-même.
   *
   *  Ces lignes-là existent donc encore, et tout ce qui LIT un statut doit les
   *  accepter. Le retirer de cette union ferait sortir `toDTO` de son propre
   *  contrat sur des données réelles. */
  SENT: "SENT",
  ACCEPTED: "ACCEPTED",
  /** ⚠ LEGACY depuis Q3a — plus jamais écrit, toujours lu. Absorbé par
   *  `CANCELLED` (D161) : la nuance « le client a refusé » / « le pro a annulé »
   *  perd sa valeur opérationnelle dès que le devis n'est plus envoyé à
   *  distance. Un seul état, un seul bouton.
   *
   *  ⚠ AUCUNE REPRISE DE DONNÉES, comme pour `SENT` (D168) : les lignes déjà
   *  `DECLINED` gardent leur statut. Une migration qui les basculerait
   *  réécrirait l'histoire — « refusé par le client » deviendrait « annulé » sur
   *  des affaires closes il y a des mois — pour un gain purement cosmétique.
   *
   *  ⚠ CE STATUT EST DONC COMPTÉ AVEC `CANCELLED` DANS L'ENTONNOIR. C'est le
   *  point qui rend l'absorption sûre : oublié, le compteur des affaires perdues
   *  retomberait à zéro le jour du déploiement, sans erreur et sans test rouge. */
  DECLINED: "DECLINED",
  /** Le devis est CLOS sans avoir abouti. Remplace `DECLINED` (D161).
   *
   *  Un seul état pour les deux cas réels — le client a dit non, ou le pro a
   *  renoncé —, parce que rien dans la suite du parcours ne les traite
   *  différemment : dans les deux cas l'affaire est perdue et le créneau libre. */
  CANCELLED: "CANCELLED",
  /** ⚠ LEGACY au même titre que `SENT` : plus rien ne supersède depuis Q2.
   *  `supersedeActive()` visait `[SENT, ACCEPTED]` ; `SENT` n'est plus écrit et
   *  `ACCEPTED` ne l'a JAMAIS été (vérifié : aucune écriture dans le dépôt).
   *  La fonction serait devenue un no-op silencieux — elle a donc été retirée,
   *  pas conservée « au cas où ». Les lignes déjà remplacées gardent leur état :
   *  devant un litige, « remplacé par une version plus récente » n'est toujours
   *  pas « refusé ». */
  SUPERSEDED: "SUPERSEDED"
} as const;
export type QuoteStatus = (typeof QuoteStatus)[keyof typeof QuoteStatus];

/**
 * Statuts que le code a encore le droit d'ÉCRIRE.
 *
 * ⚠ Cette liste existe pour être MESURÉE, pas pour documenter. Un lot qui
 * réintroduirait une écriture de `SENT` ou de `SUPERSEDED` ne produirait aucune
 * erreur — juste un statut que plus aucun écran ne sait traiter. Le test qui
 * confronte cette liste au service est ce qui rend l'interdit exécutoire.
 */
export const QUOTE_WRITABLE_STATUSES = [
  QuoteStatus.DRAFT,
  QuoteStatus.ACCEPTED,
  QuoteStatus.CANCELLED
] as const;

/** Statuts hérités : lisibles, jamais réécrits. Trois désormais — `DECLINED` a
 *  rejoint `SENT` et `SUPERSEDED` avec l'absorption de Q3a. */
export const QUOTE_LEGACY_STATUSES = [
  QuoteStatus.SENT,
  QuoteStatus.SUPERSEDED,
  QuoteStatus.DECLINED
] as const;

/**
 * ⚠ LES STATUTS QUI COMPTENT COMME « AFFAIRE PERDUE » — DEUX, PAS UN.
 *
 * C'est la garde de l'absorption, et elle a une seule raison d'être : le jour du
 * déploiement, toutes les affaires perdues de l'historique sont en `DECLINED`.
 * Un entonnoir qui ne compterait que `CANCELLED` afficherait « 0 perdus » sur
 * une salle qui en a trente — un fait, présenté comme mesuré, et faux dans le
 * sens flatteur. Aucune erreur, aucun test rouge.
 *
 * ⚠ Et elle ne rétrécira PAS quand les vieilles lignes auront disparu : rien ne
 * les fera disparaître, puisqu'il n'y a pas de reprise de données.
 */
export const QUOTE_LOST_STATUSES = [QuoteStatus.CANCELLED, QuoteStatus.DECLINED] as const;

export function isQuoteLost(status: QuoteStatus): boolean {
  return (QUOTE_LOST_STATUSES as readonly string[]).includes(status);
}

/**
 * Le devis est-il encore OUVERT — c'est-à-dire : le pro peut-il encore le
 * remettre, le réviser, le convertir ou le refuser ?
 *
 * ⚠ CETTE FONCTION EST LA RÉPONSE AU PIÈGE N°2 DE Q2. `quotes-section.tsx`
 * testait `status === "SENT"` à TROIS endroits pour décider quels boutons
 * afficher. Retirer le statut aurait rendu les trois conditions fausses : les
 * boutons auraient disparu de l'écran sans erreur, sans test rouge, et sans
 * qu'aucune porte ne le voie. Trois littéraux recopiés, c'est trois endroits où
 * se tromper — la question « ce devis est-il encore ouvert ? » a désormais UNE
 * autorité, et les deux apps la partagent avec le service.
 *
 * `SENT` y figure parce qu'un devis hérité converti reste manipulable : le pro
 * doit pouvoir le refuser ou le réviser, sinon la migration lui aurait retiré
 * des lignes de son écran.
 */
export const QUOTE_OPEN_STATUSES = [QuoteStatus.DRAFT, QuoteStatus.SENT] as const;

export function isQuoteOpen(status: QuoteStatus): boolean {
  return (QUOTE_OPEN_STATUSES as readonly string[]).includes(status);
}

/**
 * CANAL DE REMISE DU DEVIS (Q1) — la SEULE autorité sur ce jeu de valeurs.
 *
 * Pourquoi une liste fermée mais pas un énuméré PostgreSQL : elle est appelée à
 * grandir, et un type en base imposerait une migration par libellé ajouté. Ici
 * une valeur de plus est une ligne, testable et relisible.
 *
 * ⚠ LE POINT QUI REND CETTE LISTE JUSTE. Les deux premiers canaux sont des
 * actes techniques ; les suivants sont des DÉCLARATIONS du pro. Sans eux, un
 * devis conclu de vive voix — le cas le plus courant au comptoir — n'aurait
 * aucun canal, donc n'entrerait jamais dans l'entonnoir alors qu'il a produit
 * une réservation. L'indicateur sous-compterait précisément les affaires
 * gagnées, ce qui est le pire sens dans lequel se tromper.
 *
 * ⚠ ET LES CINQ SONT DÉCLARATIFS, `PRINT`, `SMS` ET `EMAIL` COMPRIS (rang 33, D326).
 * Zwadj PRODUIT désormais un PDF du devis (`GET /quotes/:id/document`, que le pro
 * télécharge), mais il n'IMPRIME rien et n'ENVOIE rien : aucun transport SMS ni e-mail
 * n'existe dans le dépôt. Le pro déclare COMMENT il a remis le devis, avec ses propres
 * moyens. Un bouton qui prétendrait envoyer serait un mensonge d'écran ; les libellés
 * disent donc « remis par », jamais « envoyer » — et AUCUN écran ne dit que Zwadj a
 * envoyé quoi que ce soit tant que l'envoi réel n'existe pas (Ko, 04/10/2026).
 *
 * ⚠ LA BASE NE LISTE PAS LES VALEURS : `quotes_sent_via_not_blank` n'interdit que le vide
 * et le blanc (`sent_via IS NULL OR btrim(sent_via) <> ''`). Ajouter `EMAIL` n'a exigé
 * AUCUNE migration — l'autorité des valeurs est CE fichier, et `quoteSentViaSchema`
 * ci-dessous est dérivé de `QUOTE_SENT_VIA_ORDER`, pas écrit une seconde fois.
 */
export const QUOTE_SENT_VIA = {
  /** Le devis a été imprimé et remis sur papier. */
  PRINT: "PRINT",
  /** Le devis a été envoyé par SMS. */
  SMS: "SMS",
  /** Le devis a été envoyé par e-mail. */
  EMAIL: "EMAIL",
  /** Montant annoncé au comptoir, sans rien imprimer. */
  IN_PERSON: "IN_PERSON",
  /** Convenu par téléphone, hors de la salle. */
  PHONE: "PHONE"
} as const;

export type QuoteSentVia = (typeof QUOTE_SENT_VIA)[keyof typeof QUOTE_SENT_VIA];

/**
 * L'ORDRE d'affichage des canaux, tenu ici et pas dans l'écran.
 *
 * `Object.values()` sur un objet gelé rendrait le même ordre aujourd'hui, mais
 * l'ordre d'un objet n'est pas un contrat qu'on relit : une réorganisation
 * anodine du bloc ci-dessus changerait l'écran sans que personne l'ait voulu.
 */
export const QUOTE_SENT_VIA_ORDER = [
  QUOTE_SENT_VIA.PRINT,
  QUOTE_SENT_VIA.SMS,
  // L'e-mail est rangé À CÔTÉ du SMS : deux remises numériques, mêmes exigences (un contact qu'on a) — rang 33 (D326).
  QUOTE_SENT_VIA.EMAIL,
  QUOTE_SENT_VIA.IN_PERSON,
  QUOTE_SENT_VIA.PHONE
] as const;

/**
 * Canaux qui exigent un TÉLÉPHONE valide (D158) — et seulement ceux-là.
 *
 * ⚠ D160 dit « l'acte est bloqué si le téléphone ne passe pas D158 ». Lu au pied
 * de la lettre pour les quatre canaux, cela interdirait de déclarer un devis
 * remis EN MAIN PROPRE à quelqu'un dont on n'a pas le numéro — c'est-à-dire le
 * cas que les canaux déclaratifs existent précisément pour couvrir. La borne est
 * donc posée là où elle décrit quelque chose de réel : on ne peut ni envoyer un
 * SMS ni appeler un numéro qu'on n'a pas.
 *
 * ⚠ Et elle ne vit QUE dans les écrans qui portent un numéro. `Quote` n'en
 * porte aucun — `contact_phone` est sur `Booking`, écrit à la conversion. Une
 * garde côté API demanderait donc un champ de plus dans le corps de la requête,
 * c'est-à-dire un contrat neuf, pour valider une donnée que le devis ne connaît
 * pas. Asymétrie ASSUMÉE et écrite : le parcours « client sur place » a le
 * numéro sous la main et l'exige, l'écran de devis ne l'a pas et ne l'invente
 * pas.
 */
export const QUOTE_SENT_VIA_NEEDS_PHONE = [QUOTE_SENT_VIA.SMS, QUOTE_SENT_VIA.PHONE] as const;

export function quoteSentViaNeedsPhone(sentVia: QuoteSentVia): boolean {
  return (QUOTE_SENT_VIA_NEEDS_PHONE as readonly string[]).includes(sentVia);
}

/**
 * Canaux qui exigent une ADRESSE E-MAIL valide (rang 33, D326) — même raisonnement que ci-dessus : on ne remet pas
 * par e-mail une adresse qu'on n'a pas. ⚠ Elle ne vit, elle aussi, QUE dans les écrans qui portent l'adresse
 * (`Quote` n'en porte aucune : `contact_email` est sur `Booking`) ; et l'adresse du parcours est FACULTATIVE (D135 :
 * le client algérien au comptoir n'en a souvent pas) — un canal « e-mail » cliquable sans adresse se déclarerait
 * pour un destinataire qui n'existe pas.
 */
export const QUOTE_SENT_VIA_NEEDS_EMAIL = [QUOTE_SENT_VIA.EMAIL] as const;

export function quoteSentViaNeedsEmail(sentVia: QuoteSentVia): boolean {
  return (QUOTE_SENT_VIA_NEEDS_EMAIL as readonly string[]).includes(sentVia);
}

// ⚠ DÉRIVÉ de `QUOTE_SENT_VIA_ORDER` : la liste des valeurs n'est écrite qu'UNE fois (rang 33, D326) — la version précédente
// recopiait les quatre littéraux, et un cinquième canal ajouté à l'un sans l'autre aurait été accepté par l'écran et refusé par le serveur.
export const quoteSentViaSchema = z.enum(QUOTE_SENT_VIA_ORDER, {
  errorMap: () => ({ message: "quote.validation.sentViaInvalid" })
});

/** Corps de `POST /quotes/:id/deliver`. Un seul champ, et il est OBLIGATOIRE :
 *  une remise sans canal ne compte dans aucun entonnoir, elle serait un clic
 *  perdu. `.strict()` refuse tout le reste — notamment un `sentAt` qu'un
 *  appelant croirait pouvoir imposer : l'horodatage appartient au serveur. */
export const quoteDeliverSchema = z
  .object({ sentVia: quoteSentViaSchema })
  .strict("quote.validation.unknownKey");
export type QuoteDeliverInput = z.infer<typeof quoteDeliverSchema>;

export const QuoteErrorCode = {
  /** 404 INDISTINCT (D47). */
  QUOTE_NOT_FOUND: "QUOTE_NOT_FOUND",
  /** 409 — transition interdite. Le statut RÉEL est dans la réponse, pour que
   *  l'écran se remette d'aplomb sans recharger à l'aveugle. */
  QUOTE_STATUS_CONFLICT: "QUOTE_STATUS_CONFLICT",
  /** 409 — le devis a déjà été converti en demande. `bookings.quote_id` est
   *  UNIQUE : une nouvelle négociation passe par une nouvelle VERSION, pas par
   *  une seconde conversion. */
  QUOTE_ALREADY_CONVERTED: "QUOTE_ALREADY_CONVERTED",
  /** 409 — `GET /quotes/:id/document` : une version PLUS RÉCENTE existe dans la chaîne. Le serveur ne sert ni l'ancienne valeur ni une autre
   *  version à sa place ; la réponse porte `latestVersion` (rang 33, D326). Distinct de `QUOTE_STATUS_CONFLICT` : ici le devis est ouvert,
   *  c'est sa PLACE dans la chaîne qui a changé. */
  QUOTE_VERSION_NOT_ACTIVE: "QUOTE_VERSION_NOT_ACTIVE",
  /** 503 — le MOTEUR de rendu du PDF a échoué (navigateur absent, délai). Une PANNE, jamais un refus : « un refus métier ne se replie pas
   *  sur une panne », et l'inverse — l'écran doit pouvoir inviter à réessayer l'une et pas l'autre (rang 33, D326). */
  QUOTE_DOCUMENT_UNAVAILABLE: "QUOTE_DOCUMENT_UNAVAILABLE",
  /** 409 — `POST /quotes/:id/client-name` (K-5, rang 41) : la copie du nom dans cette langue est DÉJÀ là ; elle n'est jamais remplacée (M-6). */
  QUOTE_CLIENT_NAME_ALREADY_SET: "QUOTE_CLIENT_NAME_ALREADY_SET",
  /** 409 — L36-2 (D339) : ce devis est un BROUILLON non officiel ; il ne se remet pas (`/deliver`) et ne se convertit pas (`/convert`) tant qu'il n'est pas rendu officiel (`/promote`). Distinct de `QUOTE_STATUS_CONFLICT` :
   *  le statut est bon, c'est la NATURE du devis qui manque. */
  QUOTE_NOT_OFFICIAL: "QUOTE_NOT_OFFICIAL",
  /** 409 — `POST /quotes/:id/promote` sur un devis déjà officiel (deux promotions : la seconde perd, une seule ligne d'audit). */
  QUOTE_ALREADY_OFFICIAL: "QUOTE_ALREADY_OFFICIAL",
  /** 409 — un BROUILLON ne porte ni fiche ni nom de client (la `CHECK quotes_unofficial_inert`) : refusé à la révision d'une chaîne brouillon (R-1) et à la boîte de langue K-5 (R-3). Le geste qui inscrit un client est la promotion. */
  QUOTE_DRAFT_HAS_NO_CLIENT: "QUOTE_DRAFT_HAS_NO_CLIENT",
  /** 400 — `POST /venues/:id/quotes` et `POST /quotes/:id/revise` (rang 86, D384, NB-6) : la date de l'événement est ANTÉRIEURE à aujourd'hui (heure d'Alger) ; aujourd'hui passe. Précédent : `AVAILABLE_ON_PAST` (D213 : une date passée se refuse, elle ne s'écrête pas). Le corps est { code, message }, rien de plus. */
  QUOTE_EVENT_DATE_PAST: "QUOTE_EVENT_DATE_PAST"
} as const;
export type QuoteErrorCode = (typeof QuoteErrorCode)[keyof typeof QuoteErrorCode];

/**
 * Requête de `GET /quotes/:id/document` (rang 33, D326) — UN paramètre, OBLIGATOIRE.
 *
 * `locale` est la langue de l'interface du pro AU MOMENT DU CLIC : le REPLI. Elle n'est utilisée que si la langue du
 * client n'est pas lisible pour ce devis (`users.locale`, seulement quand `clientId` n'est pas nul) — le PDF est dans la
 * langue du client QUAND elle est disponible « facilement » (Ko, 05/10/2026). ⚠ Pas `localeSchema` : celui-ci a un défaut
 * (`fr`), et une langue ABSENTE doit refuser, pas se taire en français. `.strict()` : aucune autre clé.
 */
export const QUOTE_DOCUMENT_LOCALES = ["fr", "ar"] as const;
export type QuoteDocumentLocale = (typeof QUOTE_DOCUMENT_LOCALES)[number];
export const quoteDocumentQuerySchema = z
  .object({
    locale: z.enum(QUOTE_DOCUMENT_LOCALES, { errorMap: () => ({ message: "quote.validation.documentLocaleInvalid" }) })
  })
  .strict("quote.validation.unknownKey");
export type QuoteDocumentQuery = z.infer<typeof quoteDocumentQuerySchema>;

/**
 * LA COPIE DU NOM QUE LE DOCUMENT IMPRIME, PAR LANGUE (rang 41, D336 ; S-52) — UNE correspondance, écrite une fois : le PDF en français imprime le nom en lettres
 * LATINES, le PDF en arabe le nom ARABE, et seulement lui (« — » s'il manque : ni repli sur l'autre écriture, ni lecture du compte). La boîte de langue (K-5) complète
 * le champ de la langue choisie, l'écran le demande quand il manque. Un `Record` sur `QuoteDocumentLocale` : une langue ajoutée au contrat sans son champ ne COMPILE pas.
 */
export const QUOTE_CLIENT_NAME_FIELD = { fr: "clientNameLatin", ar: "clientNameAr" } as const satisfies Record<QuoteDocumentLocale, "clientNameLatin" | "clientNameAr">;
export type QuoteClientNameField = (typeof QUOTE_CLIENT_NAME_FIELD)[QuoteDocumentLocale];

/**
 * LA RÉFÉRENCE D'UN DEVIS (rang 39, D333, L35-3 ; K-6) — `DEVIS-2026-0001-0089 v1` : l'ANNÉE d'Alger de la création de la version 1, le NUMÉRO DE LA SALLE (une séquence sur toute la
 * plateforme), le NUMÉRO DU DEVIS dans cette salle et cette année (un compteur), et la VERSION. UNE formule, pour le serveur (le DTO, le PDF) : l'application Pro n'en bâtit AUCUNE, elle affiche
 * celle que le serveur rend. Les deux numéros ont QUATRE CHIFFRES AU MOINS et jamais de troncature (`10000` reste `10000`) ; une révision garde l'année et les deux numéros, SEULE la version change.
 * ⛔ Une référence fausse ne s'imprime pas : une partie qui n'est pas un entier ≥ 1 (ou une année hors de la plage de la base, 2000 à 9999) LÈVE — jamais `NaN`, jamais `-1`.
 * ⚠ Aucune donnée personnelle : ni client, ni nom de salle.
 */
export interface QuoteReferenceParts {
  readonly year: number;
  readonly venueNumber: number;
  readonly quoteNumber: number;
  readonly version: number;
  /** L36-2 (D339) — `false` pour un BROUILLON : `BROUILLON-2026-0001-0089 v1`. Omis ou `true` : `DEVIS-…`, exactement comme avant. SEUL le préfixe change — année, numéros et version sont ceux du devis (la promotion garde le numéro). */
  readonly official?: boolean;
}

/** L36-2 (D339) — les DEUX préfixes d'une référence, écrits UNE fois : la formule, le motif du nom de fichier et les tests les lisent ici (jamais une troisième liste). */
export const QUOTE_REFERENCE_PREFIX = { OFFICIAL: "DEVIS", DRAFT: "BROUILLON" } as const;

/** Les bornes de l'année : celles du `CHECK` de la base (`quotes_reference_year_range`). */
export const QUOTE_REFERENCE_YEAR_MIN = 2000;
export const QUOTE_REFERENCE_YEAR_MAX = 9999;

function referencePart(valeur: number, nom: string): number {
  if (!Number.isInteger(valeur) || valeur < 1) {
    throw new RangeError(`la référence d'un devis exige un entier ≥ 1 pour « ${nom} » (reçu ${String(valeur)})`);
  }
  return valeur;
}

const padReference = (n: number): string => String(n).padStart(4, "0");

export function formatQuoteReference(parts: QuoteReferenceParts): string {
  const year = referencePart(parts.year, "year");
  if (year < QUOTE_REFERENCE_YEAR_MIN || year > QUOTE_REFERENCE_YEAR_MAX) {
    throw new RangeError(`l'année d'une référence de devis doit être comprise entre ${QUOTE_REFERENCE_YEAR_MIN} et ${QUOTE_REFERENCE_YEAR_MAX} (reçu ${year})`);
  }
  const salle = padReference(referencePart(parts.venueNumber, "venueNumber"));
  const devis = padReference(referencePart(parts.quoteNumber, "quoteNumber"));
  const prefixe = parts.official === false ? QUOTE_REFERENCE_PREFIX.DRAFT : QUOTE_REFERENCE_PREFIX.OFFICIAL;
  return `${prefixe}-${year}-${salle}-${devis} v${referencePart(parts.version, "version")}`;
}

/** La FORME d'une référence — sert à dériver le nom du fichier ; jamais à en bâtir une. */
const QUOTE_REFERENCE_PATTERN = new RegExp(`^((?:${Object.values(QUOTE_REFERENCE_PREFIX).join("|")})-\\d{4}-\\d{4,}-\\d{4,}) v(\\d+)$`, "u");

/**
 * Le NOM du fichier du PDF d'un devis (K-7) — `DEVIS-2026-0001-0089_fr_v1.pdf` : la référence du devis, la langue du document et la version. UNE formule, pour le serveur (`Content-Disposition`) et pour
 * l'écran (l'attribut `download` du lien temporaire) : deux copies produiraient, un jour, deux noms pour le même fichier (rang 33, D326). ⛔ Il se DÉRIVE de la référence stockée (une seule formule) :
 * une chaîne qui n'en est pas une LÈVE, elle ne devient pas un nom de fichier. ⚠ **Aucune donnée personnelle** : ni salle, ni client. Il ne contient que des caractères sûrs (`A-Z`, chiffres, `-`, `_`, `.`).
 */
export function quoteDocumentFilename(quote: { readonly reference: string }, locale: QuoteDocumentLocale): string {
  const m = QUOTE_REFERENCE_PATTERN.exec(quote.reference);
  if (m === null) throw new TypeError(`« ${quote.reference} » n'est pas une référence de devis`);
  return `${m[1]}_${locale}_v${m[2]}.pdf`;
}

/** ⚠ `QUOTE_EXPIRED` A DISPARU AVEC `validUntil` (D160). Rien n'engage tant que
 *  l'acompte n'est pas payé : une date de validité sur un document qui n'engage
 *  personne ne protégeait aucun montant, elle empêchait seulement de conclure
 *  une affaire encore vivante. Le prix reste garanti par le VERSIONNEMENT — une
 *  version est un instantané — puis, dès Q3, par l'immuabilité en base d'un
 *  devis rattaché à une réservation. */

/** ⚠ Rang 32 (D325) : le nom et le prénom du contact suivent la règle PARTAGÉE (`./contact`), la même fonction que celle de l'écran. */
const contactName = personNameSchema({
  required: "quote.validation.required",
  tooLong: "quote.validation.tooLong",
  invalid: "quote.validation.nameInvalid"
});

/** Les champs d'un devis ENTIER — ceux d'une création ET d'une révision (une version est un devis entier, jamais un diff). Écrits une fois. */
const corpsDuDevis = {
  eventDate: z.string().refine(isRealCivilDate, "quote.validation.dateFormat"),
  slotTemplateId: z.string().uuid("quote.validation.idInvalid"),
  guests: z.number().int().min(1, "quote.validation.guestsRange").max(100000, "quote.validation.guestsRange"),
  services: z.array(bookingServiceChoiceSchema).max(20, "quote.validation.tooManyServices").optional(),
  clientRecordId: z.string().uuid("quote.validation.idInvalid").optional(),
  clientNameAr: contactName.optional(),
  clientNameLatin: contactName.optional()
};

type FicheEtNoms = { clientRecordId?: string | undefined; clientNameAr?: string | undefined; clientNameLatin?: string | undefined };
const porteUnNom = (corps: FicheEtNoms): boolean => corps.clientNameAr !== undefined || corps.clientNameLatin !== undefined;

/** ⛔ Rang 41 (D336, MD-15) — les DEUX règles fiche ↔ nom, UNE fonction pour la création et la révision : des noms SANS fiche sont refusés (une copie se rattache à une fiche), une fiche SANS nom aussi. */
function verifierFicheEtNoms(corps: FicheEtNoms, ctx: z.RefinementCtx): void {
  if (corps.clientRecordId === undefined && porteUnNom(corps)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["clientRecordId"], message: "quote.validation.clientRecordRequired" });
  }
  if (corps.clientRecordId !== undefined && !porteUnNom(corps)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["clientNameLatin"], message: "quote.validation.clientNameRequired" });
  }
}

/** Création d'un devis — la v1 d'une chaîne.
 *
 *  ⛔ RANG 41 (D336, K-4 amendé, S-49) — LA FICHE ET LA COPIE DU NOM ; `clientId` RETIRÉ (DB-15). Un devis peut naître SANS fiche — c'est le cas des devis
 *  d'avant ce lot, et le schéma strict ne le refuse pas. Avec une fiche (`clientRecordId`), il porte la COPIE du nom POUR CE DEVIS (`clientNameAr`,
 *  `clientNameLatin`, au moins une écriture) : DB-17 — « le nom prérempli et modifiable pour ce devis » — ne se tient pas autrement, et la fiche, elle, garde
 *  son nom (R8). Des noms SANS fiche sont refusés : une copie se rattache à une fiche. ⚠ `clientId` est désormais une clé INCONNUE : le lien à un compte ne
 *  passe plus que par la fiche et la fusion (L35-6) — un pro ne rattache plus n'importe quel identifiant de compte à un devis. La propriété de la fiche (le pro
 *  du devis) et la copie d'une fiche LIÉE (celle de la fiche) se vérifient au SERVICE, qui seul lit la base.
 *
 *  ⛔ L36-2 (D339 ; Q1, Q2, R-2) — LE BROUILLON NON OFFICIEL : `isOfficial` n'accepte QUE `false`. Omis, le devis est OFFICIEL, exactement comme avant ;
 *  `true` est REFUSÉ — il n'y a qu'une façon de dire « officiel » (omettre le champ). Un brouillon ne porte NI fiche NI nom : `isOfficial: false` avec l'un
 *  ou l'autre est refusé ICI, par le contrat, avant la base (la `CHECK quotes_unofficial_inert` est la seconde ligne). UN seul refus, `draftHasNoClient`
 *  (pas aussi « nom exigé » : le pro n'a rien à corriger d'autre que cela). */
export const quoteCreateSchema = z
  .object({
    ...corpsDuDevis,
    isOfficial: z.literal(false, { errorMap: () => ({ message: "quote.validation.isOfficialInvalid" }) }).optional()
  })
  .strict("quote.validation.unknownKey")
  .superRefine((corps, ctx) => {
    if (corps.isOfficial === false) {
      if (corps.clientRecordId !== undefined || porteUnNom(corps)) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["isOfficial"], message: "quote.validation.draftHasNoClient" });
      }
      return;
    }
    verifierFicheEtNoms(corps, ctx);
  });
export type QuoteCreateInput = z.infer<typeof quoteCreateSchema>;

/**
 * K-5 (rang 41, D336, S-51) — `POST /quotes/:id/client-name` : la boîte de langue COMPLÈTE la copie du nom dans la langue du document. Compare-and-set sur `NULL` : une
 * copie présente n'est jamais remplacée (409 `QUOTE_CLIENT_NAME_ALREADY_SET`). La fiche se complète aussi, seulement sous C-C3 (le service en décide). `.strict()`.
 */
export const quoteClientNameSchema = z
  .object({
    locale: z.enum(QUOTE_DOCUMENT_LOCALES, { errorMap: () => ({ message: "quote.validation.documentLocaleInvalid" }) }),
    name: contactName
  })
  .strict("quote.validation.unknownKey");
export type QuoteClientNameInput = z.infer<typeof quoteClientNameSchema>;

/** Révision — crée la version N+1 de la MÊME chaîne. Le corps est celui d'une
 *  création : une version est un devis entier, jamais un diff. Un diff
 *  obligerait à reconstruire l'état pour l'afficher, et une reconstruction se
 *  trompe un jour.
 *
 *  ⚠ Le passage de `revise()` à l'ÉCRASEMENT appartient à Q3, avec la garde
 *  d'immuabilité (D163/D167) : l'écrasement sans la garde changerait
 *  rétroactivement le montant d'une réservation acceptée, et payée une fois E3
 *  en place. Les deux arrivent ensemble ou pas du tout.
 *
 *  ⛔ L36-2 (D339, R-1) — ELLE N'EST PLUS `quoteCreateSchema`, et c'est la règle : la révision ne CHOISIT PAS le drapeau. `isOfficial` est une clé INCONNUE
 *  (400) ; le drapeau est HÉRITÉ de la plus haute version de la chaîne, lu SOUS le verrou par le serveur. Sans cela, une révision ferait d'une chaîne officielle,
 *  déjà remise, un brouillon v2 — par une ligne neuve que la `CHECK` accepte. Une révision d'un brouillon qui porte une fiche ou un nom est refusée par le
 *  SERVICE (409 `QUOTE_DRAFT_HAS_NO_CLIENT`) : le geste qui inscrit un client est la promotion. */
export const quoteReviseSchema = z
  .object({ ...corpsDuDevis })
  .strict("quote.validation.unknownKey")
  .superRefine((corps, ctx) => verifierFicheEtNoms(corps, ctx));
export type QuoteReviseInput = z.infer<typeof quoteReviseSchema>;

/**
 * L36-2 (D339, S-80 ; D-4) — `POST /quotes/:id/promote` : rendre OFFICIEL un brouillon, c'est lui inscrire une FICHE et sa COPIE du nom, dans la forme de K-4. La fiche est
 * OBLIGATOIRE (à la différence d'une création) et au moins un nom aussi : « pour un vrai devis, il faut le numéro ou l'adresse e-mail » (Ko, 21/10/2026), et c'est la fiche qui
 * porte ce contact. `.strict()` : la promotion ne reçoit ni date, ni invités, ni drapeau — elle ne change AUCUN montant.
 */
export const quotePromoteSchema = z
  .object({
    clientRecordId: z.string({ required_error: "quote.validation.clientRecordRequired" }).uuid("quote.validation.idInvalid"),
    clientNameAr: contactName.optional(),
    clientNameLatin: contactName.optional()
  })
  .strict("quote.validation.unknownKey")
  .superRefine((corps, ctx) => {
    if (!porteUnNom(corps)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["clientNameLatin"], message: "quote.validation.clientNameRequired" });
    }
  });
export type QuotePromoteInput = z.infer<typeof quotePromoteSchema>;

/** Conversion du devis en DEMANDE de réservation.
 *
 *  Elle exige le contact : le devis ne le porte pas, il est connu au moment où
 *  le client s'engage. ⛔ L36-1 (D337) : le nom et le prénom, PLUS un numéro OU
 *  une adresse e-mail (Q2 de Ko) — `CHECK (contact_phone IS NOT NULL OR
 *  contact_email IS NOT NULL)` en base, `hasContactChannel` ici.
 *
 *  ⚠ Elle ne fait PAS passer le devis en ACCEPTED. Ce statut est la conséquence
 *  d'une chaîne complète — acceptation de la date par le pro, PUIS encaissement
 *  de l'acompte — et il est posé par le lot Paiement. */
export const quoteConvertSchema = z
  .object({
    contactFirstName: contactName,
    contactLastName: contactName,
    /** ⛔ L36-1 (D337) — FACULTATIF : CLÉ OMISE (`""` et `null` sont refusés), mais UN DES DEUX, numéro ou e-mail, est exigé (`superRefine` plus bas). */
    contactPhone: dzPhoneSchema.optional(),
    /** ⚠ FACULTATIF — et c'est le SCHÉMA qui le dit, pas une préférence d'écran.
     *  `bookings.contact_email` est `String?` depuis toujours ; seule cette borne
     *  était plus stricte que la base. Le cas réel qu'elle rejetait est le cas
     *  NORMAL en Algérie : un client au comptoir qui n'a pas d'e-mail. Aucun
     *  parcours ne pouvait alors être conclu.
     *
     *  D55, CINQUIÈME occurrence de cette famille : avant d'écrire une
     *  validation de borne, écrire le cas réel qu'elle doit accepter — si elle le
     *  rejette, c'est elle qui a tort. Le schéma a autorité sur l'intuition.
     *
     *  ⛔ L36-1 (D337) : « le téléphone reste obligatoire » ne tient plus — c'est
     *  UN DES DEUX, numéro ou e-mail (Q2 de Ko). */
    contactEmail: contactEmailSchema({ invalid: "quote.validation.emailInvalid" }).optional(),
    paymentMethod: z.enum(["ONLINE", "CASH"], { errorMap: () => ({ message: "quote.validation.paymentMethodInvalid" }) })
  })
  .strict("quote.validation.unknownKey")
  .superRefine((corps, ctx) => {
    // ⛔ L36-1 (D337) — la MÊME fonction que l'écran et que la réservation en ligne (`hasContactChannel`).
    if (!hasContactChannel(corps.contactPhone, corps.contactEmail)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["contactPhone"], message: "quote.validation.contactChannelRequired" });
    }
  });
export type QuoteConvertInput = z.infer<typeof quoteConvertSchema>;

export interface QuoteDTO {
  id: string;
  venueId: string;
  /** Le compte lié à un devis HÉRITÉ (avant le rang 41, `clientId` s'acceptait à la création) — lu, plus jamais écrit (DB-15). */
  clientId: string | null;
  /** K-6 (rang 41, D336) — la FICHE du pro à laquelle le devis se rattache ; `null` pour un devis sans fiche (tous ceux d'avant ce lot). */
  clientRecordId: string | null;
  /** La COPIE du nom POUR CE DEVIS, en arabe et en lettres latines (R8, C-C3) — ce que le PDF imprime, chacune dans sa langue (S-52). */
  clientNameAr: string | null;
  clientNameLatin: string | null;
  status: QuoteStatus;
  /** L36-2 (D339) — `false` pour un BROUILLON non officiel (ni remis, ni accepté, ni converti, sans fiche ni nom) ; `true` pour tout autre devis, ceux d'avant ce lot compris. La promotion le passe à vrai, sur la MÊME ligne. */
  isOfficial: boolean;
  version: number;
  /** K-6 (rang 39) — la référence du devis, rendue par le serveur : `DEVIS-2026-0001-0089 v1`. L'application ne la bâtit jamais ; une révision garde le numéro, SEULE la version change. */
  reference: string;
  chainId: string;
  parentQuoteId: string | null;
  eventDate: string;
  slotTemplateId: string | null;
  guests: number;
  basePriceCents: number;
  servicesTotalCents: number;
  totalCents: number;
  depositCents: number;
  lines: BookingServiceDTO[];
  /** QUAND le devis a été remis. */
  sentAt: string | null;
  /** PAR QUOI il l'a été. NULL = pas encore remis — et c'est ce champ, désormais,
   *  qui décide de l'entrée dans l'entonnoir (D162). */
  sentVia: QuoteSentVia | null;
  acceptedAt: string | null;
  createdAt: string;
  /** Renseigné dès que le devis a été converti — c'est la jointure du taux de
   *  transformation. */
  bookingId: string | null;
}

/** Taux de transformation d'une salle. La raison d'être n°3 de la table : sans
 *  devis qui survivent à leur échec, ces nombres n'existent pas.
 *
 *  ⚠ `sent` s'appelle désormais `delivered`, et ce n'est pas un habillage. Le
 *  dénominateur a CHANGÉ de définition (D162) : ce ne sont plus les devis dont
 *  `sentAt` n'est pas nul — un horodatage que le clic « Envoyer » posait sans
 *  que rien ne parte — mais ceux qui portent un CANAL DE REMISE. Garder le nom
 *  aurait laissé deux écrans afficher « envoyés » sous un nombre qui compte
 *  autre chose ; le renommer fait passer TypeScript sur chaque lecture.
 *
 *  ⚠ `expired` a disparu avec `validUntil`. Un compteur dont la source n'existe
 *  plus se serait figé à zéro en affichant « 0 expirés » — un fait, présenté
 *  comme mesuré, qui n'était plus mesuré du tout. */
export interface QuoteConversionDTO {
  /** Chaînes distinctes dont au moins une version porte un canal de remise. */
  delivered: number;
  accepted: number;
  /** ⚠ Renommé depuis `declined` (Q3a), et pour la même raison que
   *  `sent` → `delivered` en Q2 : le compteur a changé de DÉFINITION, il couvre
   *  désormais DEUX statuts — `CANCELLED` et l'hérité `DECLINED`. Garder le nom
   *  aurait laissé croire qu'il suit un seul statut, celui qui n'est plus écrit.
   *  Le renommer fait passer TypeScript sur chaque lecture. */
  cancelled: number;
}
