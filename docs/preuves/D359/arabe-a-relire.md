# D359 — les textes ARABES neufs du portillon du personnel (L36-4a), À FAIRE RELIRE PAR UN ARABOPHONE (R-6)

**Statut : aucun humain ne les a relus.** Ils ont été écrits par la session ; la porte de parité (`staff-catalog.test.ts`, `i18n-parity.spec.ts`) mesure leur PRÉSENCE, leur script (lettres arabes), leurs paramètres — **pas leur justesse**. La relecture bloque la partie arabe du lot a (et de b à e, cadrage D358 § 9-3) : **une entrée du backlog** (`[I18N]`). Les 24 clés `staff.errors.*` et `staff.validation.*` de D341 à D356 sont, elles aussi, non relues (backlog existant).

⚠ Points à regarder en particulier : (1) le mot « PIN » est laissé en lettres latines dans la phrase arabe (« رمز PIN ») — choix de la session, à confirmer ; (2) « profil du personnel » est rendu « ملف الموظفين » ; (3) « Quitter ce poste » est rendu « مغادرة هذا الجهاز » ; (4) « Verrouiller » est rendu « قفل » ; (5) les formes verbales et le registre (tutoiement/vouvoiement : l’arabe n’en distingue pas, mais le niveau de politesse reste à juger).

| clé | français (référence) | arabe (à relire) |
|---|---|---|
| `staff.ui.entry.title` | Profil du personnel | ملف الموظفين |
| `staff.ui.entry.intro` | Identifiez-vous avec votre nom de compte du personnel. Ce n'est pas l'adresse e-mail du compte de la salle. | عرّف بنفسك باسم حساب الموظفين الخاص بك. وهو ليس البريد الإلكتروني لحساب القاعة. |
| `staff.ui.entry.accountName` | Nom de compte du personnel | اسم حساب الموظف |
| `staff.ui.entry.password` | Mot de passe du personnel | كلمة مرور الموظف |
| `staff.ui.entry.submit` | Ouvrir mon profil | فتح ملفي |
| `staff.ui.entry.submitting` | Ouverture… | جارٍ الفتح… |
| `staff.ui.entry.help` | Mot de passe oublié ou expiré ? Demandez à votre responsable d'en créer un nouveau. | نسيت كلمة المرور أو انتهت صلاحيتها؟ اطلب من مسؤولك إنشاء كلمة مرور جديدة. |
| `staff.ui.entry.leave` | Quitter ce poste | مغادرة هذا الجهاز |
| `staff.ui.secret.pinTitle` | Voici votre code PIN | هذا هو رمز PIN الخاص بك |
| `staff.ui.secret.pinNotice` | Notez-le maintenant : il ne sera plus affiché. | دوّنه الآن: لن يُعرض مرة أخرى. |
| `staff.ui.secret.ack` | Je l'ai noté | لقد دوّنته |
| `staff.ui.password.title` | Changer mon mot de passe | تغيير كلمة مروري |
| `staff.ui.password.mandatoryIntro` | Votre mot de passe doit être changé avant de continuer. | يجب تغيير كلمة المرور قبل المتابعة. |
| `staff.ui.password.voluntaryIntro` | Choisissez un nouveau mot de passe pour votre profil du personnel. | اختر كلمة مرور جديدة لملفك في الموظفين. |
| `staff.ui.password.current` | Mot de passe actuel | كلمة المرور الحالية |
| `staff.ui.password.new` | Nouveau mot de passe | كلمة المرور الجديدة |
| `staff.ui.password.confirm` | Confirmer le nouveau mot de passe | تأكيد كلمة المرور الجديدة |
| `staff.ui.password.submit` | Changer le mot de passe | تغيير كلمة المرور |
| `staff.ui.password.submitting` | Enregistrement… | جارٍ الحفظ… |
| `staff.ui.password.mismatch` | Les deux mots de passe ne sont pas identiques. | كلمتا المرور غير متطابقتين. |
| `staff.ui.password.done` | Votre mot de passe a été changé. | تم تغيير كلمة المرور. |
| `staff.ui.password.close` | Fermer | إغلاق |
| `staff.ui.password.cancel` | Annuler | إلغاء |
| `staff.ui.unknown.title` | État du personnel indisponible | حالة الموظفين غير متاحة |
| `staff.ui.unknown.body` | L'état de votre profil n'a pas pu être lu. Rien n'est affiché tant qu'il ne l'est pas. | تعذّرت قراءة حالة ملفك. لا يُعرض شيء ما دامت غير مقروءة. |
| `staff.ui.unknown.retry` | Réessayer | إعادة المحاولة |
| `staff.ui.menu.changePassword` | Changer mon mot de passe | تغيير كلمة مروري |
| `staff.ui.menu.lock` | Verrouiller | قفل |
| `staff.ui.menu.leave` | Quitter ce poste | مغادرة هذا الجهاز |
| `staff.ui.errors.sessionEnded` | Votre session du personnel est terminée : identifiez-vous de nouveau. | انتهت جلسة الموظفين: عرّف بنفسك من جديد. |
| `staff.ui.errors.rateLimited` | Trop de tentatives. Réessayez dans quelques minutes. | محاولات كثيرة. أعد المحاولة بعد بضع دقائق. |
| `staff.ui.errors.outage` | Service momentanément indisponible. Réessayez. | الخدمة غير متاحة مؤقتًا. أعد المحاولة. |
| `staff.ui.errors.refusedGeneric` | Cette demande a été refusée. | تم رفض هذا الطلب. |

33 clés. Dérivé du catalogue (`packages/i18n/messages/ar.json`) le jour de la clôture ; si le catalogue change, ce fichier se régénère, il ne se retouche pas à la main.
