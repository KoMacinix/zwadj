# D373 — la consigne du rang 75, verbatim

Reçue de Ko le 07/12/2026, dans le message qui ouvre la session. Recopiée à l'identique ci-dessous ; rien n'est retouché.

---

RANG 75 — OUTILLAGE : L'AUDIT DE SECRETS NE RELANCE PLUS UNE RECHERCHE PAR ALERTE (cache dans `contextes_de()`) ; MFA-2 PASSE AU RANG 76 (texte proposé par le relecteur le 07/12/2026 ; copie seulement si tu adoptes ces points ; REMPLACE claude/rang75-message.md, qui devient le rang 76 tel quel, numéros décalés)

0. REPRISE (avant toute écriture)
- Lis CLAUDE.md, AGENTS.md en entier, puis ZWADJ_CONTINUITE.md (section D372, ordre des rangs, registre ; D295, D298), l'entrée « Report du 06/12/2026 — l'audit de secrets, constaté pendant le rang 74 (D372) » de ZWADJ_BACKLOG.md, et l'outil d'audit de neutralisation/ qu'elle nomme. Rapporte. Attendu : rang 74 CLOS SUR LE CODE (D372), compteur POUR MÉMOIRE CINQUANTE-DEUX, « RANG 75 : EN ATTENTE DE CADRAGE DU RELECTEUR », origin/main = 1d96303 (vérifié par le relecteur le 07/12/2026), arbre propre, sans stash, sur `main`. Un écart : tu t'arrêtes et tu le dis.
- État machine : secteur, RAM libre, chrome, Docker, versions. Sur batterie : aucune mesure de durée ni rejeu de l'outil.

1. CE QUE KO ADOPTE — par ADOPTION de ce message
a) Rang 75 = la correction de l'entrée du backlog du 06/12 : un cache en mémoire dans `contextes_de()`, pour qu'une même valeur ne déclenche qu'UNE recherche `git grep`. Motif (Ko) : chaque lot joue deux audits d'environ 1 h 40 ; les quatre lots MFA qui viennent en paieraient chacun environ 3 h. Numéro attendu : D373, pris EN LISANT le registre. Lot de code (un fichier de neutralisation/) : il compte (D283), CINQUANTE-DEUX → CINQUANTE-TROIS.
b) S-429 à S-440 (D372) sont ratifiées par adoption.
c) MFA-2 devient le rang 76, avec le texte de claude/rang75-message.md (réponse LA-1 → (b) comprise), numéros décalés (D374, compteur CINQUANTE-TROIS → CINQUANTE-QUATRE) : le relecteur le redonnera à jour à la clôture de ce lot.

2. DÉCISIONS DU RELECTEUR (chat), DÉLÉGUÉES PAR KO
- R-1. LA PREUVE est celle qu'écrit l'entrée : l'ancienne et la nouvelle version de l'outil, jouées sur le MÊME arbre figé (un commit nommé, hors dépôt de travail si besoin), donnent des sorties IDENTIQUES octet pour octet (après le seul horodatage, s'il y en a un : dis-le). Sinon : ARRÊT, tu rapportes.
- R-2. Le bras de calibration, sur ses deux bras, comme l'entrée le décrit : une même valeur présente deux fois donne deux lignes de contexte et UN appel compté par l'instrument ; une valeur présente hors docs/preuves/ rend encore au moins un fichier (la recherche a bien eu lieu). Rouge d'abord contre 1d96303 pour le premier bras.
- R-3. Mesure la durée avant et après, sur secteur, sur le même arbre, et verse les deux nombres. Ne promets aucun chiffre avant de l'avoir mesuré.
- R-4. Les deux pistes écartées par l'entrée (préchargement de tous les fichiers ; exclusion `:(exclude)docs/preuves`) restent écartées. Le motif `jeton` (environ 9 000 alertes) n'est PAS traité ici : tu l'écris au backlog à la clôture, forme D302 (hypothèse à vérifier selon D295 ; BLOQUE : rien ; COÛT : une mesure, puis peut-être un réglage du motif ; statut : constaté, non mesuré).
- R-5. Périmètre : l'outil d'audit et son test ou sa calibration dans neutralisation/, les pièces dans docs/preuves/D373/. Rien dans apps/ ni packages/. Les six portes sont jouées (un fichier de neutralisation/ peut casser un harnais) ; deux passes e2e vertes.
- R-6. HORS lot : MFA-2 (rang 76), l'écho du nom d'utilisateur dans les sorties d'audit, le motif `jeton`, la montée de Node.

3. FORME
Comme D372 : table seule au premier commit ; lecture adverse avant tout .md d'autorité ; consigne versée ; règle des portes commitée avant ; rouge, puis code ; journaux masqués ; audits de secrets (D298) AVANT de commiter les pièces, joués avec la NOUVELLE version de l'outil une fois sa preuve R-1 versée ; `&&` jamais `;` avant un commit.

4. FIN
- Contrôle de fin de lot (D288, D328, `--first-parent`). Push ; si GitHub refuse, Ko pousse lui-même, puis fetch et vérification.
- Ordre des rangs : « RANG 75 : CLOS », puis « RANG 76 : EN ATTENTE DE CADRAGE DU RELECTEUR » (candidat : MFA-2, la connexion à deux temps).
- Gestes de Ko : aucun.
- Rapport en français : la durée avant et après, la preuve d'identité des sorties, écarts, décisions prises seule (une phrase simple chacune, avec ce qu'elle change pour Ko). Une session, un lot.
