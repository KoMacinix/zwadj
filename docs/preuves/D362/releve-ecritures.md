# D362 — rang 64 — LE RELEVÉ DES ÉCRITURES, écran par écran (consigne, R-1), versé AVANT tout code

**Sources** : le code de `apps/pro` au SHA de départ `1f55363` (fichier et ligne ci-dessous) pour les gestes ; `docs/preuves/D362/outils/relever-routes.py` (sortie brute : `outils/sortie-relever-routes.txt`) pour la route et la capacité — il lit les déclarations `@RequiresStaffCapability` / `@StaffExempt` / `@StaffAnyMember` des contrôleurs et les chemins littéraux de `packages/api-client` ; calibré sur quatre cas connus et un négatif ; **29 classes de contrôleur, 100 routes, 62 méthodes de client, 47 méthodes d'écriture examinées**. La table des rôles est celle de `packages/types/src/staff-capabilities.ts` (`peut`).

**Le résultat de R-1 : aucune écriture sans capacité serveur** (0 sur 47 : chacune est déclarée, exempte, ou route du membre). Un seul geste n'a pas de capacité parce qu'il n'est pas une route du personnel : `POST /auth/logout`, déclarée `@Public()` dans `apps/api/src/auth/auth.controller.ts` (le garde la laisse passer) — ce n'est pas une capacité « introuvable ». **La règle d'arrêt de R-1 ne joue pas.**

**Colonne « Employé »** : ce que la table du serveur donne au rôle `EMPLOYEE` pour cette écriture (`write` pour agenda, demandes, devis, clients ; `read` pour salle, prix, prestations ; `none` pour compte, personnel). « — » = l'employé ne peut pas : le geste ne doit pas être rendu (R-3).

## 1. Le tableau de bord — « Nouvelle réservation » (`/`)

| geste | appel | capacité (écrire) | Employé | source |
|---|---|---|---|---|
| Contact : « Continuer » (recherche de la fiche) | `clients.lookup` | clients | ✓ | `dashboard/walkin-journey.tsx:654`, bouton `:1177` |
| Client : « Continuer » (sans fiche) | `clients.create` | clients | ✓ | `:693`, bouton `:1271` |
| « Calculer le devis » | `quotes.create` | devis | ✓ | `:742`, bouton `:1446` |
| « Modifier le devis » | `quotes.revise` | devis | ✓ | `:743`, bouton `:1446` |
| Cinq boutons de remise, puis la boîte de langue | `quotes.deliver` (+ le PDF, lecture) | devis | ✓ | `:814`, boutons `:1559` |
| Boîte du nom manquant | `quotes.completeClientName` | devis | ✓ | `:873`, boîte `:1666` |
| « Rendre officiel » (brouillon) | `quotes.promote` | devis | ✓ | `:914`, bouton `:1013` |
| « Bloquer la date » | `quotes.convert` PUIS `bookings.accept` | devis ET demandes | ✓ | `:757` et `:775`, bouton `:1587` |
| « Enregistrer sans bloquer » | `quotes.convert` | devis | ✓ | `:757`, bouton `:1595` |

Sans écriture sur cet écran : le choix de la date, du créneau, des invités et des prestations (mémoire du navigateur), « Recommencer », « Précédent », le téléchargement d'un brouillon (lecture `quotes.document`). Panneau gauche : trois lectures (visites du jour, demandes en attente, transformation des devis) et quatre liens de navigation (Ma salle, Demandes, Calendrier, Réservations).

## 2. « Ma salle / Mes salles » (`/salles`)

| geste | appel | capacité | Employé | source |
|---|---|---|---|---|
| Changer la disponibilité (liste déroulante) | `venue.update` | salle | — | `venues/venue-list-page.tsx:64`, contrôle `:216` |
| « Supprimer » puis confirmation | `venue.softDelete` | salle | — | `:80`, `:224` et `:244` |
| « Modifier » (lien) et « Créer ma salle » (état vide) | navigation | — | — | `:221`, `:137` |

## 3. « Nouvelle salle » (`/salles/nouvelle`, menu du compte et états vides)

| geste | appel | capacité | Employé | source |
|---|---|---|---|---|
| « Créer et continuer » | `venue.create` | salle | — | `venues/create-venue-page.tsx:78` |

## 4. L'assistant d'une salle (`/salles/:id`, 7 étapes)

