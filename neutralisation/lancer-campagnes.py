#!/usr/bin/env python3
"""Joue les campagnes de neutralisation CONCERNÉES par les fichiers modifiés.

⛔ POURQUOI CE SCRIPT EXISTE PLUTÔT QU'UNE RÈGLE À SE RAPPELER (D269).
D268 a réécrit une ligne de `quote-store.prisma.ts` qui servait d'ANCRE à une
cible de `neutralize-s10b.py`. La campagne s'est arrêtée dessus, cinq cibles
n'ont pas été jouées, et **aucune des six portes ne l'a dit**. La réponse
proposée était d'ajouter une règle de méthode (« le périmètre d'un lot inclut
les campagnes qui lisent les lignes qu'il touche »). ⛔ Ko l'a REJETÉE, et le
motif est solide : **une règle écrite dans un document s'oublie** — D226 disait
déjà « relancer les campagnes après toute inversion de décision », elle était
écrite, et elle n'a pas été appliquée. Le geste de fin de lot est donc ce
MÉCANISME, pas un rappel.

⛔ POURQUOI CE SCRIPT EXISTE AUSSI PLUTÔT QU'UN COMPTEUR ÉCRIT QUELQUE PART.
`AGENTS.md` a porté « 18 scripts, 149 cibles », puis « 19 scripts, 165 cibles ».
Les deux étaient faux au moment où on les lisait. Un chiffre figé sur une
quantité mouvante se recopie de rapport en rapport bien après avoir cessé d'être
vrai. **L'état courant se MESURE**, il ne se lit pas dans un document.

⚠ COMMENT LE TRI EST FAIT, ET CE QU'IL NE GARANTIT PAS.
Chaque campagne est lue, et TOUTE chaîne littérale qui désigne un fichier
EXISTANT du dépôt est retenue comme fichier qu'elle mute ou mesure. Ce balayage
large est délibéré : deux campagnes (`available-on`, `available-on-api`)
n'écrivent AUCUNE constante de chemin — un détecteur qui ne lirait que les
constantes les raterait **en silence**, et un tri qui rate est pire qu'un tri
absent. Mesuré au 30/08 : 22 campagnes sur 22 rendent au moins un fichier.
⛔ Si une campagne rend ZÉRO fichier, elle ne peut JAMAIS être sélectionnée :
le script le DIT bruyamment au lieu de la passer sous silence.

⛔ EN SÉRIE, JAMAIS EN PARALLÈLE : chaque campagne MUTE des fichiers sources du
dépôt. Deux campagnes concurrentes se marcheraient dessus et produiraient des
rouges sans aucun rapport avec ce qu'elles mesurent.

⚠ CE SCRIPT NE JUGE PAS, IL RELÈVE — et le tri vaut plus que le total :
  1 = garde MUETTE (mutation non détectée : vrai problème) ;
  2 = pré-vol déjà rouge, ou ERREUR DE SCRIPT (ancre périmée par un lot) ;
  3 = campagne INCOMPLÈTE (cibles hors exécution, D248).
⚠ Une sortie 2 sur « ERREUR DE SCRIPT » signifie que la campagne s'est
ARRÊTÉE : les cibles suivantes n'ont PAS été jouées. Une campagne partiellement
jouée n'est pas une campagne verte.

⚠ DEUX FORMATS DE RÉSUMÉ COEXISTENT, et les confondre fait perdre la moitié du
compte (vécu) : les scripts récents écrivent « N garde(s) mordue(s) sur M
cible(s) », les anciens « N garde(s) neutralisée(s) et ROUGE(s) ». On COMPTE
donc les lignes de verdict plutôt que de croire le résumé — un script arrêté en
cours n'en écrit aucun.

⛔ D382 (rang 84) — CE QUE LE TRI VOIT DÉSORMAIS, ET CE QU'IL NE VOIT TOUJOURS PAS.
Avant : il croisait `git diff --name-only HEAD` (0 fichier dès que le lot est commité) avec les chaînes
citées par chaque campagne qui désignent un fichier EXISTANT DEPUIS LA RACINE et finissent en `ts|tsx|css|json|
sql|mjs`. MESURÉ sur les rangs 79 à 83 (`docs/preuves/D382/mesure-avant/`) : 0 campagne désignée à HEAD, et sa
fonction `fichiers_lus` ne retrouvait que 8 des 16 désignations faites à la main par cinq sessions ; 467 chaînes
citées sur 1 401 n'étaient pas vues (un test donné relativement à son application — `src/…` —, une spec relative à
`e2e/` — `specs/…` —, un `.py`), 88 campagnes sur 92 en citaient au moins une.
Maintenant :
  · `--plage <début>..<fin>` ajoute au tri le diff de la plage (`git diff --name-only --no-renames`, les DEUX
    bouts, pas la suite des commits : un fichier modifié puis rétabli dans la plage n'y figure pas) — EN PLUS de
    l'arbre courant, jamais à sa place. `A...B`, une borne vide, une référence inconnue : sortie 2, jamais « 0 campagne » ;
  · les `.py` sont retenus (`neutralize-r75.py` ne citait qu'un `.py` : elle n'était vue de personne) ;
  · une chaîne citée qui contient un « / » est rapprochée, par SUFFIXE de chemin, des fichiers SUIVIS par git
    (`src/dir/x.test.tsx` désigne `apps/pro/src/dir/x.test.tsx`). Si deux applications portent le même suffixe, les
    deux sont retenues : une désignation de trop coûte une passe, une de moins est le défaut ;
  · le script de la campagne elle-même compte parmi ses fichiers lus (un lot qui ne modifie que `neutralize-r45.py`
    la désigne). Une campagne qui ne lit aucun fichier HORS d'elle-même reste signalée ;
  · la ligne de tête dit la plage lue et le nombre de fichiers EXAMINÉS (D290 : un compteur rend ce qu'il a parcouru).
⚠ CE QUE LE TRI NE VOIT TOUJOURS PAS : un chemin construit à l'exécution (f-string, os.path.join), un fichier lu
mais jamais cité comme chaîne, une configuration citée sans être mise en cause (`pnpm-workspace.yaml`, citée par
les 92 campagnes comme garde du dossier courant : `.yaml` n'est PAS retenu, sans quoi elle désignerait tout).
Calibration (dépôt jetable, mesurée sur l'outil et sur ses mutations) : `neutralisation/calibrer-lancer-campagnes.py`.

⛔ D383 (rang 85) — CE QUE LE TRI VOIT DE PLUS : CE QUE LISENT LES MESURES D'UNE CAMPAGNE.
D382 a laissé deux désignations faites à la main sans réponse (`r72`, `fc6`) et a écrit qu'elles venaient d'un fichier VOISIN. La
mesure de D383 a séparé les deux : `fc6` n'était pas un manque (aucune de ses mesures ne lit le fichier changé, sa garde exclut
les tests) ; `r72` en était un, et ce n'est pas un voisinage : sa MESURE (`admin-routes-source-guard.spec.ts`) NOMME
`account/account-admin.controller.ts`, que le script de la campagne ne cite pas.
Maintenant : les fichiers lus d'une campagne = ceux d'avant, PLUS les chemins que citent ses fichiers de MESURE (un fichier de
test ou une spec que la campagne désigne : nom en `.test.ts(x)`, `.spec.ts(x)`, `.int-spec.ts`, `.e2e.ts`), rapprochés par
SUFFIXE des fichiers suivis, comme en D382. Règles, et leur raison :
  · UN niveau seulement : les fichiers que citent les fichiers cités ne sont pas relus (sinon tout désigne tout) ;
  · seules les chaînes qui contiennent un « / » comptent au second niveau : un nom nu (`migration.sql`, `package.json`) se
    rapprocherait de dizaines de fichiers (mesuré : 30 chaînes ambiguës, 11 campagnes citent `migration.sql`) ;
  · les fichiers que cite une CIBLE (un fichier qui n'est pas une mesure) ne sont pas relus : une cible est mutée, pas exécutée.
La sortie dit, pour un fichier désigné par ce niveau, « cité par <la mesure> ».
⚠ CE QUE CE NIVEAU NE VOIT PAS : un parcours de dossier fait à l'exécution (`readdirSync`) — un fichier NEUF dans un arbre
parcouru n'est vu que par la porte `test`, où la garde tourne ; un fichier qu'une mesure lit sans le citer comme chaîne
(import, chemin construit) ; une campagne dont aucune mesure n'est désignée par une chaîne (`budgets`, `r75`).

Usage :
    python neutralisation/lancer-campagnes.py                      # fin de LOT NON COMMITÉ : l'arbre modifié depuis HEAD
    python neutralisation/lancer-campagnes.py --plage A..B         # un lot COMMITÉ : la plage (+ l'arbre s'il est sale)
    python neutralisation/lancer-campagnes.py --tout               # LIVRAISON : toutes (~40 min)
    python neutralisation/lancer-campagnes.py --liste              # n'exécute rien, montre le tri
Depuis : la racine du monorepo. ⚠ Sur le poste de Ko, `python` ; `python3` y est l'alias du Store et ne lance rien (S-540).
"""
import glob
import io
import os
import re
import subprocess
import sys
import time

