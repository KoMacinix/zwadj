# D384 — rapport final du rang 86 (rendu à Ko le 12/12/2026, versé AVANT la poussée : règle 1 d de D382)

**Rang 86 : CLOS SUR LE CODE.** Lot de code (méthode renforcée) : l'API refuse un devis dont la date d'événement est antérieure à aujourd'hui (heure d'Alger), à la création et à la révision, devis officiel ou brouillon. Aujourd'hui passe. Compteur pour mémoire : SOIXANTE-TROIS → SOIXANTE-QUATRE. **Ce que Ko verra : un devis daté d'hier est refusé avec un message clair (« La date de l'événement est déjà passée. Choisissez aujourd'hui ou une date à venir. ») ; celui du jour même est accepté.**

## Ce qui a été mesuré (avant le code)
- Sur `beab3e0`, une création, un brouillon et une révision datés du 10/12/2026 rendent **201**, minuit d'Alger compris (23 h 00 et 23 h 30 UTC). 10 tests rouges lus en `AssertionError`, 6 verts d'avant qui gardent l'ordre et le périmètre. Les pièces des rouges précèdent le premier commit de test, qui précède le code : `git` le prouve.

## Ce qui a été livré, et mesuré après
- Un module pur (`quote-event-date.ts`), une lecture d'horloge par requête dans le service, l'ordre des refus mesuré (propriété de la salle, puis date, puis fiche ; statut, puis date, puis fiche), aucun tarif lu et rien d'écrit sur un refus. Code `QUOTE_EVENT_DATE_PAST`, HTTP 400, message FR et AR. **Aucun fichier de production d'`apps/pro` modifié** : l'écran lit la clé du serveur.
- Harnais `neutralize-r86.py` : 14 cibles, **23 morsures sur 23**, toutes lues en échec d'assertion.
- **Six portes à 0** après correction, deux passes e2e vertes : api-client 9 / 93, api 114 / 2 082, client 48 / 585, pro 101 / 1 599, intégration 75 / 1 228, e2e 150 passés + 1 ignoré (deux fois). La première passe a rougi : typecheck et build (un import de type du lot, corrigé), `test:int` sur un fichier hors lot (rejoué, vert).
- **29 campagnes** désignées par `--plage` et jouées, toutes mordues ; `r86` et `s11b` demandaient `--int` (rejouées : 23 sur 23 et 13 sur 13).
- **Aucune écriture sur votre base de développement, aucune migration.**

## Les décisions de la session (S-573 à S-586, à ratifier)
- **S-573** — numéro D384 pris dans le registre ; les S-n de la session commencent à S-573. *Pour Ko* : rien.
- **S-574** — mesurer d'abord : le défaut est reproduit en rouge ; un attendu écrit de mémoire dans un de mes tests a été corrigé avant la passe versée et dit. *Pour Ko* : aucune valeur du lot n'est écrite de mémoire dans une pièce.
- **S-575** — règle stricte : la veille est refusée, **aujourd'hui passe**. *Pour Ko* : un devis pour le jour même se crée.
- **S-576** — une seule lecture d'horloge par requête, aussi pour l'année de la référence. *Pour Ko* : la référence et le verdict disent le même jour.
- **S-577** — l'ordre des refus est mesuré. *Pour Ko* : le pro d'une autre salle ne devine rien de la date.
- **S-578** — le contrat (code, 400, message FR et AR) ; **le texte arabe n'est relu par personne**. *Pour Ko* : un arabophone doit le lire avant d'annoncer l'arabe.
- **S-579** — l'écran n'a pas besoin de code ; deux tests d'écran prouvent un refus, pas une panne, sans « Réessayer ». *Pour Ko* : rien à faire que vos gestes.
- **S-580** — les dates écrites à la main sont dérivées de l'horloge dans quatre fichiers d'intégration et figées dans le test du service ; un écart déclaré (le mois de saison d'un test du PDF). *Pour Ko* : ces tests ne tomberont plus un matin sans qu'une ligne ait bougé.
- **S-581** — la campagne a trouvé un test creux (cible N-14) : corrigé, tout rejoué ; la pièce des rouges garde l'empreinte d'avant la correction. *Pour Ko* : la règle ne déborde pas sur la conversion, et c'est mordu.
- **S-582** — le lecteur du harnais reconnaît `Error: expect(` : deux morsures étaient lues muettes à tort. *Pour Ko* : rien.
- **S-583** — une intermittence hors lot (`admin-mfa-stepup`, un pas TOTP) a rougi `test:int` une fois ; vert au rejeu ; rapportée, non corrigée. *Pour Ko* : une entrée de backlog.
- **S-584** — l'audit de secrets n'a pas précédé la mesure d'avant (écart déclaré) ; il a trouvé des jetons d'e-mail dans les journaux e2e, retirés avant tout commit ; une pièce portait un nom invalide sous Windows, renommée. *Pour Ko* : aucune valeur réelle n'est versée.
- **S-585** — périmètre tenu : demande de réservation du client non alignée, conversion, promotion, PDF, devis déjà en base, `apps/client`, `e2e/` et migrations intacts. *Pour Ko* : rien ne change pour un client.
- **S-586** — les quatre formules de « aujourd'hui à Alger » et les autres restes sont rapportés au backlog (cinq entrées), pas corrigés. *Pour Ko* : une question ci-dessous.

## Limites restantes
Le texte arabe est lu par personne ; la règle ne couvre ni la conversion, ni la promotion, ni le PDF, ni les devis déjà en base ; la demande de réservation du client refuse toujours aujourd'hui (volontaire) ; les deux passes e2e ont tourné contre des serveurs de développement ; aucun humain n'a vu l'écran (vos gestes : `docs/preuves/D384/scenarios-ko.md`) ; la lecture adverse d'ouverture est de la même session, pas à froid. La MFA (D-7) bloque toujours tout déploiement jusqu'à vos gestes ; la pause du paiement en ligne est inchangée.

## Une question
Faut-il un lot pour unifier les quatre formules de « aujourd'hui à Alger » (`civilTodayAt`, `algiersToday`, `algiersYear`, celle de l'application Pro) ? Elles sont toutes justes aujourd'hui ; deux formules du même calcul finissent par diverger.

## Suite
**RANG 87 : EN ATTENTE DE CADRAGE DU RELECTEUR** (aucun candidat choisi par la session). **Ouvrez une nouvelle session pour la suite : un lot par session.**
