# D369 — les mesures sans verdict de porte (règle des portes, § 3), sur l'arbre du code (`3aa4790`, puis `758dc03` : entre les deux, aucune ligne de CODE n'a changé — seuls le test D-7, corrigé, et des harnais)

Jouées le 05/12/2026, sur secteur, depuis un chemin en `C:` majuscule. Aucune ne change le code ; les deux sondes copiées dans l'arbre en ont été retirées (`git status --porcelain` : 0 ligne après chacune).

## 1. M-15 — le bras (a) de D361, rejoué TEL QUEL (R-2)

| | contre le code d'avant (`84bc3bc`) | après le code |
|---|---|---|
| pièce | `me15-avant.txt` | `me15-apres.txt` |
| bras (a) — K-16 interrompu, « Quitter ce poste », reconnexion du même compte | **PASSE** : l'application s'ouvre au nom du Manager, sans PIN — la fenêtre de ME-15 est LÀ | **ÉCHOUE** : « Error: Timed out 30000ms waiting for expect(locator).toBeVisible() » — l'en-tête de l'application n'apparaît plus, la fenêtre est FERMÉE |
| bras (b) — le témoin, K-16 laissé passer | passe | passe |

Prédiction (règle des portes, § 1 et § 3, 1) : **tenue des deux côtés**. Lu par `rouges/lire-rouges.py` : l'échec d'après est un web-first expiré, attendu et reçu lus (D323).

⚠ **Ce que montre `r71` en plus** (E-1, et la cible X-1 du harnais) : la fenêtre se ferme côté NAVIGATEUR par l'effacement du cookie du membre dans la réponse de la déconnexion, et côté SERVEUR par la fin `LOGOUT` de la session. Sous la mutation qui retire la fin côté serveur (X-1), l'écran redemande bien le membre — c'est la vérification en base (« la session du Manager est terminée par la déconnexion du compte ») qui rougit. Les deux défenses sont gardées séparément : A-3 (le cookie) et A-1 (la session).

## 2. P-PIN au verrou (R-4) — `sonde-ppin.test.tsx`, MESURÉ, RIEN N'EST CHANGÉ

Patron : la sonde LA-6 de D368. Copiée dans `apps/pro/src/staff/` le temps du jeu, puis retirée. Pour chaque écran qui montre un PIN : le PIN est vu affiché (la calibration de chaque cas), puis la session se termine AILLEURS (le faux serveur ne connaît plus de membre) et la fenêtre reprend le focus ; la sonde rapporte.

⚠ **DÉFAUT D'INSTRUMENT au premier jeu** (D298 : réparé, recalibré, rejoué ENTIÈREMENT, écrit ici avec la sortie qui l'a montré — `sonde-ppin-premier-jeu.test.tsx`, `sonde-ppin-premier-jeu.txt`) : la sonde lisait la phase du portillon par un composant de l'APPLICATION, que le portillon ne monte pas à l'entrée ni au changement obligatoire ; le cas (i) est tombé en `TypeError: Cannot read properties of undefined (reading 'phase')`, et le cas (iii) a imprimé « phase : off », **la valeur restée du cas précédent**. Réparé : la variable est remise à zéro à chaque cas, une phase non lue le dit, et l'écran visible du portillon est rapporté à côté. Les mesures du PIN lui-même (affiché, dans le document) étaient justes au premier jeu et sont identiques au second.

| écran qui montre le PIN | PIN encore affiché | PIN encore dans le document | écran du portillon après | prédiction (LA-28) |
|---|---|---|---|---|
| (i) après K-15, à l'entrée | **oui** | oui | aucun (l'écran du secret reste) | affiché jusqu'à l'acquittement — **tenue** |
| (ii) après K-14, section « Équipe » | **oui** | oui | aucun (phase `off` : la couche n'est adoptée qu'à l'acquittement, S-335) | **tenue** |
| (iii) au changement OBLIGATOIRE du mot de passe | **non** | non | la saisie du PIN | « affiché jusqu'à l'acquittement » — **CONTREDITE** |
| (iv) la boîte « Changer mon mot de passe » du menu | **non** | non | saisie du PIN, écran verrouillé | se ferme au verrou (S-401) — **tenue** |

**Ce que cela veut dire, sans rien changer** : sur les écrans (i) et (ii), un PIN rendu reste lisible tant que personne ne l'acquitte, même si la session est terminée ailleurs ; c'est le choix de D359 et de D361 (le PIN vit dans l'état LOCAL de l'écran qui l'a reçu, et le portillon ne rouvre pas la garde tant qu'il est affiché). Sur (iii), le PIN rendu par K-18 au changement obligatoire **disparaît** quand la session se termine ailleurs — le portillon remplace l'écran du changement par la saisie du PIN ; si le membre ne l'avait pas noté, il est perdu (et un PIN valable n'est pas réémis : trois PIN faux, puis le mot de passe, comme le point 3 de l'invariant de D361). Sur (iv), le PIN part avec la boîte (S-401, ce lot). Rapporté, non corrigé (R-4) ; au backlog.

## 3. La dérive du schéma — `sonde-derive.py`, `derive-schema.txt`

Une base JETABLE `zwadj_d369_derive` créée VIDE (`template0` — jamais la base de développement de Ko comme modèle, l'écart avec la sonde de D334/D339), `prisma migrate deploy` (34 migrations, la dernière celle du lot), puis `prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --script`, puis `DROP DATABASE` ; aucun `.env` lu (`DOTENV_CONFIG_PATH` sur un fichier vide, l'adresse passée explicitement).

- L'énumération dans la base migrée : `IDLE,LOGOUT,DISABLED,PASSWORD_CHANGED,PIN_LOCKED,PIN_SECRET_ROTATED` — la valeur neuve EN QUEUE.
- Le diff : **11 lignes, 0 ne nomme `StaffSessionEndReason` ni `PIN_SECRET_ROTATED`** (prédit 0) — les seules différences sont les trois connues et permanentes (la clé étrangère composite `pricing_rules_slot_belongs_to_venue`, `quotes_chain_head_fkey`, la séquence `venue_number_seq` : AGENTS.md, « Migrations », NB-4).
- La liste des bases du serveur : 7 avant, 7 après, identiques.
