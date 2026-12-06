# D371 — consigne du rang 73, telle que reçue (copie verbatim)

Texte proposé par le relecteur le 06/12/2026, adopté par Ko par adoption (« copie seulement si tu adoptes ces points » : Ko l'a transmis à la session). Aucune retouche : seule cette en-tête est de la session.

---

RANG 73 — LE CADRAGE DE LA MFA DES COMPTES ADMIN (D-7), LOT DOCUMENTAIRE (texte proposé par le relecteur le 06/12/2026 ; copie seulement si tu adoptes ces points)

0. REPRISE (avant toute écriture)
- Lis CLAUDE.md, AGENTS.md en entier, puis ZWADJ_CONTINUITE.md (section D370, ordre des rangs, registre ; D320-D321, D-7 ; DR1-DR8), les entrées MFA de ZWADJ_BACKLOG.md (« MFA/2FA for admin & super-admin accounts », « Second facteur (MFA) pour les comptes ADMIN — REPOUSSÉ, PAS ANNULÉ », les rappels « BLOQUE TOUT DÉPLOIEMENT »), et le chemin de connexion tel qu'il est : apps/api/src/auth/ (contrôleur, service, stratégie JWT, jetons de rafraîchissement, `roles.guard.ts` et `admin-access.ts` de D370), apps/api/src/admin/first-admin.ts, les écrans de connexion et `/admin` du Pro, le client d'API d'auth. Rapporte. Attendu : rang 72 CLOS SUR LE CODE (D370), compteur POUR MÉMOIRE CINQUANTE ET UN, « RANG 73 : EN ATTENTE DE CADRAGE DU RELECTEUR », origin/main = f37204b (vérifié par le relecteur le 06/12/2026 : périmètre = apps/api/src/auth (garde, port de lecture, verdict pur, garde de source des routes ADMIN), une intégration et une e2e neuves, harnais r72 ; apps/pro non touché ; aucun test existant modifié hors des trois déclarés ; API 1 846, Pro 1 464, client 583, api-client 82, int 1 088, e2e 143 + 1 ignoré deux fois), arbre propre, sans stash, sur `main`. Un écart : tu t'arrêtes et tu le dis.
- État machine : secteur ou non, versions. Ce lot n'exécute aucune porte (il ne touche aucun code) : la batterie n'arrête que les MESURES qui lancent l'API ou la base (alors : secteur).

1. CE QUE KO ADOPTE — par ADOPTION de ce message
a) Rang 73 = le CADRAGE de la MFA des comptes ADMIN (D-7 : « repoussée, pas annulée ; elle BLOQUE tout déploiement »). Lot DOCUMENTAIRE : aucune ligne de code, aucune migration, aucun contrat ; il ne compte pas (D283), compteur CINQUANTE ET UN inchangé. Numéro attendu : D371, pris EN LISANT le registre. Livrable : docs/preuves/D371/cadrage.md, sur le modèle de D358.
b) S-404 à S-413 (D370) sont ratifiées par adoption. Pour Ko : un compte que l'on PROMEUT administrateur doit se reconnecter pour l'être (S-405) ; un compte rétrogradé est refusé au clic suivant.
c) La question de D370, réponse de Ko : NON, pas de lot pour la fenêtre « rétrogradé pendant une action ». Motif : cette fenêtre dure le temps d'un appel (des millisecondes) ; un admin rétrogradé pile pendant son propre clic l'avait encore au moment du clic. Ce qui protège vraiment l'approbation d'une suppression, irréversible, c'est que personne d'autre ne puisse cliquer à sa place : c'est la MFA, ce cadrage. La fenêtre reste écrite (D370). Si le cadrage fait apparaître une raison mesurée de la fermer (ex. une approbation longue), il le dit.

