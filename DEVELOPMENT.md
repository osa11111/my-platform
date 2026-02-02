# 🔧 دليل التطوير - منصة نصائح الدينية

## هيكل المشروع المفصل

### 📂 مجلد `client/` - الواجهة الأمامية

```
client/
├── src/
│   ├── pages/
│   │   ├── Home.tsx           # الصفحة الرئيسية
│   │   ├── Quran.tsx          # صفحة القرآن الكريم
│   │   ├── Hadiths.tsx        # صفحة الأحاديث
│   │   └── NotFound.tsx       # صفحة 404
│   ├── components/
│   │   ├── ui/                # مكونات shadcn/ui
│   │   └── ErrorBoundary.tsx  # معالج الأخطاء
│   ├── contexts/
│   │   └── ThemeContext.tsx   # سياق المظهر
│   ├── lib/
│   │   └── trpc.ts            # عميل tRPC
│   ├── App.tsx                # التطبيق الرئيسي
│   ├── main.tsx               # نقطة الدخول
│   └── index.css              # الأنماط العامة
└── public/                    # الملفات الثابتة
```

### 📂 مجلد `server/` - الخادم الخلفي

```
server/
├── routers.ts                 # جميع الوظائف (procedures)
├── db.ts                      # استعلامات قاعدة البيانات
├── quran.test.ts              # اختبارات الوحدة
├── _core/
│   ├── index.ts               # نقطة دخول الخادم
│   ├── context.ts             # سياق tRPC
│   ├── trpc.ts                # إعدادات tRPC
│   ├── env.ts                 # متغيرات البيئة
│   ├── cookies.ts             # إدارة الكوكيز
│   └── ...                    # ملفات النظام الأخرى
```

### 📂 مجلد `drizzle/` - قاعدة البيانات

```
drizzle/
├── schema.ts                  # تعريف الجداول
└── migrations/                # سجل التغييرات
```

---

## 🗄️ جداول قاعدة البيانات

### 1. جدول `surahs` - السور القرآنية

```typescript
{
  id: int (مفتاح أساسي)
  number: int (رقم السورة 1-114)
  nameArabic: varchar (اسم السورة بالعربية)
  nameEnglish: varchar (اسم السورة بالإنجليزية)
  ayahCount: int (عدد الآيات)
  revelationType: varchar (مكية/مدنية)
  createdAt: timestamp
}
```

### 2. جدول `ayahs` - الآيات القرآنية

```typescript
{
  id: int (مفتاح أساسي)
  surahId: int (رقم السورة)
  ayahNumber: int (رقم الآية)
  text: text (نص الآية)
  tafsir: text (التفسير المبسط)
  createdAt: timestamp
}
```

### 3. جدول `hadiths` - الأحاديث النبوية

```typescript
{
  id: int (مفتاح أساسي)
  hadithId: varchar (معرف فريد)
  text: text (نص الحديث)
  source: varchar (المصدر: البخاري، مسلم، إلخ)
  category: varchar (الموضوع: الإيمان، الأخلاق، إلخ)
  narrator: varchar (الراوي)
  createdAt: timestamp
}
```

### 4. جداول أخرى

- `readingProgress` - تتبع التقدم اليومي
- `savedAyahs` - الآيات المحفوظة
- `dailyTips` - النصائح اليومية
- `userStatistics` - إحصائيات المستخدم

---

## 🔌 الـ APIs (Procedures)

### القرآن الكريم

```typescript
// جلب جميع السور
trpc.quran.getSurahs.useQuery()

// جلب سورة محددة مع آياتها
trpc.quran.getSurahWithAyahs.useQuery({ surahId: 1 })

// البحث عن آيات
trpc.quran.searchAyahs.useQuery({ query: "الحمد" })
```

### الأحاديث

```typescript
// جلب جميع الأحاديث
trpc.hadiths.getHadiths.useQuery()

// جلب الأحاديث حسب الموضوع
trpc.hadiths.getByCategory.useQuery({ category: "الأخلاق" })

// البحث عن أحاديث
trpc.hadiths.search.useQuery({ query: "الكلمة الطيبة" })
```

