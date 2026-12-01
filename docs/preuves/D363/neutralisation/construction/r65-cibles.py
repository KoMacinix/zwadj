PURS = "apps/pro/src/venues/block-time.ts"
HOOK = "apps/pro/src/venues/availability-blocks.ts"
PANNEAU = "apps/pro/src/venues/calendar-day-blocks.tsx"
CALENDRIER = "apps/pro/src/venues/venue-calendar.tsx"
PAGE = "apps/pro/src/venues/calendar-page.tsx"
SECTION = "apps/pro/src/venues/blocks-section.tsx"
CATALOGUE_FR = "packages/i18n/messages/fr.json"
CATALOGUE_AR = "packages/i18n/messages/ar.json"

CIBLES: list[dict] = []


def cible(libelle: str, fichier: str, avant: str, apres: str, mesures: dict[str, str], genre: str = "substitution") -> None:
    """`mesures` : {nom de mesure → sous-chaîne du titre du test qui doit rougir}. Chaque mesure doit mordre.
    `genre` (D286 — chaque genre a SON arithmétique) : « substitution » = ancre 1→0 ET marqueur n→n+1 ; « insertion » = le remplacement CONTIENT l'ancre, qui doit
    donc SURVIVRE (1→1) tandis que le marqueur passe de n à n+1."""
    CIBLES.append({"libelle": libelle, "fichier": fichier, "avant": avant, "apres": apres, "mesures": mesures, "genre": genre})


A_DECOUVRIR = "?"

# ═══ LES CIBLES (rang 65, D363) — chaque garde neuve est neutralisée ; les titres se RELÈVENT par `R65_DECOUVERTE=1`, ils ne s'écrivent pas de mémoire ═══════════════════════════════════════════════════════════

# ── P — les helpers PURS d'une date (`block-time.ts`).
cible("P-1. ⛔ l'enveloppe d'une date descend sous la journée civile (plancher 1440 → 0)", PURS,
      "Math.max(1440, Math.trunc(lastEndMinutes))", "Math.max(0, Math.trunc(lastEndMinutes))", {"pur": "sans créneau, ou avec des créneaux qui finissent avant minui"})
cible("P-2. ⛔ l'enveloppe ignore la fin du dernier créneau (toujours la journée civile)", PURS,
      "const minutes = Math.max(1440, Math.trunc(lastEndMinutes));", "const minutes = 1440;", {"pur": "une soirée qui finit à 02:00 : le lendemain à 02:00"})
cible("P-3. ⛔ l'enveloppe n'avance que d'un jour (un créneau de 48 h)", PURS,
      "addDaysCivil(date, Math.floor(minutes / 1440))", "addDaysCivil(date, 1)", {"pur": "le plafond d'un créneau (48 h) : le surlendemain à minuit —"})
cible("P-4. ⛔ l'heure de fin de l'enveloppe n'est plus celle du créneau", PURS,
      "civilDateTime(addDaysCivil(date, Math.floor(minutes / 1440)), formatWallClock(minutes))", 'civilDateTime(addDaysCivil(date, Math.floor(minutes / 1440)), "00:00")', {"pur": "une soirée qui finit à 02:00 : le lendemain à 02:00"})
cible("P-5. ⛔ une période qui FINIT à minuit pile la veille touche la date (borne ouverte perdue)", PURS,
      "block.startsAt < end && block.endsAt > start", "block.startsAt < end && block.endsAt >= start", {"pur": "une période qui finit à minuit pile LA VEILLE, ou qui commen"})
cible("P-6. ⛔ une période qui COMMENCE à la fin de l'enveloppe touche la date (borne ouverte perdue)", PURS,
      "block.startsAt < end && block.endsAt > start", "block.startsAt <= end && block.endsAt > start", {"pur": "une période qui finit à minuit pile LA VEILLE, ou qui commen"})
