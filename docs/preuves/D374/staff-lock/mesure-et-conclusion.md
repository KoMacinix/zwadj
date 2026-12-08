# D374 — 1 b) mesures et 1 c) conclusion, sur `staff-lock.test.tsx` — 08/12/2026

Poste sur secteur (`SECTEUR` à chaque relevé, `mesures/_index.txt`), `chrome` 0, `headless_shell` 0, RAM libre 7,3 à 8,0 Go, tenu éveillé (S-338, une demande limitée à un processus, relâchée et vérifiée relâchée à la fin). Alternance 31c8c3d / 66e07f2 ; `@zwadj/types` reconstruit à chaque bascule ; arbre suivi propre à chaque bascule ; retour final sur `main` (66e07f2).

## 1 b-1) Temps de collecte et d'import de `staff-lock.test.tsx` — la suite Pro seule, 3 fois sur chaque commit (`mesures/A1…A6`, `temps-suite.jsonl`)
*Ce que j'ai mesuré* : la suite `apps/pro` entière (c'est ce que `pnpm test` joue pour ce paquet : les paquets s'exécutent l'un après l'autre, `--workspace-concurrency=1`), avec le reporter de `mesures/reporter-temps.mjs` qui relève, par fichier, `collectDuration`, `setupDuration`, `environmentLoad`, `prepareDuration` et la durée d'exécution. *Ce que je n'ai PAS pu mesurer* : la porte COMPLÈTE avec ce reporter (`pnpm test` ne transmet aucune option) ; le temps d'import d'un module précis (vitest 3.2.7 n'offre pas `printImportBreakdown`).

| # | Commit | `staff-lock` : collecte | mise en place | environnement | préparation | exécution | Résultat de la suite |
|---|---|---|---|---|---|---|---|
| A1 | 31c8c3d | 823 ms | 161 ms | 814 ms | 162 ms | 2 326 ms | vert |
| A2 | 66e07f2 | 756 ms | 114 ms | 607 ms | 122 ms | 2 280 ms | vert |
| A3 | 31c8c3d | 764 ms | 108 ms | 654 ms | 124 ms | 2 247 ms | vert |
| A4 | 66e07f2 | 757 ms | 124 ms | 721 ms | 127 ms | 2 107 ms | vert |
| A5 | 31c8c3d | 637 ms | 121 ms | 572 ms | 149 ms | 2 075 ms | **ROUGE : `staff-lock` S-297, `AssertionError: expected null not to be null` (l.242)** |
| A6 | 66e07f2 | 663 ms | 118 ms | 625 ms | 91 ms | 2 309 ms | vert |

