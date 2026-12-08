# D374 — 1 a) Sur quoi chacun des trois tests tombés attend — LU AU CODE (08/12/2026, arbre sur `main`, 66e07f2 ; `staff-lock.test.tsx`, `staff-layer-context.tsx`, `staff-gate.tsx` et `staff-doubles.ts` sont IDENTIQUES sur 31c8c3d : aucun n'est touché par le lot)

Statut : tout ce qui suit est une LECTURE du code (et de `node_modules/@testing-library/dom/dist/wait-for.js`, `@testing-library/react/dist/pure.js`). Le MÉCANISME qu'elle propose est une **INFÉRENCE** (D291) tant que la sonde de l'étape 2 ne l'a pas mesuré.

## Les attentes communes (utilisées par les trois tests)

| # | Attente | Fichier : ligne | Nature |
|---|---|---|---|
| C1 | `monteActif` : `renderStaffApp` (act synchrone) puis `elementAttendu(app)` = `waitFor(expect(app()).not.toBeNull())` | `staff-lock.test.tsx:71-78` ; `native-presence.ts` (`elementAttendu`) | **ÉVÉNEMENT DOM** : le `waitFor` de Testing Library se relance sur une mutation du DOM, et sur un `setInterval` de 50 ms. **Sous `vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] })` (l.190) ce `setInterval` est SIMULÉ** : `wait-for.js:91` l'appelle sur le global, `jestFakeTimersAreEnabled()` est faux sous vitest (pas de global `jest`) — dans le bloc « S-297, S-323 » le `waitFor` ne se relance donc QUE sur une mutation du DOM ; son délai global (1 000 ms) est un `setTimeout` réel. |
| C2 | Ce que `elementAttendu(app)` NE dit PAS : que les EFFETS PASSIFS du commit qui a rendu `app` ont tourné. L'interrogation (`setInterval(lire, STAFF_POLL_INTERVAL_MS)`, `document`/`window` `addEventListener`) est armée par un `useEffect` ([`staff-layer-context.tsx:168-181`]) ; l'écouteur `focusin` qui retient le dernier élément focalisé l'est par un `useEffect` ([`staff-gate.tsx:52-60`]). Le `waitFor` rend la main à la mutation du DOM du commit ; les effets passifs d'un commit hors `act` partent plus tard (ordonnanceur de React). Entre les deux, `asyncWrapper` de RTL (`pure.js:83-103`) attend un `setTimeout(0)` RÉEL : l'ordre entre ce `setTimeout(0)` et l'ordonnanceur **n'est écrit nulle part**. | `staff-lock.test.tsx:77` (ce qui suit) ; `staff-layer-context.tsx:168-181` ; `staff-gate.tsx:52-65` | **ORDRE DE TOURS de la boucle d'événements (cadence)** — non attendu par le test. |
| C3 | `laisseRepondre` : `act(async () => { await new Promise(r => setTimeout(r, 25)) })` | `staff-lock.test.tsx:90-94` | **DÉLAI RÉEL de 25 ms** : la réponse du faux serveur (`await tick()` = `setTimeout(0)` réel, `staff-doubles.ts:127,208`) et le rendu qui en découle doivent tenir dans 25 ms de temps réel. |
| C4 | `avance` : `act(() => { vi.advanceTimersByTime(ms) })` puis `laisseRepondre()` | `staff-lock.test.tsx:192-196` | **MINUTERIE SIMULÉE, synchrone** (`setInterval` seul), puis le délai réel de C3. Si l'intervalle n'est pas encore armé (C2) l'avance ne déclenche RIEN. |
| C5 | `retourFocus` : `act(() => fireEvent(window, new Event("focus")))` | `staff-lock.test.tsx:58` | **ÉVÉNEMENT synchrone** : sans effet si l'écouteur `focus` n'est pas encore posé (C2). |
| C6 | Dans le provider : `if (readsInFlight.current > 0) return;` — une interrogation ne part PAS pendant qu'une lecture est en vol | `staff-layer-context.tsx:172-174` | **ÉTAT** : une lecture initiale non terminée fait sauter l'interrogation. |

## Les trois tests tombés