# ⛔ La console Windows est en cp1252 et ferait LEVER ce script sur son premier
#   « ✓ » — le défaut même corrigé dans les 22 harnais par D268.
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    sys.stderr.reconfigure(encoding="utf-8", errors="replace")

if not os.path.isfile("pnpm-workspace.yaml"):
    print("✗ À LANCER DEPUIS LA RACINE DU MONOREPO (pnpm-workspace.yaml introuvable).")
    print(f"  dossier courant : {os.getcwd()}")
    sys.exit(2)

# ⚠ Dossier IGNORÉ PAR GIT (motif `.neutralisation-*/`). La première version de
#   ce script écrivait ses journaux dans la RACINE du dépôt : 22 fichiers
#   `campagne-*.log` versionnables au milieu du diff de livraison.
JOURNAUX = ".neutralisation-journaux"

CHEMIN = re.compile(r"""['"]([^'"\n]+\.(?:ts|tsx|css|json|sql|mjs|py))['"]""")
# D383 : un fichier de MESURE est un fichier de test ou une spec (ce qu'une campagne exécute pour lire son verdict).
MESURE = re.compile(r"(?:\.test\.tsx?|\.spec\.tsx?|\.int-spec\.ts|\.e2e\.ts)$")
MORDUES = re.compile(r"(\d+) garde\(s\) mordue\(s\) sur (\d+) cible")
ROUGES = re.compile(r"(\d+) garde\(s\) neutralis..e\(s\) et ROUGE\(s\)")


