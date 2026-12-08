#!/usr/bin/env bash
# D374 — contrôle de fin de lot (D288, D328, D334), depuis la racine : bash docs/preuves/D374/outils/controle-fin-de-lot.sh
# Pièce, jamais un instrument : copie de docs/preuves/D373/outils/controle-fin-de-lot.sh, conditions adaptées au lot (MFA-2).
# Chaque condition imprime le mesuré ET l'attendu (D290).
DEP=31c8c3d08ef43e9d87716ecfb711e57960ec1800
T=docs/preuves/D374/table-ouverture.md
KO=0
ok() { if [ "$1" = "$2" ]; then echo "  ✓ $3 : $1 (attendu $2)"; else echo "  ✗ $3 : $1 (attendu $2)"; KO=1; fi; }
LISTE=$(git rev-list --first-parent --reverse $DEP..HEAD)
pos() { echo "$LISTE" | grep -n "^$1" | cut -d: -f1; }
premier_touchant() { for c in $LISTE; do git show --name-only --format= $c | grep -qxF "$1" && { echo $c; return; }; done; }

echo "D374 — contrôle de fin de lot · $(date '+%d/%m/%Y %H:%M:%S') · HEAD $(git rev-parse HEAD)"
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
LA=$(premier_touchant docs/preuves/D374/lecture-adverse/lecture-adverse.md)
MO=$(premier_touchant docs/preuves/D374/modes-de-defaillance.md)
RG=$(premier_touchant docs/preuves/D374/regle-portes.md)
TE=$(premier_touchant apps/api/test/int/admin-mfa-login.int-spec.ts)
MD=""; for c in $LISTE; do git show --name-only --format= $c | grep -qE '^(ZWADJ_CONTINUITE|ZWADJ_BACKLOG|AGENTS)\.md$' && { MD=$c; break; }; done
ROUGE=$(premier_touchant docs/preuves/D374/rouges/avant-int.txt)
CODE=$(premier_touchant apps/api/src/auth/auth.service.ts)
AA=$(premier_touchant docs/preuves/D374/audit-secrets-d374a.txt)
AB=$(premier_touchant docs/preuves/D374/audit-secrets-d374b.txt)
PO=$(premier_touchant docs/preuves/D374/portes/passe-1.txt)
BT=$(premier_touchant docs/preuves/D374/neutralisation/bilan-touchees.txt)
R72=$(premier_touchant neutralisation/neutralize-r72.py)
ok "$([ $(pos $LA) -lt $(pos $MD) ] && echo oui || echo non)" "oui" "lecture adverse (${LA:0:7}) avant le premier .md d'autorité (${MD:0:7})"
ok "$([ $(pos $MO) -lt $(pos $ROUGE) ] && echo oui || echo non)" "oui" "modes de défaillance (${MO:0:7}) avant les rouges (${ROUGE:0:7}), R-2"
ok "$([ $(pos $RG) -lt $(pos $ROUGE) ] && echo oui || echo non)" "oui" "règle des portes (${RG:0:7}) avant la première pièce de mesure (${ROUGE:0:7})"
ok "$([ $(pos $TE) -lt $(pos $ROUGE) ] && echo oui || echo non)" "oui" "les tests (${TE:0:7}) commités avant leurs rouges"
ok "$(git show --name-only --format= $TE | grep -cvE '(\.spec\.ts|\.int-spec\.ts|\.test\.tsx?|/test/int/helpers\.ts|/test/int/setup-env\.ts)$')" "0" "le commit des tests ne porte aucun fichier de production"
ok "$([ $(pos $ROUGE) -lt $(pos $CODE) ] && echo oui || echo non)" "oui" "les pièces des rouges (${ROUGE:0:7}) AVANT le premier code (${CODE:0:7}), D334"
ok "$(git show --name-only --format= $MD | tr '\n' ' ' | sed 's/ $//')" "ZWADJ_CONTINUITE.md" "la première écriture d'autorité est SEULE"
ok "$(git show $MD | grep -c '^+⛔ \*\*ARBITRÉ PAR KO — LE RANG 76 (D374)\*\*')" "1" "elle porte l'arbitrage du rang 76 (lignes ajoutées qui ouvrent le bloc)"
ok "$(git show $(git rev-parse $MD~1) | grep -c '^+⛔ \*\*ARBITRÉ PAR KO — LE RANG 76 (D374)\*\*')" "0" "calibration, bras négatif : le commit d'avant ne l'ouvre pas"
ok "$([ $(pos $AA) -le $(pos $ROUGE) ] && echo oui || echo non)" "oui" "l'audit (a) (${AA:0:7}) commité avec ou avant les pièces des rouges"
ok "$([ $(pos $AB) -le $(pos $PO) ] && echo oui || echo non)" "oui" "l'audit (b) (${AB:0:7}) commité avec ou avant les pièces d'après le code (${PO:0:7})"
for e in 1 2 3 4; do
  EXT=$(git log --first-parent --format=%H --grep="extension $e de la table" $DEP..HEAD)
  ok "$(git show --name-only --format= $EXT | tr '\n' ' ' | sed 's/ $//')" "$T" "l'extension $e (${EXT:0:7}) est SEULE"
