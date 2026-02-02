// server/db.ts
import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import {
  users,
  ayahs,
  hadiths,
  readingProgress,
  savedAyahs,
  surahs,
  userStatistics,
  dailyTips,
} from "../drizzle/schema";
import { eq, and, desc, gte, lte } from "drizzle-orm";

let _db: ReturnType<typeof drizzle> | null = null;

/**
 * إنشاء اتصال قاعدة البيانات إذا لم يكن موجودًا مسبقًا
 */
export async function getDb() {
  if (!_db) {
    try {
      const pool = await mysql.createPool({
        host: process.env.DB_HOST ?? "localhost",
        user: process.env.DB_USER ?? "root",
        password: process.env.DB_PASSWORD ?? "1234",
        database: process.env.DB_NAME ?? "nasaih_quran",
        port: Number(process.env.DB_PORT ?? 3306),
        waitForConnections: true,
        connectionLimit: 10,
        queueLimit: 0,
      });

      // Ensure `users` table has expected columns (simple runtime migration)
      try {
        // check `name`
        const [nameRows]: any = await pool.query("SHOW COLUMNS FROM `users` LIKE 'name'");
        if (!nameRows || nameRows.length === 0) {
          console.log('[Database] Adding missing column `name` to `users` table');
          await pool.query("ALTER TABLE `users` ADD COLUMN `name` VARCHAR(255) NOT NULL DEFAULT ''");
        }

        // check `email`
        const [emailRows]: any = await pool.query("SHOW COLUMNS FROM `users` LIKE 'email'");
        if (!emailRows || emailRows.length === 0) {
          console.log('[Database] Adding missing column `email` to `users` table');
          await pool.query("ALTER TABLE `users` ADD COLUMN `email` VARCHAR(255) NOT NULL DEFAULT ''");
        }
      } catch (mErr) {
        // If the `users` table doesn't exist or ALTER fails, log and continue — callers will see errors.
        console.warn('[Database] Runtime migration check failed (users table may not exist yet):', mErr.message ?? mErr);
      }

      // Drizzle's types sometimes mismatch between package instances; cast to any to avoid
      // transient type errors while runtime behavior is correct.
      _db = drizzle(pool as any);
      console.log("[Database] Connected successfully");
    } catch (error) {
      console.error("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

/**
 * الحصول على مستخدم بواسطة id
 */
export async function getUserById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  try {
    const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
    return result[0] ?? undefined;
  } catch (err) {
    console.error(`[db.getUserById] query error for id=${id}:`, err);
    throw err;
  }
}

/**
 * الحصول على مستخدم بواسطة اسم المستخدم
 */
export async function getUserByUsername(username: string) {
  const db = await getDb();
  if (!db) return undefined;

  try {
    const result = await db.select().from(users).where(eq(users.username, username)).limit(1);
    return result[0] ?? undefined;
  } catch (err) {
    console.error(`[db.getUserByUsername] query error for username=${username}:`, err);
    throw err;
  }
}

/**
 * استعلامات القرآن الكريم
 */
export async function getAllSurahs() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(surahs).orderBy(surahs.number);
}

export async function getSurahById(surahId: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(surahs).where(eq(surahs.id, surahId)).limit(1);
  return result[0] ?? undefined;
}

export async function getSurahByNumber(surahNumber: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(surahs).where(eq(surahs.number, surahNumber)).limit(1);
  return result[0] ?? undefined;
}

export async function getAyahsBySurah(surahId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(ayahs).where(eq(ayahs.surahId, surahId)).orderBy(ayahs.ayahNumber);
}

/**
 * استعلامات الأحاديث
 */
export async function getAllHadiths() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(hadiths);
}

/**
 * استعلامات التقدم والإحصائيات
 */
export async function getReadingProgress(userId: number, surahId: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db
    .select()
    .from(readingProgress)
    .where(and(eq(readingProgress.userId, userId), eq(readingProgress.surahId, surahId)))
    .orderBy(desc(readingProgress.readDate))
    .limit(1);

  return result[0] ?? undefined;
}

export async function getReadingProgressForUser(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(readingProgress).where(eq(readingProgress.userId, userId));
}

export async function getUserStatistics(userId: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(userStatistics).where(eq(userStatistics.userId, userId)).limit(1);
  return result[0] ?? undefined;
}

export async function getSavedAyahs(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(savedAyahs).where(eq(savedAyahs.userId, userId));
}

/**
 * حفظ أو تحديث تقدم القراءة لمستخدم في سورة معينة
 */
export async function saveReadingProgress(userId: number, surahId: number, lastReadAyah: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not connected");

  // تحقق من السجل الحالي
  const existing = await db
    .select()
    .from(readingProgress)
    .where(and(eq(readingProgress.userId, userId), eq(readingProgress.surahId, surahId)))
    .limit(1);

  const now = new Date();

  const prev = existing[0]?.lastReadAyah ?? 0;
  const added = Math.max(0, (lastReadAyah ?? 0) - (prev ?? 0));

  if (existing[0]) {
    await db
      .update(readingProgress)
      .set({ lastReadAyah: lastReadAyah, readDate: now, updatedAt: now })
      .where(eq(readingProgress.id, existing[0].id));
  } else {
    await db.insert(readingProgress).values({
      userId,
      surahId,
      lastReadAyah,
      completedAyahs: null,
      readDate: now,
      createdAt: now,
      updatedAt: now,
    } as any);
  }

  // تحديث إحصاءات المستخدم البسيطة
  try {
    const statsRow = await db.select().from(userStatistics).where(eq(userStatistics.userId, userId)).limit(1);
    if (statsRow && statsRow[0]) {
      const currentTotal = (statsRow[0].totalReadAyahs ?? 0) + added;
      await db.update(userStatistics).set({ totalReadAyahs: currentTotal, lastReadDate: now, updatedAt: now }).where(eq(userStatistics.userId, userId));
    } else {
      await db.insert(userStatistics).values({
        userId,
        totalReadAyahs: added,
        totalSavedAyahs: 0,
        lastReadDate: now,
        streakCount: 0,
        longestStreak: 0,
        createdAt: now,
        updatedAt: now,
      } as any);
    }
  } catch (err) {
    console.warn('[db.saveReadingProgress] failed to update userStatistics:', err);
  }
}

/**
 * استعلامات النصائح اليومية
 */
export async function getDailyTip(date: Date) {
  const db = await getDb();
  if (!db) return undefined;

  const startOfDay = new Date(date);
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date(date);
  endOfDay.setHours(23, 59, 59, 999);

  const result = await db
    .select()
    .from(dailyTips)
    .where(and(gte(dailyTips.date, startOfDay), lte(dailyTips.date, endOfDay)))
    .limit(1);

  return result[0] ?? undefined;
}

/**
 * جلب قائمة مصادر الأحاديث المميزة (distinct sources)
 */
export async function getHadithSources() {
  const db = await getDb();
  if (!db) return [];
  const rows = await db.select({ source: hadiths.source }).from(hadiths).groupBy(hadiths.source);
  return rows.map((r: any) => r.source).filter(Boolean);
}

/**
 * دوال إدخال البيانات (insert/update)
 */
export async function insertUser(user: Partial<typeof users.$inferInsert>) {
  const db = await getDb();
  if (!db) throw new Error("Database not connected");

  const result = await db.insert(users).values(user as any);
  return (result as any)?.insertId ?? null;
}

export async function updateUser(userId: number, data: Partial<typeof users.$inferInsert>) {
  const db = await getDb();
  if (!db) throw new Error("Database not connected");

  await db.update(users).set(data).where(eq(users.id, userId));
}

/**
 * تصدير كل الدوال الأساسية
 */
export {
  users,
  ayahs,
  hadiths,
  readingProgress,
  savedAyahs,
  surahs,
  userStatistics,
  dailyTips,
};
