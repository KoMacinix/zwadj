#!/usr/bin/env bash
# D376 — contrôle de fin de lot (D288, D328, D334), depuis la racine : bash docs/preuves/D376/outils/controle-fin-de-lot.sh
# Pièce, jamais un instrument (D291) : copie de docs/preuves/D375/outils/controle-fin-de-lot.sh, conditions adaptées au lot (MFA-4).
# Chaque condition imprime le mesuré ET l'attendu (D290) ; le bilan COMPTE les conditions manquées. La synchronisation avec le distant (SHA local = SHA distant) est relevée APRÈS la poussée, par la session, et rapportée à part.
DEP=52a9c7fba182f0782a0fb210df97cd14ab86c51f
T=docs/preuves/D376/table-ouverture.md
KO=0
ok() { if [ "$1" = "$2" ]; then echo "  ✓ $3 : $1 (attendu $2)"; else echo "  ✗ $3 : $1 (attendu $2)"; KO=$((KO+1)); fi; }
LISTE=$(git rev-list --first-parent --reverse $DEP..HEAD)
pos() { echo "$LISTE" | grep -n "^$1" | cut -d: -f1; }
premier_touchant() { for c in $LISTE; do git show --name-only --format= $c | grep -qxF "$1" && { echo $c; return; }; done; }

echo "D376 — contrôle de fin de lot · $(date '+%d/%m/%Y %H:%M:%S') · HEAD $(git rev-parse HEAD)"
echo "== les commits du lot (--first-parent, du plus ancien au plus récent) : $(echo "$LISTE" | wc -l | tr -d ' ')"
git log --first-parent --reverse --format='  %h %s' $DEP..HEAD | cut -c1-150

echo "== 1. le premier commit du lot ne contient que la table"
PREMIER=$(echo "$LISTE" | head -1)
ok "$(git show --name-only --format= $PREMIER | tr '\n' ' ' | sed 's/ $//')" "$T" "fichiers de ${PREMIER:0:7}"

echo "== 2. tout fichier du diff est déclaré par un chemin COMPLET de la table (extensions comprises)"
N=0; ND=0
for f in $(git diff --name-only $DEP..HEAD); do N=$((N+1)); grep -qF "$f" $T || { echo "    non déclaré : $f"; ND=$((ND+1)); }; done
ok "$ND" "0" "fichiers non déclarés sur $N examinés"

echo "== 3. l'ordre"
LA=$(premier_touchant docs/preuves/D376/lecture-adverse/lecture-adverse.md)
MO=$(premier_touchant docs/preuves/D376/modes-de-defaillance.md)
RG=$(premier_touchant docs/preuves/D376/regle-portes.md)
CO=$(premier_touchant docs/preuves/D376/consigne.md)
TE=$(premier_touchant apps/pro/src/admin/mfa/mfa-flow.test.tsx)
MD=""; for c in $LISTE; do git show --name-only --format= $c | grep -qE '^(ZWADJ_CONTINUITE|ZWADJ_BACKLOG|AGENTS)\.md$' && { MD=$c; break; }; done
ROUGE=$(premier_touchant docs/preuves/D376/rouges/avant-pro.txt)
CODE=$(premier_touchant apps/pro/src/admin/mfa/mfa-flow.tsx)
AA=$(premier_touchant docs/preuves/D376/audit-secrets-d376a.txt)
AB=$(premier_touchant docs/preuves/D376/audit-secrets-d376b.txt)
PO=$(premier_touchant docs/preuves/D376/portes/passe-1.txt)
HA=$(premier_touchant neutralisation/neutralize-r78.py)
CA=$(premier_touchant docs/preuves/D376/neutralisation/campagne-r78.txt)
ok "$([ $(pos $LA) -lt $(pos $MD) ] && echo oui || echo non)" "oui" "lecture adverse (${LA:0:7}) avant le premier .md d'autorité (${MD:0:7})"
ok "$([ $(pos $CO) -lt $(pos $MD) ] && echo oui || echo non)" "oui" "consigne versée (${CO:0:7}) avant le premier .md d'autorité"
ok "$([ $(pos $MO) -lt $(pos $ROUGE) ] && echo oui || echo non)" "oui" "modes de défaillance (${MO:0:7}) avant les rouges (${ROUGE:0:7}), R-2"
ok "$([ $(pos $RG) -lt $(pos $ROUGE) ] && echo oui || echo non)" "oui" "règle des portes (${RG:0:7}) avant la première pièce de mesure (${ROUGE:0:7})"
ok "$([ $(pos $TE) -lt $(pos $ROUGE) ] && echo oui || echo non)" "oui" "les tests (${TE:0:7}) commités avant leurs rouges"
ok "$(git show --name-only --format= $TE | grep -cvE '(\.spec\.ts|\.int-spec\.ts|\.test\.tsx?)$')" "0" "le commit des tests ne porte aucun fichier de production"
ok "$([ $(pos $ROUGE) -lt $(pos $CODE) ] && echo oui || echo non)" "oui" "les pièces des rouges (${ROUGE:0:7}) AVANT le premier code (${CODE:0:7}), D334"
ok "$(git show --name-only --format= $MD | tr '\n' ' ' | sed 's/ $//')" "ZWADJ_CONTINUITE.md" "la première écriture d'autorité est SEULE"
ok "$(git show $MD | grep -c '^+⛔ \*\*ARBITRÉ PAR KO — LE RANG 78 (D376)\*\*')" "1" "elle porte l'arbitrage du rang 78 (lignes ajoutées qui ouvrent le bloc)"
ok "$(git show $(git rev-parse $MD~1) | grep -c '^+⛔ \*\*ARBITRÉ PAR KO — LE RANG 78 (D376)\*\*')" "0" "calibration, bras négatif : le commit d'avant ne l'ouvre pas"
ok "$([ $(pos $AA) -le $(pos $ROUGE) ] && echo oui || echo non)" "oui" "l'audit (a) (${AA:0:7}) commité avec ou avant les pièces des rouges"
ok "$([ $(pos $AB) -le $(pos $PO) ] && echo oui || echo non)" "oui" "l'audit (b) (${AB:0:7}) commité avec ou avant les pièces d'après le code (${PO:0:7})"
ok "$([ $(pos $HA) -lt $(pos $CA) ] && echo oui || echo non)" "oui" "le harnais (${HA:0:7}) commité avant sa campagne (${CA:0:7})"
ok "$(git show --name-only --format= $HA | tr '\n' ' ' | sed 's/ $//')" "neutralisation/neutralize-r78.py" "le commit du harnais est SEUL"
# les extensions : chacune SEULE, et AVANT ce qu'elle couvre
N_EXT=$(git log --first-parent --format=%H --grep='extension [0-9]* de la table' $DEP..HEAD | wc -l | tr -d ' ')
ok "$N_EXT" "3" "commits d'extension de la table"
for EXT in $(git log --first-parent --format=%H --grep='extension [0-9]* de la table' $DEP..HEAD); do
  ok "$(git show --name-only --format= $EXT | tr '\n' ' ' | sed 's/ $//')" "$T" "l'extension ${EXT:0:7} est SEULE"
