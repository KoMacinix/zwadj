# D379 — mesure d'avant (R-1) : la probabilité de faux rouge de la spec `r62`, MESURÉE

Pièces brutes (masquées : le PIN réel des comptes jetables y est « <PIN> », sa PRÉSENCE est dans `presenceDuPinNeufApres`) : `capture-1.json`, `capture-2.json`, `capture-3.json` (la sonde `outils/sonde-r62.e2e.ts`, trois passes, le parcours de l'E-1 jusqu'à `:168`) ; l'ensemble des PIN : `pins-possibles.txt` (9 790 sur 10 000, **dérivé de `generatePin`** par `outils/pins-possibles.ts`, attendu 10 000 − 210 = 9 790) ; les comptes : `comptes.txt` (`outils/compter-pins.py`, calibré sur deux bras, imprime ce qu'il a parcouru). Le PIN neuf n'est présent dans AUCUN périmètre des trois captures (mesure confondue exclue : tout est faux).

## Le résultat
| périmètre (capture « après », `:168`) | PIN présents sur 9 790 | lieu |
|---|---|---|
| HTML entier (`page.content()`, `:169`) | **56, 56, 55** | 56 sur 56 lus : le TEXTE de balises `<style>` (les `unicode-range` des polices : `U+0600-06FF`, `U+0100-02BA`… ; des couleurs `#f0736b`, des tailles `1080px`, `z-index 1000`, un commentaire « 2026 », « 3642 » dans `#DA3642`) |
| adresse entière (`page.url()`, `:170`) | **1** | le port « 5273 » de `http://localhost:5273/` |
| chemin + requête de l'adresse | 0 | `/` |
| texte rendu (corps sans `script`/`style`) | 0 | 306 caractères |
| valeurs de champs (propriété et attribut `value`) | 0 | aucun champ n'est rendu à cet écran |
| valeurs des 101 attributs du corps | 0 | |
| `localStorage`, `sessionStorage` | 0 | (la spec ne les lit pas) |
| `value="…"` dans le HTML (`:134`) | 0 | aucune balise `value=` |

**FAUX ROUGE DE LA SPEC D'AUJOURD'HUI (`:169` ∪ `:170`) : 57, 57, 56 PIN sur 9 790 → une probabilité de ≈ 0,58 % par passe (environ une passe sur 172)**, contre « une chance sur 9 790 » (D363, dérivation : le port seul). La dérivation de D363 sous-estimait d'un facteur **≈ 57**, parce que `page.content()` d'une page de développement porte toute la feuille de style.

## Ce que la mesure dit de plus
- **Le différentiel (« plus d'occurrences après qu'avant ») est 0 sur tous les périmètres** : il n'est pas nécessaire. Les périmètres CIBLÉS (chemin + requête, texte rendu, champs, attributs) donnent déjà **0** faux rouge sur l'ensemble : la décision 1 de `regle-mesure.md` s'applique sans différentiel.
- **La coïncidence est réelle et se voit dans la mesure elle-même** : à la troisième passe, le PIN du Manager (tiré au hasard) était présent dans le HTML du poste (`presenceDuPinManagerAvant.html` vrai) — la sonde l'a masqué (1 occurrence) : `capture-3.json` compte donc 55 au lieu de 56 (un PIN de coïncidence masqué). Les captures 1 et 2, sans masquage, sont la référence (56).
- **Ce que la mesure ne dit pas** : un texte rendu sans nombre de quatre chiffres vaut pour CET écran (le tableau de bord après « Je l'ai noté ») ; elle ne dit rien d'un autre écran.

## Décision (règle de la mesure, 1)
La correction retient les périmètres ciblés dont la mesure est 0 : **le chemin ET la requête de l'adresse, le texte rendu, les valeurs de champs, les valeurs des attributs**. Elle ne regarde ni l'hôte, ni le port, ni le contenu des balises `style` et `script`. `:134` (`value="…"`) garde sa forme (0 coïncidence).

## Masquage (déclaré)
Les trois captures portaient le NOM D'UTILISATEUR du poste (des chemins `/@fs/C:/Users/<nom>/…` dans le HTML de développement) : il est masqué (« <utilisateur> ») AVANT le commit, et `comptes.txt` est refait sur les captures masquées — les comptes sont **identiques** (57, 57, 56). Le masquage est fait à la main avant tout versement ; la sonde d'après le fait elle-même à l'écriture.
