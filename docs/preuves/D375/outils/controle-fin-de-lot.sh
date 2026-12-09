#!/usr/bin/env bash
# D375 — contrôle de fin de lot (D288, D328, D334), depuis la racine : bash docs/preuves/D375/outils/controle-fin-de-lot.sh [apres]
# Pièce, jamais un instrument : copie de docs/preuves/D374/outils/controle-fin-de-lot.sh, conditions adaptées au lot (MFA-3). Les conditions propres à D374 (extensions 5 à 7, staff-lock) sont retirées.
# Chaque condition imprime le mesuré ET l'attendu (D290) ; le bilan COMPTE les conditions manquées.
DEP=c87e19ee3828c76b7b91d5beedb803bb197e02ac
T=docs/preuves/D375/table-ouverture.md
KO=0
ok() { if [ "$1" = "$2" ]; then echo "  ✓ $3 : $1 (attendu $2)"; else echo "  ✗ $3 : $1 (attendu $2)"; KO=$((KO+1)); fi; }
LISTE=$(git rev-list --first-parent --reverse $DEP..HEAD)
pos() { echo "$LISTE" | grep -n "^$1" | cut -d: -f1; }
premier_touchant() { for c in $LISTE; do git show --name-only --format= $c | grep -qxF "$1" && { echo $c; return; }; done; }

echo "D375 — contrôle de fin de lot · $(date '+%d/%m/%Y %H:%M:%S') · HEAD $(git rev-parse HEAD)"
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
LA=$(premier_touchant docs/preuves/D375/lecture-adverse/lecture-adverse.md)
MO=$(premier_touchant docs/preuves/D375/modes-de-defaillance.md)
RG=$(premier_touchant docs/preuves/D375/regle-portes.md)
CO=$(premier_touchant docs/preuves/D375/consigne.md)
TE=$(premier_touchant apps/api/test/int/admin-mfa-enroll.int-spec.ts)
MD=""; for c in $LISTE; do git show --name-only --format= $c | grep -qE '^(ZWADJ_CONTINUITE|ZWADJ_BACKLOG|AGENTS)\.md$' && { MD=$c; break; }; done
ROUGE=$(premier_touchant docs/preuves/D375/rouges/avant-int.txt)
CODE=$(premier_touchant apps/api/src/mfa/mfa-enroll.ts)
AA=$(premier_touchant docs/preuves/D375/audit-secrets-d375a.txt)
AB=$(premier_touchant docs/preuves/D375/audit-secrets-d375b.txt)
PO=$(premier_touchant docs/preuves/D375/portes/passe-1.txt)
HA=$(premier_touchant neutralisation/neutralize-r77.py)
CA=$(premier_touchant docs/preuves/D375/neutralisation/campagne-r77.txt)
BT=$(premier_touchant docs/preuves/D375/neutralisation/bilan-touchees.txt)
ok "$([ $(pos $LA) -lt $(pos $MD) ] && echo oui || echo non)" "oui" "lecture adverse (${LA:0:7}) avant le premier .md d'autorité (${MD:0:7})"
ok "$([ $(pos $CO) -lt $(pos $MD) ] && echo oui || echo non)" "oui" "consigne versée (${CO:0:7}) avant le premier .md d'autorité"
ok "$([ $(pos $MO) -lt $(pos $ROUGE) ] && echo oui || echo non)" "oui" "modes de défaillance (${MO:0:7}) avant les rouges (${ROUGE:0:7}), R-2"
ok "$([ $(pos $RG) -lt $(pos $ROUGE) ] && echo oui || echo non)" "oui" "règle des portes (${RG:0:7}) avant la première pièce de mesure (${ROUGE:0:7})"
ok "$([ $(pos $TE) -lt $(pos $ROUGE) ] && echo oui || echo non)" "oui" "les tests (${TE:0:7}) commités avant leurs rouges"
ok "$(git show --name-only --format= $TE | grep -cvE '(\.spec\.ts|\.int-spec\.ts|\.test\.tsx?|/test/int/(helpers|setup-env|row-lock|log-capture)\.ts)$')" "0" "le commit des tests ne porte aucun fichier de production"
ok "$([ $(pos $ROUGE) -lt $(pos $CODE) ] && echo oui || echo non)" "oui" "les pièces des rouges (${ROUGE:0:7}) AVANT le premier code (${CODE:0:7}), D334"
ok "$(git show --name-only --format= $MD | tr '\n' ' ' | sed 's/ $//')" "ZWADJ_CONTINUITE.md" "la première écriture d'autorité est SEULE"
ok "$(git show $MD | grep -c '^+⛔ \*\*ARBITRÉ PAR KO — LE RANG 77 (D375)\*\*')" "1" "elle porte l'arbitrage du rang 77 (lignes ajoutées qui ouvrent le bloc)"
ok "$(git show $(git rev-parse $MD~1) | grep -c '^+⛔ \*\*ARBITRÉ PAR KO — LE RANG 77 (D375)\*\*')" "0" "calibration, bras négatif : le commit d'avant ne l'ouvre pas"
ok "$([ $(pos $AA) -le $(pos $ROUGE) ] && echo oui || echo non)" "oui" "l'audit (a) (${AA:0:7}) commité avec ou avant les pièces des rouges"
ok "$([ $(pos $AB) -le $(pos $PO) ] && echo oui || echo non)" "oui" "l'audit (b) (${AB:0:7}) commité avec ou avant les pièces d'après le code (${PO:0:7})"
ok "$([ $(pos $HA) -lt $(pos $CA) ] && echo oui || echo non)" "oui" "le harnais (${HA:0:7}) commité avant sa campagne (${CA:0:7})"
ok "$(git show --name-only --format= $HA | tr '\n' ' ' | sed 's/ $//')" "neutralisation/neutralize-r77.py" "le commit du harnais est SEUL"
ok "$([ -n "$BT" ] && [ $(pos $HA) -lt $(pos $BT) ] && echo oui || echo non)" "oui" "le bilan des campagnes touchées (${BT:0:7}) après le harnais"
# les extensions : chacune SEULE, et AVANT ce qu'elle couvre
N_EXT=$(git log --first-parent --format=%H --grep='extension [0-9]* de la table' $DEP..HEAD | wc -l | tr -d ' ')
echo "  ($N_EXT commit(s) d'extension de la table)"
for EXT in $(git log --first-parent --format=%H --grep='extension [0-9]* de la table' $DEP..HEAD); do
  ok "$(git show --name-only --format= $EXT | tr '\n' ' ' | sed 's/ $//')" "$T" "l'extension ${EXT:0:7} est SEULE"
