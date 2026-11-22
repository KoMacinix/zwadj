RANG 59 — DEUX FINITIONS DU PIN AVANT LES ÉCRANS : LE HACHÉ LIÉ AU MEMBRE, ET LA ROTATION DU SECRET PAR EFFACEMENT (texte proposé par le relecteur le 21/11/2026, adopté par Ko tel quel)

0. REPRISE (avant toute écriture)
- Lis CLAUDE.md, AGENTS.md en entier, puis ZWADJ_CONTINUITE.md : la section la plus récente (D356), l'ordre des rangs, le registre, DR5 (PIN). Rapporte. Attendu : rang 58 CLOS (D356), compteur POUR MÉMOIRE TRENTE-HUIT, « RANG 59 : EN ATTENTE DE CADRAGE DU RELECTEUR », origin/main = d842d34 (vérifié par le relecteur le 21/11/2026), arbre propre, sans stash, sur `main`. Un écart : tu t'arrêtes et tu le dis.
- État machine : secteur, RAM libre, chrome, headless_shell, Docker lancé (et zwadj-db). Sur batterie : aucune porte (R-9 de D340). Compte (nombre seul, jamais une valeur) la présence de STAFF_PIN_HMAC_SECRET dans apps/api/.env et dis-le.

1. CE QUE KO ADOPTE — par ADOPTION de ce message
a) Rang 59 = deux finitions de L36-3b, avant L36-4 (réponse de Ko à la question de D356 : AVANT). Numéro attendu : D357, pris EN LISANT le registre. Lot de code, chemin d'identité : méthode RENFORCÉE. Il compte (D283) : TRENTE-HUIT → TRENTE-NEUF.
b) Les décisions prises seule par la session de D356 (S-269 à S-282) sont ratifiées par adoption, SAUF S-271 (voir R-1).
c) La rotation du secret se fait par EFFACEMENT (R-2) : on ne peut pas « réémettre » un PIN que personne n'a vu ; effacer oblige chaque membre à se reconnecter une fois par mot de passe, et K-15 lui donne alors un PIN neuf (comportement déjà codé : « PIN neuf si absent »).

2. DÉCISIONS DU RELECTEUR (chat), DÉLÉGUÉES PAR KO
- R-1. S-271 REFUSÉE. Constat du relecteur au dépôt (d842d34) : apps/api/src/staff/staff-pin-hasher.ts l. 29, `createHmac("sha256", this.secret).update(pin)` — le haché ne dépend que du PIN, donc deux membres de même PIN ont le même haché, et qui lit la base sans le secret voit qui partage un PIN avec qui (sur 10 000 valeurs, c'est courant dans une salle). Motif : un secret serveur protège contre le cassage hors ligne, pas contre cette égalité ; la lier au membre ne coûte rien. Le correctif : le HMAC porte sur une entrée qui LIE le membre (son identifiant et le PIN, dans un encodage sans ambiguïté, motif écrit) ; rouge d'abord (deux membres, même PIN ⇒ hachés égaux aujourd'hui) ; le temps constant et le compteur atomique de D356 restent entiers. Aucune migration : les PIN de développement existants deviennent invérifiables, ce qui équivaut à un effacement (R-2) — dis-le, et la base de développement de Ko n'est pas écrite par toi.
- R-2. La rotation : un script (patron `admin:promote` de D349 : `--dry-run`, refus sans confirmation, une ligne de journal acteur `SCRIPT`) qui efface `pin_hash`, `pin_generated_at`, `pin_expires_at`, `pin_failed_count`, `pin_locked_at` de TOUS les membres et révoque les sessions ouvertes par PIN s'il en existe une notion (sinon, dis-le) ; la procédure pas à pas pour Ko dans docs/preuves/D357/rotation-secret-pin-ko.md (changer la variable, lancer le script, ce que voit le personnel ensuite). Tu ne le joues JAMAIS sur la base de Ko. Le commentaire d'env.ts sur la rotation est mis à jour.
- R-3. Aucun écran, rien dans apps/pro ni apps/client ; aucun contrat d'API neuf ; aucun montant.
- R-4. HORS lot : L36-4 (candidat du rang 60) ; le recours d'un Manager seul ; la réactivation et le changement de rôle ; l'évaluation de PIN faibles hors de la liste fermée ; le coût d'un HMAC de plus par connexion.

3. FORME
Comme D356 : table d'ouverture seule au premier commit, extensions avant leurs fichiers, lecture adverse avant tout .md d'autorité, consigne versée (docs/preuves/D357/consigne.md), règle des portes commitée avant, rouges avant code, neutralisation/neutralize-r59.py (empreinte en tête ; rejouée EN ENTIER si le harnais change ; assertion native seulement), lancer-touchees.py (dont r58) sur le même arbre que les portes, journaux masqués, audits de secrets (D298). Six portes après la dernière modification ; deux passes e2e vertes de suite.

4. FIN
- Contrôle de fin de lot (D288, D328, `--first-parent`), push puis fetch, local = origin/main.
- Ordre des rangs : « RANG 59 : CLOS », puis « RANG 60 : EN ATTENTE DE CADRAGE DU RELECTEUR » (candidat proposé : L36-4, les écrans du personnel).
- Gestes de Ko : aucun de neuf, sauf si STAFF_PIN_HMAC_SECRET manque encore à son .env (geste de D356) ; dis-le.
- Rapport en français : fait, pas fait, écarts, décisions prises seule (une phrase simple chacune, avec ce qu'elle change pour Ko), au plus une question. Une session, un lot.
