# D357 — lecture des rouges (versés AVANT le premier commit de code ; D334, item 5)

**Ce qui a été joué** : les fichiers de test du lot contre l'arbre dont le code de PRODUCTION est celui d'avant le lot (`d842d34` : aucune ligne de production du lot n'était écrite ; seuls les tests et leurs aides l'étaient), par `jouer-rouges.py` (copie adaptée de la pièce de D356 : listes de fichiers et étiquette seules changent, la famille « client » est retirée) et lus par `lire-rouges.py` (copie non modifiée de D356, **calibrée à chaque lancement** sur les deux sorties connues de D355 : « 19 `AssertionError` + 1 fichier tombé » et « 20 `AssertionError` », les deux cas ont rendu leur verdict). L'empreinte sha256 de **chaque** fichier de test joué (et des aides d'intégration) est en tête de `rouge-unit.txt` et `rouge-int.txt` ; les sorties sont brutes, sans codes ANSI.

| famille | fichiers | échecs | passés | fichiers tombés à la collecte |
|---|---|---|---|---|
| unitaire (`rouge-unit.txt`) | 5 | **19** : 18 `AssertionError` · 1 `TypeError` | 200 | 1 (`staff-pin-rotation.spec.ts` : le module n'existe pas) |
| intégration (`rouge-int.txt`) | 6 | **21** : 21 `AssertionError` | 47 | 1 (`staff-pin-rotation.int-spec.ts` : idem) |

## 1. LE rouge de DÉFAUT du lot : R-1, mesuré sur PostgreSQL réel par les vraies routes (`staff-pin-binding.int-spec.ts`)

Trois tests rouges, tous par `AssertionError` dont on a LU le message (`rouge-int.txt`) :
- « deux Managers de deux salles, le même PIN rendu par K-14 » : `le haché d'un membre n'est pas celui d'un autre, même avec le même PIN: expected 'fcf236b1…' not to be 'fcf236b1…'` — **les deux hachés EN BASE sont ÉGAUX** : le défaut du relecteur (`staff-pin-hasher.ts`, ligne 29) est reproduit tel qu'il l'a décrit.
- « un Manager et un employé de la même salle » : même message, même égalité.
- « un haché TRANSPLANTÉ » : `expected 200 to be 401` — le haché de A recopié dans la ligne de B **ouvre une session** à B avec le PIN de A.

**Une garde posée, pas un rouge, et c'est le point** : « l'identifiant en MAJUSCULES » (`staff-pin-binding.int-spec.ts`) est **VERTE** avant le lot (le hacheur d'avant ignorait l'identifiant), comme la prédiction le disait ; elle existe pour que la neutralisation S-5 la fasse rougir.

## 2. Une PRÉDICTION CONTREDITE, écrite comme telle (D291)

`regle-portes.md`, § 1, prédisait que « deux membres, même PIN » rougirait **aussi** en `AssertionError` dans `staff-pin-hasher.spec.ts`. **Faux** : ce test appelle la signature neuve `hash(identifiant, PIN)` sur l'ancien code `hash(PIN)` ; le premier argument est lu comme le PIN, les deux appels reçoivent deux chaînes différentes et le test **passe par accident**. Les rouges du hacheur au niveau unitaire (4 `AssertionError`) sont des rouges de FORME (l'oracle `node:crypto` calcule l'entrée neuve, le code ne la calcule pas), pas la démonstration du défaut : **la démonstration est celle du § 1**. Ce qui n'est donc PAS mesuré par un rouge unitaire : l'égalité des hachés de deux membres (elle l'est par l'intégration et, avant elle, par la neutralisation L-1 et L-6).

## 3. Les rouges qui ne sont PAS une démonstration du défaut (comptés pour ce qu'ils sont)

- **Unitaire** : 18 `AssertionError` — les attendus des services et du magasin qui nomment l'identifiant (`PIN(<identifiant>|4821)`, `memberId: ID_FRAIS`, `verify` à trois arguments) ; **1 `TypeError`** (`store.allocateMemberId is not a function`) : un rouge d'**ABSENCE**, jamais une morsure ; **1 fichier tombé à la collecte** (le module de rotation n'existe pas) : compté à part, jamais comme un test en échec.
- **Intégration** : sur les 21, **trois** sont ceux du § 1 ; **les dix-huit autres** (`staff-pin.int-spec`, `staff-pin-issue`, `staff-pin-race`, `staff-pin-audit`) rougissent — **attribution DÉDUITE du changement d'oracle et des messages lus, non vérifiée test par test (inférence)** — parce que l'**oracle** `hacherPin(identifiant, PIN)` et `poserPin` installent maintenant un haché lié au membre, que le code d'avant ne sait pas vérifier (401 là où 200 est attendu, haché stocké ≠ oracle). **Ce sont des rouges honnêtes mais pour une raison CONSÉCUTIVE au changement de l'oracle** : ils disent « l'ancien code ne vérifie pas le format neuf », pas « l'ancien code a le défaut ». Le fichier de la rotation (`staff-pin-rotation.int-spec.ts`) est tombé à la collecte, comme son pendant unitaire.

## 4. Une faute de MES tests, corrigée avant d'être versée

Une première passe unitaire (non versée) avait **19** échecs dont un classé « autre : `UnauthorizedException` » : le test « K-23 vérifie avec l'identifiant lu en base » laissait l'exception du service (401) masquer l'assertion sur les arguments de `verify`. Il a été réécrit pour lire les arguments AVANT le résultat (même motif que la cible S-5 de `neutralize-r58.py`), puis les deux familles ont été **rejouées en entier** : ce sont ces sorties qui sont versées, avec l'empreinte des fichiers tels qu'ils étaient à ce moment.

## 5. Ce que ces rouges ne disent pas

Ils ne disent pas que le code du lot fait ce que les tests demandent : c'est le rôle des portes ; ni qu'une garde mord : c'est le rôle de `neutralize-r59.py`. Ils prouvent seulement que les tests **ne passent pas à vide** contre l'état d'avant, sauf la garde posée du § 1.