cible("P-7. ⛔ toute période touche toute date (le filtre ne filtre plus)", PURS,
      "blocks.filter((block) => block.startsAt < end && block.endsAt > start)", "blocks.filter(() => end > start)", {"pur": "une période qui finit à minuit pile LA VEILLE, ou qui commen"})
cible("P-8. ⛔ une journée exacte ne la couvre plus (borne de début stricte)", PURS,
      'block.startsAt <= civilDateTime(date, "00:00")', 'block.startsAt < civilDateTime(date, "00:00")', {"pur": "exactement la journée"})
cible("P-9. ⛔ une journée exacte ne la couvre plus (borne de fin stricte)", PURS,
      'block.endsAt >= civilDateTime(addDaysCivil(date, 1), "00:00")', 'block.endsAt > civilDateTime(addDaysCivil(date, 1), "00:00")', {"pur": "exactement la journée"})
cible("P-10. ⛔ une journée exacte DÉPASSE la journée (borne de début)", PURS,
      'block.startsAt < civilDateTime(date, "00:00") ||', 'block.startsAt <= civilDateTime(date, "00:00") ||', {"pur": "exactement la journée"})
cible("P-11. ⛔ une journée exacte DÉPASSE la journée (borne de fin)", PURS,
      '|| block.endsAt > civilDateTime(addDaysCivil(date, 1), "00:00");', '|| block.endsAt >= civilDateTime(addDaysCivil(date, 1), "00:00");', {"pur": "exactement la journée"})

# ── A — le crochet COMMUN (`availability-blocks.ts`), que « Ma salle » et le Calendrier emploient tous deux.
cible("A-1. ⛔ le motif vide part en chaîne vide au lieu de `null`", HOOK,
      'reason: draft.reason.trim() === "" ? null : draft.reason.trim()', 'reason: draft.reason.trim() + ""', {"panneau": "bloquer : la charge utile de la JOURNÉE ENTIÈRE, sans motif"})
cible("A-2. ⛔ une création réussie ne rappelle plus l'appelant", HOOK,
      "onCreated?.();", "void 0;", {"panneau": "bloquer : la charge utile de la JOURNÉE ENTIÈRE, sans motif"})
cible("A-3. ⛔ la période créée n'entre pas dans la liste affichée", HOOK,
      "setBlocks((current) => [...(current ?? []), created].sort((a, b) => a.startsAt.localeCompare(b.startsAt)));", "void created;", {"panneau": "bloquer : la charge utile de la JOURNÉE ENTIÈRE, sans motif"})
cible("A-4. ⛔ la période levée reste dans la liste affichée", HOOK,
      "setBlocks((current) => (current ?? []).filter((b) => b.id !== block.id));", "void block;", {"panneau": "débloquer : la boîte de « Ma salle », « Annuler » ne change"})
cible("A-5. ⛔ une levée réussie ne rappelle plus l'appelant", HOOK,
      "onLifted?.();", "void 0;", {"panneau": "débloquer : la boîte de « Ma salle », « Annuler » ne change"})
cible("A-6. ⛔ une levée refusée ne referme plus la boîte (le rappel de fin manque dans le refus)", HOOK,
      "      setError(toMessage(cause));\n      onSettled?.();", "      setError(toMessage(cause));\n      void 0;", {"panneau": "un 403 de capacité à la LEVÉE : le r"})
cible("A-7. ⛔ un refus de création n'affiche rien", HOOK,
      "      setError(toMessage(cause));\n    } finally {", "      void cause;\n    } finally {", {"panneau": "un jour RÉSERVÉ : 409 « cette périod"})
cible("A-8. ⛔ une lecture en échec n'affiche rien", HOOK,
      "        setError(toMessageRef.current(cause));\n        setBlocks([]);", "        void cause;\n        setBlocks([]);", {"panneau": "la LECTURE des blocages du jour en é"})
cible("A-9. ⛔ la garde de forme d'une liste du réseau disparaît (D120)", HOOK,
      "setBlocks(Array.isArray(rows) ? rows : [])", "setBlocks(rows)", {"panneau": "le panneau ne tombe pas : « aucune période bloquée ce jour »"})
