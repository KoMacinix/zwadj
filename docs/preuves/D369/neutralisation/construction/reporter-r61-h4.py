# D369 — SECOND report dans `neutralisation/neutralize-r61.py` (déclaré : extension 9 de la table d'ouverture) — module d'édition pour `appliquer.py remplacer`.
# MESURÉ à la reprise de `r61` (`docs/preuves/D369/neutralisation/reprise-r61/r61-e2e.txt`) : 98 sur 99, H-4 MUETTE — sa mesure `menu` MORD (K-16 n'est plus appelé), sa mesure du NAVIGATEUR (`e2e-r61`, E-1)
# reste VERTE. Raison : depuis (A) (rang 71), `POST /auth/logout` ferme lui-même la session du membre présentée, par `LOGOUT` — E-1 vérifie exactement cette fin ; sauter K-16 ne change donc plus rien que le
# navigateur voie. C'est la mesure de ce que la consigne demandait de dire (R-5) : « K-16 d'abord » est devenu REDONDANT pour la sécurité ; il est gardé (S-303). Une mutation devenue ÉQUIVALENTE pour une
# mesure se RETIRE PAR ÉCRIT (AGENTS.md, D325) : la mesure `e2e-r61` de H-4 est retirée ; la mesure `menu` (l'ordre « K-16 PUIS la déconnexion du compte ») reste et mord.
FICHIER = "neutralisation/neutralize-r61.py"
REMPLACEMENTS = [
(
"""      {"menu": "« Quitter ce poste » : K-16 PUIS la déconnexion du compte (ME-15)", "e2e-r61": "E-1 — couche allumée"})""",
"""      # ⛔ rang 71 (D369) : la mesure du navigateur (`e2e-r61`, E-1) est RETIRÉE — depuis (A), `/auth/logout` termine lui-même la session du membre par `LOGOUT`, la mutation y est ÉQUIVALENTE (mesuré : la
      # reprise de r61, H-4 muette par elle seule) ; « K-16 d'abord » reste gardé par la mesure unitaire (S-303, R-5 : redondant pour la sécurité, gardé).
      {"menu": "« Quitter ce poste » : K-16 PUIS la déconnexion du compte (ME-15)"})"""
),
]
