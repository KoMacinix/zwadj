#!/usr/bin/env bash
# D375 — verse UNE pièce MASQUÉE : le brut (hors dépôt) passe par `masquer-codes.py` (D372 : codes de secours et d'inscription, clés, TOTP nommés), puis par `verser.py` (D370 : jetons de 43 caractères —
# dont les jetons de défi —, nom d'utilisateur), puis `chercher-secrets.py` (D375 : secret Base32 compact ou groupé, lien otpauth) VÉRIFIE le résultat. Un secret trouvé : la pièce est SUPPRIMÉE et le code de sortie est 1.
# Usage, depuis la RACINE : bash docs/preuves/D375/outils/verser-masque.sh <brut> <cible dans le dépôt> <libellé>
# PIÈCE (D291) : jamais promue en instrument.
set -u
[ -f pnpm-workspace.yaml ] || { echo "✗ à lancer depuis la racine du monorepo"; exit 2; }
BRUT="$1"; CIBLE="$2"; LIB="$3"
TMP="$(mktemp -d)"
python3 docs/preuves/D372/outils/masquer-codes.py "$BRUT" "$TMP/m1.txt" || { echo "✗ masquer-codes a échoué"; exit 2; }
python3 docs/preuves/D372/outils/verser.py "$TMP/m1.txt" "$CIBLE" "$LIB" || { echo "✗ verser a échoué"; exit 2; }
if ! python3 docs/preuves/D375/outils/chercher-secrets.py "$CIBLE"; then
  rm -f "$CIBLE"; echo "✗ UN SECRET TOTP EST DANS LA PIÈCE : elle est supprimée, ne rien commiter"; rm -rf "$TMP"; exit 1
fi
rm -rf "$TMP"
