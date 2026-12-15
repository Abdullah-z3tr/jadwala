<div dir="rtl">

# جدولة

موقع عربي يساعدك تخفف عادة وحدة أو تتركها: السجائر، الفيب، الشيشة، دزرت، أو المشروبات الغازية. تحسب كم تصرف عليها، وتختار طريقتك، وتمشي معها يوم بيوم.

**جرّبه:** https://jadwala-sage.vercel.app

<img src="screenshots/hero-dark.png" alt="الصفحة الأولى في الوضع الداكن: وقف تدفع فلوسك للدخان واستثمرها في نفسك" width="100%">

## وش تستفيد منه؟

- **تعرف كم تكلفك العادة.** تحط مصروفك اليومي، ويطلع لك كم يصير في الشهر والسنة ولين 20 سنة، ووش تقدر تسوي بالمبلغ.
- **تختار طريقتك.** توقف مرة وحدة، أو تنزل شوي شوي لين الصفر ومعك حدّ لكل يوم.
- **تلقى بديل وقت الرغبة.** تضغط «جاتني رغبة الحين» وتقول وش السبب، ويعطيك شي تسويه على طول. لكل سبب 6 بدائل.
- **تشوف تقدمك.** أيام التزامك، وكم وفّرت، وكم رغبة هزمتها، وكم باقي على هدفك.
- **الزلّة ما تضيّع تعبك.** عدّاد الأيام المتتالية يبدأ من جديد، ومبلغك ومجموع أيامك يبقون.
- **تعرف وش يصير في جسمك** بعد ما توقف التدخين، من أول 20 دقيقة لين سنة.
- **خصوصيتك محفوظة.** بدون حساب ولا تسجيل، وبياناتك تبقى في جهازك.

## صور من داخل البرنامج

| الحاسبة | وين وصلت | وقت الرغبة |
|:---:|:---:|:---:|
| <img src="screenshots/calc.png" alt="الحاسبة: 25 ريال في اليوم تصير 9,125 ريال في السنة" width="250"> | <img src="screenshots/plan.png" alt="لوحة الخطة: 13 يوم التزام والمبلغ الموفّر وأيام الأسبوع" width="250"> | <img src="screenshots/crave.png" alt="نافذة الرغبة تقترح المشي دقيقتين" width="250"> |

| بداية الخطة | مسار التعافي | شرح الموقع |
|:---:|:---:|:---:|
| <img src="screenshots/start.png" alt="اختيار الترك مرة وحدة أو بالتدريج" width="250"> | <img src="screenshots/path.png" alt="مراحل تحسن الجسم بعد ترك التدخين" width="250"> | <img src="screenshots/explain.png" alt="مشهد متحرك يشرح ختم الأيام" width="250"> |

وله وضع فاتح:

<img src="screenshots/hero-light.png" alt="الصفحة الأولى في الوضع الفاتح مع عدّاد من بداية الخطة" width="100%">

الصور ملتقطة من البرنامج نفسه، والأرقام اللي فيها بيانات تجربة.

## تشغيله على جهازك

الموقع الجاهز في `site/index.html`، افتحه في المتصفح على طول.

لو تبي تعدّل عليه تحتاج [Node.js](https://nodejs.org):

</div>

```bash
git clone https://github.com/Abdullah-z3tr/jadwala.git
cd jadwala/src
npm install
npm run build
npm test
```

<div dir="rtl">

التعديل يكون في `src`، و`npm run build` يطلع منه `site/index.html`. شرح الملفات في [اقرأني.md](اقرأني.md)، والألوان والمقاسات في [DESIGN.md](DESIGN.md).

مبني بـ React و Tailwind CSS و esbuild.

## المعلومات الصحية

مصادرها منظمة الصحة العالمية وهيئة الصحة البريطانية ومراجعات كوكرين وغيرها، والروابط كلها في [ملف القرارات](docs/4-القرارات.md). أسعار الأمثلة تقريبية من ديسمبر 2026.

جدولة أداة دعم سلوكي، وما تغني عن الطبيب أو عيادة الإقلاع عن التدخين.

## الرخصة

المشروع مفتوح برخصة [MIT](LICENSE). تقدر تاخذه وتعدّل عليه وتنشره، حتى لمشروع تجاري، **بشرط إنك تبقي اسم صاحبه ونص الرخصة مع أي نسخة**:

> جدولة، عبدالله الخنبشي (Abdullah-z3tr)
> https://github.com/Abdullah-z3tr/jadwala

الرخصة ما تشمل هذي الأشياء لأن لها حقوقها:

- **الأصوات في `site/sounds`:** من مكتبة تسجيلات مرخصة. لو أخذت المشروع، بدّلها بأصواتك.
- **خط IBM Plex Sans Arabic:** حقوقه لـ IBM، برخصة [SIL OFL 1.1](licenses/IBM-Plex-OFL.txt).
- **رمز الريال السعودي:** الرمز الرسمي للعملة.

## فريق العمل

- **تصميم:** عبدالله الخنبشي
- **فكرة وإشراف:** عبدالإله جبريل

</div>

---

**Jadwala** is an Arabic website that helps you cut down or quit one habit: cigarettes, vape, shisha, nicotine pouches or soft drinks. It shows what the habit costs, builds a quit plan and suggests something to do when a craving hits. No account, and your data stays on your device. MIT licensed: keep the copyright notice (Abdullah-z3tr) in any copy. The sounds in `site/sounds` are not covered.
