# D363 — faisabilité : masquer le nom d'utilisateur dans la SORTIE d'un audit de secrets, sans toucher à l'outil d'audit (R-6 de la consigne du rang 65)

**La question (consigne, R-6, mot pour mot)** : « le nom d'utilisateur dans les rapports d'audit (backlog : le masqueur doit aussi passer sur la sortie des audits — dis-le si c'est faisable sans toucher l'outil d'audit lui-même) ».

**La réponse : OUI, c'est faisable sans modifier `neutralisation/audit-secrets.py` — à une condition : RE-SCELLER la sortie après l'avoir masquée.** Ce n'est PAS un « lancer le masqueur sur la sortie » : le masqueur seul CASSE le sceau (mesuré ci-dessous), et une sortie au sceau cassé est relue par l'audit suivant comme une pièce neuve.

## Ce qui est MESURÉ — `docs/preuves/D363/outils/faisabilite-masquage-audit.py`, sortie : `docs/preuves/D363/outils/sortie-faisabilite-masquage-audit.txt`

Sur une sortie VERSÉE dont la réponse est connue (`docs/preuves/D362/audit-secrets-d362c.txt`, scellée ; 2 438 809 octets, 19 052 lignes parcourues ; **68 occurrences** du nom du poste, comptées sans l'imprimer) :

| étape | résultat mesuré |
|---|---|
| le masqueur existant (`docs/preuves/D360/masquage/masquer-utilisateur.py`), lancé TEL QUEL sur une copie | 68 occurrences remplacées, **0 restante** ; mais **le sceau n'est plus valide** et la pièce porte encore un sceau |
| ce que fait l'outil d'audit de cette pièce masquée (`classer()`, importé, non modifié) | **audités 1, exclus 0, 1 signalement** (« porte un sceau qui ne couvre PAS ses octets ») : **le prochain audit recompterait 7 915 alertes d'écho** |
| RE-SCELLEMENT : retirer l'ancien sceau, appeler `sceller()` DE L'OUTIL (importé, non modifié) sur le corps masqué | sceau **valide**, **0** occurrence du nom ; `classer()` : **audités 0, exclus 1, 0 signalement** |
| bras négatif : un octet changé APRÈS le re-scellement | **audités 1, exclus 0** : l'exclusion tient toujours à l'identité des octets |

## Ce que cela veut dire, et ce que cela ne dit pas

- **Faisable sans toucher l'outil** : oui — le re-scellement appelle `sceller()` tel que l'outil l'expose ; aucune ligne de `neutralisation/audit-secrets.py` ne change.
- **Mais ce n'est pas rien** : il faut un geste de plus à chaque audit versé (masquer, puis re-sceller, puis relire que le nom n'y est plus). Le faire à la main, ou en pièce jetable comme ici, est du travail de session ; **en faire un outil** (un script de `neutralisation/`) est un lot de CODE (il compte, D283) — **à ordonner par Ko**.
- **Inférence, NON mesurée** : le tri différentiel (`docs/preuves/D299/outils/alertes-nouvelles.py`) compare les lignes de contexte de deux sorties scellées ; la première sortie masquée comparée à une sortie non masquée verrait ses 68 lignes qui portaient le nom comme « nouvelles » (le texte a changé), une seule fois. À vérifier au premier usage.
- **Ce que ce lot n'a PAS fait** : il n'a masqué aucune des sorties d'audit de ce lot (la consigne place le point HORS lot) ; les sorties d'audit « a » et suivantes recopient donc le nom d'utilisateur du poste comme celles de D360, D361 et D362, comme l'écrit le backlog. Aucune pièce déjà versée n'est retouchée (D295).
- **Le motif de la limite** : le nom entre dans la sortie par les lignes de contexte d'alerte tirées de pièces de D359 qui contiennent des chemins absolus. Les masquer à la source (dans ces pièces) est exclu (une pièce versée ne se retouche pas) ; les masquer dans la sortie est ce que cette note mesure.
