# D368 — sonde LA-6 : la boîte « Changer mon mot de passe » du menu sous le verrou

Pièces : `sonde-la6.test.tsx` (la sonde telle qu'elle a tourné) ; `sonde-la6.txt` (sa sortie, masquée). Jouée le 05/12/2026 sur `8d0d200` (le code du lot), sur secteur : copiée dans `apps/pro/src/staff/` le temps de la mesure, puis retirée ; `git status --porcelain` rendait 0 ligne après.

**Montage** : un responsable identifié, sur l'en-tête de l'application Pro ; la boîte est ouverte par le menu du compte ; la session est ensuite terminée « ailleurs » (le faux serveur), et la fenêtre reprend le focus.

**Calibration** : la boîte est vue AVANT le verrou, l'écran de verrouillage est vu APRÈS (les deux sont des attentes de la sonde).

**Mesuré** : `boîte du menu EXPOSÉE sous le verrou : true ; dans le conteneur masqué : false ; conteneur masqué présent et inerte : true`.

**Lecture** : la boîte est un portail dans `document.body`, hors du conteneur que le portillon masque et rend inerte ; elle reste donc affichée au-dessus de l'écran de verrouillage. Elle date de D359 (`pro-header.tsx`, que ce lot ne modifie pas). Les boîtes du rang 70, elles, se ferment au verrou.

**Ce que la sonde ne dit pas** : rien n'est mesuré dans un vrai navigateur ; ni ce qu'une validation de la boîte ferait sous le verrou (la session est terminée côté serveur). Non corrigé dans ce lot ; entrée au backlog.
