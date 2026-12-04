# Kinetic Buttons — مكتبة الأزرار الحيّة

أزرار متحركة (حركة + صوت + لمس) جاهزة للاستخدام في أي مشروع. **ملف واحد، بدون أي اعتماديات، يحقن تنسيقه بنفسه.**

| النوع | ما يفعله |
|---|---|
| `download` | يتحول لدائرة + عدّاد تقدّم + علامة صح. يدعم تحميل ملف حقيقي بنسبة تقدم فعلية |
| `upload` | يفتح منتقي الملفات ثم يعرض التقدم. تربطه برفعك الحقيقي عبر `onStart` |
| `delete` | حروف الكلمة تتساقط داخل سلة وتُغلق ثم يتحول لدائرة (يدعم العربية) |
| `share` | نافذة مشاركة (واتساب، تيليجرام، فيسبوك، X…) + نسخ الرابط + مشاركة النظام |
| `copy` | ينسخ نصاً أو رابطاً حقيقياً للحافظة |
| `submit` / `save` | للإرسال والحفظ — اربطهما بأي عملية |

---

## 1) الاستيراد (اختر الأنسب لمشروعك)

### مشاريع Vite / React / Next / Lovable / Bolt / v0 / Cursor
انسخ `kinetic-buttons.js` (و `kinetic-buttons.d.ts` لو TypeScript) إلى `src/lib/` ثم في ملف الدخول (`main.tsx` / `layout.tsx`):
```js
import "./lib/kinetic-buttons.js";
```
وبعدها استخدم الزر في أي مكان:
```html
<button data-kb="download"></button>
```
> أو في React انسخ أيضاً `KineticButton.tsx`:
> `<KineticButton type="upload" theme="violet" onStart={async ({files, progress}) => {…}} />`

### HTML عادي بدون أي أدوات
```html
<script src="kinetic-buttons.global.js"></script>
<button data-kb="share"></button>
```

### من GitHub / npm
ارفع المجلد كمستودع ثم: `npm i github:USERNAME/kinetic-buttons` ثم `import KB from "kinetic-buttons"`.

### قل للذكاء الاصطناعي كيف يستخدمها
الصق محتوى `AI-GUIDE.md` في المحادثة (أو احفظه كـ `AGENTS.md` / قواعد Cursor) فيستخدم المكتبة تلقائياً بدل كتابة أزرار من الصفر.

---

## 2) التحكم بالزر

بالـ HTML (`data-kb-*`) أو بالكود `KB.mount(el, {...})` / `btn.kb.set({...})`:

| الخيار | القيم | مثال |
|---|---|---|
| `theme` | `emerald` `ocean` `violet` `crimson` `sunset` `graphite` `snow` | `data-kb-theme="violet"` |
| `color` | أي لون CSS (تُشتق منه الدرجات تلقائياً) | `data-kb-color="#ff2d7a"` |
| `size` | `sm` `md` `lg` أو رقم بالبكسل (ارتفاع الزر) | `data-kb-size="lg"` |
| `variant` | `solid` `outline` | `data-kb-variant="outline"` |
| `label` | نص الزر (الافتراضي حسب اللغة) | `data-kb-label="احفظ الآن"` |
| `icon` | `none` لإخفاء الأيقونة | `data-kb-icon="none"` |
| `speed` | `1` عادي، `2` ضعف السرعة | `data-kb-speed="1.5"` |
| `sound` | `false` لكتم زر واحد | `data-kb-sound="off"` |
| `duration` | مدة التقدم الوهمي بالمللي ثانية | `data-kb-duration="2000"` |

خيارات خاصة: `download` → `href`, `filename` · `upload` → `accept`, `multiple` · `share` → `url`, `title`, `menu:false` · `copy` → `copy` (نص) أو `target` (محدد CSS).

