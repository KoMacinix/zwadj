# D360 — rang 62 — les textes ARABES neufs, à faire relire par un humain (R-5)

⛔ **Aucun de ces textes n'a été relu par un arabophone.** Ils ont été écrits par la session, sur le vocabulaire des 33 clés du lot a (`docs/preuves/D359/arabe-a-relire.md`) : « PIN » reste « رمز PIN », « responsable » reste « مسؤول », « session » reste « جلسة », « quitter ce poste » reste « مغادرة هذا الجهاز ». La porte de parité (`staff-catalog.test.ts`) mesure leur PRÉSENCE, leur script arabe, leurs paramètres `{name}` et qu'ils ne copient pas le français ; elle ne mesure **ni leur justesse, ni leur naturel, ni leur genre grammatical**.

**Treize clés neuves**, dans `packages/i18n/messages/ar.json`, sous `staff.ui` (la colonne de gauche est le chemin complet) :

| clé | français (source) | arabe (à relire) |
|---|---|---|
| `staff.ui.entry.backToPin` | Revenir au choix du membre | العودة إلى اختيار العضو |
| `staff.ui.pin.title` | Choisissez votre profil | اختر ملفك |
| `staff.ui.pin.lockedTitle` | Écran verrouillé | الشاشة مقفلة |
| `staff.ui.pin.lockedBy` | Session de {name} | جلسة {name} |
| `staff.ui.pin.roleManager` | Responsable | مسؤول |
| `staff.ui.pin.roleEmployee` | Employé | موظف |
| `staff.ui.pin.forMember` | PIN de {name} | رمز PIN لـ {name} |
| `staff.ui.pin.label` | Votre PIN | رمز PIN الخاص بك |
| `staff.ui.pin.refused` | Ce PIN n'est pas accepté. | لم يُقبل رمز PIN هذا. |
| `staff.ui.pin.help` | Trois essais au plus : au-delà, ce PIN est verrouillé. Connectez-vous alors avec votre mot de passe. | ثلاث محاولات على الأكثر: بعدها يُقفل رمز PIN. سجّل الدخول عندئذٍ بكلمة المرور. |
| `staff.ui.pin.chooseOther` | Choisir un autre membre | اختيار عضو آخر |
| `staff.ui.pin.usePassword` | Me connecter avec mon mot de passe | الدخول بكلمة المرور |
| `staff.ui.pin.checking` | Vérification… | جارٍ التحقق… |

**Ce qu'un lecteur doit regarder en particulier** :

1. **« عضو »** (membre) pour « Choisir un autre membre » : le mot choisi est « عضو » (membre d'une équipe) ; « اختيار ملف آخر » (choisir un autre profil) serait plus proche de « ملف الموظفين » (le titre du lot a) — **choix de la session, à trancher par la relecture**.
2. **Le genre de « {name} »** : « جلسة {name} » et « رمز PIN لـ {name} » ne s'accordent avec rien ; le nom est inséré tel quel (un nom de compte, arabe ou latin, jusqu'à 40 caractères).
3. **« الشاشة مقفلة »** pour « Écran verrouillé » : « مقفلة » (fermée à clé) ou « مقفولة » (registre plus familier) — le catalogue du lot a emploie « قفل » pour « Verrouiller ».
4. **L'aide du PIN** (`help`) : elle est affichée **en permanence**, avant toute saisie ; elle ne doit ni annoncer un nombre d'essais restants, ni dire pourquoi un PIN est refusé (le serveur ne le dit pas, R-3 de D341).
5. **L'ordre des mots latins** (« PIN ») dans une phrase arabe : le chiffre-lettre « PIN » est inséré dans un texte de droite à gauche ; l'ordre visuel dépend du moteur d'affichage — **à regarder à l'écran, à 360 px, par Ko** (scénario 8).

⚠ Ces treize clés s'ajoutent aux **33** du lot a et aux **24** des messages d'erreur du lot serveur, **toujours à relire** (backlog `[I18N]`) : la relecture bloque la livraison de l'arabe de la couche du personnel, pas son développement.
