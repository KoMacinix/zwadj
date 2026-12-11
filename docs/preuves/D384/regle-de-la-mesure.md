# D384 — règle de la mesure (écrite avant la mesure)
1. Les mesures d'avant se prennent sur `beab3e0`, sans rien modifier de `apps/`, `packages/`, `e2e/`.
2. Le défaut (R-1 (1)) se reproduit par un test d'intégration sur PostgreSQL réel (base jetable de `test:int`) : horloge figée, fuseau du processus épinglé, une création, une révision, un brouillon datés d'hier à Alger. Attendu avant le code : 201 les trois fois (le défaut). Les tests s'écrivent comme ils doivent PASSER après (400) : leur échec d'avant est le rouge, lu en `AssertionError`.
3. Chaque fichier de test joué porte son empreinte sha256 dans la pièce de rouge. La sortie est lue (première ligne du bloc d'échec), pas seulement le code de sortie (D304, D305).
4. Les dénombrements (tests dépendants de l'horloge) se font par `grep` ET se confrontent au système : tout fichier qui pose `/quotes` ou `/revise` dans `apps/api/test`, `apps/api/src`, `apps/pro/src`, `e2e/specs` est examiné un à un, et le total imprimé accompagne le détail (D290, D295).
5. `python` sur ce poste (S-540). Secteur exigé (R-9, D340).
