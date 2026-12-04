# D367 — la lecture des rouges, contre le code d'avant (`HEAD` `0408d1d` + l'extension 1 : aucune ligne de code du lot ; le code d'`apps/pro` est celui de `8542546`)

Joués le 04/12/2026 à partir de 16:06:09 (heure du poste), sur secteur, RAM libre 6 886 Mo, `chrome` 0, `headless_shell` 0, aucun processus `node`, aucun port de l'e2e occupé au départ, avant tout fichier de code. Les deux fichiers de test neufs étaient déjà passés au typecheck et au lint (0). Empreintes de chaque fichier joué : en tête de chaque sortie. Sorties : `avant-pro.txt`, `avant-existants.txt`, `avant-e2e.txt`, `avant-e2e-existant.txt` (masquées) ; classement : `lecture-rouges.txt` (lecteur calibré sur sept bras).

| famille | résultat | chaque échec |
|---|---|---|
| unitaires (`booking-requests-refusal.test.tsx`, neuf) | 15 échecs, 3 passés (18) | 15 `AssertionError` (R-1 à R-15) : après la relecture, aucun message dans la ligne de la demande ; les 3 passés (G-1 à G-3) sont ce qui ne change pas (le refus de capacité dans le bandeau, effacé au geste suivant ; un geste réussi sans message) |
| existants, NON modifiés (`booking-requests-section.test`, `request-scope.test`, `a3-unexpected-responses.test`, `staff-capability-refusal.test`, `staff-capabilities-actions.test`) | 80 / 80 | verts |
| e2e (`r69-refus-visible.e2e.ts`, neuve) | 2 échecs ; « 1 passed » est la mise en chauffe | E-1 : après la relecture appliquée (le témoin est à l'écran), le message n'est NULLE PART (`getByText` expiré, reçu « element(s) not found ») — le défaut LD-13 lui-même ; E-2 : aucun message dans la ligne de la demande. Deux assertions web-first expirées, attendu et reçu lus (D323) ; avant elles, le refus 409 `BOOKING_BLOCKED_PERIOD` et le témoin ont été vus |
| e2e existante, NON modifiée (`r68-accepter-heure-ecran.e2e.ts`) | 2 passés (+ la mise en chauffe) | verte |

Les prédictions de la règle (§ 1) tiennent toutes. La liste des tests neufs a un test de plus que la lecture adverse n'en nommait : R-15 (sur « Demandes », une demande partie vers « Réservations » puis revenue), écrit avant ce jeu.