def campagnes() -> list[str]:
    """UNE CAMPAGNE SE NOMME `neutralize-*.py`, et c'est le motif qui fait foi.

    ⚠ Le glob portait sur `neutralisation/*.py` : tout script depose ici etait donc
    pris pour une campagne. `neutralisation/` contient aussi des INSTRUMENTS de
    diagnostic (`sonde-horloge.py`), qui ne mutent rien, ne declarent aucune cible et
    ne rendent aucun compte de gardes mordues. Le tri les signalait — a juste titre —
    comme « AUCUN fichier detecte, cette campagne ne sera JAMAIS selectionnee », et
    sortait en 1 a chaque passage.
    ⇒ On inscrit la convention deja suivie par les 24 campagnes existantes plutot que
    d'entretenir une liste d'exceptions, qu'il aurait fallu tenir a jour a chaque
    outil ajoute."""
    moi = os.path.basename(__file__)
    return [norm(p) for p in sorted(glob.glob("neutralisation/neutralize-*.py"))
            if os.path.basename(p) != moi]


def norm(chemin: str) -> str:
    """Un seul séparateur : `glob` rend des barres obliques inverses sous Windows (D382, LA-9)."""
    return chemin.replace("\\", "/")


def _git(*args: str) -> subprocess.CompletedProcess:
    return subprocess.run(["git", "-c", "core.quotepath=false", *args], capture_output=True, text=True, encoding="utf-8")


