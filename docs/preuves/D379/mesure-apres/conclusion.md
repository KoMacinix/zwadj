# D379 — mesure d'après (R-4 et R-3) : la spec corrigée, MESURÉE et JOUÉE

## 1. La probabilité de faux rouge, avec la VRAIE fonction de la spec (R-4)
`comptes.txt` (`outils/mesure-apres.ts`, exécuté par `tsx`, calibré sur deux bras à chaque lancement : le PIN planté dans le texte, un champ, un attribut, la requête de l'adresse est vu ; un autre PIN ne l'est pas ; une page réaliste sans le PIN ne rend rien pour « 5273 » ni « 0600 ») appelle `endroitsOuLePinFuit` de `e2e/fixtures/pin-fuite.ts` — **le code même que la spec appelle** — sur les 9 790 PIN tirables (ensemble re-dérivé de `generatePin`, identique octet pour octet à celui de la mesure d'avant) et sur SIX captures : les trois d'avant (la sonde d'origine, avec le HTML entier) et trois neuves (`mesure-apres/capture-*.json`, relevées par la fonction `capturePage` de la spec elle-même, par `outils/sonde-r62-apres.e2e.ts`) :

**0 PIN sur 9 790 fait rougir la spec corrigée, sur chacune des six captures (attendu 0) : la probabilité de faux rouge par passe est 0, et non « faible »** ; avant, 57 sur 9 790 (≈ 0,58 %). Chaque ligne imprime ce qu'elle a parcouru (une adresse, un texte, 0 champ, 101 attributs, 1 303 caractères). Le PIN neuf n'est présent dans AUCUN périmètre des captures neuves (`presenceDuPinNeufApres` : tout faux).

## 2. La coïncidence JOUÉE, pas seulement comptée (`neutralisation/pin-force.txt`, `outils/forcer-pin.py`)
Le PIN neuf que le serveur rend dans l'E-1 est FORCÉ (mesure de mesure : `staff-pin.ts` muté le temps de la passe, mutation prouvée posée — ancre 1 → 0, marqueur 0 → 4 —, restauration prouvée : empreinte identique, `git diff` vide ; le rang du tirage est LU sur un E-1 non forcé : le cinquième et dernier appel de `generatePin`) :
| PIN neuf forcé | ancienne spec (`7bab89d`, sha256 `d69ec8ad362f24fd…`) | spec corrigée (sha256 `5a2882a09c8e7f76…`) |
|---|---|---|
| sans forçage (bras de calibration) | passe | passe |
| « 5273 » (le port) | **ROUGE** : `expect(received).not.toContain(expected)`, attendu « not "5273" », reçu `"http://localhost:5273/"`, ligne 170 | passe |
| « 0600 » (un `unicode-range`) | **ROUGE** : `expect(received).not.toContain(expected)`, attendu « not "0600" », reçu le HTML entier (`<!DOCTYPE html>…`), ligne 169 | passe |
⚠ Le « passe » de la spec corrigée sous PIN forcé n'est pas, seul, la preuve que le PIN forcé était le PIN neuf : c'est l'ancienne spec rouge, au MÊME rang de tirage, qui la porte.

## 3. La garde mord toujours (R-3, `neutralisation/r3-garde-mord.txt`, `outils/neutraliser-r3.py`)
L'écran du secret (`staff-secret-screen.tsx`) est neutralisé pour qu'à « Je l'ai noté » il LAISSE le PIN, par périmètre ; chaque mutation prouvée posée (ancre 1 → 0, marqueur 0 → 1), l'E-1 jouée, **l'échec LU** : `Error: expect(received).toEqual(expected)`, attendu `Array []`, reçu nommant l'endroit, ligne 172 de la spec :
| mutation | reçu lu | |
|---|---|---|
| ADR — le PIN dans l'adresse (`?pin=…`) | `["adresse (chemin ou requête)"]` | MORD |
| TXT — le PIN dans le texte rendu | `["texte rendu"]` | MORD |
| CHP — le PIN dans un champ caché | `["valeur d'un champ", "valeur d'un attribut"]` | MORD |
| ATT — le PIN dans un attribut | `["valeur d'un attribut"]` | MORD |
**4 mordues sur 4, 0 muette** ; bras vert (l'E-1 non mutée passe) ; lecteur calibré sur le format réel de Playwright 1.50 et sur un délai et un plantage, qu'il ne lit PAS comme morsures ; restauration prouvée.

## 4. Ce que cela ne dit pas
- La mesure vaut pour l'écran de `:168` (le tableau de bord après « Je l'ai noté ») ; un autre écran ne la reprend pas.
- La spec ne lit toujours NI l'historique NI un stockage (D360 les nomme) : ajouter un périmètre est un autre lot ; mesuré ici : `localStorage` et `sessionStorage` ne portent aucun PIN tirable (avant : 0 sur 9 790).
- L'intermittence des 57 PIN était celle de `:169` et `:170` ; `:134` (`value="…"`) n'a jamais eu de coïncidence mesurée (0 sur 9 790) et n'est pas changée.