---

## 📝 كيفية إضافة ميزة جديدة

### مثال: إضافة ميزة "المفضلة"

#### الخطوة 1: تحديث قاعدة البيانات

في `drizzle/schema.ts`:

```typescript
export const favorites = mysqlTable("favorites", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  ayahId: int("ayahId"),
  hadithId: int("hadithId"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});
```

ثم شغّل:
```bash
pnpm db:push
```

#### الخطوة 2: إضافة دالة في `server/db.ts`

```typescript
export async function addFavorite(userId: int, ayahId?: int, hadithId?: int) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.insert(favorites).values({
    userId,
    ayahId,
    hadithId,
  });
}
```

#### الخطوة 3: إضافة procedure في `server/routers.ts`

```typescript
favorites: router({
  add: protectedProcedure
    .input(z.object({ ayahId: z.number().optional(), hadithId: z.number().optional() }))
    .mutation(({ ctx, input }) => 
      addFavorite(ctx.user.id, input.ayahId, input.hadithId)
    ),
  
  list: protectedProcedure.query(({ ctx }) =>
    getFavorites(ctx.user.id)
  ),
}),
```

#### الخطوة 4: استخدام في الواجهة الأمامية

```typescript
const { mutate: addFavorite } = trpc.favorites.add.useMutation();

const handleAddFavorite = (ayahId: number) => {
  addFavorite({ ayahId });
};
```

---

## 🧪 كتابة الاختبارات

في `server/quran.test.ts`:

```typescript
import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";

describe("quran.getSurahs", () => {
  it("should return all surahs", async () => {
    const caller = appRouter.createCaller({
      user: null,
      req: {} as any,
      res: {} as any,
    });

    const surahs = await caller.quran.getSurahs();
    expect(surahs).toHaveLength(30);
    expect(surahs[0]).toHaveProperty("nameArabic");
  });
});
```

تشغيل الاختبارات:
```bash
pnpm test
```

---

## 🎨 تخصيص التصميم

### تغيير الألوان

في `client/src/index.css`:

```css
@layer base {
  :root {
    --background: 0 0% 100%;
    --foreground: 0 0% 3.6%;
    --primary: 217 91% 60%;  /* اللون الأساسي */
    --primary-foreground: 210 40% 98%;
    /* ... ألوان أخرى */
  }
}
```

### تغيير الخطوط

في `client/index.html`:

```html
<link href="https://fonts.googleapis.com/css2?family=Noto+Naskh+Arabic:wght@400;700&display=swap" rel="stylesheet">
```

---

## 📊 الإحصائيات والتقارير

### إضافة إحصائيات مخصصة

```typescript
export async function getUserStats(userId: int) {
  const db = await getDb();
  const stats = await db
    .select()
    .from(userStatistics)
    .where(eq(userStatistics.userId, userId));
  
  return stats[0];
}
```

---

## 🚀 نشر المشروع

### بناء للإنتاج

```bash
pnpm build
```

### تشغيل الإنتاج محلياً

```bash
pnpm start
```

### نشر على خادم

1. انسخ المشروع إلى الخادم
2. شغّل `pnpm install`
3. شغّل `pnpm build`
4. شغّل `pnpm start`

---

## 📚 مراجع مفيدة

- [React Documentation](https://react.dev)
- [TailwindCSS](https://tailwindcss.com)
- [tRPC](https://trpc.io)
- [Drizzle ORM](https://orm.drizzle.team)
- [Express.js](https://expressjs.com)

---

## 💡 نصائح التطوير

1. **استخدم TypeScript**: يساعد في اكتشاف الأخطاء مبكراً
2. **اكتب اختبارات**: لكل ميزة جديدة
3. **اتبع معايير الكود**: استخدم `pnpm format`
4. **اقرأ الأخطاء**: تساعد في حل المشاكل بسرعة
5. **استخدم Git**: احفظ تغييراتك بانتظام

---

**تم التصميم بواسطة: أسامة أحمد عبد الله** ✨

**استمتع بالتطوير! 🚀**
