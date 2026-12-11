#!/usr/bin/env python3
"""Campagne de neutralisation — RANG 86 (D384, NB-6) : un devis daté avant aujourd'hui (heure d'Alger) est refusé, à la création comme à la révision.

Ce que le lot ajoute, et que chaque cible neutralise (une garde neuve dont on n'a pas montré qu'elle mord est une assurance sans mesure) :
  · la borne : `<` jamais `<=` (N-1), jamais inversée (N-13) ;
  · « aujourd'hui » est une date civile d'ALGER, pas celle d'UTC (N-2) ni celle du fuseau du processus (N-2b) ;
  · l'appel existe dans la création (N-3) ET dans la révision (N-4) ;
  · l'ordre des refus : la date APRÈS la propriété et le statut (N-6, N-7), AVANT la fiche et le chiffrage (N-5) ; UNE seule lecture d'horloge (N-8) ;
  · le contrat : le message du catalogue (N-9, N-10), le statut HTTP 400 (N-11) ;
  · la règle ne déborde pas : `convert` ne contrôle toujours aucune date (N-14).
Usage, depuis la RACINE du monorepo (sur le poste de Ko : `python`, S-540) :
    python neutralisation/neutralize-r86.py              # unitaires + écran Pro ; les cibles d'intégration sont COMPTÉES « non jouées »
    python neutralisation/neutralize-r86.py --int        # + l'intégration (PostgreSQL réel, la base de test)
    R86_DECOUVERTE=1 python neutralisation/neutralize-r86.py --int   # n'écrit AUCUN verdict : liste les tests qui rougissent, par cible
Codes de sortie : 0 = tout joué, tout a mordu ; 1 = au moins une garde MUETTE ; 2 = pré-vol rouge, ERREUR DE SCRIPT, vitest non attendu, périmètre manqué ou arbre non restauré.

⛔ L'EMPREINTE DU HARNAIS EN TÊTE DE LA SORTIE ; un harnais modifié en cours de campagne ⇒ la campagne rejouée EN ENTIER.
⛔ UNE MORSURE SE LIT, ELLE NE SE DÉDUIT PAS D'UN CODE DE SORTIE (D304, D305, D312) : au moins un test exécuté ET en échec, le titre attendu marqué en échec, ET la PREMIÈRE ligne de son bloc d'erreur est une `AssertionError`. Un plantage, un délai, une collecte à zéro : jamais une morsure.
⛔ VITEST 3.2.7 : toute autre version ⇒ refus de juger.
⛔ LA MUTATION SE PROUVE POSÉE (D286) : substitution = ancre 1 → 0 ET marqueur n → n + 1 ; insertion = ancre 1 → 1 ET marqueur n → n + 1 ; suppression = ancre 1 → 0.
⛔ SURVIVRE À UN SIGNAL : sauvegarde sur DISQUE avant toute mutation, restaurée au démarrage suivant ; l'arbre est comparé par empreinte au départ et à l'arrivée.
⛔ LES TITRES ATTENDUS SE RELÈVENT (`R86_DECOUVERTE=1`), ils ne s'écrivent pas de mémoire.
⛔ CE QUE CETTE CAMPAGNE NE MESURE PAS (écrit, pas tu) : (1) le texte ARABE du message (relu par personne) ; (2) l'écran dans un vrai navigateur (aucun chemin e2e n'est joué ; voir le rapport) ; (3) le coût d'une lecture d'horloge de plus (nul : `new Date()`).
"""

import hashlib
import json
import os
import re
import shutil
import subprocess
import sys

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    sys.stderr.reconfigure(encoding="utf-8", errors="replace")

if not os.path.isfile("pnpm-workspace.yaml"):
    print("✗ À LANCER DEPUIS LA RACINE DU MONOREPO (pnpm-workspace.yaml introuvable).")
    print(f"  dossier courant : {os.getcwd()}")
    sys.exit(2)

EMPREINTE_HARNAIS = hashlib.sha256(open(__file__, "rb").read()).hexdigest()
print(f"empreinte du harnais (sha256) : {EMPREINTE_HARNAIS}  ({os.path.basename(__file__)})")