def _indexer_suffixes() -> dict[str, list[str]]:
    """Chaque fichier SUIVI par git, indexé par tous ses suffixes de chemin qui commencent à un « / »
    (et par le chemin entier). Calculé une fois par exécution."""
    index: dict[str, list[str]] = {}
    for f in _git("ls-files").stdout.splitlines():
        f = norm(f.strip())
        if not f:
            continue
        index.setdefault(f, []).append(f)
        pos = f.find("/")
        while pos != -1:
            index.setdefault(f[pos + 1:], []).append(f)
            pos = f.find("/", pos + 1)
    return index


_SUFFIXES: dict[str, list[str]] | None = None


def suffixes() -> dict[str, list[str]]:
    global _SUFFIXES
    if _SUFFIXES is None:
        _SUFFIXES = _indexer_suffixes()
    return _SUFFIXES


def resoudre(chaine: str) -> set[str]:
    """Les fichiers qu'une chaîne citée désigne : (1) celui qui existe depuis la racine (comportement d'avant) ;
    (2) si elle contient un « / », les fichiers SUIVIS qui se terminent par ce chemin (D382 : les tests donnés
    relativement à leur application, les specs relatives à `e2e/`)."""
    c = norm(chaine)
    if c.startswith("./"):
        c = c[2:]
    res: set[str] = set()
    if os.path.isfile(c):
        res.add(c)
    if "/" in c:
        res |= set(suffixes().get(c, ()))
    return res


def fichiers_directs(script: str) -> set[str]:
    """Fichiers que le SCRIPT de la campagne désigne par une chaîne citée (comportement de D382), lui-même exclu."""
    source = io.open(script, encoding="utf-8").read()
    res: set[str] = set()
    for c in CHEMIN.findall(source):
        res |= resoudre(c)
    res.discard(norm(script))
    return res


_CITES: dict[str, dict[str, str]] = {}


def cites_par_les_mesures(script: str) -> dict[str, str]:
    """D383 : fichier -> la MESURE qui le cite, pour ce que citent (UN niveau) les fichiers de mesure de la campagne.

    Une mesure est un fichier de test ou une spec que le script désigne (`MESURE`). Seules comptent les chaînes qui
    contiennent un « / » (un nom nu se rapprocherait de dizaines de fichiers : `migration.sql`). Ce que cite une
    CIBLE (un fichier qui n'est pas une mesure) n'est pas lu, ni ce que citent les fichiers cités."""
    cle = norm(script)
    if cle not in _CITES:
        res: dict[str, str] = {}
        for m in sorted(f for f in fichiers_directs(script) if MESURE.search(f)):
            source = io.open(m, encoding="utf-8", errors="replace").read()
            for c in CHEMIN.findall(source):
                if "/" not in norm(c):
                    continue
                for cible in resoudre(c):
                    if cible != m:
                        res.setdefault(cible, m)
        _CITES[cle] = res
    return _CITES[cle]


def fichiers_lus_hors_soi(script: str) -> set[str]:
    """Fichiers du dépôt que cette campagne mute ou mesure, SON PROPRE SCRIPT EXCLU : ceux que son script désigne
    (D382) PLUS ceux que citent ses mesures (D383)."""
    res = fichiers_directs(script) | set(cites_par_les_mesures(script))
    res.discard(norm(script))
    return res


def fichiers_lus(script: str) -> set[str]:
    """Fichiers du dépôt que cette campagne mute ou mesure — et son propre script : un lot qui ne modifie
    que la campagne la désigne (D382, LA-8)."""
    res = fichiers_lus_hors_soi(script)
    res.add(norm(script))
    return res