cible("A-10. ⛔ le brouillon par défaut n'est plus « journées entières »", HOOK,
      '  allDay: true,\n  reason: ""', '  allDay: false,\n  reason: ""', {"panneau": "bloquer : la charge utile de la JOURNÉE ENTIÈRE, sans motif"})
cible("A-11. ⛔ une période de journées entières ne se relit plus « du 3 au 10 »", HOOK,
      "if (isWholeDays(block.startsAt, block.endsAt)) {", "if (block.startsAt.length < 0) {", {"section": "un blocage de journées entières se relit « du 3 au 10 », pas", "panneau": "débloquer : la boîte de « Ma salle », « Annuler » ne change"})
cible("A-12. ⛔ une journée seule se relit « du X au X »", HOOK,
      "return first === last ? first : t(", "return t(", {"panneau": "débloquer : la boîte de « Ma salle », « Annuler » ne change"})

# ── C — le PANNEAU du jour (`calendar-day-blocks.tsx`).
cible("C-1. ⛔ « Bloquer cette date » est offert sur un jour déjà bloqué en entier", PANNEAU,
      "const covered = touching.some((block) => coversWholeDay(block, date));", "const covered = touching.some((block) => coversWholeDay(block, date) && block.id === \"\");", {"panneau": "bloquer : la charge utile de la JOURNÉE ENTIÈRE, sans motif"})
cible("C-2. ⛔ le geste est offert AVANT la fin de la lecture", PANNEAU,
      "{blocks !== null && !covered && (", "{!covered && (", {"panneau": "⛔ changer de jour : le panneau du nouveau jour lit SA liste"})
cible("C-3. ⛔ « Bloquer cette date » ne suit plus la ligne de l'agenda (écrire)", PANNEAU,
      '<StaffOnly access="venue.createAvailabilityBlock">', '<StaffOnly access="nav.dashboard">', {"panneau": "la table refuse d'écrire l'a"})
cible("C-4. ⛔ « Débloquer » ne suit plus la ligne de l'agenda (écrire)", PANNEAU,
      '<StaffOnly access="venue.deleteAvailabilityBlock">', '<StaffOnly access="nav.dashboard">', {"panneau": "la table refuse d'écrire l'a"})
cible("C-5. ⛔ la confirmation d'une période plus large garde le texte d'une journée seule", PANNEAU,
      "exceedsDay(confirming, date)", "(confirming.id === \"\")", {"panneau": "⛔ la levée d'une période qui DÉPASSE le jour le DIT dans la"})
cible("C-6. ⛔ la confirmation d'une journée seule dit « période plus large »", PANNEAU,
      "exceedsDay(confirming, date)", "(confirming.id !== \"\")", {"panneau": "débloquer : la boîte de « Ma salle », « Annuler » ne change"})
cible("C-7. ⛔ le panneau liste TOUS les blocages reçus, pas ceux qui touchent la date", PANNEAU,
      "blocksTouchingDay(blocks, date, lastEndMinutes)", "blocks.slice()", {"panneau": "une période d'un AUTRE jour n'est pas listée : « aucune péri"})
cible("C-8. ⛔ « Bloquer cette date » ne relit plus la disponibilité", PANNEAU,
      "void create(emptyDraft(date), onChanged)", "void create(emptyDraft(date))", {"panneau": "bloquer : la charge utile de la JOURNÉE ENTIÈRE, sans motif"})
cible("C-9. ⛔ « Débloquer » ne relit plus la disponibilité", PANNEAU,
      "void lift(confirming, onChanged, () => setConfirming(null))", "void lift(confirming, undefined, () => setConfirming(null))", {"panneau": "débloquer : la boîte de « Ma salle », « Annuler » ne change"})
cible("C-10. ⛔ la boîte de levée ne se referme plus après un refus", PANNEAU,
      "void lift(confirming, onChanged, () => setConfirming(null))", "void lift(confirming, onChanged)", {"panneau": "un 403 de capacité à la LEVÉE : le r"})