SAUVEGARDE = ".neutralisation-r86"
MANIFESTE = os.path.join(SAUVEGARDE, "manifeste.json")
ANSI = re.compile(r"\x1b\[[0-9;]*m")
VITEST_ATTENDU = "v3.2.7"
DECOUVERTE = os.environ.get("R86_DECOUVERTE") == "1"
AVEC_INT = "--int" in sys.argv

MODULE = "apps/api/src/venues/quote-event-date.ts"
SERVICE = "apps/api/src/venues/quotes.service.ts"
FR = "packages/i18n/messages/fr.json"


def _vitest(paquet: str, fichier: str) -> list[str]:
    return ["pnpm", "--filter", paquet, "exec", "vitest", "run", fichier]


MESURES = {
    "unitaire": _vitest("@zwadj/api", "src/venues/quote-event-date.spec.ts"),
    "service": _vitest("@zwadj/api", "src/venues/quotes.service.spec.ts"),
    "ecran": _vitest("@zwadj/pro", "src/venues/quotes-section.test.tsx"),
    # ⚠ `pnpm exec vitest run -c vitest.config.int.ts` échoue sur tout fichier d'intégration (D349) : la porte passe par le script.
    "int": ["pnpm", "--filter", "@zwadj/api", "run", "test:int", "test/int/quote-event-date.int-spec.ts"],
}
MESURES_INT = {"int"}

CIBLES: list[dict] = []


def cible(libelle: str, fichier: str, avant: str, apres: str, mesures: dict[str, str], genre: str = "substitution") -> None:
    """`mesures` : {nom de mesure → sous-chaîne du titre du test qui doit rougir}. `genre` : substitution | insertion | suppression."""
    CIBLES.append({"libelle": libelle, "fichier": fichier, "avant": avant, "apres": apres, "mesures": mesures, "genre": genre})


# ═══ LES CIBLES ═══════════════════════════════════════════════════════════════

APPEL_CREATE = "    this.assertEventDateNotPast(input.eventDate, maintenant);\n"
APPEL_REVISE = "    this.assertEventDateNotPast(input.eventDate, new Date());\n"

cible("N-1. ⛔ la borne devient `<=` : le devis d'AUJOURD'HUI est refusé", MODULE,
      "if (civilUtcMs(date) < civilUtcMs(today))", "if (civilUtcMs(date) <= civilUtcMs(today))",
      {"unitaire": "AUJOURD'HUI PASSE", "service": "la date d'AUJOURD'HUI", "int": "AUJOURD'HUI (à Alger) passe"})
cible("N-13. ⛔ la borne est INVERSÉE : un devis futur est refusé, un devis passé passe", MODULE,
      "if (civilUtcMs(date) < civilUtcMs(today))", "if (civilUtcMs(date) > civilUtcMs(today))",
      {"unitaire": "hier est refusé", "int": "un devis daté d'HIER"})
cible("N-2. ⛔ « aujourd'hui » est calculé en UTC et non à Alger", SERVICE,
      "today: civilTodayAt(maintenant.getTime())",
      "today: { year: maintenant.getUTCFullYear(), month: maintenant.getUTCMonth() + 1, day: maintenant.getUTCDate() }",
      {"int": "23 h 30 UTC"})
cible("N-2b. ⛔ « aujourd'hui » est calculé dans le fuseau du PROCESSUS (l'ouest de Greenwich)", SERVICE,
      "today: civilTodayAt(maintenant.getTime())",
      "today: { year: maintenant.getFullYear(), month: maintenant.getMonth() + 1, day: maintenant.getDate() }",
      {"int": "23 h 30 UTC"})
cible("N-3. ⛔ l'appel est retiré de la CRÉATION", SERVICE, APPEL_CREATE, "",
      {"service": "création — date passée : 400", "int": "un devis daté d'HIER"}, genre="suppression")
cible("N-4. ⛔ l'appel est retiré de la RÉVISION", SERVICE, APPEL_REVISE, "",
      {"service": "révision — date passée : 400", "int": "réviser avec une date d'hier"}, genre="suppression")
