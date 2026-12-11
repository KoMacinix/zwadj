# R-1 (5) — les fonctions qui donnent « aujourd'hui à Alger », à beab3e0

| Fonction | Fichier | Rend | Formule |
|---|---|---|---|
| `civilTodayAt(nowMs)` | `apps/api/src/venues/availability-time.ts` l. 150 | `CivilDate` (année, mois, jour) | `new Date(nowMs + OFFSET_MS)` lu en UTC, `OFFSET_MS` = `ALGERIA_UTC_OFFSET_MINUTES` × 60 000 |
| `algiersToday(now)` | `apps/api/src/documents/quote-document.service.ts` l. 27 | chaîne `AAAA-MM-JJ` | propre au PDF (date d'émission) |
| `algiersYear(maintenant)` | `apps/api/src/venues/quote-reference.ts` l. 13 | nombre (l'année seule) | `DECALAGE_ALGER_MS` = 1 h fixe, `getUTCFullYear()` |
| `algiersToday(nowMs)` | `apps/pro/src/lib/algiers-date.ts` l. 23 | chaîne | côté application Pro (hors lot) |
Quatre formules, trois dans `apps/api`. R-3 : le lot appelle `civilTodayAt` et n'en ajoute AUCUNE ; la coexistence est un défaut CROISÉ rapporté au backlog, pas corrigé ici (R-7).
