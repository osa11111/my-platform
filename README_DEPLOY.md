نشر المنصة — دليل سريع

هذا الملف يوضّح خطوات نشر المشروع (الواجهة + الخادم) باستخدام GitHub + Render + PlanetScale (MySQL).

ملاحظة: لا يمكنني إنشاء حسابات نيابة عنك أو رفع إلى GitHub بدون بياناتك. سأنشئ الملفات اللازمة داخل المستودع ويمكنك اتباع الخطوات لربطه بالخدمات.

الخطوات العامة:

1) ادفع الشيفرة إلى GitHub
   - أنشئ repo جديد على GitHub وادفع الكود:

```bash
git init
git add .
git commit -m "prepare for deploy"
git remote add origin https://github.com/<username>/<repo>.git
git push -u origin main
```

2) أنشئ قاعدة بيانات MySQL مجانية (PlanetScale)
   - سجّل في https://planetscale.com وأنشئ قاعدة جديدة.
   - أنشئ Branch (عادة main) وأنشئ Password (or Passwordless connection) واحصل على بيانات الاتصال.

3) ربط repo بـ Render
   - سجّل/ادخل إلى https://render.com
   - اختر "New" → "Web Service" → اربط حساب GitHub واختر الريبو/الفرع
   - إعدادات البناء:
     - Build Command: pnpm install && pnpm build
     - Start Command: node dist/index.js
     - Root Directory: (Leave empty) repo root
   - أضف متغيرات البيئة (Environment):
     - DB_HOST, DB_USER, DB_PASSWORD, DB_NAME, DB_PORT
     - JWT_SECRET
     - NODE_ENV=production
   - ابدأ النشر.

4) تشغيل محلياً قبل النشر (اختياري لكن موصى به)
   - انسخ `.env.example` إلى `.env` واملأ القيم المحلية
   - تثبيت وبناء وتشغيل:

```bash
pnpm install
pnpm build
node dist/index.js
```

5) مهاجرات وتهيئة قاعدة البيانات
   - إذا كنت تحتاج إنشاء الجداول حسب `drizzle/schema.ts` فشغّل:

```bash
pnpm run db:push
```

6) بعد النشر
   - افتح عنوان الخدمة الذي يعطيه Render وتحقق من تسجيل الدخول، ثم جرّب زر "حذف الإحصائيات القديمة".

ملفات مساعدة أضفتها في المستودع:
- `.env.example` — مثال للمتغيرات البيئية
- `README_DEPLOY.md` — هذا الملف

إذا تريد، أستطيع:
- إعداد `render.yaml` لعمل Infrastructure-as-code (أقوم بإنشاءه هنا)،
- أو إنشاء GitHub Actions لنشر تلقائي (تحتاج مفتاح API من Render)،
- أو إرشادك خطوة بخطوة أثناء الربط من حسابك.

أخبرني أي مسار تفضّل (Render أو Vercel أو Railway) وسأكمل الإرشادات أو أضيف ملفات التهيئة المطلوبة.