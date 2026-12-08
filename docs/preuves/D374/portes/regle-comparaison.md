# D374 — règle de la MESURE DE FRÉQUENCE de la porte `test` (31c8c3d contre 66e07f2) — écrite le 08/12/2026 AVANT toute passe de la mesure

**Source** : réponse du relecteur du 08/12/2026 à l'arrêt de la porte `test` (adoptée par la session). Fichier NON COMMITÉ tant que la mesure n'est pas finie.

## 1. Ce qu'on mesure
`staff-lock.test.tsx` (test « S-322 : une lecture SILENCIEUSE qui échoue … ne met PERSONNE dehors », ligne 268, `expected 1 to be 2`) a échoué à 2 passes complètes sur 3 de `pnpm test` sur 66e07f2 (la première passe, le rejeu 2 ; le rejeu 1 a échoué ailleurs, `account-settings-view`), et passe seul (3 sur 3) et dans la suite Pro entière (1 466 sur 1 466). Question : cette intermittence est-elle antérieure au lot (présente sur 31c8c3d, le départ) ?

## 2. Procédure
- DIX passes de la porte `test` COMPLÈTE — la commande exacte de la règle des portes : `pnpm test` depuis la racine — au repos : secteur, `chrome` 0, `headless_shell` 0, aucun autre processus node, en ALTERNANCE : 31c8c3d, 66e07f2, 31c8c3d, 66e07f2, … (5 et 5).
- Pour basculer : aucune modification des fichiers SUIVIS (un fichier non suivi, dont cette règle, ne compte pas), `git checkout --detach <sha>`, reconstruction de ce que la porte lit compilé (`pnpm build`, comme la règle des portes le fait : `@zwadj/types` est le seul paquet lu en `dist`, tous les paquets sont reconstruits), puis la porte. Retour final sur `main` (66e07f2), reconstruit, arbre suivi propre.
- Aucun commit, aucun fichier suivi modifié pendant la mesure. Sorties dans le répertoire temporaire de la session (hors dépôt).
- Pour chaque passe : le SHA, l'heure, le secteur, la RAM libre, le résultat par paquet, le nom exact de tout test rouge avec son message.
- Le poste peut être tenu éveillé (S-338 : `docs/preuves/D361/neutralisation/construction/tenir-eveille.ps1`, une demande limitée à UN processus, aucun réglage d'alimentation modifié) ; relâché et vérifié relâché à la fin ; déclaré dans les pièces.
- Aucun test n'est modifié, ignoré, ni relancé à part pour « faire passer ».
- Tableau final : échecs de `staff-lock` (et de tout autre test) sur 5, pour chaque commit.

## 3. Règle de décision (écrite avant la mesure)
- **Branche 1** — `staff-lock` échoue AUSSI sur 31c8c3d (au moins 1 sur 5) ET la fréquence sur 66e07f2 n'excède pas celle de 31c8c3d de plus de 1 : c'est l'intermittence connue, antérieure au lot. Le lot est poussable SI au moins une de ses 5 passes sur 66e07f2 est ENTIÈREMENT verte. Alors : verser toutes les sorties (les 3 déjà faites + les 10), la règle et le tableau dans `docs/preuves/D374/portes/` ; écrire le constat dans la section D374 et à l'entrée du backlog des intermittents connus (forme D302 : fréquence mesurée, sous la charge de la porte complète, passe seul) ; rejouer le contrôle de fin de lot ; pousser ; fetch ; SHA local = SHA distant.
- **Branche 2** — 0 sur 5 sur 31c8c3d ET au moins 2 sur 5 sur 66e07f2 : effet probable du lot. ARRÊT, rien n'est poussé ; rapporter le tableau et proposer une lecture du test S-322 (ligne 268) face au changement d'`auth-context.tsx`, sans rien modifier.
- **Branche 3** — tout autre cas (dont un TROISIÈME test qui rougit, ou un test du login, de la MFA, du client d'API ou de `requireSession`) : ARRÊT, rapporter le tableau.

## 4. Ce que la règle ne dit pas — écrit pour ne pas se lire comme tenu
Cas non couverts littéralement (la session ne les tranche pas) : 0 sur 5 et 0 ou 1 sur 5 sur 66e07f2 ; 31c8c3d ≥ 1 et 66e07f2 excédant de plus de 1 ; 31c8c3d ≥ 1 sans passe entièrement verte sur 66e07f2. Ils sont rangés dans la branche 3 (« tout autre cas ») : ARRÊT et rapport. Cinq passes par commit donnent une fréquence à très large incertitude ; le tableau la donne telle quelle, sans intervalle inventé.
