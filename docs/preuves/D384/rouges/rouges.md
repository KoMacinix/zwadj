# D384 — les rouges, lus contre l'état d'AVANT (beab3e0 + les deux fichiers de test seuls)

Aucun fichier de `apps/` autre que les deux tests neufs n'a été modifié au moment de ces passes ; le code de production est celui de `beab3e0`. Sorties brutes (nom d'utilisateur masqué) : `integration-sortie.txt`, `unitaire-sortie.txt`.

## Empreintes des fichiers de test joués (sha256)
- `62ef245e9951905c2f94d551853d913d7674e434494c6ce57ab137744df8d366` — `apps/api/src/venues/quote-event-date.spec.ts`
- `aa9e951d783bc3183573064dd2f2ff6e4dae48cdde3e7548e312cb9eb0c9e0bb` — `apps/api/test/int/quote-event-date.int-spec.ts`

## Unitaire (`vitest run src/venues/quote-event-date.spec.ts`, depuis `C:/…`)
`Failed to load url ./quote-event-date` — le module n'existe pas : **rouge par absence**, aucun test collecté (« no tests »), sortie 1. Ce n'est pas une morsure de la règle : c'est l'état d'avant, et le vert viendra du module.

## Intégration (`vitest run -c vitest.config.int.ts test/int/quote-event-date.int-spec.ts`, PostgreSQL réel)
`Tests 10 failed | 6 passed (16)`, sortie 1. Chaque rouge est lu en **`AssertionError`** (première ligne du bloc d'échec) :
- ROUGES (le défaut) — 10 : hier créé en 201 ; brouillon d'hier en 201 ; « un refus n'écrit rien » (la création réussit) ; 23 h 00 UTC (minuit à Alger) en 201 ; 23 h 30 UTC en 201 ; révision d'hier en 201 ; révision d'un brouillon d'hier en 201 ; « un refus de révision n'écrit rien » ; date passée + créneau inconnu en 404 (la date devrait primer) ; date passée + fiche d'un autre pro en 404 `CLIENT_RECORD_NOT_FOUND` (la date devrait primer).
- VERTS D'AVANT, GARDES D'ORDRE ET DE PÉRIMÈTRE — 6 : aujourd'hui et demain admis ; 22 h 59 min 59 s UTC admis ; date passée + salle d'un autre pro = 404 (déjà vrai, à CONSERVER) ; date passée + devis annulé = 409 (déjà vrai, à CONSERVER) ; date passée + devis d'un autre pro = 404 ; remise et conversion d'un devis déjà en base = inchangées. Ces six ne rougiront qu'à la mutation (cibles N-3 à N-6 de `neutralize-r86.py`) : ce sont les gardes contre une règle qui déborderait ou qui passerait dans le mauvais ordre.
