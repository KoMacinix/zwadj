# Rapport de fin de lot — rang 84 (D382) — le tri des campagnes voit un lot commité

Versé AVANT la poussée (règle 1 d) de la consigne) : les décisions S-n citées ici sont exactement celles de la section D382 de `ZWADJ_CONTINUITE.md`.

## Ce qui est fait
`neutralisation/lancer-campagnes.py` sait maintenant désigner les campagnes d'un lot **déjà commité** : `python neutralisation/lancer-campagnes.py --plage <SHA de départ>..HEAD --liste`. Il retient aussi les fichiers `.py`, les tests et specs donnés relativement à leur application ou à `e2e/`, et le script de la campagne elle-même. L'en-tête dit la plage lue et le nombre de fichiers examinés. Sans option, `--tout` et `--liste` : comportement inchangé. Aucune ligne d'`apps/` ni de `packages/`, aucune campagne modifiée, aucune migration. Ce que Ko verra : rien.

## Ce que la mesure a dit
- **Avant** (sur les cinq plages closes des rangs 79 à 83) : l'outil désignait 0 campagne ; sa fonction `fichiers_lus` ne retrouvait que 8 des 16 désignations faites à la main ; 88 campagnes sur 92 citent au moins un fichier qu'elle ne voyait pas.
- **Après** : **14 sur 16 retrouvées, 0 en plus**. La calibration (dépôt git jetable, 19 bras) passe 19 sur 19, contre 2 sur 19 pour l'outil d'avant ; six mutations sur six de l'outil la font rougir.
- **Ce qui manque, dit tel quel** : `r72` (rang 79) et `fc6` (rang 80) ne sont pas retrouvées — deux campagnes choisies par les sessions pour un fichier *voisin* que nulle chaîne citée ne désigne. Le critère « au moins les attendues » n'est donc **pas tenu** pour deux sur seize. J'ai mesuré deux règles de voisinage et je n'en adopte aucune (hors R-2) : « même dossier » les retrouve mais retient jusqu'à 49 campagnes de trop ; « test frère » ne retrouve que `fc6`.
- La désignation du lot lui-même, faite par l'outil corrigé : 0 campagne sur 92 (aucune n'est jouée).

## Les portes
typecheck 0 · lint 0 · test 0 · build 0 · test:int 0 (74 fichiers / 1 212 tests) · test:e2e 0 deux fois (150 passés + 1 ignoré) — toutes à 0 dès la première passe, sur secteur. Elles ne lisent pas le lot : elles prouvent que l'arbre n'a pas régressé.

## Les décisions de la session, une par une (S-544 à S-558, à ratifier)
- **S-544** — mesurer d'abord sans rien modifier. *Pour Ko* : l'aveuglement du tri est chiffré, pas une impression.
- **S-545** — la consigne disait que `neutralize-r45.py` rend « AUCUN fichier détecté » : à HEAD c'était `neutralize-r75.py`. *Pour Ko* : la preuve s'écrit pour `r75` et pour la désignation de `r45` par sa spec ou son script.
- **S-546** — les chaînes citées avec un « / » sont rapprochées par suffixe des fichiers suivis. *Pour Ko* : une campagne de trop coûte une passe ; zéro de trop mesuré.
- **S-547** — `.py` retenu, `.yaml` non (`pnpm-workspace.yaml` est cité par les 92 campagnes). *Pour Ko* : modifier ce fichier ne désigne rien.
- **S-548** — le script de la campagne est compté parmi ses fichiers lus. *Pour Ko* : un lot qui ne touche que `r45` la désigne.
- **S-549** — la plage est le diff des deux bouts ; une plage invalide sort en erreur, jamais « 0 campagne ». *Pour Ko* : une faute de frappe ne se lit plus comme un résultat.
- **S-550** — la calibration vit à côté de l'outil, sur un dépôt jetable, écrite et jouée contre l'ancien outil avant le code (17 rouges sur 19). *Pour Ko* : l'outil a un test qui ne se périme pas.
- **S-551** — le critère « au moins les attendues » n'est pas tenu pour `r72` et `fc6`. *Pour Ko* : c'est la question ci-dessous.
- **S-552** — une mutation de l'outil (la garde `A...B`) est équivalente et retirée par écrit. *Pour Ko* : rien.
- **S-553** — la règle « toute décision S-n citée au rapport est dans la section du lot avant le push » est écrite dans `AGENTS.md` et `CLAUDE.md`, et le contrôle de fin de lot la compte. *Pour Ko* : ce rapport est la première application.
- **S-554** — `python3` : annotation unique dans les deux fichiers, commandes non réécrites. *Pour Ko* : l'entrée de backlog reste ouverte pour la réécriture.
- **S-555** — le texte de S-529 et de S-530 (D380) est versé en annotation de la section D380 ; l'entrée de backlog est close. *Pour Ko* : le défaut D276 de D380 est réparé.
- **S-556** — écarts de forme déclarés : un message de commit dit « 21 bras » (19 réels), la première exécution de l'instrument de mesure s'est arrêtée sur une pièce, la lecture adverse n'est pas à froid. *Pour Ko* : aucun effet sur le résultat.
- **S-557** — Docker Desktop était éteint ; je l'ai lancé et `docker compose up -d` a **recréé** le conteneur `zwadj-db` (volume nommé conservé). *Pour Ko* : une écriture sur votre environnement, déclarée ; l'état de ses données avant la recréation n'a pas été relevé.
- **S-558** — ce rapport est versé comme pièce avant la poussée. *Pour Ko* : le texte lu ici est au dépôt.

## La question (une seule)
Quelle règle pour les campagnes à fichier voisin (`r72`, `fc6`) : « même dossier » (retrouve tout, jusqu'à 49 campagnes de trop), « test frère » (ne retrouve que `fc6`), une liste `VOISINS` déclarée par chaque campagne concernée (non mesurée, touche des `neutralize-*.py`), ou aucune — en continuant à les nommer à la main ?

## Limites restantes
Les 16 « attendues » sont des désignations humaines ; un chemin construit à l'exécution reste invisible ; la calibration est de la même session que l'outil ; le coût du tri n'est pas mesuré ; la MFA (D-7) bloque toujours tout déploiement tant que Ko n'a pas joué ses gestes. « RANG 84 : CLOS SUR LE CODE » ; « RANG 85 : EN ATTENTE DE CADRAGE DU RELECTEUR », sans candidat choisi par la session.
