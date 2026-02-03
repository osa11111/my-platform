// server/routers.ts
import { z } from "zod";
import { publicProcedure, router, protectedProcedure } from "./_core/trpc";
import {
  getUserByUsername,
  getUserById,
  getAllSurahs,
  getAllHadiths,
  getSurahByNumber,
  getAyahsBySurah,
  getDailyTip,
  getUserStatistics,
  getDb
} from "./db";
import { users, surahs, ayahs, hadiths, readingProgress, savedAyahs, userStatistics } from "../drizzle/schema";
import { TRPCError } from "@trpc/server";
import { eq, sql } from "drizzle-orm";
import bcrypt from "bcryptjs";
import mysql from "mysql2/promise";

// create a simple pool for raw queries (used for hadith endpoints to avoid Drizzle schema mismatches)
let _hadithPool: mysql.Pool | null = null;
function getHadithPool() {
  if (!_hadithPool) {
    _hadithPool = mysql.createPool({
      host: process.env.DB_HOST ?? "localhost",
      user: process.env.DB_USER ?? "root",
      password: process.env.DB_PASSWORD ?? "1234",
      database: process.env.DB_NAME ?? "nasaih_quran",
      port: Number(process.env.DB_PORT ?? 3306),
      waitForConnections: true,
      connectionLimit: 5,
    });
  }
  return _hadithPool;
}

// simple pool for ayah/quick suggestions (kept separate to avoid interfering with drizzle pool)
let _ayahPool: mysql.Pool | null = null;
function getAyahPool() {
  if (!_ayahPool) {
    _ayahPool = mysql.createPool({
      host: process.env.DB_HOST ?? "localhost",
      user: process.env.DB_USER ?? "root",
      password: process.env.DB_PASSWORD ?? "1234",
      database: process.env.DB_NAME ?? "nasaih_quran",
      port: Number(process.env.DB_PORT ?? 3306),
      waitForConnections: true,
      connectionLimit: 5,
    });
  }
  return _ayahPool;
}

/**
 * راوتر المصادقة (Auth Router)
 */
const authRouter = router({
  register: publicProcedure
    .input(
      z.object({
        username: z.string().min(3),
        password: z.string().min(6),
        name: z.string().optional(),
        email: z.string().email().optional(),
      })
    )
    .mutation(async ({ input }) => {
      // تحقق إذا كان المستخدم موجود مسبقًا
      let existingUser;
      try {
        existingUser = await getUserByUsername(input.username);
      } catch (err) {
        console.error('[auth.register] error checking existing user:', err);
        throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'فشل استعلام قاعدة البيانات' });
      }
      if (existingUser) {
        throw new TRPCError({
          code: "CONFLICT",
          message: "اسم المستخدم موجود بالفعل",
        });
      }

      const hashedPassword = await bcrypt.hash(input.password, 10);
      const db = await getDb();
      if (!db) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "فشل الاتصال بقاعدة البيانات",
        });
      }

      // إضافة المستخدم الجديد
      const [result] = await db.insert(users).values({
        username: input.username,
        password: hashedPassword,
        name: input.name,
        email: input.email,
        role: "user",
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      return { success: true, userId: (result as any).insertId };
    }),

  login: publicProcedure
    .input(
      z.object({
        username: z.string(),
        password: z.string(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const user = await getUserByUsername(input.username);
      if (!user) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "خطأ في اسم المستخدم أو كلمة المرور",
        });
      }

      const valid = await bcrypt.compare(input.password, user.password);
      if (!valid) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "خطأ في اسم المستخدم أو كلمة المرور",
        });
      }

      // تحديث آخر تسجيل دخول
      const db = await getDb();
      if (db) {
        await db.update(users).set({ updatedAt: new Date() }).where(eq(users.id, user.id));
      }

      // حفظ الجلسة
      if (ctx.session) {
        ctx.session.userId = user.id;
      }

      return {
        success: true,
        user: {
          id: user.id,
          username: user.username,
          name: user.name,
          email: user.email,
        },
      };
    }),

  me: publicProcedure.query(async ({ ctx }) => {
    return ctx.user ?? null;
  }),

  logout: publicProcedure.mutation(async ({ ctx }) => {
    if (ctx.session) {
      ctx.session.userId = null;
    }
    return { success: true };
  }),
});