done
E1=$(git log --first-parent --format=%H --grep='extension 1 de la table' $DEP..HEAD)
E2=$(git log --first-parent --format=%H --grep='extension 2 de la table' $DEP..HEAD)
E3=$(git log --first-parent --format=%H --grep='extension 3 de la table' $DEP..HEAD)
ok "$([ $(pos $E1) -lt $(pos $BT) ] && echo oui || echo non)" "oui" "l'extension 1 avant le bilan des campagnes qu'elle déclare"
ok "$([ $(pos $E2) -lt $(pos $R72) ] && echo oui || echo non)" "oui" "l'extension 2 avant la modification de neutralize-r72.py"
ok "$([ $(pos $E3) -lt $(pos $PO) ] && echo oui || echo non)" "oui" "l'extension 3 avant les journaux des portes"

echo "== 4. le périmètre (R-5, R-1)"
ok "$(git diff --name-only $DEP..HEAD | grep -c '^apps/api/prisma/')" "0" "fichiers de apps/api/prisma/ (aucune migration, aucun schéma)"
ok "$(git diff --name-only $DEP..HEAD | grep -c '^packages/i18n/')" "0" "fichiers de packages/i18n/ (aucun écran)"
ok "$(git show HEAD:apps/api/src/config/env.ts | grep -c '^export const ADMIN_MFA_ENFORCEMENT_AVAILABLE = false;')" "1" "la constante reste false (R-1)"

echo "== 5. la copie de la table dans ZWADJ_CONTINUITE.md"
python3 - <<'PY'
t=open("ZWADJ_CONTINUITE.md",encoding="utf-8",newline="").read().replace("\r\n","\n")
i=t.index("⛔ **TABLE D'OUVERTURE DU RANG 76 (D374)"); a=t.index("~~~~markdown\n",i)+len("~~~~markdown\n"); b=t.index("\n~~~~",a)
src=open("docs/preuves/D374/table-ouverture.md",encoding="utf-8",newline="").read().replace("\r\n","\n").rstrip("\n")
print(f"  {'✓' if t[a:b]==src else '✗'} copie identique à la table : {t[a:b]==src} ({len(src)} caractères comparés)")
PY

echo "== 6. l'arbre"
ok "$(git stash list | wc -l | tr -d ' ')" "0" "stash"
ok "$(git worktree list | wc -l | tr -d ' ')" "1" "worktrees"
echo "  git status --porcelain : $(git status --porcelain | wc -l | tr -d ' ') ligne(s) — ce contrôle tourne AVANT le commit de sa propre sortie"
echo "  local HEAD : $(git rev-parse HEAD) · origin/main : $(git rev-parse origin/main)"
echo "  ⛔ NON POUSSÉ : la porte test est rouge (passe et rejeu unique, hors lot) ; D270 ; la poussée attend la décision de Ko."
echo "== BILAN : $([ $KO = 0 ] && echo 'toutes les conditions tenues' || echo 'AU MOINS UNE CONDITION MANQUE')"