| geste | appel | capacité | Employé | source |
|---|---|---|---|---|
| « Suivant » / « Enregistrer » (étapes 1 à 3 et 7) | `venue.update` | salle | — | `venues/edit-venue-page.tsx:137`, `:430-431` |
| Étape 2 : placer et GLISSER le point sur la carte | enregistré par `venue.update` | salle | — | `venues/venue-pin-map.tsx` (aucun appel propre) |
| Étape 4 : créneaux — ajouter, modifier, activer/désactiver, supprimer | `venue.createSlotTemplate`, `updateSlotTemplate`, `deleteSlotTemplate` | salle | — | `venues/slots-section.tsx:141`, `:144`, `:163`, `:176` |
| Étape 4 : tarifs d'un créneau — ajouter, modifier, supprimer | `venue.createPricingRule`, `updatePricingRule`, `deletePricingRule` | prix | — | `venues/pricing-rules-editor.tsx:166`, `:174`, `:191` |
| Étape 4 : acompte | `venue.update` | salle | — | `venues/deposit-section.tsx:72` |
| **Étape 4 : blocages de dates — bloquer, lever** | `venue.createAvailabilityBlock`, `deleteAvailabilityBlock` | **agenda** | **✓ au serveur** | `venues/blocks-section.tsx:101`, `:120` |
| Étape 5 : prestations — ajouter, activer, supprimer | `services.create`, `update`, `remove` | prestations | — | `venues/services-section.tsx:120`, `:200`, `:206` |
| Étape 6 : photos — ajouter, ordre (deux boutons flèche), légende, supprimer | `venue.addPhoto`, `reorderPhotos`, `updatePhotoAlt`, `deletePhoto` | salle | — | `venues/photos-section.tsx:146`, `:175`, `:213`, `:240` |
| Étape 6 : visite virtuelle | `venue.updateVirtualTour` | salle | — | `venues/virtual-tour-section.tsx:57` |
| « Supprimer » puis confirmation | `venue.softDelete` | salle | — | `venues/edit-venue-page.tsx:164` |

⚠ **LE CONSTAT QUI COMPTE POUR KO** : les blocages de dates relèvent de la capacité **agenda**, que l'employé a le droit d'ÉCRIRE au serveur — mais leur SEUL écran est l'étape 4 de l'assistant, que Q2 (a) lui cache (« y compris la lecture : l'assistant de salle n'a pas de mode lecture »). **Après ce lot, un employé ne peut pas bloquer une date depuis l'application.** Déplacer les blocages (vers le Calendrier, par exemple) est un autre lot, hors R-8.

## 5. « Demandes » (`/demandes`)

| geste | appel | capacité | Employé | source |
|---|---|---|---|---|
| « Accepter » | `bookings.accept` | demandes | ✓ | `venues/booking-requests-section.tsx:194` |
| « Refuser » | `bookings.decline` | demandes | ✓ | `:202` |
| Rendez-vous de visite : « Annuler » | `venue.cancelVisitBooking` | demandes | ✓ | `venues/visits-section.tsx:78`, bouton `:142` |

## 6. « Calendrier » (`/calendrier`)

Aucune écriture (`venues/venue-calendar.tsx` : « C'est une vue de LECTURE »). Une lecture : `venue.availability` (agenda).

## 7. « Réservations » (`/reservations`)

| geste | appel | capacité | Employé | source |
|---|---|---|---|---|
| « Annuler la réservation » | `bookings.cancel` | demandes | ✓ | `venues/booking-requests-section.tsx:217` |

(La ligne `reservations` de la table des capacités n'est déclarée par aucun contrôleur : le serveur juge cet écran par `demandes`. La table de l'app suit ce que le serveur applique.)

## 8. « Paramètres » (`/compte`, menu du compte)

| geste | appel | capacité | Employé | source |
|---|---|---|---|---|
| Profil : « Enregistrer » | `account.updateProfile` | compte | — | `account/account-settings-page.tsx:108` |
| Changer d'e-mail | `account.changeEmail` | compte | — | `:238` |
| Mot de passe du compte | `account.changePassword` | compte | — | `:328` |
| Demander la suppression (+ confirmation) | `account.requestDeletion` | compte | — | `:538` |
| Annuler la demande | `account.cancelDeletion` | compte | — | `:486` |
| « Équipe » : activer la couche (couche éteinte SEULEMENT) | `staff.activate` | exempte | sans objet | `staff/staff-team-section.tsx` |

La lecture `account.getDeletionRequest` exige AUSSI `compte` : pour un employé, ouvrir cette page rend un 403 dès l'ouverture, sans aucun geste.

## 9. L'en-tête, sur chaque écran

| geste | appel | capacité | Employé |
|---|---|---|---|
| « Se déconnecter » (couche éteinte) | `POST /auth/logout` | aucune (`@Public`) | sans objet |
| « Changer mon mot de passe » | `staff.changePassword` | route du membre (tout rôle) | ✓ |
| « Verrouiller » | `staff.logout` | route du membre | ✓ |
| « Quitter ce poste » | `staff.logout` puis `POST /auth/logout` | route du membre ; aucune | ✓ |
| « Ajouter une salle », « Paramètres » | navigation | salle ; compte | — |

Écrans d'identification du personnel (hors de l'application) : `staff.login`, `staff.pinLogin` (exempts), `staff.changePassword` (route du membre).

## 10. Appels du client qu'AUCUN écran de l'app ne déclenche (écrits au serveur, sans bouton)

`clients.completeNames`, `clients.update` (aucun appelant) ; `quotes.cancel` (le seul appelant, `venues/quotes-section.tsx`, n'est monté nulle part) ; `staff.createMember`, `resetMemberPassword`, `disableMember`, `listMembers` (lot e : aucun écran). Ils figurent dans la table ou dans la liste d'exemptions de la garde de source, pour qu'un écran neuf les rencontre.
