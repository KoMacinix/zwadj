# D378 — lecture des attentes de `account-settings-view.test.tsx`, UNE LIGNE PAR ATTENTE (R-1 b ; LU au code, avant tout correctif)

Fichier lu à `ae8db98`. Les trois chargements asynchrones montés par la vue : `BookingsSection` (« Chargement de vos réservations… »), `VisitBookingsSection` (« Chargement de vos rendez-vous… »), `DeletionSection` (« Chargement… »). **Aucune attente du fichier ne porte sur l'un d'eux.**

| Test | Dernière attente | Attend-elle un des trois chargements ? | Ce qui peut se mettre à jour APRÈS la dernière assertion |
|---|---|---|---|
| anonyme : pas de formulaire | `findByText(/Connectez-vous…/)` | non (les sections ne sont pas montées anonyme) | rien |
| affiche prénom/nom/téléphone | `findByLabelText("Prénom")` puis assertions synchrones | **non** | les trois chargements |
| téléphone vidé ⇒ null | `waitFor(updateProfile appelé)` | non (porte sur le client de compte) | les trois chargements si non encore résolus |
| hasPassword=false | `findByRole(heading)` puis synchrone | **non** | les trois |
| mode « définir » | `findByText(/soit avec Google…/)` | non | les trois, probablement déjà résolus (plusieurs tours) |
| suppression : conséquences | `findByRole(button)` puis synchrone | **non** | les trois |
| un numéro enregistré s'affiche | `findByLabelText` puis synchrone | **non** | les trois |
| format envoyé | `waitFor(updateProfile)` | non | idem « téléphone vidé » |
| ⚠ un premier chiffre refusé (le test du rouge de D377) | `findByLabelText`, boucle de `fireEvent.change` synchrones, assertions synchrones | **non** | les trois |
| numéro INCOMPLET | `findByText(phoneInvalid)` | non | les trois, probablement déjà résolus |

Étiquette : **LU**. Que la mise à jour tardive soit la CAUSE est **INFÉRÉ** jusqu'à la mesure (`regle-mesure.md`).