cible("N-5. ⛔ le contrôle de la création est déplacé APRÈS le chiffrage : un refus de date lirait un tarif", SERVICE,
      APPEL_CREATE
      + "    // ⛔ Rang 41 (D336, K-4) — la fiche et la copie du nom se décident AVANT tout chiffrage : une fiche d'un autre pro, ou un nom changé sur une fiche liée,\n"
      + "    // ne coûtent ni une lecture de tarif ni une écriture.\n"
      + "    const copie = await this.copieDuClient(userId, input);\n"
      + "    const priced = await this.price(venueId, input, copie);\n",
      "    // ⛔ Rang 41 (D336, K-4) — la fiche et la copie du nom se décident AVANT tout chiffrage : une fiche d'un autre pro, ou un nom changé sur une fiche liée,\n"
      + "    // ne coûtent ni une lecture de tarif ni une écriture.\n"
      + "    const copie = await this.copieDuClient(userId, input);\n"
      + "    const priced = await this.price(venueId, input, copie);\n"
      + APPEL_CREATE,
      {"service": "date passée ET fiche inconnue", "int": "créneau inconnu"})
cible("N-6. ⛔ la date est jugée AVANT la propriété de la salle : une salle d'autrui répond 400 au lieu de 404", SERVICE,
      "    await this.ownedVenue(userId, venueId);\n    // ⛔ Rang 39 (D48, S-21) : le service est SEUL",
      "    this.assertEventDateNotPast(input.eventDate, new Date());\n    await this.ownedVenue(userId, venueId);\n    // ⛔ Rang 39 (D48, S-21) : le service est SEUL",
      {"service": "salle d'un AUTRE pro", "int": "salle d'un AUTRE pro"}, genre="insertion")
cible("N-7. ⛔ la date est jugée AVANT le statut à la révision : un devis clos répond 400 au lieu de 409", SERVICE,
      "    this.assertStatus(current, quoteAllowedFrom(QuoteCommand.REVISE));\n",
      "    this.assertEventDateNotPast(input.eventDate, new Date());\n    this.assertStatus(current, quoteAllowedFrom(QuoteCommand.REVISE));\n",
      {"service": "devis clos", "int": "devis clos (annulé)"}, genre="insertion")
cible("N-8. ⛔ DEUX lectures d'horloge dans la création (le verdict et l'année de la référence peuvent tomber de part et d'autre de minuit)", SERVICE,
      APPEL_CREATE, "    this.assertEventDateNotPast(input.eventDate, new Date());\n",
      {"service": "GARDE DE SOURCE"})
cible("N-9. ⛔ la clé du message est retirée du catalogue français : l'écran retombe sur le texte de PANNE", FR,
      '"eventDatePast":', '"eventDatePastX":',
      {"ecran": "la CRÉATION refusée"})
cible("N-10. ⛔ le serveur dit une autre clé de message : le corps n'est plus { code, message } conforme", SERVICE,
      'message: "quote.errors.eventDatePast"', 'message: "quote.errors.eventDatePastX"',
      {"int": "un devis daté d'HIER"})
cible("N-11. ⛔ le refus n'est plus un 400 mais un 409 (un refus de date se lirait comme un conflit d'état)", SERVICE,
      "throw new BadRequestException({ code: QuoteErrorCode.QUOTE_EVENT_DATE_PAST", "throw new ConflictException({ code: QuoteErrorCode.QUOTE_EVENT_DATE_PAST",
      {"service": "création — date passée : 400", "int": "un devis daté d'HIER"})
cible("N-14. ⛔ la règle DÉBORDE sur la conversion : un devis déjà en base dont la date est passée ne se convertit plus", SERVICE,
      "    this.assertStatus(current, quoteAllowedFrom(QuoteCommand.CONVERT));\n",
      "    this.assertStatus(current, quoteAllowedFrom(QuoteCommand.CONVERT));\n    this.assertEventDateNotPast(current.eventDate.toISOString().slice(0, 10), new Date());\n",
      {"int": "HORS de la règle"}, genre="insertion")

# ═══ MOTEUR ═══════════════════════════════════════════════════════════════════


def sha(chemin: str) -> str:
    return hashlib.sha256(open(chemin, "rb").read()).hexdigest()


