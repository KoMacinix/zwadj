# D384 — lecture adverse d'ouverture (R-2 et modes de défaillance), écrite AVANT toute écriture d'autorité

⚠ Limite écrite : cette lecture est faite par la session qui code, relisant la consigne et le code de beab3e0 contre elle-même ; elle n'est PAS une session à froid. Elle cherche ce qui casserait la règle ; elle ne corrige rien.

## La règle lue (R-2)
« Un devis » = `POST /venues/:id/quotes` et `POST /quotes/:id/revise`, officiel ou brouillon. Refus si la date civile du devis est STRICTEMENT antérieure à la date civile d'Alger de la requête. Aujourd'hui passe. Hors règle : `convert`, `promote`, `deliver`, PDF, liste, tout horizon haut, tout devis en base.

## Lecture du code (beab3e0) qui fonde la règle
- `create` : `ownedVenue` → `copieDuClient` → `price` → `new Date()` → `creerTeteDeChaine`. L'horloge est lue APRÈS le chiffrage et sert l'année de la référence (S-21). La règle exige de la lire AVANT la fiche : la lecture se déplace, elle reste UNE.
- `revise` : `ownedQuote` → `assertStatus` → `copieDuClient` → `price` → `creerRevision`. Aucune horloge aujourd'hui.
- `price` lit `eventDate` par `parseCivilDate(...) as CivilDate` : le `as` cache un `null` possible ; le schéma Zod (`isRealCivilDate`) l'exclut en amont, donc le module pur n'a pas à re-valider la forme (D55 : une borne ne se valide pas deux fois).
- `convert` ne contrôle aucune date, `promote` et `deliver` ne relisent pas `eventDate` : la règle ne les touche pas.

## Modes de défaillance (écrits avant le code ; chacun a sa mesure ou son harnais)
- MD-1 borne inclusive : `<` écrit `<=` ⇒ un devis d'aujourd'hui refusé. Mesure : le cas « aujourd'hui passe » ; cible N-1.
- MD-2 « aujourd'hui » pris en UTC : de 23 h 00 à 23 h 59 UTC, la date UTC est celle d'hier d'Alger ; un devis daté de ce jour UTC passerait à tort (il est déjà passé à Alger). Mesure : horloge à 23 h 30 UTC, date du jour UTC ⇒ refus ; cible N-2.
- MD-3 fuseau du processus : un calcul par `getDate()` suivrait le fuseau du serveur. Mesure : `process.env.TZ` épinglé à l'ouest de Greenwich pour le module pur ET pour l'intégration.
- MD-4 minuit d'Alger : 22 h 59 min 59 s UTC (23 h 59 min 59 s à Alger) la date du jour passe ; 23 h 00 UTC (minuit à Alger) elle est refusée.
- MD-5 l'appel oublié dans `create` ou dans `revise` : ces deux chemins sont des appels séparés de `price`. Cibles N-3 et N-4.
- MD-6 ordre — le contrôle après le chiffrage : un refus de date lirait un tarif, et une date passée sur un créneau inconnu répondrait 404 au lieu de 400. Cible N-5 ; cas doublement fautif « date passée ET créneau inconnu ».
- MD-7 ordre — la date avant la propriété de la salle : elle ferait fuiter l'existence d'une salle d'autrui (400 au lieu de 404). Cas « date passée ET salle d'un autre pro ⇒ 404 ».
- MD-8 ordre — la date avant le statut à la révision : un devis clos doit répondre « statut » (409). Cas « date passée ET devis annulé ⇒ 409 QUOTE_STATUS_CONFLICT ».
- MD-9 ordre — la date après la fiche : « date passée ET fiche d'un autre pro » doit répondre 400 date, pas 404 fiche (R-3 : avant la fiche). Cas mesuré avec une vraie fiche d'un second pro.
- MD-10 deux lectures d'horloge à la création : l'année de la référence et le verdict pourraient tomber de part et d'autre de minuit. Garde : UNE lecture (`const maintenant`), passée aux deux usages ; garde de source.
- MD-11 un refus écrit quelque chose : compteur de numérotation avancé, ligne insérée. Mesure SQL : zéro ligne, compteur inchangé après refus.
- MD-12 la règle déborde : `convert`, `promote`, `deliver` d'un devis DÉJÀ en base dont la date est devenue passée seraient refusés. Cas : devis créé à l'horloge T, horloge avancée après sa date, puis remise, promotion, conversion ⇒ inchangés.
- MD-13 le contrat dérive : le corps ne doit être que `{ code, message }`, 400. Mesure à l'octet près contre la forme de `AVAILABLE_ON_PAST`.
- MD-14 l'écran présente un refus comme une panne ou propose « Réessayer » (D217) : le message du serveur est lu s'il existe au catalogue ; sinon le texte générique de panne. Mesure : test d'écran avec faux serveur honnête (D331) ; sans la clé au catalogue, ce test doit rougir.
- MD-15 bombe à retardement (D213, D227) : tout test qui crée ou révise avec une date écrite à la main. Liste COMPTÉE dans `mesure-avant/tests-dependants-de-l-horloge.md`.
- MD-16 un brouillon contourne la règle : `isOfficial: false` suit le même `price`. Cas explicite.
- MD-17 la règle de la demande du client (`decideBookingAdmission`, refuse aujourd'hui) serait « alignée » par inadvertance : hors lot, garde de non-modification (le fichier est à l'identique dans le diff).

## Ce que cette lecture ne dit pas
Elle ne dit pas que le texte arabe est juste (relu par personne), ni que l'écran du pro peut provoquer un devis passé autrement que par le champ date de `quotes-section` (mesuré dans `mesure-avant/ecrans-pro.md`).
