CALENDRIER = "apps/pro/src/venues/venue-calendar.tsx"
THEME = "apps/pro/src/theme.css"
CATALOGUE_FR = "packages/i18n/messages/fr.json"
CATALOGUE_AR = "packages/i18n/messages/ar.json"

CIBLES: list[dict] = []


def cible(libelle: str, fichier: str, avant: str, apres: str, mesures: dict[str, str], genre: str = "substitution") -> None:
    """`mesures` : {nom de mesure → sous-chaîne du titre du test qui doit rougir}. Chaque mesure doit mordre.
    `genre` (D286 — chaque genre a SON arithmétique) : « substitution » = ancre 1→0 ET marqueur n→n+1 ; « insertion » = le remplacement CONTIENT l'ancre, qui doit
    donc SURVIVRE (1→1) tandis que le marqueur passe de n à n+1."""
    CIBLES.append({"libelle": libelle, "fichier": fichier, "avant": avant, "apres": apres, "mesures": mesures, "genre": genre})


A_DECOUVRIR = "?"

# ═══ LES CIBLES (rang 66, D364) — chaque garde neuve est neutralisée ; les titres se RELÈVENT par `R66_DECOUVERTE=1`, ils ne s'écrivent pas de mémoire ═══════════════════════════════════════════════════════════

# ── M — les marques.
cible("M-1. ⛔ une seule marque par jour (le premier créneau)", CALENDRIER,
      "{slotsOfDay.map((s) => (", "{slotsOfDay.slice(0, 1).map((s) => (", {"marques": "un jour à trois créneaux dont UN réservé : trois marques aux"})
cible("M-2. ⛔ toutes les marques prennent l'état du premier créneau", CALENDRIER,
      "className={`cal-chip ${STATUS_CLASS[s.status]}`}", "className={`cal-chip ${STATUS_CLASS[slotsOfDay[0]?.status ?? s.status]}`}", {"marques": "un jour à trois créneaux dont UN réservé : trois marques aux"})
cible("M-3. ⛔ les marques sont rendues dans l'ordre INVERSE de la réponse", CALENDRIER,
      "{slotsOfDay.map((s) => (", "{[...slotsOfDay].reverse().map((s) => (", {"marques": "un jour à trois créneaux dont UN réservé : trois marques aux"})
cible("M-4. ⛔ la marque n'emploie plus les couleurs de la LÉGENDE (classe `.cal-chip` perdue)", CALENDRIER,
      "className={`cal-chip ${STATUS_CLASS[s.status]}`}", "className={`cal-mark ${STATUS_CLASS[s.status]}`}", {"marques": "les marques sont DÉCORATIVES : la rangée est `aria-hidden`,"})
cible("M-5. ⛔ les marques ne sont plus décoratives (`aria-hidden` perdu)", CALENDRIER,
      '<span className="cal-marks" aria-hidden="true">', '<span className="cal-marks">', {"marques": "les marques sont DÉCORATIVES : la rangée est `aria-hidden`,"})
cible("M-6. ⛔ la rangée des marques disparaît", CALENDRIER,
      "{day && slotsOfDay.length > 0 && (", "{day && slotsOfDay.length > 99 && (", {"marques": "un jour à trois créneaux dont UN réservé : trois marques aux"})

# ── C — la case.
cible("C-1. ⛔ la case prend toujours la couleur de son premier créneau (l'uniformité n'est plus exigée)", CALENDRIER,
      "return day.slots.every((s) => s.status === first.status)", "return day.slots.length > 0", {"marques": "un jour à trois créneaux dont UN réservé : trois marques aux"})
cible("C-2. ⛔ une case mixte repasse « Réservé » en entier (la règle d'avant)", CALENDRIER,
      ': "is-mixed";', ': "is-booked";', {"marques": "un jour à trois créneaux dont UN réservé : trois marques aux"})
cible("C-3. ⛔ la case n'est plus jamais colorée, même uniforme", CALENDRIER,
      "return day.slots.every((s) => s.status === first.status)", "return day.slots.length < 0", {"marques": "un jour tout LIBRE : la case entière prend CETTE couleur, et"})
cible("C-4. ⛔ un jour sans créneau paraît libre", CALENDRIER,
      'if (!day || !first) return "is-empty";', 'if (!day || !first) return "is-available";', {"marques": "un jour sans créneau actif : ni couleur de statut, ni marque"})

# ── T — le texte pour lecteur d'écran.
cible("T-1. ⛔ le texte ne nomme que le premier créneau", CALENDRIER,
      "return `${separator}${day.slots", "return `${separator}${day.slots.slice(0, 1)", {"marques": "le texte pour lecteur d'écran nomme CHAQUE créneau et son ét"}, "insertion")
cible("T-2. ⛔ le numéro du jour se colle au premier créneau (plus de séparateur en tête)", CALENDRIER,
      "return `${separator}${day.slots", "return `${day.slots", {"marques": "le texte pour lecteur d'écran nomme CHAQUE créneau et son ét"})