### T1 — « S-322 : une lecture SILENCIEUSE qui échoue … ne met PERSONNE dehors » (`staff-lock.test.tsx:262-282` ; échec l.268, `expected 1 to be 2`)
1. `monteActif()` (l.263) → C1, C2.
2. `base = staff.count("session")` (l.264) — **aucune attente** (le compte est lu tel quel).
3. `staff.failNext("session", new NetworkError())` (l.265) — synchrone.
4. `await avance(30_000)` (l.267) → **C4 : minuterie simulée synchrone + 25 ms réels (C3)**.
5. `expect(staff.count("session")).toBe(base + 1)` (l.268) — **lecture immédiate**, sans attente : le compte monte à l'APPEL de `session()`, donc dès que l'intervalle simulé tire ET que `readsInFlight` est à 0 (C6). Si l'intervalle n'est pas armé (C2), il ne tire rien : `1` au lieu de `2`.
6. Suite (l.269-281) : `avance(30_000)` encore, `expect(luesMalFormees).toBe(1)` — même nature.

### T2 — « ⛔ la session a expiré sans qu'aucun appel de l'application ne le dise : la lecture périodique COUVRE l'écran toute seule » (`staff-lock.test.tsx:237-244` ; échec l.242, `expected null not to be null`)
1. `monteActif()` (l.238) → C1, C2.
2. `staff.actElsewhere(…)` (l.239) — synchrone ; `expect(boite()).toBeNull()` (l.240) — lecture immédiate.
3. `await avance(30_000)` (l.241) → C4.
4. `expect(boite()).not.toBeNull()` (l.242) — **lecture immédiate** après C4 : exige que l'intervalle simulé ait tiré (C2), que la lecture ait répondu (`tick()` réel + C3 : 25 ms réels) et que React ait rendu la boîte, le tout dans ces 25 ms.

### T3 — « S-299, DR5 — le même membre : sa saisie est là, son brouillon aussi, et le focus revient … (ME-17) » (`staff-lock.test.tsx:134-147` ; échec l.146, `expected false to be true`, après 1 074 ms)
1. `monteActif()` (l.135) → C1, C2 (ce bloc n'a PAS de minuterie simulée : le `waitFor` a son `setInterval` réel).
2. `saisie().focus()` (l.136) — **immédiatement après C1** : l'écouteur `focusin` de la garde (C2, `staff-gate.tsx:52-60`) n'est peut-être pas encore posé ; si l'événement part avant lui, `dernierFocus` reste `null` et la réouverture (`staff-gate.tsx:61-66`) n'a RIEN à refocaliser.
3. `verrouillePar` (l.80-84 : `retourFocus` + `elementAttendu(boite)`), `elementAttendu(champPin)`, `tape("2468")`, `elementAttendu(saisieAccessible)` — événements DOM (C1), `waitFor` réel (50 ms / 1 000 ms).
4. `await waitFor(() => expect(document.activeElement === saisie()).toBe(true))` (l.146) — **attente d'un ÉTAT sondé toutes les 50 ms pendant 1 000 ms réels** : elle ne peut aboutir que si `dernierFocus` a été posé à l'étape 2 (le focus de la réouverture n'est rendu qu'UNE fois, à l'ouverture).

## Les autres tests de la même famille (même nature, non tombés dans la mesure de ce lot sauf indication)
`rien avant 30 secondes…` (l.199 ; `expected 1 to be 2`, mesuré sous charge sur 31c8c3d, `mesures/B3-1-31c8c3d.txt`), `onglet MASQUÉ` (l.~211), `le retour de focus de la fenêtre` (l.~220), `le retour de visibilité ET le retour de focus` (l.227 ; `expected 1 to be 2`, mesuré sous charge sur 66e07f2, `mesures/B6-3-66e07f2.txt`), `une minuterie par membre identifié` (l.256 ; `expected 1 to be +0`, `mesures/B6-4-66e07f2.txt`), `l'écran de verrouillage est une BOÎTE MODALE` (l.118 ; `expected null not to be null`, `mesures/B4-4-66e07f2.txt`).

## Ce que la lecture ne tranche pas
L'ordre réel entre la fin du `waitFor` de C1 et le vidage des effets passifs n'est pas lu dans React : c'est ce que la sonde de l'étape 2 mesure (MESURÉ ou NON).