/**
 * راوتر القرآن الكريم
 */
const quranRouter = router({
  // قدِّم اسماء الإجراءات التي يستخدمها الـ frontend
  getSurahs: publicProcedure.query(async () => {
    const rows = await getAllSurahs();
    // حوّل الحقول لتطابق التسمية المتوقعة في الواجهة (client)
    return rows.map((r: any) => ({
      id: r.id,
      number: r.number,
      nameArabic: r.name, // في الـ schema اسم الحقل هو `name`
      nameEnglish: r.englishName,
      ayahCount: r.totalAyahs,
      revelationType: r.revelationType,
    }));
  }),

  // راجع اسماء الإجراءات: قد يستخدم الـ client اسم getAllSurahs أو getSurahs
  getAllSurahs: publicProcedure.query(async () => {
    const rows = await getAllSurahs();
    return rows.map((r: any) => ({
      id: r.id,
      number: r.number,
      nameArabic: r.name,
      nameEnglish: r.englishName,
      ayahCount: r.totalAyahs,
      revelationType: r.revelationType,
    }));
  }),

  getSurahDetails: publicProcedure
    .input(z.object({ number: z.number() }))
    .query(async ({ input }) => {
      const surah = await getSurahByNumber(input.number);
      if (!surah) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "السورة غير موجودة",
        });
      }

      const surahAyahs = await getAyahsBySurah(surah.id);
      return { ...surah, ayahs: surahAyahs };
    }),

  // إجراء لجلب آيات حسب معرف السورة (اسم متوقع في الـ client)
  getAyahsBySurah: publicProcedure
    .input(z.object({ surahId: z.number() }))
    .query(async ({ input }) => {
      const ayahRows = await getAyahsBySurah(input.surahId);
      // إزالة الآيات المكررة إن وُجدت (بناءً على رقم الآية)
      const uniqueByNumber = new Map<number, any>();
      for (const a of ayahRows) {
        if (!uniqueByNumber.has(a.ayahNumber)) {
          uniqueByNumber.set(a.ayahNumber, a);
        }
      }
      return Array.from(uniqueByNumber.values()).map((a: any) => ({
        id: a.id,
        ayahNumber: a.ayahNumber,
        text: a.text,
        tafsir: a.tafsir ?? null,
      }));
    }),

  saveProgress: protectedProcedure
    .input(z.object({ surahId: z.number(), ayahNumber: z.number() }))
    .mutation(async ({ input, ctx }) => {
      const user = ctx.user;
      if (!user) throw new TRPCError({ code: 'UNAUTHORIZED', message: 'يجب تسجيل الدخول لحفظ التقدم' });

      try {
        // حفظ التقدم في قاعدة البيانات
        await (await import('./db')).saveReadingProgress(user.id, input.surahId, input.ayahNumber);
      } catch (err) {
        console.error('[quran.saveProgress] error:', err);
        throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'فشل حفظ التقدم' });
      }

      // إرجاع الإحصاءات المحدثة
      const stats = await getUserStatistics(user.id);
      return { success: true, stats: stats ?? null, message: `تم حفظ التقدم: آية ${input.ayahNumber}` };
    }),
  getMyProgress: protectedProcedure.query(async ({ ctx }) => {
    const user = ctx.user;
    if (!user) return [];
    const rows = await (await import('./db')).getReadingProgressForUser(user.id);
    return rows || [];
  }),

  // بحث مبسط في الآيات (تنفيذ جلب كامل ثم فلترة كحل بدائي)
  searchAyahs: publicProcedure
    .input(z.object({ query: z.string() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      // خيار بسيط: جلب جميع الآيات ثم فلترتها في الذاكرة
      const allAyahs = await db.select().from(ayahs);
      const q = input.query.trim();
      if (!q) return [];
      const results = allAyahs.filter((a: any) => a.text && a.text.includes(q));
      return results.map((a: any) => ({
        id: a.id,
        ayahNumber: a.ayahNumber,
        text: a.text,
        // schema does not include tafsir column; keep returned fields minimal
      }));
    }),

  // quick suggestions / autocomplete (uses SQL LIKE and LIMIT)
  suggestAyahs: publicProcedure
    .input(z.object({ query: z.string(), limit: z.number().min(1).max(100).optional() }).optional())
    .query(async ({ input }) => {
      const q = input?.query?.trim() ?? "";
      const limit = input?.limit ?? 8;
      if (!q) return [];

      try {
        const pool = getAyahPool();
        const [rows]: any = await pool.query(
          'SELECT id, ayahNumber, text FROM ayahs WHERE text LIKE ? LIMIT ?',
          [`%${q}%`, limit]
        );
        return (rows || []).map((r: any) => ({
          id: r.id,
          ayahNumber: r.ayahNumber,
          text: r.text,
        }));
      } catch (err) {
        console.error('[quran.suggestAyahs] error:', err);
        return [];
      }
    }),
});