done
E1=$(git log --first-parent --format=%H --grep='extension 1 de la table' $DEP..HEAD)
E2=$(git log --first-parent --format=%H --grep='extension 2 de la table' $DEP..HEAD)
LC=$(premier_touchant apps/api/test/int/log-capture.ts)
PP=$(premier_touchant docs/preuves/D375/rouges/premiere-passe/lecture.md)
CS=$(premier_touchant docs/preuves/D375/outils/chercher-secrets.py)
ok "$([ $(pos $E1) -lt $(pos $LC) ] && echo oui || echo non)" "oui" "l'extension 1 (${E1:0:7}) avant log-capture.ts (${LC:0:7})"
ok "$([ $(pos $E2) -lt $(pos $PP) ] && echo oui || echo non)" "oui" "l'extension 2 (${E2:0:7}) avant la première passe des rouges (${PP:0:7})"
ok "$([ $(pos $E2) -lt $(pos $CS) ] && echo oui || echo non)" "oui" "l'extension 2 avant les outils de versement masqué (${CS:0:7})"
for EXT in $(git log --first-parent --format=%H --grep='extension [3-9] de la table' $DEP..HEAD); do
  echo "  (extension ${EXT:0:7} : \"$(git log -1 --format=%s $EXT | cut -c1-110)\")"
done

echo "== 4. le périmètre (R-5, R-1, 1 d)"
ok "$(git diff --name-only $DEP..HEAD | grep -c '^apps/api/prisma/')" "0" "fichiers de apps/api/prisma/ (aucune migration, aucun schéma)"
ok "$(git diff --name-only $DEP..HEAD | grep -c '^packages/i18n/')" "0" "fichiers de packages/i18n/ (aucun écran)"
ok "$(git diff --name-only $DEP..HEAD | grep -cE '^(apps/pro|apps/client)/')" "0" "fichiers d'apps/pro et d'apps/client (aucun consommateur touché)"
ok "$(git diff --name-only $DEP..HEAD | grep -c '^e2e/')" "0" "fichiers de e2e/ (aucune spec, aucune aide : les e2e existantes sont NON modifiées)"
ok "$(git show HEAD:apps/api/src/config/env.ts | grep -c '^export const ADMIN_MFA_ENFORCEMENT_AVAILABLE = false;')" "1" "la constante reste false (R-1)"
ok "$(git diff --name-only $DEP..HEAD -- apps/api/test/int | grep -cvE '/(admin-mfa-enroll\.int-spec|setup-env|row-lock|log-capture)\.ts$')" "0" "intégrations EXISTANTES non modifiées (R-3) : seuls le fichier neuf et trois aides de test"

echo "== 5. la copie de la table dans ZWADJ_CONTINUITE.md"
python3 - <<'PY'
import sys
t=open("ZWADJ_CONTINUITE.md",encoding="utf-8",newline="").read().replace("\r\n","\n")
i=t.index("⛔ **TABLE D'OUVERTURE DU RANG 77 (D375)"); a=t.index("~~~~markdown\n",i)+len("~~~~markdown\n"); b=t.index("\n~~~~",a)
src=open("docs/preuves/D375/table-ouverture.md",encoding="utf-8",newline="").read().replace("\r\n","\n").rstrip("\n")
egal = t[a:b].rstrip("\n")==src
print(f"  {'✓' if egal else '✗'} copie identique à la table : {egal} ({len(src)} caractères comparés)")
sys.exit(0 if egal else 1)
PY
[ $? -eq 0 ] || KO=$((KO+1))

echo "== 6. l'arbre"
ok "$(git stash list | wc -l | tr -d ' ')" "0" "stash"
ok "$(git worktree list | wc -l | tr -d ' ')" "1" "worktrees"
echo "  git status --porcelain : $(git status --porcelain | wc -l | tr -d ' ') ligne(s) — ce contrôle tourne AVANT le commit de sa propre sortie"
echo "  local HEAD : $(git rev-parse HEAD) · origin/main : $(git rev-parse origin/main)"
if [ "${1:-avant}" = "apres" ]; then ok "$(git rev-parse HEAD)" "$(git rev-parse origin/main)" "APRÈS la poussée : local = origin/main (git fetch fait avant)"; else echo "  (mode « avant » : la poussée suit ce contrôle ; relancer avec l'argument « apres » après git push et git fetch)"; fi
echo "== BILAN : $([ $KO = 0 ] && echo 'toutes les conditions tenues' || echo "$KO CONDITION(S) MANQUE(NT)")"
