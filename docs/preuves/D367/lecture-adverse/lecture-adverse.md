# D367 — rang 69 — lecture adverse (AVANT tout `.md` d'autorité, AVANT les rouges, AVANT le code)

Lue contre `85425465558e203c89907ae3b302a48b7dd81383`. Une affirmation écrite comme lue nomme son fichier ; une affirmation écrite comme mesurée nomme sa pièce (D291) ; le reste est une inférence, dite comme telle.

## La reprise et la prémisse

- **LA-1** — Aucun écart à la reprise : table d'ouverture, § A.
- **LA-2** — Le mécanisme du défaut, lu dans `apps/pro/src/venues/booking-requests-section.tsx` (`run`) : sur un échec, `setError(message)`, puis `await load()` ; `load` fait `setError(null)` dès que la relecture réussit. Mesuré par D366 (`docs/preuves/D366/construction/e1-trace-reseau.txt`) : `POST …/accept` → 409 à 09:07:59.806, `GET …/bookings` → 200 à 09:07:59.841, soit 35 ms entre les deux : le message ne vit qu'une fraction de seconde (la durée d'affichage elle-même n'est pas mesurée : inférence).
- **LA-3** — Les TROIS gestes de cette liste passent par la même fonction `run` : « Accepter », « Refuser » (demande en attente), « Annuler » (date verrouillée, écran « Réservations »). Les trois perdent leur message de la même façon.
- **LA-4** — Les textes EXISTENT (mesuré par lecture des deux catalogues, `packages/i18n/messages/fr.json` et `ar.json`, objet `booking.errors`) : `blockedPeriod` (BOOKING_BLOCKED_PERIOD) et `slotTaken` (BOOKING_SLOT_TAKEN) ont chacun leur phrase en FR et en AR, comme `statusConflict`, `cancelReasonRequired` et `notFound`. Le serveur envoie la clé (`bookings.service.ts`, `accept`) et l'écran la traduit par `useApiErrorMessage` (`apps/pro/src/auth/auth-ui.tsx`). **Aucun texte neuf n'est nécessaire** ; un test le confirmera sur le rendu réel.
- **LA-5** — La région « live » (R-3, « mesure-le ») : la section n'a **aucune** région `aria-live` persistante ; son paragraphe d'erreur est un `role="alert"` inséré au moment de l'échec, ce qui est une région live implicite et le mécanisme employé partout dans `apps/pro` (recherche de `aria-live` et de `role="alert"` dans `apps/pro/src` : le seul `aria-live` écrit y est le libellé du mois du calendrier ; dans `packages/ui`, `brand-loader.tsx` seul, pour une attente). ⇒ le message de la demande reprend `role="alert"`. ⚠ Aucun lecteur d'écran réel ne sera essayé : écrit comme une limite.

## Ce que « le message tient à la demande » rencontre

- **LA-6** — Une demande qui quitte la liste emporte son message (R-3, à la lettre). Cas réel : « Accepter » une demande acceptée ou annulée ailleurs entre-temps rend un 409, la relecture la sort de l'écran « Demandes » (elle passe à « Réservations », ou l'inverse pour « Annuler »), et le pro voit la ligne partir sans message. Avant ce lot il ne voyait pas davantage de message : ce n'est pas un recul ; c'est une limite, à écrire à Ko.
- **LA-7** — Une demande qui reste mais n'est plus ni « en attente » ni verrouillée (refusée, expirée, annulée) est peinte à `opacity: 0.55` sur TOUTE la ligne : le message d'un « Accepter » refusé en `BOOKING_STATUS_CONFLICT` (la demande a été refusée ailleurs) serait rendu estompé, sous le contraste AA (inférence : le ratio n'est pas calculé ici). ⇒ une ligne qui porte un message n'est pas estompée.
- **LA-8** — Le message ne doit pas ressusciter : si la ligne quitte la liste puis revient à une relecture suivante (une réponse partielle, puis complète), un message gardé en mémoire reparaîtrait sans geste. ⇒ le message d'une demande absente de la liste affichée est OUBLIÉ, pas seulement caché.
- **LA-9** — Un geste sur une AUTRE demande ne doit pas effacer le message de celle-ci (« au geste suivant sur cette demande »). Aujourd'hui `run` fait `setError(null)` pour tout geste : le bandeau global est unique.
- **LA-10** — Le geste suivant sur la demande efface son message AU CLIC, avant la réponse : sinon, pendant l'appel, l'écran affiche le refus d'avant comme s'il était la réponse du geste en cours.
- **LA-11** — La LANGUE : l'écran garde aujourd'hui la phrase TRADUITE ; un changement de langue après le refus laisserait la phrase dans l'ancienne langue. Ko doit voir le message « en arabe aussi » : le message de la demande garde la CAUSE et la traduit au rendu.
- **LA-12** — Le refus de capacité de D362 garde son comportement (R-3) : le bandeau de la section, reposé après la relecture, effacé au geste suivant (ou à une relecture réussie suivante). La ligne `if (isCapabilityRefusal(cause)) setError(toMessageRef.current(cause));` est l'ancre de la cible F-23 de `neutralisation/neutralize-r64.py` : la garder telle quelle évite de périmer cette ancre. Son test (`apps/pro/src/staff/staff-capability-refusal.test.tsx`, « une demande refusée RESTE lisible ») ne dit pas où le message est rendu.
- **LA-13** — Une relecture qui ÉCHOUE après un geste refusé : aujourd'hui son message remplace celui du geste. Séparés, les deux se lisent (le bandeau : la liste n'a pas été relue ; la demande : ce qui a été refusé).
- **LA-14** — Deux gestes simultanés sur deux demandes : `busy` est une seule chaîne (préexistant, inchangé) ; des messages indexés par demande ne s'écrasent pas.

## Les mesures et leurs faux verts

- **LA-15** — ⛔ Une assertion web-first sur le message peut passer AVANT le code : le message du défaut est affiché une fraction de seconde (LA-2). La spec doit n'asserter qu'une fois la relecture APPLIQUÉE à l'écran. Méthode prévue : retenir la relecture qui suit le refus, créer une seconde demande par l'API, laisser passer la relecture, attendre que la seconde demande APPARAISSE, puis asserter le message. Aucune donnée n'est fabriquée, aucune attente à durée fixe.
- **LA-16** — Le même faux vert en unitaire : une assertion posée dès l'appel de la relecture, avant sa réponse, verrait le message. Les tests attendent le second appel PUIS laissent retomber la réponse dans `act`, ou attendent un effet visible de la relecture.
- **LA-17** — `StrictMode` double le montage en développement : la liste est lue deux fois à l'arrivée (trace de D366). L'interception de la spec ne se pose qu'une fois la ligne affichée.
- **LA-18** — Les harnais qui lisent le fichier du code : `neutralize-r26.py` (ancres sur la lecture de la liste et le statut affiché), `neutralize-r42.py` (le contact), `neutralize-r64.py` (les trois gestes sous la table, F-23). Prédiction : `lancer-touchees.py` désigne ces trois et le harnais du lot ; aucune de leurs ancres ne doit périmer si le code garde ces lignes.

## Hors lot, rapporté

- **LA-19** — `apps/pro/src/venues/visits-section.tsx` a un défaut VOISIN et différent (lu) : une annulation de rendez-vous qui échoue pose `error`, et la section entière est alors remplacée par le seul message (la liste disparaît, sans relecture, jusqu'au rechargement). Consigne : la liste des demandes. ⇒ au backlog, non corrigé.
- **LA-20** — Aucun besoin serveur : le code, le statut et la clé arrivent déjà (R-1 tenu, aucune cause d'arrêt).
