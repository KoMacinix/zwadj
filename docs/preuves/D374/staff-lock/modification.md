# D374 — point 2 : `staff-lock.test.tsx`, attentes rendues déterministes (08/12/2026) — ce qui a changé, et la preuve

Commit de la modification : `813a753` (APRÈS les pièces de la sonde, `9b4d5ff`, et l'extension 6 ; D334, 5 : les rouges avant le code). **Un seul fichier** : `apps/pro/src/staff/staff-lock.test.tsx`, 9 lignes ajoutées, 1 retirée. **Aucun fichier de production, aucun faux serveur, aucun autre test.**

## Le diff (`git diff 9b4d5ff 813a753 -- apps/pro/src/staff/staff-lock.test.tsx`, lu tel quel)
```diff
@@ -68,12 +68,19 @@ afterEach(() => {
   delete (document as unknown as { visibilityState?: unknown }).visibilityState;
 });
 
+/**
+ * ⛔ D374 — SYNCHRONISATION, rien d'autre : `elementAttendu(…)` rend la main sur la MUTATION DU DOM d'un commit, pas sur ses EFFETS PASSIFS (la minuterie d'interrogation, les écouteurs `focus`, `visibilitychange` et `focusin`). Un test
+ * qui agit tout de suite agit alors, de temps en temps, sur une garde qui n'écoute pas encore. MESURÉ : à la sortie de `monteActif`, ni la minuterie ni l'écouteur `focusin` n'étaient posés dans 11 montages sur 1 000, et dans aucun
+ * des 1 000 avec ce vidage (`docs/preuves/D374/staff-lock/`). Ce vidage ne change aucune valeur attendue : il attend l'ÉVÉNEMENT « les effets ont tourné » au lieu de parier sur l'ordre des tours de la boucle.
+ */
+const viderLesEffets = () => act(async () => {});
 async function monteActif(over: { enabled?: boolean; mustChange?: boolean } = {}) {
   const a = aMember({ hasPin: true, pin: "2468", accountName: "Karima caisse", mustChangePassword: over.mustChange ?? false });
   const b = aMember({ hasPin: true, pin: "1357", role: "EMPLOYEE", accountName: "Yacine salle" });
   const staff = makeStaffServerDouble({ enabled: over.enabled ?? true, members: [a, b], knownIds: [a.id, b.id], sessionMemberId: over.enabled === false ? null : a.id });
   const rendu = renderStaffApp({ staff, app: <App /> });
   await elementAttendu(over.enabled === false || over.mustChange ? () => screen.queryByTestId(APP_TESTID) ?? screen.queryByText(T.password.title) : app);
+  await viderLesEffets();
   return { a, b, ...rendu };
 }
 /** La session du serveur s'arrête (dix minutes sans appel, ou le plafond) puis l'onglet revient : la lecture de K-17 ne rend plus personne. */
@@ -81,6 +88,7 @@ async function verrouillePar(staff: StaffServerDouble) {
   staff.actElsewhere((s) => (s.sessionMemberId = null));
   retourFocus();
   await elementAttendu(boite);
+  await viderLesEffets();
 }
 const sansApplication = (): string => {
   const copie = document.body.cloneNode(true) as HTMLElement;
@@ -239,7 +247,7 @@ describe("S-297, S-323 — l'interrogation de K-17 : toutes les 30 secondes, ong
     staff.actElsewhere((s) => (s.sessionMemberId = null));
     expect(boite()).toBeNull();
     await avance(30_000);
-    expect(boite()).not.toBeNull();
+    await elementAttendu(boite);
     expect(saisieAccessible()).toBeNull();
   });
   it("⛔ R-1, S-323 : COUCHE ÉTEINTE — aucune minuterie armée, aucune lecture de plus, ni à 30 s, ni à dix minutes, ni au retour de focus", async () => {
```

## Les bornes du relecteur, une par une
| Borne | Tenue ? | Comment on le voit |
|---|---|---|
| Aucune valeur attendue changée | **oui** | Les 4 lignes de code ajoutées sont `viderLesEffets` (une fonction), deux appels, et une attente (les 5 autres lignes ajoutées sont son commentaire) ; aucun `toBe(…)`, aucun littéral n'est touché. |
| Aucune assertion retirée ou affaiblie | **oui, avec UNE nuance déclarée** | Une ligne change de forme : `expect(boite()).not.toBeNull()` devient `await elementAttendu(boite)`, c'est-à-dire `waitFor(expect(boite()).not.toBeNull())` (`native-presence.ts`) : la MÊME assertion native, attendue sur l'événement (la boîte apparaît) au lieu d'être lue 25 ms réelles après. Elle n'est pas affaiblie : sans la boîte, elle échoue toujours en `AssertionError: expected null not to be null` (cibles N-16, F-4, F-13, T-8 de `neutralize-r62.py`, ci-dessous). Elle est plus PERMISSIVE sur le temps (jusqu'au délai de 1 000 ms de `waitFor`, que le fichier emploie déjà partout) : c'est l'effet cherché. |
| Aucun délai allongé | **oui** | `laisseRepondre` (25 ms réels) est inchangé ; aucun `setTimeout`, aucun `timeout:` n'est touché. Le `waitFor` de T2 emploie le délai par défaut de Testing Library, comme les autres `elementAttendu` du fichier. |
| Aucun test ignoré, aucune exemption ajoutée | **oui** | 18 tests avant, 18 après ; aucun `skip`, `todo`, ni `eslint-disable`. |
| Seule la SYNCHRONISATION change | **oui** | `act(async () => {})` vide la file d'effets de React : l'ÉVÉNEMENT « les effets ont tourné » remplace le pari sur l'ordre des tours. |

## La preuve que le mécanisme est celui-là (MESURÉ — `sonde/`)
Avant : à la sortie de `monteActif`, minuterie et écouteur `focusin` absents dans **11 montages sur 1 000** ; avec `act(async () => {})` : **0 sur 1 000** (`../staff-lock/sonde/sonde-avant.txt`, `mesure-et-conclusion.md`).

## Le fichier modifié, rejoué SEUL sous charge CPU (12 boucles occupées), même protocole que la mesure 1 b-2 (`apres/`)
| Commit | Avant la modification | Après la modification |
|---|---|---|
| 66e07f2 (le lot) | 5 exécutions sur 12 avec un échec | **0 sur 12** (`apres/main-1…12.txt`) |
| 31c8c3d (le départ), AVEC le même fichier de test | 1 sur 12 | **0 sur 12** (`apres/pre-1…12.txt`) — **les tests modifiés passent sur 31c8c3d aussi** : ils ne dépendent pas du lot |

## Les gardes MORDENT encore — la campagne `neutralisation/neutralize-r62.py`, jouée EN ENTIER (`--int --e2e`), qui couvre `staff-lock.test.tsx` (mesure `verrou`)
- **69 gardes mordues sur 69 cibles jouées, toutes lues en `AssertionError`, 0 muette, 0 non mesurée, 0 non jouée** ; 8 fichiers ciblés comparés au départ : 0 différent ; l'arbre est rendu à son état de départ, vérifié (`campagne/r62.txt`). 22 cibles se mesurent par `[verrou]`.
- Les trois tests qui étaient tombés rougissent, sous leurs cibles (`campagne/r62-decouverte.txt`, mode `R62_DECOUVERTE=1`, qui n'écrit aucun verdict et liste les tests qui rougissent) :
  - **T1 « S-322 »** : F-4 « la période de l'interrogation double » (`expected 1 to be 2`), F-8 et F-9 « une lecture silencieuse … met la personne dehors » (`expected null not to be null`), T-8 « la période n'est plus de 30 secondes » (`expected 1 to be 2`) ;
  - **T2 « la session a expiré … COUVRE l'écran »** (la ligne qui est devenue `await elementAttendu(boite)`) : N-16 « l'écran de verrouillage n'est plus une boîte de dialogue », F-4, F-13 « l'écran n'est jamais « verrouillé » », T-8 — toutes en `AssertionError: expected null not to be null` ;
  - **T3 « ME-17 … le focus revient »** : Y-1 « le focus ne revient plus à l'élément d'où l'on venait » et Y-2 « la garde ne retient plus le dernier élément qui a pris le focus » (`expected false to be true`), N-16, N-19, F-6, F-12, F-13.
- ⚠ **`docs/preuves/D355/neutralisation/lancer-touchees.py` NE DÉSIGNE PAS `neutralize-r62.py`** pour ce diff (`campagne/touchees-apres.txt` : les mêmes 8 campagnes qu'avant la modification ; l'outil lit les fichiers que les campagnes MUTENT, pas les fichiers de test qu'elles lisent comme mesure). **r62 a été jouée à la main**, parce que le relecteur la demande (« campagnes touchées, dont celles de `staff-lock` ») : c'est un trou de l'outil, du même genre que R-6 (S-448, les `.py`), à reporter au backlog.
- ⚠ Un premier lancement de `neutralize-r62.py --int --e2e` s'est ARRÊTÉ au pré-vol e2e (« code 1, NON-DÉMARRÉE — aucune ligne de test [chromium] », `campagne/r62-essai-sans-docker.txt`) : **Docker Desktop était arrêté** (le conteneur `zwadj-db` sorti en code 255). Je l'ai redémarré (`Docker Desktop.exe`, puis `docker compose up -d`) et rejoué la campagne EN ENTIER. Aucune base de développement n'a été lue ni écrite : le conteneur est celui de `docker-compose.yml`, `test:int` et l'e2e travaillent sur leurs bases jetables.

## Les cinq portes `test` consécutives, au repos, sur le commit final de code (`813a753`) (`../portes/cinq/`)
5 passes sur 5 vertes, code 0, 102 à 112 s, sur secteur, `chrome` 0, `headless_shell` 0, aucun autre processus node ; aucun rouge connu n'est survenu (aucune sixième passe n'a été nécessaire). ⚠ **Le poste tournait avec Docker Desktop démarré** (RAM libre ≈ 6,1 Go, contre ≈ 7,8 Go pendant la mesure de fréquence) : leurs durées (102 à 112 s) sont du même ordre que celles de la mesure de fréquence (100 à 108 s), sans Docker.

## Les autres portes sur `813a753` (`../portes/final/`)
`typecheck` 0 · `lint` 0 · `build` 0 · `test:int` 0 (72 fichiers, 1 145 tests) · `test:e2e` 0 (143 passés + 1 ignoré) · `test:e2e` passe 2, 0 (143 passés + 1 ignoré) ; arbre propre avant et après.

## Ce que cette modification NE garantit pas — écrit pour ne pas se lire comme tenu
- **5 passes vertes sur 5 et 24 exécutions sous charge vertes sur 24 ne prouvent pas une fréquence nulle** : avec une fréquence résiduelle de 10 % par passe, cinq passes vertes se produisent dans ≈ 59 % des cas. La preuve est le MÉCANISME (sonde : 0 sur 1 000 contre 11 sur 1 000), pas le compte de passes.
- **Les autres attentes de 25 ms réels** (`laisseRepondre`) restent, là où elles attendent qu'un NON-événement n'arrive pas (« rien avant 30 secondes », « onglet masqué », ME-12) : un « rien ne se passe » ne s'attend pas sur un événement. Ce que la sonde n'a pas mesuré : la part d'échecs qu'elles pourraient encore causer sous une charge plus forte.
- **`expected 1 to be +0` (« une minuterie par membre identifié »)** : son mécanisme (le nettoyage d'un effet après le verrou) est inféré, couvert par le vidage ajouté à `verrouillePar`, non mesuré par la sonde.
- **La fréquence plus élevée vue sur 66e07f2 (7 sur 20 contre 2 sur 20) n'est ni expliquée ni exclue** (p ≈ 0,13) : la modification supprime la cause MESURÉE commune aux deux commits ; elle ne dit pas pourquoi le lot en rendait la manifestation plus fréquente, si tant est qu'il le faisait.
- `account-settings-page.test.tsx` (garde console, 1 échec sur 5 sur 31c8c3d) et `account-settings-view.test.tsx` (1 échec sur le rejeu 1 de 66e07f2) ne sont PAS touchés (consigne, points 3 et 4).