done
E1=$(git log --first-parent --format=%H --grep='extension 1 de la table' $DEP..HEAD)
E2=$(git log --first-parent --format=%H --grep='extension 2 de la table' $DEP..HEAD)
E3=$(git log --first-parent --format=%H --grep='extension 3 de la table' $DEP..HEAD)
P1=$(premier_touchant docs/preuves/D376/rouges/avant-api-premiere-passe.txt)
P2=$(premier_touchant docs/preuves/D376/portes/passe-1-test-e2e-rouge.txt)
SC=$(premier_touchant docs/preuves/D376/outils/controle-fin-de-lot.sh)
ok "$([ $(pos $E1) -lt $(pos $P1) ] && echo oui || echo non)" "oui" "l'extension 1 (${E1:0:7}) avant la première passe de la famille api (${P1:0:7})"
ok "$([ $(pos $E2) -lt $(pos $P2) ] && echo oui || echo non)" "oui" "l'extension 2 (${E2:0:7}) avant les pièces des portes rouges (${P2:0:7})"
ok "$([ $(pos $E3) -lt $(pos $SC) ] && echo oui || echo non)" "oui" "l'extension 3 (${E3:0:7}) avant ce script (${SC:0:7})"

echo "== 4. le périmètre (R-5, 1 a)"
ok "$(git diff --name-only $DEP..HEAD | grep -c '^apps/api/prisma/')" "0" "fichiers de apps/api/prisma/ (aucune migration, aucun schéma)"
ok "$(git diff --name-only $DEP..HEAD | grep -c '^apps/client/')" "0" "fichiers d'apps/client (R-5)"
ok "$(git diff --name-only $DEP..HEAD | grep -c '^packages/')" "0" "fichiers de packages/ (aucun contrat neuf, aucun catalogue)"
ok "$(git diff --name-only $DEP..HEAD | grep -c '^apps/api/test/')" "0" "fichiers de apps/api/test/ (les intégrations existantes sont NON modifiées, R-4)"
ok "$(git diff --name-only $DEP..HEAD -- apps/api | tr '\n' ' ' | sed 's/ $//')" "apps/api/src/config/env.spec.ts apps/api/src/config/env.ts" "le périmètre d'apps/api"
ok "$(git show HEAD:apps/api/src/config/env.ts | grep -c '^export const ADMIN_MFA_ENFORCEMENT_AVAILABLE = true;')" "1" "la constante vaut true (MFA-4)"
ok "$(git show HEAD:apps/api/src/config/env.ts | grep -c '^export const ADMIN_MFA_STEPUP_AVAILABLE = false;')" "1" "la seconde constante vaut false (R-1)"
ok "$(git diff --name-only $DEP..HEAD -- e2e/specs | grep -vcE '/(r37-ma-salle|r50-salle-publiee|r52-administration|r72-admin-retrograde|r78-mfa-admin)\.e2e\.ts$')" "0" "specs e2e touchées : les quatre existantes déclarées et la neuve"

echo "== 5. la copie de la table dans ZWADJ_CONTINUITE.md"
python3 - <<'PY'
import sys
t=open("ZWADJ_CONTINUITE.md",encoding="utf-8",newline="").read().replace("\r\n","\n")
i=t.index("⛔ **TABLE D'OUVERTURE DU RANG 78 (D376)"); a=t.index("~~~~markdown\n",i)+len("~~~~markdown\n"); b=t.index("\n~~~~",a)
src=open("docs/preuves/D376/table-ouverture.md",encoding="utf-8",newline="").read().replace("\r\n","\n").rstrip("\n")
egal = t[a:b].rstrip("\n")==src
print(f"  {'✓' if egal else '✗'} copie identique à la table : {egal} ({len(src)} caractères comparés)")
sys.exit(0 if egal else 1)
PY
[ $? -eq 0 ] || KO=$((KO+1))

echo "== 6. D334 point 5 : chaque pièce de rouge porte l'empreinte sha256 des fichiers de test joués"
ok "$(grep -c 'sha256' docs/preuves/D376/rouges/lecture-des-rouges.md | awk '{print ($1>0)?"oui":"non"}')" "oui" "la lecture des rouges nomme des empreintes sha256"

echo "== bilan"
echo "  conditions manquées : $KO (attendu 0)"
[ "$KO" = "0" ]
