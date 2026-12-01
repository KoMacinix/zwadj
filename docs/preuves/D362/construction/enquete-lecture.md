# D362 — l'instabilité de `apps/pro/src/staff/staff-lock.test.tsx` : lecture de l'enquête (01/12/2026)

**Le fichier n'est pas modifié par ce lot.** Deux échecs observés pendant la session, tous deux sur le même test (« la session a expiré sans qu'aucun appel de l'application ne le dise : la lecture périodique COUVRE l'écran toute seule », ligne 242, `expected null not to be null`) :

1. la première passe de la suite Pro après le code, pendant l'audit de secrets « b » (`suite-pro-premiere-apres-code.txt`) ;
2. le **pré-vol de `neutralize-r62.py`** à 01:41, juste après la campagne `r61` et le pré-vol navigateur de `r62` (aucun audit en cours) : la campagne s'est arrêtée avant toute mutation (`../neutralisation/touchees/r62-e2e.log`).

⛔ Le second échec a **démenti** la formulation écrite d'abord (« pendant que l'audit occupait la machine ») : l'audit n'était pas la seule situation.

## Ce qui a été mesuré

Quatre bras, **20 passes chacun**, le fichier joué SEUL, sur secteur (`enquete-lock.sh`, `charge.ps1` : le générateur de charge calibré de `neutralisation/sonde-etat-machine.ps1`, bridage retiré, 12 fils ; 7 769 s de CPU consommées sur 711 s de mur, donc la charge a bien eu lieu) :

| bras | code joué | machine | vertes | rouges |
|---|---|---|---|---|
| lot-repos | `5c3e5bf` (le lot) | au repos | 20 | 0 |
| avant-repos | `1f55363` (`apps/pro/src` et les catalogues remis à l'état d'avant) | au repos | 20 | 0 |
| lot-charge | `5c3e5bf` | chargée | 19 | 1 |
| avant-charge | `1f55363` | chargée | 17 | 3 |

Les quatre rouges sous charge portent sur **quatre tests différents** du même fichier ; aucun n'est celui des deux échecs observés. Sous charge, une passe dure environ 11 à 12 s contre environ 3,7 s au repos. L'arbre a été restauré après chaque bras « avant » (0 ligne modifiée, attesté dans la pièce).

## Ce que cela établit, et ce que cela n'établit pas

- **Établi** : le fichier échoue par intermittence sous charge **avec le code d'AVANT le lot** (3 sur 20). L'instabilité existait avant ce lot.
- **Non établi** : que le lot ne la change en rien (1 contre 3 sur 20 ne distingue pas deux taux) ; la cause exacte. **Inférence** : le fichier attend une réponse par un délai FIXE de 25 ms (`laisseRepondre`) au lieu d'attendre l'état ; sur une machine chargée, 25 ms ne suffisent pas toujours.
- **Ce qui a été fait** : rien n'est corrigé (fichier hors du lot) ; la campagne `r62` est rejouée EN ENTIER, harnais inchangé (`../neutralisation/touchees/r62-e2e-rejeu.log`) ; entrée de backlog.
