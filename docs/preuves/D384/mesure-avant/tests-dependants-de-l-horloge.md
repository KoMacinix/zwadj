# R-1 (4) — les tests qui créent ou révisent un devis avec une date écrite à la main (liste COMPTÉE), à beab3e0

Examinés un à un : tout fichier qui nomme `/quotes`, `/revise`, `QuotesService` ou `quotes.service` dans `apps/api/test/int` (6 fichiers), `apps/api/src/**/*.spec.ts` et `*.test.ts` (5 : `quotes.service.spec.ts`, `quote-store.prisma.spec.ts`, `client-record-writes.spec.ts`, `staff-source-guards.spec.ts`, `booking-notification-input.spec.ts`), `apps/pro/src` (10), `e2e/specs` (10) = **31 fichiers examinés**.

## Dépendants de l'horloge APRÈS la règle (à changer DANS ce lot) — 5 fichiers
| Fichier | Date écrite | Pourquoi dépendant |
|---|---|---|
| `apps/api/test/int/quotes.int-spec.ts` | `EVENT_DATE = "2027-09-18"` (création/révision) | refusé dès le 19/09/2027 ; déjà dans la table des échéances du backlog |
| `apps/api/test/int/quote-numbering.int-spec.ts` | `EVENT_DATE = "2027-09-18"` | idem ; ses horloges figées (31/12/2026) restent AVANT cette date |
| `apps/api/test/int/quote-document.int-spec.ts` | `EVENT_DATE = "2027-09-18"` (création/révision) | idem ; sa date `"2026-12-04"` (l. 525) est une fixture de PDF, non touchée |
| `apps/api/test/int/quote-promote-actor.int-spec.ts` | `EVENT_DATE = "2027-09-18"` | idem |
| `apps/api/src/venues/quotes.service.spec.ts` | `CORPS.eventDate = "2027-05-12"` (l. 330, 643) | le service lira l'horloge : le spec doit la figer |

## Non dépendants — 26 fichiers
- `apps/api/test/int/client-record-audit.int-spec.ts` : `dateEvenement()` = maintenant + 120 jours (dérivée de l'horloge). `apps/api/test/int/staff-capabilities.int-spec.ts` : aucune date de devis.
- `apps/api/src/venues/quote-store.prisma.spec.ts` : teste l'ADAPTATEUR, qui reçoit une date déjà construite ; ne passe pas par le service. `client-record-writes.spec.ts`, `staff-source-guards.spec.ts`, `booking-notification-input.spec.ts` : gardes de SOURCE ou de forme, aucune création de devis ; ⚠ les deux premières LISENT des sources et peuvent rougir sur une ligne neuve de `quotes.service.ts` — la porte `test` le dira (extension conditionnelle de la table).
- `apps/pro/src` (10 fichiers dont `quotes-section.test.tsx`, `walkin-journey.test.tsx`, `walkin-draft.test.tsx`) : le serveur y est un double qui n'applique aucune règle de date ; aucune de leurs valeurs attendues ne bouge. (Le test d'écran du refus est NEUF.)
- `e2e/specs` (10 fichiers) : r64 à r69 dérivent leurs dates de l'horloge (`jour(decalage)` avec décalages 8 à 14 pour les devis ; `jour(0)` ne sert qu'au calcul de mois, pas à une date de devis) ; r33, r41, r43, r49 prennent leur date du serveur ou du calendrier (r49 calcule un vendredi futur).
Total : 5 + 26 = 31 ✓ (le détail et le total s'impriment côte à côte, D290).