def modifies() -> set[str]:
    """Tout ce qui a bougé depuis HEAD, suivi ou non.

    ⚠ `git diff --name-only` SEUL ne voit ni l'index ni les fichiers neufs : un
    lot dont les changements sont déjà `git add`és passerait au travers du tri,
    silencieusement. On prend donc `HEAD` comme référence, plus les fichiers non
    suivis."""
    def sortie(*args: str) -> list[str]:
        r = subprocess.run(["git", *args], capture_output=True, text=True, encoding="utf-8")
        return [l.strip().replace("\\", "/") for l in r.stdout.splitlines() if l.strip()]

    return set(sortie("diff", "--name-only", "HEAD")) | set(
        sortie("ls-files", "--others", "--exclude-standard")
    )


def lire_plage(argv: list[str]) -> str | None:
    """La valeur de `--plage` (forme `--plage A..B` ou `--plage=A..B`), ou None si l'option est absente.
    Une option sans valeur, `A...B`, une borne vide, une référence qui n'est pas un commit : SORTIE 2 —
    une plage invalide ne rend jamais « 0 campagne », qui se lirait comme une mesure (D382, LA-5)."""
    valeur = None
    for i, a in enumerate(argv):
        if a == "--plage":
            if i + 1 >= len(argv) or argv[i + 1].startswith("--"):
                valeur = ""
            else:
                valeur = argv[i + 1]
        elif a.startswith("--plage="):
            valeur = a[len("--plage="):]
    if valeur is None:
        return None

    def refus(motif: str) -> None:
        print(f"✗ plage invalide ({valeur!r}) : {motif}. Forme attendue : --plage <début>..<fin> (deux points, deux commits).")
        sys.exit(2)

    if "..." in valeur:
        refus("les trois points `A...B` ne sont pas acceptés (ce n'est pas le diff des deux bouts)")
    if valeur.count("..") != 1:
        refus("exactement un « .. » est attendu")
    debut, fin = valeur.split("..")
    if not debut or not fin:
        refus("une borne est vide")
    for borne in (debut, fin):
        if _git("rev-parse", "--verify", "--quiet", f"{borne}^{{commit}}").returncode != 0:
            refus(f"{borne!r} n'est pas un commit de ce dépôt")
    return valeur


def fichiers_plage(plage: str) -> set[str]:
    """Les fichiers dont le CONTENU diffère entre les deux bouts de la plage (`--no-renames` : un fichier
    renommé figure sous ses DEUX noms, l'ancien pouvant être lu par une campagne)."""
    debut, fin = plage.split("..")
    r = _git("diff", "--name-only", "--no-renames", debut, fin)
    if r.returncode != 0:
        print(f"✗ plage : git diff a échoué : {r.stderr.strip()}")
        sys.exit(2)
    return {norm(l.strip()) for l in r.stdout.splitlines() if l.strip()}


def lancer(script: str) -> tuple[int, str]:
    r = subprocess.run(
        [sys.executable, script], capture_output=True, text=True, encoding="utf-8", errors="replace"
    )
    return r.returncode, f"{r.stdout or ''}\n{r.stderr or ''}"


