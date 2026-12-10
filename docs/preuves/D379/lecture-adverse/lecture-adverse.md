# D379 — lecture adverse d'ouverture (lecture seule, AVANT toute mesure et toute écriture d'autorité)

Statut de chaque affirmation : **LU** (au code, ligne citée, à `7bab89d`) ou **INFÉRÉ**. Rien n'est MESURÉ ici : la mesure est `regle-mesure.md`.

## 1. Ce qui est lu
- **LU** `e2e/specs/r62-pin-verrouillage.e2e.ts:134` : `expect(await page.content()).not.toContain(`value="${poste.pinManager}"`)` — la forme étroite `value="…"` ; son faux positif suppose un attribut `value` d'un champ égal à ce PIN.
- **LU** `:169` : `expect(await page.content()).not.toContain(pinNeuf)` — `page.content()` est le DOCUMENT ENTIER sérialisé : les balises `<style>` (dont les `unicode-range` des polices : « U+0600-06FF » contient « 0600 »), les `<script>` (URL de modules avec le port « 5273 », hachages de dépendances Vite) y sont. C'est le défaut de D378.
- **LU** `:170` : `expect(page.url()).not.toContain(pinNeuf)` — l'adresse ENTIÈRE, hôte et port compris (« http://localhost:5273/ ») : le défaut de D363.
- **LU** `pinNeuf` : lu dans `.staff-secret-value` (`:162-163`), forcé à `^[0-9]{4}$` (`:164`), différent de l'ancien PIN (`:165`). Il est tiré par le SERVEUR (K-15) : la spec n'en fabrique aucun.
- **LU** `staff-pin.ts` : `generatePin` rejette un PIN trivial (`isTrivialPin`) ; l'ensemble tirable = les entiers de `[0, 10^4)` non triviaux ; le module annonce 210 triviaux sur 10 000.
- **LU** la spec ne lit NI l'historique NI un stockage (`localStorage`, `sessionStorage`, `history`) : aucun test ne l'y cherche aujourd'hui.

## 2. Ce qui est INFÉRÉ (à confronter à la mesure)
- **INFÉRÉ** : la fréquence réelle du faux rouge de `:169` est très supérieure à « une chance sur 9 790 » (D363 : le port seul ; D378 : une seconde source dans le seul `<style>`) — le HTML d'une page de développement Vite porte des dizaines de nombres de quatre chiffres.
- **INFÉRÉ** : le texte rendu et les valeurs de champs seuls ne portent aucun nombre de quatre chiffres autre que ceux de la page elle-même (la date, un prix, un numéro) ; si la page affiche l'année, un PIN « 2026 » ferait rougir une recherche par texte : la mesure le dira.

## 3. Pièges relevés AVANT d'écrire la règle
1. **Affaiblir en corrigeant** : réduire la recherche à un seul périmètre (le texte) laisserait un PIN fuir dans un champ ou un attribut sans que la spec rougisse. Chaque périmètre retiré doit être remplacé par un périmètre plus ciblé, jamais par rien (R-2).
2. **Mesure confondue (D209-1)** : une recherche « le PIN est-il dans le HTML ? » se vérifie vraie aussi parce que le PIN était affiché au moment de la capture. La capture se fait APRÈS l'acquittement, au point exact de `:168`.
3. **Le PIN réel dans une pièce** : la capture porte un PIN d'un compte jetable ; elle est MASQUÉE avant d'être versée (on enregistre d'abord SI le PIN y figurait, puis on le masque).
4. **Un compteur qui rend 0 sur zéro élément parcouru (D290)** : l'instrument imprime le nombre de PIN examinés (attendu : 10 000 − 210) et le nombre de chaînes parcourues, à côté de chaque compte, et se calibre sur deux bras.
5. **L'ensemble des PIN ne se recopie pas** : il est dérivé de `generatePin` elle-même (un entier est tirable si `generatePin(() => n)` rend sans lever).
6. **Un différentiel suppose deux captures comparables** : « le PIN apparaît plus souvent après qu'avant » n'a de sens que si les deux pages sont le même écran ; la mesure compare les deux captures (même écran, mêmes champs) et l'écrit.
7. **L'option « le test choisit un PIN absent de la page »** : le PIN est tiré par le serveur ; en changer demanderait de réémettre un PIN (verrouiller, trois PIN faux, mot de passe) — un parcours entier, et plus de bruit : écartée sauf si la mesure montre qu'aucun périmètre ciblé n'atteint 0.
8. **Hors périmètre** : `neutralize-r62.py` mute le code de l'APPLICATION, jamais la spec ; la correction de la spec ne périme donc pas leurs ancres (à confirmer au rejeu).

## 4. Verdict d'ouverture
Aucun fichier de production à modifier à la lecture (R-5 tient). Un arrêt s'imposerait si la mesure montrait qu'aucun périmètre ciblé ne peut atteindre « 0 faux rouge » sans masquer une vraie fuite.
