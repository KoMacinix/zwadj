# D378 — rectification de la lecture adverse (écrite AVANT la règle de la mesure, à côté d'elle, jamais en la réécrivant — D295)

En calibrant l'instrument de comptage sur la pièce de D377 (`docs/preuves/D377/portes/test.txt`, lignes 209-271), **MESURÉ** : les 5 avertissements de la passe rouge de D377 ne sont PAS tous de `BookingsSection` / `VisitBookingsSection` : **2 × `BookingsSection`, 2 × `VisitBookingsSection`, 1 × `DeletionSection`** (l'aperçu du verdict ne montre que les trois premiers ; la sortie `stderr` montre les cinq). La consigne et l'entrée de backlog ne nommaient que les deux premières ; la lecture adverse §1 les suivait.

**LU** : `DeletionSection` (`account-settings-view.tsx:354-378`) est une TROISIÈME source du même mécanisme : `useEffect` → `client.getDeletionRequest().then(setCurrent; setLoading(false))`, état « chargement » rendu `t("common.loading")` (« Chargement… »), monté par la vue (`account-settings-view.tsx:514`), dans le MÊME fichier de test. Elle est dans le périmètre de R-2 (c'est le test qu'on corrige, pas un fichier de production) mais l'attente doit couvrir **trois** chargements, pas deux.

Conséquence pour la règle : un composant émetteur hors de {`BookingsSection`, `VisitBookingsSection`, `DeletionSection`} = ARRÊT.