cible("C-11. ⛔ la phrase d'invite est la même quand la table refuse d'écrire l'agenda", PANNEAU,
      't(can("venue.createAvailabilityBlock") ? "venue.ui.calendar.blockHint"', 't(true ? "venue.ui.calendar.blockHint"', {"panneau": "la table refuse d'écrire l'a"})
cible("C-12. ⛔ l'attente de la lecture ne se dit pas", PANNEAU,
      '{blocks === null && <p className="field-hint">{t("venue.ui.blocks.loading")}</p>}', "{blocks === null && null}", {"panneau": "⛔ changer de jour : le panneau du nouveau jour lit SA liste"})
cible("C-13. ⛔ le panneau n'est plus une région nommée « Périodes bloquées »", PANNEAU,
      "aria-labelledby={titleId}", "data-titre={titleId}", {"panneau": "sur un jour libre : « Bloquer cette date », sous « Périodes"})
cible("C-14. ⛔ « aucune période bloquée ce jour » ne se dit pas", PANNEAU,
      "{blocks !== null && touching.length === 0 && ", "{blocks !== null && touching.length === 99 && ", {"panneau": "sur un jour libre : « Bloquer cette date », sous « Périodes"})

# ── V — le CALENDRIER (`venue-calendar.tsx`) et sa page.
cible("V-1. ⛔ S-349 — le geste est actif par défaut (le parcours « Nouvelle réservation » l'aurait)", CALENDRIER,
      "blocking = false", "blocking = true", {"panneau": "au choix de la date d'un devis : ni « Bloquer cette date »,"})
cible("V-2. ⛔ S-350 — un rechargement remet le jour choisi à zéro", CALENDRIER,
      "if (!piloted && !isReload) setOwnSelected(null);", "if (!piloted) setOwnSelected(null);", {"panneau": "bloquer : la charge utile de la JOURNÉE ENTIÈRE, sans motif"})
cible("V-3. ⛔ S-350 — le rechargement n'est plus une dépendance de la lecture", CALENDRIER,
      "  }, [venueId, venues, cursor, t, piloted, reloadTick]);", "  }, [venueId, venues, cursor, t, piloted]);", {"panneau": "bloquer : la charge utile de la JOURNÉE ENTIÈRE, sans motif"})
cible("V-4. ⛔ le panneau ne sait plus faire relire la disponibilité", CALENDRIER,
      "onChanged={reload}", "onChanged={() => undefined}", {"panneau": "bloquer : la charge utile de la JOURNÉE ENTIÈRE, sans motif"})
cible("V-5. ⛔ le panneau ignore la fin du dernier créneau (minuit franchi)", CALENDRIER,
      "lastEndMinutes={lastEndMinutes}", "lastEndMinutes={0}", {"panneau": "⛔ minuit franchi : le blocage de la JOURNÉE SUIVANTE est lis"})
cible("V-6. ⛔ le panneau garde l'état d'un jour à l'autre (plus de clé par jour)", CALENDRIER,
      "key={`${venueId}:${selectedDay.date}`}", 'key="jour"', {"panneau": "⛔ changer de jour : le panneau du nouveau jour lit SA liste"})
cible("V-7. ⛔ la phrase d'invite ne se dit jamais", CALENDRIER,
      "blocking ? <BlockingHint /> :", "false ? <BlockingHint /> :", {"panneau": "la vraie table : l'indice «"})
cible("V-8. ⛔ S-349 — le panneau est monté sans le paramètre `blocking`", CALENDRIER,
      "{blocking && selectedDay && montreCreneaux && (", "{selectedDay && montreCreneaux && (", {"panneau": "au choix de la date d'un devis : ni « Bloquer cette date »,"})
cible("V-9. ⛔ la page « Calendrier » n'active plus le geste", PAGE,
      "venueId={venue.id} blocking />", "venueId={venue.id} />", {"panneau": "sur un jour libre : « Bloquer cette date », sous « Périodes"})

