#!/usr/bin/env bash
# D373 — contrôle de fin de lot (D288, D328, D334), depuis la racine : bash docs/preuves/D373/outils/controle-fin-de-lot.sh
# Pièce, jamais un instrument. Chaque condition imprime le mesuré ET l'attendu (D290).
DEP=1d9630390b798dc558defc2e63a3ef1d5a80d9a5
T=docs/preuves/D373/table-ouverture.md
KO=0
ok() { if [ "$1" = "$2" ]; then echo "  ✓ $3 : $1 (attendu $2)"; else echo "  ✗ $3 : $1 (attendu $2)"; KO=1; fi; }
LISTE=$(git rev-list --first-parent --reverse $DEP..HEAD)
pos() { echo "$LISTE" | grep -n "^$1" | cut -d: -f1; }
premier_touchant() { for c in $LISTE; do git show --name-only --format= $c | grep -qxF "$1" && { echo $c; return; }; done; }

echo "D373 — contrôle de fin de lot · $(date '+%d/%m/%Y %H:%M:%S') · HEAD $(git rev-parse HEAD)"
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
LA=$(premier_touchant docs/preuves/D373/lecture-adverse/lecture-adverse.md)
RG=$(premier_touchant docs/preuves/D373/regle-portes.md)
MD=""; for c in $LISTE; do git show --name-only --format= $c | grep -qE '^(ZWADJ_CONTINUITE|ZWADJ_BACKLOG|AGENTS)\.md$' && { MD=$c; break; }; done
ROUGE=$(premier_touchant docs/preuves/D373/rouges/sonde-1d96303.txt)
CODE=$(premier_touchant neutralisation/audit-secrets.py)
AA=$(premier_touchant docs/preuves/D373/audit-secrets-d373a.txt)
AB=$(premier_touchant docs/preuves/D373/audit-secrets-d373b.txt)
PO=$(premier_touchant docs/preuves/D373/portes/passe-1.txt)
ok "$([ $(pos $LA) -lt $(pos $MD) ] && echo oui || echo non)" "oui" "lecture adverse (${LA:0:7}) avant le premier .md d'autorité (${MD:0:7})"
ok "$([ $(pos $RG) -lt $(pos $ROUGE) ] && echo oui || echo non)" "oui" "règle des portes (${RG:0:7}) avant la première pièce de mesure (${ROUGE:0:7})"
ok "$(git show --name-only --format= $MD | tr '\n' ' ' | sed 's/ $//')" "ZWADJ_CONTINUITE.md" "la première écriture d'autorité est SEULE"
# Première passe : `grep -c 'ARBITRÉ PAR KO — LE RANG 75'` rendait 2 — la ligne annotée qui NOMME le bloc comptait aussi (défaut
# de l'extracteur, D275 ; écrit dans la sortie). On compte les lignes AJOUTÉES qui OUVRENT le bloc.
ok "$(git show $MD | grep -c '^+⛔ \*\*ARBITRÉ PAR KO — LE RANG 75 (D373)\*\*')" "1" "elle porte l'arbitrage du rang 75 (lignes ajoutées qui ouvrent le bloc)"
ok "$(git show $(git rev-parse $MD~1) | grep -c '^+⛔ \*\*ARBITRÉ PAR KO — LE RANG 75 (D373)\*\*')" "0" "calibration, bras négatif : le commit d'avant ne l'ouvre pas"
ok "$([ $(pos $ROUGE) -lt $(pos $CODE) ] && echo oui || echo non)" "oui" "les pièces du rouge (${ROUGE:0:7}) AVANT le code (${CODE:0:7}), D334"
ok "$([ $(pos $AA) -le $(pos $ROUGE) ] && echo oui || echo non)" "oui" "l'audit (a) (${AA:0:7}) commité avec ou avant les pièces qu'il couvre"
ok "$([ $(pos $AB) -le $(pos $PO) ] && echo oui || echo non)" "oui" "l'audit (b) (${AB:0:7}) commité avec ou avant les pièces d'après le code (${PO:0:7})"
for e in 1 2; do
  EXT=$(git log --first-parent --format=%H --grep="extension $e de la table" $DEP..HEAD)
  ok "$(git show --name-only --format= $EXT | tr '\n' ' ' | sed 's/ $//')" "$T" "l'extension $e (${EXT:0:7}) est SEULE"
done
EXT1=$(git log --first-parent --format=%H --grep='extension 1 de la table' $DEP..HEAD)
ok "$([ $(pos $EXT1) -lt $(pos $PO) ] && echo oui || echo non)" "oui" "l'extension 1 avant les journaux qu'elle déclare"

echo "== 4. le code"
ok "$(git show HEAD:neutralisation/audit-secrets.py | sha256sum | cut -c1-64)" "abbb1aedcd29f5420f0d651fb0671d6305d2f33ce651e6b854fd8f77118265cf" "empreinte du fichier commité = la version C jouée par R-1"
ok "$(diff <(git show HEAD:docs/preuves/D373/r1/audit-secrets-cache-seul.py) <(git show HEAD:neutralisation/audit-secrets.py) | grep -c '^>')" "15" "lignes propres au fichier commité face à la pièce B (le bras)"
ok "$(diff <(git show HEAD:docs/preuves/D373/r1/audit-secrets-cache-seul.py) <(git show HEAD:neutralisation/audit-secrets.py) | grep -c '^<')" "0" "lignes propres à la pièce B"

echo "== 5. le périmètre (R-5)"
ok "$(git diff --name-only $DEP..HEAD | grep -cE '^(apps|packages)/')" "0" "fichiers d'apps/ ou de packages/"
ok "$(git diff --name-only $DEP..HEAD | grep -vcE '^(neutralisation/|docs/preuves/D373/|ZWADJ_CONTINUITE\.md$|ZWADJ_BACKLOG\.md$|AGENTS\.md$)')" "0" "fichiers hors neutralisation/, docs/preuves/D373/ et des trois .md"

echo "== 6. la copie de la table dans ZWADJ_CONTINUITE.md"
python3 - <<'PY'
t=open("ZWADJ_CONTINUITE.md",encoding="utf-8",newline="").read().replace("\r\n","\n")
i=t.index("⛔ **TABLE D'OUVERTURE DU RANG 75 (D373)"); a=t.index("~~~~markdown\n",i)+len("~~~~markdown\n"); b=t.index("\n~~~~",a)
src=open("docs/preuves/D373/table-ouverture.md",encoding="utf-8",newline="").read().replace("\r\n","\n").rstrip("\n")
print(f"  {'✓' if t[a:b]==src else '✗'} copie identique à la table : {t[a:b]==src} ({len(src)} caractères comparés)")
PY

echo "== 7. l'arbre"
ok "$(git stash list | wc -l | tr -d ' ')" "0" "stash"
ok "$(git worktree list | wc -l | tr -d ' ')" "1" "worktrees (celui de R-1 retiré)"
echo "  git status --porcelain : $(git status --porcelain | wc -l | tr -d ' ') ligne(s) — ce contrôle tourne AVANT le commit de sa propre sortie"
echo "  local HEAD : $(git rev-parse HEAD) · origin/main : $(git rev-parse origin/main) (avant le push ; l'égalité après push est vérifiée au rapport)"
echo "== BILAN : $([ $KO = 0 ] && echo 'toutes les conditions tenues' || echo 'AU MOINS UNE CONDITION MANQUE')"