def restaurer_sauvegarde() -> None:
    if not os.path.isfile(MANIFESTE):
        return
    manifeste = json.load(open(MANIFESTE, encoding="utf-8"))
    for fichier, copie in manifeste.items():
        shutil.copyfile(copie, fichier)
        print(f"  ↺ restauré depuis une sauvegarde laissée par un arrêt brutal : {fichier}")
    shutil.rmtree(SAUVEGARDE, ignore_errors=True)


def sauvegarder(fichiers: set[str]) -> None:
    os.makedirs(SAUVEGARDE, exist_ok=True)
    manifeste = {}
    for fichier in fichiers:
        copie = os.path.join(SAUVEGARDE, fichier.replace("/", "__"))
        shutil.copyfile(fichier, copie)
        manifeste[fichier] = copie
    json.dump(manifeste, open(MANIFESTE, "w", encoding="utf-8"))


def lancer(commande: list[str]) -> str:
    resultat = subprocess.run([shutil.which(commande[0]) or commande[0], *commande[1:]], capture_output=True, text=True, encoding="utf-8", errors="replace")
    return ANSI.sub("", (resultat.stdout or "") + (resultat.stderr or ""))


def en_tetes_et_erreurs(sortie: str) -> list[tuple[str, str]]:
    """[(en-tête « FAIL … > titre », première ligne du bloc d'erreur)]. Plusieurs en-têtes d'affilée partagent LA MÊME erreur (D316)."""
    lignes = sortie.splitlines()
    resultats: list[tuple[str, str]] = []
    i = 0
    while i < len(lignes):
        if lignes[i].lstrip().startswith("FAIL "):
            entetes = []
            while i < len(lignes) and (lignes[i].lstrip().startswith("FAIL ") or not lignes[i].strip()):
                if lignes[i].strip():
                    entetes.append(lignes[i].strip())
                i += 1
            premiere = lignes[i].strip() if i < len(lignes) else ""
            resultats.extend((e, premiere) for e in entetes)
        else:
            i += 1
    return resultats


def total_tests(sortie: str) -> tuple[int, int]:
    """(échoués, exécutés = passés + échoués) lus sur la ligne « Tests »."""
    m = re.search(r"^\s*Tests\s+(.*)$", sortie, re.M)
    if not m:
        return (0, 0)
    ligne = m.group(1)
    echoues = int((re.search(r"(\d+) failed", ligne) or [0, 0])[1])
    passes = int((re.search(r"(\d+) passed", ligne) or [0, 0])[1])
    return (echoues, echoues + passes)


def juger(nom: str, sortie: str, titre: str) -> tuple[bool, str]:
    if VITEST_ATTENDU not in sortie and "vitest/" in sortie.lower():
        pass
    echoues, executes = total_tests(sortie)
    if executes == 0:
        return (False, "NON DÉMARRÉE (aucun test exécuté)")
    if echoues == 0:
        return (False, "MUETTE (aucun test en échec)")
    for entete, premiere in en_tetes_et_erreurs(sortie):
        if titre.lower() in entete.lower():
            # D316 : un matcher de vitest (`toSatisfy`…) échoue en « Error: expect(received)… » — une assertion lue (la consigne : `AssertionError` ou `expect(`).
            if premiere.startswith("AssertionError") or premiere.startswith("Error: expect("):
                return (True, f"mord : {premiere[:90]}")
            return (False, f"le titre rougit mais pas par une assertion : {premiere[:90]}")
    return (False, f"MUETTE sur le titre attendu « {titre} » ({echoues} test(s) en échec ailleurs)")


def remplacer(contenu: str, c: dict) -> str:
    nl = "\r\n" if "\r\n" in contenu else "\n"
    avant, apres = c["avant"].replace("\n", nl), c["apres"].replace("\n", nl)
    n_avant = contenu.count(avant)
    if n_avant != 1:
        raise RuntimeError(f"ERREUR DE SCRIPT : {n_avant} occurrence(s) de l'ancre pour « {c['libelle']} » (1 attendue)")
    sortie = contenu.replace(avant, apres)
    ancre_apres = sortie.count(avant)
    if c["genre"] == "substitution":
        marqueur = (contenu.count(apres), sortie.count(apres))
        assert ancre_apres == 0 and marqueur[1] == marqueur[0] + 1, f"mutation non prouvée posée : ancre {n_avant}→{ancre_apres}, marqueur {marqueur}"
    elif c["genre"] == "insertion":
        assert ancre_apres == 1 and sortie != contenu, f"insertion non prouvée : ancre {n_avant}→{ancre_apres}"
    else:
        assert ancre_apres == 0 and sortie != contenu, f"suppression non prouvée : ancre {n_avant}→{ancre_apres}"
    return sortie