إعدادات عامة لكل الأزرار:
```js
KB.config({ sound: false, volume: 0.6, speed: 1.2, lang: "ar", theme: "ocean", size: "lg", variant: "solid" });
```
الخط يُورَّث من موقعك. لتغييره: `--kb-font: "Cairo", sans-serif;`

---

## 3) ربط عملية حقيقية

`onStart` هو قلب الربط. أرجع Promise والزر يتبعه: ينجح عند `resolve` ويُظهر حالة الخطأ (اهتزاز + ✕) عند `reject`.
```js
KB.mount(el, {
  type: "upload",
  async onStart({ files, progress }) {              // progress(0-100) لتقدم حقيقي
    await new Promise((ok, no) => {
      const x = new XMLHttpRequest(); x.open("POST", "/api/upload");
      x.upload.onprogress = e => progress(e.loaded / e.total * 100);
      x.onload = ok; x.onerror = no;
      const f = new FormData(); f.append("file", files[0]); x.send(f);
    });
  },
  onDone: () => toast("تم الرفع"),
  onError: e => toast("فشل الرفع"),
});

KB.mount(deleteBtn, { type: "delete", onStart: () => fetch("/api/item/7", { method: "DELETE" }) });
```
بدون `onStart` يشتغل الزر بتقدم تجريبي (مناسب للعرض).
الأحداث تصعد من العنصر: `kb:start` · `kb:done` · `kb:error` (`e.detail`).

الواجهة البرمجية: `KB.create("download", opts)` ينشئ زراً · `btn.kb.run()` يشغّله برمجياً · `btn.kb.set({...})` يعدّل · `btn.kb.destroy()`.

---

## 4) التوسّع — إضافة أشياء جديدة

**لون / ثيم جديد**
```js
KB.theme("brand", "#ff2d7a");                      // لون واحد يكفي
KB.theme("gold", { color: "#d9a400", a: "#ffd54a", c: "#7a5a00" });   // تحكم كامل بالدرجات
```
```html
<button data-kb="save" data-kb-theme="brand"></button>
```

**زر جديد بالكامل** (يرث كل الحركة والصوت والتحكم)
```js
KB.register("sync", {
  icon: '<path d="M21 12a9 9 0 0 1-15 6.7L3 16M3 12a9 9 0 0 1 15-6.7L21 8M3 21v-5h5M21 3v5h-5"/>',
  vb: 24,                       // مقاس الـ viewBox (الافتراضي 26)
  label: "sync",                // مفتاح ترجمة أو نص مباشر
  theme: "ocean",
  duration: 2000,
  task: (ctl) => fetch("/api/sync"),   // اختياري
});
```
**حركة مخصصة بالكامل** (مثل زر الحذف): مرّر `build(b,label)` لإنتاج الـ HTML و `play(b,ctl,promise)` لكتابة التسلسل. راجع `register('delete', …)` داخل `kinetic-buttons.js` كمثال.

**لغة جديدة:** `KB.i18n.fr = { download: "Télécharger", … }` ثم `KB.config({ lang: "fr" })`.
**تطبيق مشاركة جديد:** `KB.share.add("linkedin", { label: "LinkedIn", color: "0A66C2", slug: "linkedin", url: (u) => "https://www.linkedin.com/sharing/share-offsite/?url=" + encodeURIComponent(u) })`.

---

## الملفات
```
kinetic-buttons.js          المكتبة (ES module) ← هذا هو الملف الأساسي
kinetic-buttons.global.js   نفس المكتبة لـ <script> عادي
kinetic-buttons.d.ts        أنواع TypeScript
KineticButton.tsx           مكوّن React
AI-GUIDE.md                 تعليمات للذكاء الاصطناعي
index.html                  صفحة العرض والتحكم المباشر (قائمة بذاتها)
```
**ملاحظات:** تدعم `prefers-reduced-motion` وRTL ولوحة المفاتيح وقارئات الشاشة. أيقونات تطبيقات المشاركة تُجلب من cdn.simpleicons.org وتتحول تلقائياً لشارة بحرف الاسم إن لم تتوفر.