def main(argv: list[str]) -> int:
    tout = "--tout" in argv
    liste_seule = "--liste" in argv

    toutes = campagnes()

    # ⛔ UNE CAMPAGNE SANS FICHIER DÉTECTÉ NE PEUT JAMAIS ÊTRE SÉLECTIONNÉE.
    #   La signaler est le minimum : un tri qui rate en silence est pire qu'un
    #   tri absent, parce qu'il donne l'assurance d'avoir regardé.
    plage = lire_plage(argv)
    aveugles = [p for p in toutes if not fichiers_lus_hors_soi(p)]
    for p in aveugles:
        print(f"⛔ {p} : AUCUN fichier détecté hors de son propre script — cette campagne ne sera")
        print("   désignée automatiquement QUE si son script change. Corriger le script ou le tri.")

    if tout:
        retenues, touches = toutes, set()
        if plage:
            print(f"⚠ --tout joue toutes les campagnes : la plage {plage} est ignorée.")
    else:
        arbre = modifies()
        dans_plage = fichiers_plage(plage) if plage else set()
        touches = arbre | dans_plage
        retenues = [p for p in toutes if fichiers_lus(p) & touches]
        lue = f"{plage} ({len(dans_plage)} fichier(s))" if plage else "aucune (sans --plage, seul l'arbre est lu)"
        print(f"plage lue : {lue} ; arbre : {len(arbre)} fichier(s) modifié(s) ou non suivi(s) depuis HEAD")
        print(f"{len(touches)} fichier(s) examiné(s) "
              f"→ {len(retenues)} campagne(s) concernée(s) sur {len(toutes)}.")
        for p in retenues:
            communs = sorted(fichiers_lus(p) & touches)
            via = cites_par_les_mesures(p)
            directs = [c for c in communs if c in fichiers_directs(p) or c not in via]
            par_mesure = [c for c in communs if c not in directs]
            print(f"  · {os.path.basename(p)}  ({len(communs)} fichier(s) en commun)")
            for c in directs[:3]:
                print(f"      {c}")
            for c in par_mesure[:3]:
                print(f"      {c}  (cité par {via[c]})")
        if not retenues:
            print("  (aucune — mais ce n'est PAS une preuve de livraison :")
            print("   avant de livrer, relancer avec --tout.)")

    if liste_seule:
        return 0
    if not retenues:
        return 1 if aveugles else 0

    os.makedirs(JOURNAUX, exist_ok=True)
    lignes = []
    t0 = time.time()

    for i, script in enumerate(retenues, start=1):
        debut = time.time()
        print(f"\n[{i}/{len(retenues)}] {script} …", flush=True)
        code, sortie = lancer(script)
        io.open(os.path.join(JOURNAUX, os.path.basename(script) + ".log"),
                "w", encoding="utf-8").write(sortie)

        mordues = len([l for l in sortie.splitlines() if l.startswith("✓ ") and "vol" not in l])
        muettes = len([l for l in sortie.splitlines() if l.startswith("✗ ")])
        non_mes = len([l for l in sortie.splitlines() if "NON MESUR" in l and ":" in l])
        m = MORDUES.search(sortie) or ROUGES.search(sortie)
        lignes.append((script, code, m.group(1) if m else "—", mordues, muettes,
                       non_mes, round(time.time() - debut)))
        print(f"    sortie={code}  {mordues} mordue(s), {muettes} muette(s)/erreur(s), "
              f"{non_mes} non mesurée(s)", flush=True)

    print("\n" + "=" * 96)
    print(f"{'campagne':34s} {'sortie':>6s} {'décl':>5s} {'mord':>5s} {'muet':>5s} {'nonm':>5s} {'sec':>5s}")
    print("=" * 96)
    t_mord = t_muet = t_nonm = 0
    for script, code, decl, mord, muet, nonm, duree in lignes:
        print(f"{os.path.basename(script):34s} {code:>6d} {decl:>5s} {mord:>5d} "
              f"{muet:>5d} {nonm:>5d} {duree:>5d}")
        t_mord, t_muet, t_nonm = t_mord + mord, t_muet + muet, t_nonm + nonm
    print("=" * 96)
    print(f"MESURÉ : {t_mord} garde(s) mordue(s) · {t_muet} muette(s)/erreur(s) · "
          f"{t_nonm} non mesurée(s) · {len(retenues)} campagne(s) · {round(time.time() - t0)}s")
    print(f"journaux : {JOURNAUX}/ (ignoré par git)")
    if not tout:
        print("⚠ TRI PARTIEL — avant une LIVRAISON, relancer avec --tout.")

    fautives = [(s, c) for s, c, *_ in lignes if c != 0]
    for script, code in fautives:
        print(f"  ⚠ {script} → sortie {code}")
    # ⚠ Ne rend 0 que si TOUT a été joué et TOUT a mordu.
    return 1 if (t_muet or t_nonm or fautives or aveugles) else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
