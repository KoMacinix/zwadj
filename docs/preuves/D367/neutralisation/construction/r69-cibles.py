DEMANDES = "apps/pro/src/venues/booking-requests-section.tsx"

CIBLES: list[dict] = []


def cible(libelle: str, fichier: str, avant: str, apres: str, mesures: dict[str, str], genre: str = "substitution") -> None:
    """`mesures` : {nom de mesure → sous-chaîne du titre du test qui doit rougir}. Chaque mesure doit mordre.
    `genre` (D286 — chaque genre a SON arithmétique) : « substitution » = ancre 1→0 ET marqueur n→n+1 ; « insertion » = le remplacement CONTIENT l'ancre, qui doit
    donc SURVIVRE (1→1) tandis que le marqueur passe de n à n+1."""
    CIBLES.append({"libelle": libelle, "fichier": fichier, "avant": avant, "apres": apres, "mesures": mesures, "genre": genre})


A_DECOUVRIR = "?"

# ═══ LES CIBLES (rang 69, D367) — chaque garde neuve est neutralisée ; les titres se RELÈVENT par `R69_DECOUVERTE=1`, ils ne s'écrivent pas de mémoire ═══════════════════════════════════════════════════════════

GARDER = "else setFailures((all) => new Map(all).set(id, cause));"
EFFACER_AU_GESTE = "setFailures((all) => withoutFailure(all, id));"
OUBLIER_LES_PARTIES = "setFailures((all) => onlyShown(all, shown));"
AFFICHEES = "const shown = new Set(rows.filter((row) => inScope(row, show)).map((row) => row.id));"
ANNONCE = '<p className="field-error" role="alert" style={{ margin: 0 }}>'
TRADUIT = "{toMessage(failures.get(row.id))}"
ESTOMPE = "opacity: dead && !failures.has(row.id) ? 0.55 : 1"
CAPACITE = "const refusedByRole = isCapabilityRefusal(cause);"
PARTITION = 'LOCKING.has(row.status) === (show === "locked")'

# ── M — le message du geste refusé.
cible("M-1. ⛔ l'échec n'est plus gardé sur la demande : le bandeau, que la relecture efface (le défaut LD-13)", DEMANDES,
      GARDER, "else setError(toMessageRef.current(cause));", {"pro": "R-1 « Accepter » refusé (période bloquée)", "pro#2": "R-14 une relecture qui ÉCHOUE"})
cible("M-2. ⛔ une relecture de la liste efface de nouveau les messages", DEMANDES,
      OUBLIER_LES_PARTIES, "setFailures(new Map());", {"pro": "R-2 « Accepter » refusé (créneau déjà pris)"})
cible("M-3. ⛔ le geste suivant sur la demande n'efface plus son message", DEMANDES,
      EFFACER_AU_GESTE, "setFailures((all) => all);", {"pro": "R-7 le geste suivant sur la demande efface son message AU CLIC", "pro#2": "R-8 un geste RÉUSSI ensuite"})
cible("M-4. ⛔ un geste efface les messages de TOUTES les demandes", DEMANDES,
      EFFACER_AU_GESTE, "setFailures(new Map());", {"pro": "R-9 un geste sur une AUTRE demande", "pro#2": "R-10 deux demandes refusées"})
cible("M-5. ⛔ une demande qui quitte la liste n'est plus oubliée", DEMANDES,
      OUBLIER_LES_PARTIES, "setFailures((all) => all);", {"pro": "R-11 une demande qui QUITTE la liste", "pro#2": "R-15 sur « Demandes »"})
cible("M-6. ⛔ l'oubli ignore la partition de l'écran (une demande passée à « Réservations » garde son message)", DEMANDES,
      AFFICHEES, "const shown = new Set(rows.map((row) => row.id));", {"pro": "R-15 sur « Demandes »"})
cible("M-7. ⛔ le message n'est plus annoncé (plus de role=alert)", DEMANDES,
      ANNONCE, '<p className="field-error" style={{ margin: 0 }}>', {"pro": "R-5 le message est ANNONCÉ"})
cible("M-8. ⛔ le message ne suit plus la langue de l'écran", DEMANDES,
      TRADUIT, '{i18n.getFixedT("fr")("booking.errors.blockedPeriod")}', {"pro": "R-12 le message suit la LANGUE"})
cible("M-9. ⛔ une ligne estompée garde son message estompé", DEMANDES,
      ESTOMPE, "opacity: dead ? 0.55 : 1", {"pro": "R-13 une ligne estompée"})
cible("M-10. ⛔ le refus de capacité n'est plus reconnu : il part aussi sur la demande", DEMANDES,
      CAPACITE, "const refusedByRole = false;", {"pro": "G-1 le refus de CAPACITÉ (D362) garde son comportement"})

# ── P — la partition des deux écrans, réunie par ce lot en un seul endroit.
cible("P-1. ⛔ la partition « Demandes » / « Réservations » est inversée", DEMANDES,
      PARTITION, 'LOCKING.has(row.status) !== (show === "locked")', {"partition": "la partition est ÉTANCHE"})

# ── X — le navigateur réel (`--e2e`) : la spec `e2e/specs/r69-refus-visible.e2e.ts`.
cible("X-1. ⛔ (navigateur) une relecture de la liste efface de nouveau le message", DEMANDES,
      OUBLIER_LES_PARTIES, "setFailures(new Map());", {"e2e-r69": "⛔ E-1 — « Accepter » refusé", "e2e-r69#2": "⛔ E-2 — le geste suivant"})
cible("X-2. ⛔ (navigateur) le geste suivant n'efface plus le message", DEMANDES,
      EFFACER_AU_GESTE, "setFailures((all) => all);", {"e2e-r69": "⛔ E-2 — le geste suivant"})
