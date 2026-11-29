# D360 — la première tentative de la sonde contraire de K-17 (26/11/2026) : ce qui l'a bloquée

**Consigne de reprise (Ko, 28/11/2026), point 3** : « avant de la relancer, lis les journaux de la première tentative et écris la cause du blocage (Docker/WSL déjà défaillant est une piste à vérifier, pas à affirmer), ou « non établie ». »

## Verdict : **CAUSE NON ÉTABLIE.**

Deux pistes sont compatibles avec ce qui est mesuré ; **aucune n'est établie**, parce que la pièce qui les départagerait — le journal système de l'ancienne installation de Windows (événements de mise en veille et de reprise) — **n'existe plus** : `C:\Windows.old` ne garde que `Users` (relevé le 28/11/2026), et le journal `System` de l'installation actuelle commence le 28/11/2026 à 10:34.

## Ce qui est mesuré (heure du poste, EST ; les journaux de Docker sont en UTC, + 5 h)

1. **Les journaux de la sonde n'existent pas.** `jouer-rouges.py` capture la sortie de Playwright EN MÉMOIRE (`subprocess.run`) et l'écrit à la fin ; la commande a été tuée à la main à 21:55 : rien n'a été écrit. Playwright n'a laissé ni `e2e/test-results/` ni rapport (le seul `e2e/playwright-report/index.html` date du 26/11 à 02:20, la suite de D359). Le dossier temporaire de la session, où vivaient les sorties, a été vidé par la réinitialisation.
2. **Les processus, relevés à 21:55 avant de les arrêter** (`Win32_Process`, heures de départ) : `jouer-rouges.py` à 11:30:18 ; le CLI Playwright à 11:30:21 ; `nest start` (l'API) à 11:30:25 ; `node … apps/api/dist/main` à 11:31:01, **qui écoutait le port 3101**. **Ni le client (`next dev`, port 3100) ni le Pro (`vite`, port 5273) n'avaient été lancés** — aucun processus, aucun port. Playwright démarre ses serveurs l'un après l'autre et attend que l'URL de chacun réponde (`/api/v1/health` pour l'API, qui fait un `SELECT 1` sur la base) avant le suivant : il **attendait la réponse de la sonde de vivacité de l'API**, et son délai de 180 s n'avait pas mis fin à l'attente dix heures plus tard.
3. **Le journal de Docker de l'ancienne installation** (`C:\Windows.old\Users\<utilisateur masqué>\AppData\Local\Docker\log\host\com.docker.backend.exe.log.20261127-052508.261`, 6 392 lignes, 6 359 horodatées, du 22/11 13:13 au 27/11 05:25) : son battement régulier (une requête `GET /time` toutes les 30 s) **s'arrête le 26/11 à 11:31:13** — douze secondes après le démarrage de l'API de la sonde — et **ne reprend que le 26/11 à 19:32:17** (un trou de **481,1 minutes**, sans AUCUNE ligne) ; puis un second trou de **122,5 minutes**, de 19:32:23 à 21:34:56. Aucune ligne d'erreur, de WSL ou d'alimentation dans la fenêtre (recherche de `error|fail|timeout|wsl|suspend|resum|sleep|power|wake` : 0 ligne entre les deux trous hors les lignes de démarrage d'une reprise).
4. **L'alimentation** : sur secteur à ≈ 10:00 ; **sur batterie, charge 45 %, en décharge**, à 21:55.

## Les deux pistes, et pourquoi aucune n'est établie

- **(a) Le poste s'est mis en VEILLE vers 11:31**, s'est réveillé vers 19:32 et 21:34 : un arrêt total de TOUS les processus expliquerait le trou sans ligne dans le journal de Docker (son battement est une boucle de son propre processus) et l'absence de progression de Playwright. **Contre** : à 21:45 et 21:55 — plus de dix minutes après la seconde reprise — Playwright attendait toujours, alors que son délai de 180 s aurait dû le faire échouer ; une horloge monotone qui ne compte pas le temps de veille ne suffit pas à l'expliquer (dix minutes éveillées dépassent 180 s). **Sans le journal système, la veille n'est pas établie.**
- **(b) Docker/WSL s'est FIGÉ vers 11:31** (la piste que Ko signale : Docker/WSL ne répondait plus avant la réinitialisation) : la base ne répondant plus, le `SELECT 1` de la sonde de vivacité de l'API resterait en attente, et Playwright avec lui. **Contre** : le trou du journal touche aussi le battement du processus Docker Desktop LUI-MÊME, côté Windows, qui ne dépend pas de la machine virtuelle ; et une attente bloquée ne devrait pas empêcher le délai de 180 s de Playwright de s'écouler. **Rien dans le journal ne dit que WSL ait échoué à ce moment** : la piste est compatible, elle n'est pas vérifiée.

⇒ **Ce qui est sûr** : la sonde n'a **jamais atteint son test** (le client et le Pro n'ont pas démarré) ; **elle n'a donc rien dit du serveur** — ni pour, ni contre la lecture du cadrage. Elle se rejoue sur le poste réinstallé (`rouge-sonde.txt`).

## Méthode, pour que le constat se rejoue

Les trous ont été calculés par un script Python de la session (lecture seule du journal : horodatages `[AAAA-MM-JJTHH:MM:SS.…Z]`, écart > 90 s entre deux lignes successives à partir du 26/11 14:00 UTC) ; la recherche de mots par `grep -iE` sur les mêmes fichiers et sur `docker-desktop.exe.log` et `Docker Desktop.exe.log` du même dossier. Les lignes du journal ne sont **pas recopiées** ici (un journal d'un logiciel tiers sur le poste de Ko : seules ses heures servent).
