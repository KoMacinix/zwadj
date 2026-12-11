#!/usr/bin/env bash
# D381 - controle de fin de lot (D288, D328, D334), depuis la racine : bash docs/preuves/D381/outils/controle-fin-de-lot.sh [avant-clotures]
# Piece, jamais un instrument (D291) : adaptation de docs/preuves/D380/outils/controle-fin-de-lot.sh a un lot dont le code de test est la spec de garde et le harnais de la campagne.
# Chaque condition imprime le MESURE et l'ATTENDU (D290) ; le bilan COMPTE les conditions manquees. SHA local = SHA distant : releve APRES la poussee.
# Argument `avant-clotures` (consigne du rang 83) : joue AVANT les ecritures d'autorite ; les conditions qui portent sur les .md d'autorite s'impriment « non encore ecrit » et ne comptent pas.
DEP=0f011bf4f9b7b6ba102f2368851fa471821a5838
T=docs/preuves/D381/table-ouverture.md
SPEC=e2e/specs/d265-socket-perimee.e2e.ts
HARN=neutralisation/neutralize-r45.py
MODE="${1:-final}"
KO=0
ok() { if [ "$1" = "$2" ]; then echo "  ✓ $3 : $1 (attendu $2)"; else echo "  ✗ $3 : $1 (attendu $2)"; KO=$((KO+1)); fi; }
LISTE=$(git rev-list --first-parent --reverse $DEP..HEAD)
pos() { echo "$LISTE" | grep -n "^$1" | cut -d: -f1; }
premier_touchant() { for c in $LISTE; do git show --name-only --format= $c | grep -qxF "$1" && { echo $c; return; }; done; }
echo "D381 - controle de fin de lot ($MODE) · $(date '+%d/%m/%Y %H:%M:%S') · HEAD $(git rev-parse HEAD)"
echo "== les commits du lot (--first-parent) : $(echo "$LISTE" | wc -l | tr -d ' ')"
git log --first-parent --reverse --format='  %h %s' $DEP..HEAD | cut -c1-150
echo "== 1. le premier commit du lot ne contient que la table"
PREMIER=$(echo "$LISTE" | head -1)
ok "$(git show --name-only --format= $PREMIER | tr '\n' ' ' | sed 's/ $//')" "$T" "fichiers de ${PREMIER:0:7}"
echo "== 2. tout fichier du diff est declare par un chemin COMPLET de la table (extensions comprises)"
N=0; ND=0
for f in $(git diff --name-only $DEP..HEAD); do N=$((N+1)); grep -qF "$f" $T || { echo "    non declare : $f"; ND=$((ND+1)); }; done
ok "$ND" "0" "fichiers non declares sur $N examines"
echo "== 3. le perimetre hors docs : la spec de garde et le harnais de la campagne, rien d'autre"
ok "$(git diff --name-only $DEP..HEAD | grep -v '^docs/' | grep -vE '^(ZWADJ_CONTINUITE|ZWADJ_BACKLOG|AGENTS)\.md$' | sort | tr '\n' ' ' | sed 's/ $//')" "$SPEC $HARN" "fichiers hors docs et hors autorites"
ok "$(git diff --name-only $DEP..HEAD | grep -cE '^(apps|packages)/|prisma|migration|^e2e/fixtures/|^e2e/playwright\.config\.ts$')" "0" "aucun fichier de production, aucun harnais e2e (fixtures), aucune config, aucune migration"
echo "== 4. l'ordre"
LA=$(premier_touchant docs/preuves/D381/lecture-adverse/lecture-adverse.md)
CO=$(premier_touchant docs/preuves/D381/consigne.md)
RM=$(premier_touchant docs/preuves/D381/regle-mesure.md)
RP=$(premier_touchant docs/preuves/D381/regle-portes.md)
M1=$(premier_touchant docs/preuves/D381/mesure-avant/campagne-r45-avant.txt)
MX=$(premier_touchant docs/preuves/D381/mesure-avant/matrice/matrice-sortie.txt)
BR=$(premier_touchant docs/preuves/D381/mesure-avant/matrice/bras.mjs)
CC=$(premier_touchant docs/preuves/D381/mesure-avant/conclusion.md)
RG=$(premier_touchant docs/preuves/D381/mesure-avant/campagne-r45-avant-empreintes.txt)
TE=$(premier_touchant $SPEC)
HA=$(premier_touchant $HARN)
MD=""; for c in $LISTE; do git show --name-only --format= $c | grep -qE '^(ZWADJ_CONTINUITE|ZWADJ_BACKLOG|AGENTS)\.md$' && { MD=$c; break; }; done
AA=$(premier_touchant docs/preuves/D381/audit-secrets-d381a.txt)
AP=$(premier_touchant docs/preuves/D381/mesure-apres/campagne-r45-apres.txt)
PT=$(premier_touchant docs/preuves/D381/portes/_index.txt)
ok "$([ $(pos $RM) -lt $(pos $M1) ] && echo oui || echo non)" "oui" "regle de la mesure (${RM:0:7}) avant la premiere mesure (${M1:0:7})"
ok "$([ $(pos $BR) -lt $(pos $MX) ] && echo oui || echo non)" "oui" "l'instrument de la matrice (${BR:0:7}) fige AVANT sa passe (${MX:0:7})"
ok "$([ $(pos $CC) -lt $(pos $TE) ] && echo oui || echo non)" "oui" "la mesure d'avant (conclusion ${CC:0:7}) commitee AVANT le premier fichier de test modifie (${TE:0:7})"
ok "$([ $(pos $RG) -lt $(pos $TE) ] && echo oui || echo non)" "oui" "D334 item 5 : les rouges joues (${RG:0:7}) AVANT le premier commit de code (${TE:0:7})"
ok "$([ $(pos $TE) -lt $(pos $AP) ] && echo oui || echo non)" "oui" "le code (${TE:0:7}) avant les pieces d'apres (${AP:0:7})"
ok "$([ $(pos $HA) -lt $(pos $AP) ] && echo oui || echo non)" "oui" "le harnais de campagne modifie (${HA:0:7}) avant les pieces d'apres"
ok "$(for c in $(git log --first-parent --reverse --format=%H $DEP..HEAD -- $SPEC $HARN); do git show --name-only --format= $c; done | grep -v '^$' | sort -u | tr '\n' ' ' | sed 's/ $//')" "$SPEC $HARN" "les commits de code ne touchent que la spec et le harnais de la campagne"
ok "$([ $(pos $AA) -le $(pos $CC) ] && echo oui || echo non)" "oui" "l'audit (a) (${AA:0:7}) commite avec ou avant les pieces de la mesure d'avant"
if [ -n "$PT" ]; then ok "$([ $(pos $RP) -lt $(pos $PT) ] && echo oui || echo non)" "oui" "regle des portes (${RP:0:7}) avant les portes (${PT:0:7})"; else echo "  (portes non encore versees)"; fi
if [ -n "$MD" ]; then
  ok "$([ $(pos $LA) -lt $(pos $MD) ] && echo oui || echo non)" "oui" "lecture adverse (${LA:0:7}) avant le premier .md d'autorite (${MD:0:7})"
  ok "$([ $(pos $CO) -lt $(pos $MD) ] && echo oui || echo non)" "oui" "consigne versee (${CO:0:7}) avant le premier .md d'autorite"
  ok "$(git show --name-only --format= $MD | tr '\n' ' ' | sed 's/ $//')" "ZWADJ_CONTINUITE.md" "la premiere ecriture d'autorite est SEULE"
  ok "$(git show $MD | grep -c '^+⛔ \*\*ARBITRÉ PAR KO — LE RANG 83 (D381)\*\*')" "1" "elle porte l'arbitrage du rang 83"
  ok "$(git show $(git rev-parse $MD~1) | grep -c '^+⛔ \*\*ARBITRÉ PAR KO — LE RANG 83 (D381)\*\*')" "0" "calibration, bras negatif : le commit d'avant ne l'ouvre pas"