/**
 * راوتر الأحاديث
 */
const hadithRouter = router({
  getAllHadiths: publicProcedure.query(async () => {
    try {
      const pool = getHadithPool();
      const [rows]: any = await pool.query('SELECT * FROM hadiths LIMIT 100');
      return (rows || []).map((r: any) => ({
        id: r.id,
        text: r.text,
        category: r.category,
        source: r.source,
        reference: r.reference ?? null,
        referenceUrl: r.reference_url ?? r.referenceUrl ?? null,
        provenance: r.provenance ?? null,
        importedFrom: r.imported_from ?? r.importedFrom ?? null,
        grade: r.grade ?? null,
        narrator: r.narrator ?? null,
      }));
    } catch (err) {
      console.error('[hadith.getAllHadiths] error:', err);
      throw err;
    }
  }),

  getSources: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    // use helper from db.ts
    const sources = await (await import('./db')).getHadithSources();
    return sources;
  },),

  // distinct categories list
  getCategories: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    const rows = await db.select({ category: hadiths.category }).from(hadiths).groupBy(hadiths.category);
    return rows.map((r: any) => r.category).filter(Boolean);
  }),

  // server-side pagination for hadiths (prevents fetching all rows)
  getPagedHadiths: publicProcedure
    .input(z.object({ page: z.number().min(0).optional(), pageSize: z.number().min(1).optional() }).optional())
    .query(async ({ input }) => {
      try {
        const page = input?.page ?? 0;
        const pageSize = input?.pageSize ?? 10;
        const pool = getHadithPool();
        const [[countRow]]: any = await pool.query('SELECT COUNT(*) AS cnt FROM hadiths');
        const total = (countRow && countRow.cnt) ? Number(countRow.cnt) : 0;
        const offset = page * pageSize;
        const [rows]: any = await pool.query('SELECT * FROM hadiths LIMIT ? OFFSET ?', [pageSize, offset]);
        return {
          items: (rows || []).map((r: any) => ({
            id: r.id,
            text: r.text,
            category: r.category,
            source: r.source,
            reference: r.reference ?? null,
            referenceUrl: r.reference_url ?? r.referenceUrl ?? null,
            provenance: r.provenance ?? null,
            importedFrom: r.imported_from ?? r.importedFrom ?? null,
            grade: r.grade ?? null,
            narrator: r.narrator ?? null,
          })),
          total,
        };
      } catch (err) {
        console.error('[hadith.getPagedHadiths] error:', err);
        throw err;
      }
    }),

  getByCategory: publicProcedure
    .input(z.object({ category: z.string() }))
    .query(async ({ input }) => {
      try {
        const pool = getHadithPool();
        const [rows]: any = await pool.query('SELECT * FROM hadiths WHERE category = ? LIMIT 1000', [input.category]);
        return rows || [];
      } catch (err) {
        console.error('[hadith.getByCategory] error:', err);
        return [];
      }
    }),

  getBySource: publicProcedure
    .input(z.object({ source: z.string() }))
    .query(async ({ input }) => {
      try {
        const pool = getHadithPool();
        const [rows]: any = await pool.query('SELECT * FROM hadiths WHERE source = ? LIMIT 1000', [input.source]);
        return rows || [];
      } catch (err) {
        console.error('[hadith.getBySource] error:', err);
        return [];
      }
    }),

  search: publicProcedure
    .input(z.object({ query: z.string(), category: z.string().optional(), source: z.string().optional() }))
    .query(async ({ input }) => {
      const q = input.query.trim();
      if (!q) return [];

      try {
        const pool = getHadithPool();
        // select all columns (some DB exports have different schema); filter optionally
        let sql = 'SELECT * FROM hadiths WHERE text LIKE ?';
        const params: any[] = [`%${q}%`];
        if (input.category) {
          sql += ' AND category = ?';
          params.push(input.category);
        }
        if (input.source) {
          sql += ' AND source = ?';
          params.push(input.source);
        }
        sql += ' LIMIT 1000';

        const [rows]: any = await pool.query(sql, params);
        return (rows || []).map((r: any) => ({
          id: r.id,
          text: r.text,
          category: r.category ?? null,
          source: r.source ?? null,
          reference: r.reference ?? r.reference_url ?? null,
          referenceUrl: r.reference_url ?? r.referenceUrl ?? null,
          provenance: r.provenance ?? null,
          importedFrom: r.imported_from ?? r.importedFrom ?? null,
          grade: r.grade ?? null,
          narrator: r.narrator ?? null,
        }));
      } catch (err) {
        console.error('[hadith.search] error:', err);
        return [];
      }
    }),
});