2. DÉCISIONS DU RELECTEUR (chat), DÉLÉGUÉES PAR KO
- R-1. LE CADRAGE MESURE AVANT DE PROPOSER (jamais raisonné seul) : le chemin de connexion actuel pas à pas (requêtes, jetons, cookies, durées, limites de débit), où un second facteur s'insérerait, ce que le jeton porte, ce que `first-admin.ts` crée, le nombre de routes ADMIN (8, D370), l'état de l'envoi d'e-mails (le backlog dit SPF/DKIM/DMARC absents : à mesurer dans le code, pas à croire), et ce qui existe déjà comme dépendance (aucune bibliothèque nouvelle n'est INSTALLÉE dans ce lot ; tu peux en NOMMER, avec version, licence, maintenance, taille).
- R-2. LES QUESTIONS À KO, en options nommées (a, b, c), chacune avec : ce qu'elle change pour lui en une phrase, son coût, la recommandation du cadrage et son motif. Au moins :
  Q1 le facteur : (a) application d'authentification (TOTP, ex. Google Authenticator), (b) code par e-mail, (c) clé d'accès (passkey / WebAuthn) ; dis ce que chacun exige d'un admin en Algérie (téléphone, réseau, e-mail qui arrive) ;
  Q2 quand on le demande : (a) à chaque connexion, (b) une fois par appareil pendant N jours, (c) en plus, juste avant les gestes irréversibles (approbation d'une suppression) ;
  Q3 la perte du facteur : (a) codes de secours imprimés à l'inscription, (b) recours par Ko en SQL (comme le Manager seul, D358), (c) les deux ;
  Q4 l'inscription : (a) obligatoire au premier accès à `/admin` (pas d'admin sans MFA), (b) par le script du premier admin ; et ce que devient un admin déjà existant ;
  Q5 le périmètre : ADMIN seul (D-7), ou aussi les Managers de salle plus tard (hors v1, à dire seulement).
- R-3. LE DÉCOUPAGE : en lots livrables seuls, chacun avec son périmètre (serveur, écrans, migration, contrat), sa méthode (chemin d'identité côté serveur = RENFORCÉE, DR1), une estimation relative (comme D358 en « × ADM-2 »), ce qu'il ferme, et son ordre. La migration y est DÉCRITE (colonnes, chiffrement du secret au repos, haché des codes de secours, variable d'environnement d'une clé) mais PAS écrite (DR8 : Ko l'autorise en adoptant le lot qui la porte).
- R-4. LES MODES DE DÉFAILLANCE du futur code, écrits dans le cadrage (au moins : rejeu d'un code TOTP dans la même fenêtre, horloge du serveur décalée, force brute sur six chiffres et limite de débit, secret volé dans une sauvegarde de base, code de secours réutilisé, jeton de rafraîchissement qui contournerait le second facteur, un admin rétrogradé pendant l'inscription, la route d'approbation irréversible) et, pour chacun, le test qui le prouvera.
- R-5. LECTURE ADVERSE du cadrage par toi avant de le verser (la forme de D358 : LA-n), puis un résumé pour Ko en langage simple, une page au plus, en tête du cadrage.
- R-6. HORS lot : tout code ; la fenêtre « pendant une action » (1 c) ; les jetons client et pro d'un compte suspendu (D370 : écrit, backlog) ; le coût de la lecture admin ; le PIN du changement obligatoire (backlog D369) ; l'écho du nom d'utilisateur dans les sorties d'audit ; la montée de Node.

3. FORME
Lot documentaire : consigne versée ; lecture adverse avant tout .md d'autorité ; aucune porte à jouer (aucun fichier de code touché : le contrôle de fin de lot le prouve — rien hors docs/ et des trois .md d'autorité) ; journaux masqués si une mesure en produit ; audit de secrets sur les pièces versées (D298) AVANT de les commiter ; `&&` jamais `;` avant un commit.

4. FIN
- Contrôle de fin de lot (D288, D328, `--first-parent`). Push ; si GitHub refuse, Ko pousse lui-même, puis fetch et vérification.
- Ordre des rangs : « RANG 73 : CLOS (cadrage) », puis « RANG 74 : EN ATTENTE DE CADRAGE DU RELECTEUR » (candidat : le premier lot du découpage, après les réponses de Ko à Q1-Q5).
- Gestes de Ko : aucun écran ; lire le résumé en tête du cadrage et répondre à Q1-Q5.
- Rapport en français : ce que le cadrage conclut, les questions Q1-Q5 avec la recommandation de chacune, le découpage, écarts, décisions prises seule (une phrase simple chacune, avec ce qu'elle change pour Ko). Une session, un lot.