else
  echo "  (ecritures d'autorite : non encore ecrites — mode $MODE ; elles se verifieront au controle final)"
  ok "$([ $(pos $LA) -lt $(echo "$LISTE" | wc -l) ] && echo oui || echo non)" "oui" "la lecture adverse (${LA:0:7}) est deja commitee"
fi
echo "== 5. les extensions de la table : chacune SEULE (attendu : toutes ; les ecarts sont ECRITS au rapport, pas masques)"
SEULES=0; TOT=0
for EXT in $(git log --first-parent --format=%H -- $T | tac | tail -n +2); do TOT=$((TOT+1)); [ "$(git show --name-only --format= $EXT | tr '\n' ' ' | sed 's/ $//')" = "$T" ] && SEULES=$((SEULES+1)) || echo "    ecart : ${EXT:0:7} ne contient pas que la table"; done
ok "$SEULES" "$TOT" "extensions (commits qui touchent la table apres le premier) SEULES"
echo "== 6. la table recopiee dans ZWADJ_CONTINUITE.md est identique a la table finale"
if [ -n "$MD" ] && [ "$MODE" != "avant-clotures" ]; then
  git show HEAD:docs/preuves/D381/table-ouverture.md | tr -d '\r' > "${TMPDIR:-/tmp}/d381-table.txt"
  tr -d '\r' < ZWADJ_CONTINUITE.md | awk '/TABLE D.OUVERTURE DU RANG 83 \(D381\)/{f=1} f&&/^~~~~markdown$/{g=1;next} g&&/^~~~~$/{exit} g' > "${TMPDIR:-/tmp}/d381-table-recopiee.txt"
  ok "$(cmp -s "${TMPDIR:-/tmp}/d381-table.txt" "${TMPDIR:-/tmp}/d381-table-recopiee.txt" && echo identique || echo different)" "identique" "table recopiee (lignes $(wc -l < "${TMPDIR:-/tmp}/d381-table-recopiee.txt" | tr -d ' ') contre $(wc -l < "${TMPDIR:-/tmp}/d381-table.txt" | tr -d ' '))"
else
  echo "  (non encore applicable : la table se recopie aux ecritures de cloture)"
fi
echo "== 7. bilan : $KO condition(s) manquee(s)"
echo "== 8. l'arbre"
ok "$(git status --short | wc -l | tr -d ' ')" "0" "lignes de git status --short"
ok "$(git stash list | wc -l | tr -d ' ')" "0" "stash"
exit $KO
