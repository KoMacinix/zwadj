#!/usr/bin/env python3
"""D364 — APPLIQUE le code du rang 66 sur l'arbre, après le commit des rouges. Chaque remplacement compte ses occurrences AVANT, et relit son marqueur APRÈS. CRLF préservé.
Depuis la RACINE du monorepo : python3 <ce fichier>"""
import io, json, sys
sys.stdout.reconfigure(encoding="utf-8"); sys.stderr.reconfigure(encoding="utf-8")


def lire(p):
    b = open(p, "rb").read()
    assert b.count(b"\n") == b.count(b"\r\n"), p + " : LF nu avant écriture"
    return b.decode("utf-8")


def remplacer(texte, avant, apres, marqueur, p):
    avant = avant.replace("\n", "\r\n"); apres = apres.replace("\n", "\r\n"); marqueur = marqueur.replace("\n", "\r\n")
    n = texte.count(avant)
    assert n == 1, f"{p} : ancre trouvée {n} fois : {avant[:80]!r}"
    avant_marqueur = texte.count(marqueur)
    sortie = texte.replace(avant, apres)
    assert sortie.count(marqueur) == avant_marqueur + 1, f"{p} : marqueur {avant_marqueur} -> {sortie.count(marqueur)} : {marqueur[:80]!r}"
    return sortie


def ecrire(p, texte):
    b = texte.encode("utf-8")
    assert b.count(b"\n") == b.count(b"\r\n"), p + " : LF nu après écriture"
    open(p, "wb").write(b)
    print("écrit", p, len(b), "octets")


# ── 1. venue-calendar.tsx
p = "apps/pro/src/venues/venue-calendar.tsx"
t = lire(p)
t = remplacer(t, """// relu après chaque blocage.
//
""", """// relu après chaque blocage.
//
// ── Rang 66 (D364) — ce qu'une CASE montre ───────────────────────────────────
// Une petite marque par créneau du jour, dans l'ordre reçu, à l'état de CE créneau (les couleurs de la légende) ; la case entière n'est colorée que si TOUS ses
// créneaux sont dans le même état, sinon elle reste claire et ce sont les marques qui parlent. La couleur ne parle jamais seule : le texte pour lecteur d'écran
// nomme chaque créneau et son état ; les marques sont décoratives. L'état d'un créneau vient du SERVEUR (D78), jamais d'un calcul ici.
//
""", "Rang 66 (D364) — ce qu'une CASE montre", p)

t = remplacer(t, """/** Statut du JOUR = le plus grave de ses créneaux. Même ordre de gravité que le
 *  moteur (B3) : BLOCKED > BOOKED > REQUESTED > AVAILABLE. Prendre le plus
 *  favorable ferait passer une journée déjà vendue pour libre. */
const GRAVITY = ["AVAILABLE", "REQUESTED", "BOOKED", "BLOCKED"];

function dayStatus(day: VenueAvailabilityDayDTO | undefined): string | null {
  if (!day || day.slots.length === 0) return null;
  return day.slots.reduce(
    (worst, s) => (GRAVITY.indexOf(s.status) > GRAVITY.indexOf(worst) ? s.status : worst),
    "AVAILABLE"
  );
}
""", """/** L'ordre des états dans la LÉGENDE : libre, demandé, réservé, bloqué. */
const LEGEND_ORDER = ["AVAILABLE", "REQUESTED", "BOOKED", "BLOCKED"];

/** ⛔ Rang 66 (D364) — la classe de la CASE entière : la couleur de l'état commun quand TOUS les créneaux du jour sont dans le même état ; `is-mixed` sinon (la case reste claire, les marques parlent) ;
 *  `is-empty` sans créneau. Il n'y a plus de « statut du jour le plus grave » : le prendre faisait paraître entièrement réservé un jour dont un seul créneau l'était. */
function dayClass(day: VenueAvailabilityDayDTO | undefined): string {
  const first = day?.slots[0];
  if (!day || !first) return "is-empty";
  return day.slots.every((s) => s.status === first.status) ? `${STATUS_CLASS[first.status]}` : "is-mixed";
}
""", "function dayClass(", p)

t = remplacer(t, """  const selectedDay = selected ? byDate.get(selected) : undefined;
""", """  const selectedDay = selected ? byDate.get(selected) : undefined;
  /** Le nom d'un créneau dans la langue de l'écran (le même que le détail du jour). */
  const slotName = (slotTemplateId: string): string => {
    const meta = slotsById.get(slotTemplateId);
    return (i18n.language === "ar" ? meta?.nameAr : meta?.nameFr) ?? "";
  };
  /** Rang 66 (D364, R-3) — ce qu'un lecteur d'écran lit dans la case, après son numéro : chaque créneau et son état, dans l'ordre des marques. Le séparateur ouvre le texte pour que le numéro ne se colle pas au premier créneau. */
  const daySummary = (day: VenueAvailabilityDayDTO): string => {
    const separator = t("venue.ui.calendar.slotSeparator");
    return `${separator}${day.slots
      .map((s) => t("venue.ui.calendar.slotState", { name: slotName(s.slotTemplateId), status: t(`venue.ui.calendar.status.${s.status}`) }))
      .join(separator)}`;
  };
""", "const daySummary =", p)