# ── S — le volet de « Ma salle » (`blocks-section.tsx`), que le crochet commun ne doit pas avoir changé.
cible("S-1. ⛔ le formulaire de « Ma salle » ne se referme plus après un blocage", SECTION,
      "      setOpen(false);\n      setDraft(emptyDraft(window.from));", "      void 0;\n      setDraft(emptyDraft(window.from));", {"panneau": "« Journées entières, du 15 au 15 » dans le volet de « Ma sal"})
cible("S-2. ⛔ la boîte de levée de « Ma salle » ne se referme plus", SECTION,
      "void lift(block, undefined, () => setConfirming(null));", "void lift(block);", {"panneau": "« Ma salle », sur le crochet commun, lève toujours une pério"})

# ── K — les catalogues.
cible("K-1. ⛔ « Bloquer cette date » n'est plus le mot de Ko", CATALOGUE_FR,
      '"blockDay": "Bloquer cette date"', '"blockDay": "Bloquer"', {"panneau": "« Bloquer cette date » et « Débloquer » sont les mots écrits"})
cible("K-2. ⛔ la phrase de lecture redit « les blocages se posent depuis la fiche » (FR)", CATALOGUE_FR,
      '"readOnly": "Vue de lecture. Les prix se règlent depuis les créneaux."', '"readOnly": "Vue de lecture. Les blocages se posent depuis la fiche de la salle."', {"panneau": "⛔ la phrase de lecture ne dit plus que « les blocages se pos"})
cible("K-3. ⛔ la phrase de lecture redit « فترات الحجب من صفحة القاعة » (AR)", CATALOGUE_AR,
      '"readOnly": "عرض للقراءة فقط. تُضاف الأسعار من الفترات."', '"readOnly": "عرض للقراءة فقط. تُضاف فترات الحجب من صفحة القاعة، والأسعار من الفترات."', {"panneau": "⛔ la phrase de lecture ne dit plus que « les blocages se pos"})
cible("K-4. ⛔ la clé arabe de l'invite disparaît (clé renommée)", CATALOGUE_AR,
      '"blockHint": "اختر', '"blockHintX": "اختر', {"panneau": "« Bloquer cette date » et « Débloquer » sont les mots écrits"})
cible("K-5. ⛔ le gabarit de la confirmation d'une période plus large perd son `{range}`", CATALOGUE_FR,
      "Ce blocage couvre {range}.", "Ce blocage couvre {plage}.", {"panneau": "⛔ la levée d'une période qui DÉPASSE le jour le DIT dans la"})

# ── X — le navigateur réel (`--e2e`) : la spec `e2e/specs/r65-blocage-calendrier.e2e.ts`.
cible("X-1. ⛔ (navigateur) la page « Calendrier » n'active plus le geste", PAGE,
      "venueId={venue.id} blocking />", "venueId={venue.id} />", {"e2e-r65": "D-1 — l'EMPLOYÉ bloque"})
cible("X-2. ⛔ (navigateur) le blocage ne fait plus relire la disponibilité : le jour ne se lit plus « Bloqué »", CALENDRIER,
      "onChanged={reload}", "onChanged={() => undefined}", {"e2e-r65": "D-1 — l'EMPLOYÉ bloque"})
cible("X-3. ⛔ (navigateur) la levée ne fait plus relire la disponibilité : le jour reste « Bloqué »", PANNEAU,
      "void lift(confirming, onChanged, () => setConfirming(null))", "void lift(confirming, undefined, () => setConfirming(null))", {"e2e-r65": "D-4 — la couche ÉTEINTE"})
cible("X-4. ⛔ (navigateur) « Bloquer cette date » reste offert sur un jour déjà bloqué", PANNEAU,
      "const covered = touching.some((block) => coversWholeDay(block, date));", "const covered = false;", {"e2e-r65": "D-4 — la couche ÉTEINTE"})
