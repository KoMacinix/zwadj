# D369 — rang 71 — les gestes de Ko : L36-3c (la fin de session côté serveur) et les deux trous du verrou

⛔ **Ce que la session n'a PAS fait** : rien n'est écrit dans ta base de développement — ni la migration, ni une donnée. Tout ce qui suit est ton geste. L'e2e (`e2e/specs/r71-fin-de-session.e2e.ts`) a joué ces chemins dans un vrai navigateur, sur la base jetable `zwadj_e2e`.

## 0. EN TÊTE — appliquer la migration du rang 71 sur ta base

Sans elle, ta base ne connaît pas la raison de fin `PIN_SECRET_ROTATED` : la rotation du secret serait refusée, et les gestes ci-dessous se joueraient sur une base qui n'est pas celle du code (précédent NB-5 de D335).

1. Arrête l'API (Ctrl+C dans son terminal).
2. Depuis la racine du dépôt :

```powershell
pnpm --filter @zwadj/api run prisma:migrate
```

Attendu : la migration `20261205100000_staff_session_pin_secret_rotated` est appliquée (Prisma l'écrit). Elle n'ajoute qu'une valeur à une énumération : **aucune donnée n'est réécrite**.

3. Relance l'application comme d'habitude, de préférence par `pnpm dev` à la racine : il reconstruit d'abord les types partagés (`packages/types/dist/`), que l'API et le script de rotation lisent compilés. ⚠ Si tu relances l'API seule (`pnpm --filter @zwadj/api dev`), lance avant `pnpm --filter @zwadj/types run build`.

Puis, si ta salle n'a pas encore son équipe : la préparation du § 0 de `docs/preuves/D361/scenarios-ko.md`, puis la section « Équipe » de la page Compte (le lot c) te rend responsable, avec ton PIN (le noter).

## 1. Se déconnecter du compte de la salle met aussi le membre dehors (ME-15 fermée)

- Identifié comme responsable, ouvre le menu du compte → « **Quitter ce poste** ». L'écran de connexion du compte s'affiche.
- Reconnecte-toi au **même** compte de salle, sur le **même** navigateur : l'écran te **redemande qui utilise le poste** (le choix du membre et son PIN) — l'application ne s'ouvre **pas** à ton nom sans ton PIN.
- *Ce qui a changé* : avant ce lot, si la fermeture de ta session de membre échouait au moment de « Quitter ce poste » (réseau coupé, serveur qui ne répond pas), la reconnexion du compte rouvrait l'application à ton nom, sans PIN, pendant dix minutes. Maintenant, la **déconnexion du compte** ferme elle-même la session du membre que le navigateur présente. ⚠ Tu ne peux pas couper la seule fermeture du membre à la main : l'e2e le fait (E-1) et lit le résultat.

## 2. Un mot de passe temporaire non noté disparaît au verrou

- Page Compte → « Équipe » → « Ajouter un membre » : un nom, un rôle, « Créer le membre ». Le mot de passe temporaire s'affiche. **Ne le note pas.**
- Menu du compte → « **Verrouiller** ». L'écran de verrouillage s'affiche.
- Déverrouille avec **ton** PIN. Retourne sur la page Compte → « Équipe » : en haut de la carte, la phrase « **Le mot de passe temporaire de « … » n'a pas été noté avant le verrouillage : il n'est plus affiché. Réinitialisez le mot de passe de ce membre pour en recevoir un nouveau.** » — et le mot de passe n'est **nulle part**.
- Sur la ligne du membre, « Réinitialiser le mot de passe » → confirmer : un **nouveau** temporaire s'affiche, une fois ; la phrase disparaît.
- *Variante (facultative)* : refais-le en laissant le poste se verrouiller **tout seul** (onze minutes sans rien toucher) : même résultat.
- *Contre-épreuve* : si un **autre** membre déverrouille le poste, il ne voit **ni** le mot de passe **ni** la phrase.

## 3. Au verrou, la boîte du menu se ferme

- Menu du compte → « **Changer mon mot de passe** » : la boîte s'ouvre. Laisse-la ouverte, et laisse le poste se verrouiller tout seul (onze minutes sans rien toucher), ou verrouille-le depuis un autre onglet.
- L'écran de verrouillage s'affiche, et la boîte **n'est plus là** (avant ce lot, elle restait par-dessus l'écran de verrouillage). Déverrouille : elle ne revient pas.
- ⚠ *Ce que cela change* : si cette boîte venait de t'afficher un **PIN neuf** (le serveur n'en rend un que si le tien n'était plus valable), il disparaît aussi au verrou, comme dans la boîte de la carte des membres depuis le rang 70.

## 4. La rotation du secret (lecture seule pour toi, aucun geste dû)

La procédure, quand tu en auras besoin : `docs/preuves/D369/rotation-secret-pin-ko.md` (elle remplace celle de D357). Après une rotation, **chacun se reconnecte une fois par son mot de passe** : les sessions ouvertes sont fermées, les PIN effacés, et la connexion par mot de passe rend un PIN neuf.

⚠ **La phrase arabe neuve n'a été relue par aucun arabophone** : `docs/preuves/D369/arabe-a-relire.md`.