cible("T-3. ⛔ les créneaux s'enchaînent sans séparateur", CALENDRIER,
      ".join(separator)}`;", '.join("")}`;', {"marques": "le texte pour lecteur d'écran nomme CHAQUE créneau et son ét"})
cible("T-4. ⛔ l'état n'est plus dit dans la langue de l'écran (le code brut)", CALENDRIER,
      "status: t(`venue.ui.calendar.status.${s.status}`)", "status: String(s.status)", {"marques": "le texte pour lecteur d'écran nomme CHAQUE créneau et son ét"})
cible("T-5. ⛔ en arabe, le nom du créneau reste en français", CALENDRIER,
      'return (i18n.language === "ar" ? meta?.nameAr : meta?.nameFr) ?? "";', 'return meta?.nameFr ?? "";', {"marques": "en arabe : les noms arabes des créneaux, le modèle et le sép"})
cible("T-6. ⛔ la case ne porte plus qu'un mot d'état, sans les créneaux", CALENDRIER,
      '<span className="sr-only">{daySummary(day)}</span>', '<span className="sr-only">{t("venue.ui.calendar.status.AVAILABLE")}</span>', {"marques": "le texte pour lecteur d'écran nomme CHAQUE créneau et son ét"})

# ── S — la feuille du Pro.
cible("S-1. ⛔ la rangée des marques ne passe plus à la ligne", THEME,
      ".cal-marks { display: flex; flex-wrap: wrap;", ".cal-marks { display: flex; flex-wrap: nowrap;", {"style": "la rangée des marques passe à la ligne : le nombre de crénea"})
cible("S-2. ⛔ la marque redéfinit son remplissage (les couleurs de la légende sont écrasées)", THEME,
      "block-size: 8px; border-color: var(--ink-2); }", "block-size: 8px; border-color: var(--ink-2); background: var(--surface); }", {"style": "une marque ne redéfinit AUCUNE couleur de remplissage : les"})
cible("S-3. ⛔ le contour des marques redevient pâle (`--line`)", THEME,
      "block-size: 8px; border-color: var(--ink-2); }", "block-size: 8px; border-color: var(--line); }", {"style": "chaque marque porte un CONTOUR qui se voit sur les quatre re"})
cible("S-4. ⛔ un week-end mixte reprend la teinte foncée de la règle partagée", THEME,
      ".cal-cell.is-weekend .cal-day.is-mixed {", ".cal-cell.is-weekend .cal-day.is-melange {", {"style": "une case MIXTE un vendredi ou un samedi garde la teinte CLAI"})
cible("S-5. ⛔ une propriété PHYSIQUE dans la rangée des marques", THEME,
      "inline-size: 100%; padding-inline: 3px;", "width: 100%; padding-inline: 3px;", {"style": "aucune propriété PHYSIQUE dans ces règles (la moitié du publ"})

# ── K — les catalogues.
cible("K-1. ⛔ le modèle français perd l'état du créneau", CATALOGUE_FR,
      '"slotState": "{name} : {status}"', '"slotState": "{name}"', {"marques": "le texte pour lecteur d'écran nomme CHAQUE créneau et son ét"})
cible("K-2. ⛔ la clé arabe du séparateur disparaît (clé renommée)", CATALOGUE_AR,
      '"slotSeparator": "، "', '"slotSeparatorX": "، "', {"marques": "en arabe : les noms arabes des créneaux, le modèle et le sép"})

# ── X — le navigateur réel (`--e2e`) : la spec `e2e/specs/r66-marques-calendrier.e2e.ts`.
cible("X-1. ⛔ (navigateur) la marque ne porte plus la couleur de son état", THEME,
      ".cal-marks > .cal-chip { flex: 1 1 8px;", ".cal-marks > .cal-chip { background: var(--surface) !important; flex: 1 1 8px;", {"e2e-r66": "E-1, E-2 — une soirée acceptée parmi trois créneaux"})
cible("X-2. ⛔ (navigateur) une case mixte repasse « Réservé » en entier", CALENDRIER,
      ': "is-mixed";', ': "is-booked";', {"e2e-r66": "E-1, E-2 — une soirée acceptée parmi trois créneaux"})
cible("X-3. ⛔ (navigateur) à 360 px, les marques ne tiennent plus sur une ligne dans la case", THEME,
      "flex: 1 1 8px; inline-size: auto;", "flex: 0 0 30px; inline-size: auto;", {"e2e-r66": "E-3 — à 360 px, en ARABE (couche éteinte)"})
cible("X-4. ⛔ (navigateur) les marques s'aplatissent jusqu'à disparaître", THEME,
      "max-inline-size: 18px; block-size: 8px;", "max-inline-size: 18px; block-size: 1px;", {"e2e-r66": "E-1, E-2 — une soirée acceptée parmi trois créneaux"})