Moyennes (3 mesures) : 31c8c3d collecte 741 ms, environnement 680 ms, exécution 2 216 ms ; 66e07f2 collecte 725 ms, environnement 651 ms, exécution 2 232 ms. **MESURÉ : aucun écart de collecte ni d'import entre les deux commits** (l'écart entre deux passes d'un MÊME commit, 637 à 823 ms, dépasse l'écart entre les moyennes). **MESURÉ aussi : le MÊME test (S-297, « la session a expiré … la lecture périodique COUVRE l'écran toute seule », même assertion) échoue sur 31c8c3d, le commit d'AVANT le lot, dans la suite Pro seule.**

## 1 b-2) `staff-lock` SEUL sous charge CPU — 12 boucles occupées (`node -e` 90 s) pendant chaque exécution, 3 visites alternées × 4 répétitions par commit (`mesures/B1…B6`)
⚠ **DÉFAUT D'INSTRUMENT, découvert à la lecture et écrit ICI (D298)** : la colonne « code » de la partie B de `mesures/_index.txt` est **FAUSSE** (`code $?` lu après une substitution de commande : elle vaut toujours 0). La vérité est la ligne « Tests » de chaque `B*.txt`, relevée ci-dessous ; l'index brut est versé tel quel (D295 : une pièce et son instrument se corrigent ensemble ou pas du tout — le pilote n'est pas corrigé, il est une pièce). La partie A n'est pas touchée (son `$?` est lu avant toute substitution : A5 est bien rouge).

| Commit | Exécutions | Avec un échec | Échecs (test : message) |
|---|---|---|---|
| 31c8c3d | 12 | **1** | « rien avant 30 secondes, une lecture à 30 secondes… » : `expected 1 to be 2` (`B3-1`) |
| 66e07f2 | 12 | **5** | « S-322 … » `expected 1 to be 2` (`B2-3`) ; « l'écran de verrouillage est une BOÎTE MODALE… (ME-17) » `expected null not to be null` (`B4-4`) ; « S-299 … le même membre… focus revient (ME-17) » `expected false to be true` (`B6-1`) ; « le retour de visibilité ET le retour de focus… UNE seule lecture » `expected 1 to be 2` (`B6-3`) ; « une minuterie par membre identifié » `expected 1 to be +0` (`B6-4`) |

Toutes les erreurs sont des `AssertionError` (lues). **MESURÉ : la charge CPU seule suffit à faire échouer ce fichier, sur les DEUX commits** (31c8c3d : 1 sur 12 ; 66e07f2 : 5 sur 12), et ce sont des tests différents d'une exécution à l'autre.

## 1 b-3) Tout ce qui a été compté sur `staff-lock` (échecs / exécutions) — SANS test d'hypothèse sur ce qui diffère
| Série | 31c8c3d | 66e07f2 |
|---|---|---|
| Porte `pnpm test` complète, alternée (règle de comparaison) | 0 / 5 | 2 / 5 |
| Suite Pro seule | 1 / 3 | 0 / 3 |
| `staff-lock` seul sous charge CPU | 1 / 12 | 5 / 12 |
| **Total** | **2 / 20** | **7 / 20** |

Les trois passes d'avant la mesure sur 66e07f2 (non alternées, hors règle) : `staff-lock` 2 échecs sur 3. Test exact de Fisher, deux côtés, **à titre d'ordre de grandeur et rien de plus** : 0/5 contre 2/5 : p ≈ 0,44 ; 1/12 contre 5/12 : p ≈ 0,15 ; 2/20 contre 7/20 : p ≈ 0,13. **On n'EXCLUT PAS une fréquence plus haute sur 66e07f2 ; on ne l'ÉTABLIT PAS non plus.**

## 1 c) Conclusion, étiquetée (D291)

**Le lot change-t-il un COMPORTEMENT lu par ces tests, ou seulement leur cadence ? — Seulement, au plus, leur cadence.**
- **MESURÉ — l'intermittence est ANTÉRIEURE au lot** : S-297 échoue sur 31c8c3d dans la suite Pro seule (A5), avec la même assertion que sur 66e07f2 ; un test voisin échoue sur 31c8c3d sous charge (B3-1) avec le même message qu'on retrouve sur 66e07f2. Aucun des tests tombés n'est un test du login, de la MFA, du client d'API ni de `requireSession`.
- **MESURÉ — le temps de collecte et d'import de `staff-lock` ne diffère pas** entre les deux commits (1 b-1).
- **INFÉRÉ (lecture)** — aucun COMPORTEMENT lu par ces tests n'est modifié : `staff-lock.test.tsx`, `staff-layer-context.tsx`, `staff-gate.tsx` et `staff-doubles.ts` sont identiques sur les deux commits ; ce fichier n'appelle jamais `login` ; l'unique ligne de production changée côté Pro (`const session = requireSession(await api.login(input));`, `apps/pro/src/auth/auth-context.tsx`) n'est jamais exécutée par lui (`diff` du lot, `apps/pro` : 4 lignes).
- **INFÉRÉ (lecture, `lecture-attentes.md`) — la CAUSE des échecs est la cadence** : chacun des trois tests tombés lit un compteur ou un état IMMÉDIATEMENT après une attente qui n'est ni un événement ni un compte de tours : un délai RÉEL de 25 ms (`laisseRepondre`), une minuterie simulée dont l'armement (un effet passif) n'est pas attendu, un `waitFor` qui — sous `setInterval` simulé — ne se relance que sur une mutation du DOM. **Le mécanisme (l'ordre entre le `waitFor` de `monteActif` et le vidage des effets passifs) est MESURÉ par la sonde ci-dessous** (§ « La sonde »).
- **INFÉRÉ, non mesuré — ce que le lot peut changer** : le nombre de fichiers de la suite Pro (90 → 91) change la répartition des fichiers sur les quatre workers, donc la charge concurrente pendant `staff-lock`. Rien dans cette série ne le prouve ni ne l'exclut (1 b-3).

⇒ **Branche « cadence » du point 2 du relecteur** : les attentes de ces tests sont rendues déterministes (synchronisation seule), dans ce lot, sous les bornes du relecteur. La réponse à « le lot a-t-il aggravé la fréquence ? » reste **non établie** ; elle cesse d'être un obstacle si les cinq portes complètes de l'étape 2 sont vertes sur le commit final.

## La sonde — le mécanisme, MESURÉ (`sonde/sonde-effets.test.tsx.txt`, sorties `sonde/sonde-avant.txt`, empreintes `sonde/empreintes-avant.txt`)

Fichier de test TEMPORAIRE (non commité, supprimé après la mesure ; sa copie est la pièce), monté comme `monteActif` (même `renderStaffApp`, même `elementAttendu(app)`, bloc à `setInterval` simulé), qui relève, **à la sortie de `monteActif`**, (a) si la minuterie d'interrogation est armée (`vi.getTimerCount() === 1`) et (b) si l'écouteur `focusin` de la garde est posé (espion sur `document.addEventListener`).

| Mode | Itérations | Minuterie ABSENTE | `focusin` ABSENT |
|---|---|---|---|
| « avant » (la sortie de `monteActif` d'aujourd'hui) — repos, N=100 | 100 | 1 | 1 |
| « avant » — sous charge (12 boucles), N=300 | 300 | 4 | 4 |
| « avant » — sous charge, N=300 (2ᵉ passe) | 300 | 4 | 4 |
| « avant » — repos, N=300 | 300 | 2 | 2 |
| **« avant », total** | **1 000** | **11** | **11** |
| « act » = + `await act(async () => {})` — repos 100, charge 300, charge 300, repos 300 | 1 000 | **0** | **0** |
| « act-timer » = + `await act(async () => { await vi.advanceTimersByTimeAsync(0) })` — repos 100, charge 300, repos 300 | 700 | **0** | **0** |

**MESURÉ** : à la sortie de `monteActif`, **dans 11 montages sur 1 000 (≈ 1,1 %, au repos comme sous charge) les effets passifs n'ont PAS tourné** : ni la minuterie d'interrogation ni l'écouteur `focusin` ne sont posés — les deux absences coïncident chaque fois (une seule cause). Un test qui agit à cet instant (`avance`, `retourFocus`, `saisie().focus()`) agit sur une garde qui n'écoute pas encore : c'est exactement `expected 1 to be 2` (S-322, « rien avant 30 secondes », « retour de visibilité ET retour de focus »), `expected null not to be null` (S-297, « BOÎTE MODALE » : le retour de focus ne déclenche aucune lecture), et `expected false to be true` (S-299, ME-17 : `dernierFocus` n'a jamais été posé). Avec un vidage explicite des effets (`act(async () => {})`) : **0 sur 1 000**. ⚠ Un mode « act-timer » sous charge (passe 2) n'a pas démarré (`Timeout calling "fetch"` du worker, « no tests ») : une non-mesure, ne compte pour rien.
**Ce que la sonde ne mesure pas** : la correspondance entre CHAQUE message d'échec observé et ce mécanisme est une lecture (INFÉRÉE) — la sonde ne rejoue pas les 13 échecs ; `expected 1 to be +0` (« une minuterie par membre identifié ») est le même mécanisme de l'AUTRE côté (le nettoyage d'un effet, après l'apparition de la boîte), et n'est pas mesuré par cette sonde ; la fréquence de ≈ 1,1 % par montage est celle de cette sonde (un montage nu), pas celle du fichier.