t = remplacer(t, """        {GRAVITY.map((status) => (""", """        {LEGEND_ORDER.map((status) => (""", "{LEGEND_ORDER.map((status) => (", p)

t = remplacer(t, """                const day = byDate.get(cell.date);
                const status = dayStatus(day);
                return (""", """                const day = byDate.get(cell.date);
                const slotsOfDay = day?.slots ?? [];
                return (""", "const slotsOfDay = day?.slots ?? [];", p)

t = remplacer(t, """                        "cal-day",
                        status ? STATUS_CLASS[status] : "is-empty",
""", """                        "cal-day",
                        dayClass(day),
""", "                        dayClass(day),\n", p)

t = remplacer(t, """                      {status && <span className="sr-only">{t(`venue.ui.calendar.status.${status}`)}</span>}
""", """                      {day && slotsOfDay.length > 0 && (
                        <>
                          <span className="sr-only">{daySummary(day)}</span>
                          {/* Décoratives : la couleur ne parle jamais seule, le texte ci-dessus dit tout (R-3). */}
                          <span className="cal-marks" aria-hidden="true">
                            {slotsOfDay.map((s) => (
                              <span key={s.slotTemplateId} className={`cal-chip ${STATUS_CLASS[s.status]}`} />
                            ))}
                          </span>
                        </>
                      )}
""", """<span className="cal-marks" aria-hidden="true">""", p)
assert "dayStatus" not in t and "GRAVITY" not in t, "reste de l'ancienne règle"
ecrire(p, t)

# ── 2. theme.css
p = "apps/pro/src/theme.css"
t = lire(p)
t = remplacer(t, """.cal-chip.is-blocked,
.cal-day.is-blocked,
.cal-cell.is-weekend .cal-day.is-blocked {
  background-image: repeating-linear-gradient(135deg, transparent 0 5px, var(--cal-hatch) 5px 6px);
}
""", """.cal-chip.is-blocked,
.cal-day.is-blocked,
.cal-cell.is-weekend .cal-day.is-blocked {
  background-image: repeating-linear-gradient(135deg, transparent 0 5px, var(--cal-hatch) 5px 6px);
}
/* Rang 66 (D364) — UNE MARQUE PAR CRÉNEAU dans la case. La marque porte la classe `.cal-chip` et sa classe d'état : ses couleurs sont celles de la légende, hachurage compris ; seule sa forme change.
   Son CONTOUR est net (`--ink-2`) parce que les quatre remplissages sont très pâles. La rangée passe à la ligne : le nombre de créneaux n'a pas de borne. Une case dont les créneaux ne sont pas tous
   dans le même état (`.is-mixed`) reste CLAIRE ; un vendredi ou un samedi mixte garde la teinte du week-end libre. */
.cal-marks { display: flex; flex-wrap: wrap; justify-content: center; gap: 2px; inline-size: 100%; padding-inline: 3px; box-sizing: border-box; }
.cal-marks > .cal-chip { flex: 1 1 8px; inline-size: auto; max-inline-size: 18px; block-size: 8px; border-color: var(--ink-2); }
.cal-cell.is-weekend .cal-day.is-mixed { background: var(--cal-weekend); }
""", ".cal-marks > .cal-chip {", p)
ecrire(p, t)

# ── 3. les catalogues : deux clés neuves sous venue.ui.calendar
NEUVES = {"fr": ('"{name} : {status}"', '", "'), "ar": ('"{name}: {status}"', '"، "')}
for langue, (modele, sep) in NEUVES.items():
    p = f"packages/i18n/messages/{langue}.json"
    t = lire(p)
    avant = json.loads(t)
    cal = avant["venue"]["ui"]["calendar"]
    assert "slotState" not in cal and "slotSeparator" not in cal
    ligne = '        "dayDetail": ' + json.dumps(cal["dayDetail"], ensure_ascii=False) + ",\n"
    neuf = ligne + f'        "slotState": {modele},\n        "slotSeparator": {sep},\n'
    t = remplacer(t, ligne, neuf, '"slotSeparator"', p)
    apres = json.loads(t)
    assert apres["venue"]["ui"]["calendar"]["slotState"] == json.loads(modele)
    assert apres["venue"]["ui"]["calendar"]["slotSeparator"] == json.loads(sep)
    del apres["venue"]["ui"]["calendar"]["slotState"], apres["venue"]["ui"]["calendar"]["slotSeparator"]
    assert apres == avant, p + " : autre chose a changé"
    ecrire(p, t)
print("code du rang 66 appliqué")
