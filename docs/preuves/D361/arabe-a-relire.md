# D361 — rang 63 — les textes ARABES neufs, à faire relire par un humain (R-5)

⛔ **Aucun de ces textes n'a été relu par un arabophone.** Ils ont été écrits par la session, sur le vocabulaire des clés des lots a et b (`docs/preuves/D359/arabe-a-relire.md`, `docs/preuves/D360/arabe-a-relire.md`) : « PIN » reste « رمز PIN », « responsable » reste « المسؤول », « profil » reste « ملف ». La porte de parité (`staff-catalog.test.ts`) mesure leur PRÉSENCE, leur script arabe, leurs paramètres `{name}`, `{role}`, `{section}` et qu'ils ne copient pas le français ; elle ne mesure **ni leur justesse, ni leur naturel, ni leur genre grammatical**. ⚠ « Équipe » / « الفريق » et l'avertissement « cela ne se défait pas » sont les textes qui engagent le plus : ils disent au propriétaire ce qui ne se défait pas.

**21 clés neuves**, dans `packages/i18n/messages/ar.json`, sous `staff.ui.team` (lues dans les catalogues par `docs/preuves/D361/arabe/generer-arabe.py`) :

| clé | français (source) | arabe (à relire) |
|---|---|---|
| `staff.ui.team.title` | Équipe | الفريق |
| `staff.ui.team.intro` | Donnez à chaque personne qui travaille sur ce compte son propre profil du personnel. | امنح كل شخص يعمل على هذا الحساب ملف موظف خاصاً به. |
| `staff.ui.team.changesAccount` | Chaque poste demandera un nom de compte et un mot de passe du personnel. | سيطلب كل جهاز اسم حساب وكلمة مرور خاصين بالموظفين. |
| `staff.ui.team.changesPin` | Chaque personne aura un code PIN pour reprendre la main sur un poste déjà reconnu. | سيكون لكل شخص رمز PIN لاستئناف العمل على جهاز معروف مسبقاً. |
| `staff.ui.team.changesManager` | Le premier profil est celui du responsable, que vous créez maintenant. | الملف الأول هو ملف المسؤول، الذي تنشئه الآن. |
| `staff.ui.team.warning` | Cela ne se défait pas : une fois l'équipe mise en place, elle le reste. | لا يمكن التراجع عن ذلك: بعد إعداد الفريق يبقى مفعّلاً. |
| `staff.ui.team.start` | Mettre en place l'équipe | إعداد الفريق |
| `staff.ui.team.formIntro` | Le profil du responsable : ce nom de compte et ce mot de passe l'identifieront sur chaque poste. | ملف المسؤول: سيُعرَّف به على كل جهاز باسم الحساب وكلمة المرور هذين. |
| `staff.ui.team.accountName` | Nom de compte du responsable | اسم حساب المسؤول |
| `staff.ui.team.accountNameHint` | Ce n'est pas l'adresse e-mail du compte de la salle. | ليس هو البريد الإلكتروني لحساب القاعة. |
| `staff.ui.team.password` | Mot de passe du responsable | كلمة مرور المسؤول |
| `staff.ui.team.confirmation` | Confirmer le mot de passe du responsable | تأكيد كلمة مرور المسؤول |
| `staff.ui.team.submit` | Continuer | متابعة |
| `staff.ui.team.submitting` | Mise en place… | جارٍ الإعداد… |
| `staff.ui.team.cancel` | Annuler | إلغاء |
| `staff.ui.team.confirmTitle` | Mettre en place l'équipe ? | إعداد الفريق؟ |
| `staff.ui.team.confirmBody` | Le profil « {name} » sera créé comme responsable. | سيُنشأ الملف «{name}» بصفته المسؤول. |
| `staff.ui.team.confirmCta` | Confirmer | تأكيد |
| `staff.ui.team.emailRequired` | Vérifiez d'abord l'adresse e-mail de votre compte : la mise en place de l'équipe l'exige. | تحقّق أولاً من البريد الإلكتروني لحسابك: إعداد الفريق يتطلّب ذلك. |
| `staff.ui.team.emailLink` | Aller à la section « {section} » | الانتقال إلى قسم «{section}» |
| `staff.ui.team.activeBody` | L'équipe est en place. Vous êtes connecté comme « {name} » ({role}). | الفريق مُعَدّ. أنت متصل باسم «{name}» ({role}). |

⚠ Le libellé du lien de la carte « e-mail à vérifier » se compose avec le titre EXISTANT de la section e-mail (`account.ui.email.title`, « البريد الإلكتروني ») : ce titre n'est pas neuf, mais la phrase composée l'est.
