#!/usr/bin/env bash
# D378 - controle de fin de lot (D288, D328, D334), depuis la racine : bash docs/preuves/D378/outils/controle-fin-de-lot.sh
# Piece, jamais un instrument (D291) : adaptation de docs/preuves/D377/outils/controle-fin-de-lot.sh a un lot de TEST sans code de production.
# Chaque condition imprime le MESURE et l'ATTENDU (D290) ; le bilan COMPTE les conditions manquees. SHA local = SHA distant : releve APRES la poussee.
DEP=ae8db98632a26bad671fecfec73b5eecf7ca13cb
T=docs/preuves/D378/table-ouverture.md
TEST=apps/client/src/components/account/account-settings-view.test.tsx
KO=0
ok() { if [ "$1" = "$2" ]; then echo "  ✓ $3 : $1 (attendu $2)"; else echo "  ✗ $3 : $1 (attendu $2)"; KO=$((KO+1)); fi; }
LISTE=$(git rev-list --first-parent --reverse $DEP..HEAD)
pos() { echo "$LISTE" | grep -n "^$1" | cut -d: -f1; }
premier_touchant() { for c in $LISTE; do git show --name-only --format= $c | grep -qxF "$1" && { echo $c; return; }; done; }
echo "D378 - controle de fin de lot · $(date '+%d/%m/%Y %H:%M:%S') · HEAD $(git rev-parse HEAD)"
echo "== les commits du lot (--first-parent) : $(echo "$LISTE" | wc -l | tr -d ' ')"
git log --first-parent --reverse --format='  %h %s' $DEP..HEAD | cut -c1-150
echo "== 1. le premier commit du lot ne contient que la table"
PREMIER=$(echo "$LISTE" | head -1)
ok "$(git show --name-only --format= $PREMIER | tr '\n' ' ' | sed 's/ $//')" "$T" "fichiers de ${PREMIER:0:7}"
echo "== 2. tout fichier du diff est declare par un chemin COMPLET de la table (extensions comprises)"
N=0; ND=0
for f in $(git diff --name-only $DEP..HEAD); do N=$((N+1)); grep -qF "$f" $T || { echo "    non declare : $f"; ND=$((ND+1)); }; done
ok "$ND" "0" "fichiers non declares sur $N examines"
echo "== 3. le perimetre hors docs : le seul fichier de code est le test"
ok "$(git diff --name-only $DEP..HEAD | grep -v '^docs/' | grep -vE '^(ZWADJ_CONTINUITE|ZWADJ_BACKLOG|AGENTS)\.md$' | tr '\n' ' ' | sed 's/ $//')" "$TEST" "fichiers hors docs et hors autorites"
ok "$(git diff --name-only $DEP..HEAD | grep -cE '^(apps/(api|pro)|packages|e2e|neutralisation)/|bookings-section\.tsx|visit-bookings-section\.tsx|test-setup\.ts|vitest\.config')" "0" "aucun fichier de production, de harnais, de la garde console ni de configuration"
echo "== 4. l'ordre"
LA=$(premier_touchant docs/preuves/D378/lecture-adverse/lecture-adverse.md)
CO=$(premier_touchant docs/preuves/D378/consigne.md)
RM=$(premier_touchant docs/preuves/D378/regle-mesure.md)
RP=$(premier_touchant docs/preuves/D378/regle-portes.md)
M1=$(premier_touchant docs/preuves/D378/mesures/avant/S1-01.txt)
CC=$(premier_touchant docs/preuves/D378/mesures/avant/conclusion.md)
TE=$(premier_touchant $TEST)
MD=""; for c in $LISTE; do git show --name-only --format= $c | grep -qE '^(ZWADJ_CONTINUITE|ZWADJ_BACKLOG|AGENTS)\.md$' && { MD=$c; break; }; done
AA=$(premier_touchant docs/preuves/D378/audit-secrets-d378a.txt)
AP=$(premier_touchant docs/preuves/D378/mesures/apres/S3-05.txt)
ok "$([ $(pos $LA) -lt $(pos $MD) ] && echo oui || echo non)" "oui" "lecture adverse (${LA:0:7}) avant le premier .md d'autorite (${MD:0:7})"
ok "$([ $(pos $CO) -lt $(pos $MD) ] && echo oui || echo non)" "oui" "consigne versee (${CO:0:7}) avant le premier .md d'autorite"
ok "$([ $(pos $RM) -lt $(pos $M1) ] && echo oui || echo non)" "oui" "regle de la mesure (${RM:0:7}) avant la premiere passe (${M1:0:7})"
ok "$([ $(pos $RP) -lt $(pos $AP) ] && echo oui || echo non)" "oui" "regle des portes (${RP:0:7}) avant les passes d'apres (${AP:0:7})"
ok "$([ $(pos $CC) -le $(pos $TE) ] && echo oui || echo non)" "oui" "la mesure d'avant (conclusion ${CC:0:7}) commitee AVANT le test modifie (${TE:0:7})"
ok "$(git show --name-only --format= $TE | tr '\n' ' ' | sed 's/ $//')" "$TEST" "le commit du test est SEUL, un seul fichier"
ok "$([ $(pos $TE) -lt $(pos $AP) ] && echo oui || echo non)" "oui" "le test modifie (${TE:0:7}) avant les pieces d'apres (${AP:0:7})"
ok "$(git show --name-only --format= $MD | tr '\n' ' ' | sed 's/ $//')" "ZWADJ_CONTINUITE.md" "la premiere ecriture d'autorite est SEULE"
ok "$(git show $MD | grep -c '^+⛔ \*\*ARBITRÉ PAR KO — LE RANG 80 (D378)\*\*')" "1" "elle porte l'arbitrage du rang 80"
ok "$(git show $(git rev-parse $MD~1) | grep -c '^+⛔ \*\*ARBITRÉ PAR KO — LE RANG 80 (D378)\*\*')" "0" "calibration, bras negatif : le commit d'avant ne l'ouvre pas"
ok "$([ $(pos $AA) -le $(pos $CC) ] && echo oui || echo non)" "oui" "l'audit (a) (${AA:0:7}) commite avec ou avant les pieces de la mesure d'avant"
echo "== 5. les extensions de la table : chacune seule ? (attendu 7 sur 7 ; les ecarts sont ECRITS au rapport, pas masques)"
SEULES=0; TOT=0
for EXT in $(git log --first-parent --format=%H -- $T | tac | tail -n +2); do TOT=$((TOT+1)); [ "$(git show --name-only --format= $EXT | tr '\n' ' ' | sed 's/ $//')" = "$T" ] && SEULES=$((SEULES+1)) || echo "    ecart : ${EXT:0:7} ne contient pas que la table : $(git show --name-only --format= $EXT | wc -l | tr -d ' ') fichiers"; done
ok "$SEULES" "$TOT" "extensions (commits qui touchent la table apres le premier) SEULES"
echo "== 6. bilan : $KO condition(s) manquee(s)"
echo "== 7. l'arbre"
ok "$(git status --short | wc -l | tr -d ' ')" "0" "lignes de git status --short"
ok "$(git stash list | wc -l | tr -d ' ')" "0" "stash"
exit $KO