/**
 * تصدير الراوتر الرئيسي
 */
export const appRouter = router({
  auth: authRouter,
  quran: quranRouter,
  hadith: hadithRouter,
  misc: router({
    getDailyTip: publicProcedure
      .input(z.object({ date: z.string().optional() }).optional())
      .query(async ({ input }) => {
        const date = input?.date ? new Date(input.date) : new Date();
        const tip = await getDailyTip(date);
        return tip ?? null;
      }),

    getUserStatistics: publicProcedure
      .input(z.object({ userId: z.number() }))
      .query(async ({ input }) => {
        const stats = await getUserStatistics(input.userId);
        return stats ?? null;
      }),
    // حذف سجلات التقدم القديمة للمستخدم (محمي - يجب تسجيل الدخول)
    clearOldStatistics: protectedProcedure
      .input(z.object({ days: z.number().min(1).optional() }).optional())
      .mutation(async ({ input, ctx }) => {
        const user = ctx.user;
        if (!user) throw new TRPCError({ code: 'UNAUTHORIZED', message: 'يجب تسجيل الدخول' });
        const days = input?.days ?? 365;
        const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
        try {
          const pool = getHadithPool();
          // count matching rows first for clarity
          // include rows where read_date IS NULL OR read_date < cutoff
          const [[countRow]]: any = await pool.query(
            'SELECT COUNT(*) AS cnt FROM reading_progress WHERE user_id = ? AND (read_date IS NULL OR read_date < ?)',
            [user.id, cutoff]
          );
          const matchCount = Number(countRow?.cnt ?? 0);
          if (matchCount === 0) {
            console.log(`[misc.clearOldStatistics] user=${user.id} cutoff=${cutoff.toISOString()} matched=0`);
            return { success: true, deleted: 0, matched: 0 };
          }
          const [res]: any = await pool.query(
            'DELETE FROM reading_progress WHERE user_id = ? AND (read_date IS NULL OR read_date < ?)',
            [user.id, cutoff]
          );
          console.log(`[misc.clearOldStatistics] user=${user.id} cutoff=${cutoff.toISOString()} deleted=${res?.affectedRows ?? 0}`);
          // after deletion, optionally recompute or adjust user_statistics later
          return { success: true, deleted: res?.affectedRows ?? 0, matched: matchCount };
        } catch (err) {
          console.error('[misc.clearOldStatistics] error:', err);
          throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'فشل حذف السجلات القديمة' });
        }
      }),
  }),
});

export type AppRouter = typeof appRouter;