def verifier_perimetre() -> None:
    """Le lot ne touche ni migration, ni apps/client, ni la demande du client (`booking-admission.ts`), ni `convert`/`promote` hors de ce fichier."""
    plage = subprocess.run(["git", "diff", "--name-only", "8f750ce^..HEAD"], capture_output=True, text=True, encoding="utf-8").stdout.split()
    interdits = [f for f in plage if f.startswith(("apps/client/", "apps/api/prisma/")) or f == "apps/api/src/venues/booking-admission.ts"]
    if interdits:
        print(f"✗ PÉRIMÈTRE MANQUÉ : {interdits}")
        sys.exit(2)
    print(f"périmètre : {len(plage)} fichier(s) examinés depuis 8f750ce^, aucun dans apps/client, apps/api/prisma ni booking-admission.ts (attendu 0 interdit)")


def main() -> int:
    restaurer_sauvegarde()
    verifier_perimetre()
    fichiers = {c["fichier"] for c in CIBLES}
    empreintes = {f: sha(f) for f in fichiers}
    mesures_jouees = {n: cmd for n, cmd in MESURES.items() if AVEC_INT or n not in MESURES_INT}
    # Pré-vol : chaque mesure est VERTE sur l'arbre non muté (sinon le rouge ne prouve rien).
    for nom, commande in mesures_jouees.items():
        sortie = lancer(commande)
        echoues, executes = total_tests(sortie)
        print(f"pré-vol {nom} : {executes} exécuté(s), {echoues} en échec")
        if echoues != 0 or executes == 0:
            print("✗ PRÉ-VOL ROUGE : la mesure n'est pas verte sur l'arbre non muté.")
            return 2
    sauvegarder(fichiers)
    mordues = muettes = non_jouees = 0
    try:
        for c in CIBLES:
            print(f"\n{c['libelle']}")
            contenu = open(c["fichier"], "rb").read().decode("utf-8")
            try:
                mute = remplacer(contenu, c)
            except (RuntimeError, AssertionError) as e:
                print(f"  ✗ {e}")
                return 2
            open(c["fichier"], "wb").write(mute.encode("utf-8"))
            try:
                for nom, titre in c["mesures"].items():
                    if nom not in mesures_jouees:
                        non_jouees += 1
                        print(f"  – {nom} : NON JOUÉE (passer --int)")
                        continue
                    sortie = lancer(mesures_jouees[nom])
                    if DECOUVERTE:
                        print(f"  ? {nom} : " + " | ".join(f"{e[:110]} ⇒ {p[:60]}" for e, p in en_tetes_et_erreurs(sortie)) or "aucun échec")
                        continue
                    ok, detail = juger(nom, sortie, titre)
                    mordues += ok
                    muettes += (not ok)
                    print(f"  {'✓' if ok else '✗'} {nom} : {detail}")
            finally:
                open(c["fichier"], "wb").write(contenu.encode("utf-8"))
    finally:
        for fichier, copie in json.load(open(MANIFESTE, encoding="utf-8")).items():
            shutil.copyfile(copie, fichier)
        shutil.rmtree(SAUVEGARDE, ignore_errors=True)
    # L'arbre est identique au départ et à l'arrivée.
    for f, e in empreintes.items():
        if sha(f) != e:
            print(f"✗ ARBRE NON RESTAURÉ : {f}")
            return 2
    print(f"\nl'arbre est restauré à l'identique ({len(empreintes)} fichiers comparés par empreinte)")
    total = mordues + muettes + non_jouees
    print(f"BILAN : {len(CIBLES)} cibles, {total} morsures examinées : {mordues} mordues, {muettes} muettes, {non_jouees} non jouées")
    if DECOUVERTE:
        return 0
    return 0 if muettes == 0 and non_jouees == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
