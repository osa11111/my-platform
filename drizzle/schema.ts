import {
  mysqlTable,
  serial,
  varchar,
  int,
  text,
  datetime,
  date,
} from "drizzle-orm/mysql-core";
import { sql } from "drizzle-orm";

/* =========================
   users
========================= */
export const users = mysqlTable("users", {
  id: int("id").primaryKey().autoincrement(),

  username: varchar("username", { length: 100 }).notNull().unique(),
  password: varchar("password", { length: 255 }).notNull(),
  name: varchar("name", { length: 255 }).default(""),
  email: varchar("email", { length: 255 }).default("") ,
  role: varchar("role", { length: 20 }).default("user"),

  createdAt: datetime("created_at")
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`),

  updatedAt: datetime("updated_at")
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/* =========================
   surahs
========================= */
export const surahs = mysqlTable("surahs", {
  id: serial("id").primaryKey(),
  number: int("number").notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  englishName: varchar("englishName", { length: 255 }),
  englishNameTranslation: varchar("englishNameTranslation", {
    length: 255,
  }),
  revelationType: varchar("revelationType", { length: 50 }),
  totalAyahs: int("totalAyahs"),
});

/* =========================
   ayahs
========================= */
export const ayahs = mysqlTable("ayahs", {
  id: serial("id").primaryKey(),
  surahId: int("surahId").notNull(),
  ayahNumber: int("ayahNumber").notNull(),
  text: text("text").notNull(),
  textUthmani: text("textUthmani"),
  textSimple: text("textSimple"),
});

/* =========================
   hadiths
========================= */
export const hadiths = mysqlTable("hadiths", {
  id: serial("id").primaryKey(),
  text: text("text").notNull(),
  category: varchar("category", { length: 255 }),
  source: varchar("source", { length: 255 }),
  reference: varchar("reference", { length: 255 }),
  referenceUrl: varchar("reference_url", { length: 512 }),
  provenance: varchar("provenance", { length: 255 }),
  importedFrom: varchar("imported_from", { length: 255 }),
  grade: varchar("grade", { length: 50 }),
  createdAt: datetime("created_at").default(sql`CURRENT_TIMESTAMP`),
});

/* =========================
   reading_progress
========================= */
export const readingProgress = mysqlTable("reading_progress", {
  id: serial("id").primaryKey(),
  userId: int("user_id").notNull(),
  surahId: int("surah_id").notNull(),
  lastReadAyah: int("last_read_ayah"),
  completedAyahs: int("completed_ayahs"),
  readDate: datetime("read_date"),
  createdAt: datetime("created_at").default(sql`CURRENT_TIMESTAMP`),
  updatedAt: datetime("updated_at").default(sql`CURRENT_TIMESTAMP`),
});

/* =========================
   saved_ayahs
========================= */
export const savedAyahs = mysqlTable("saved_ayahs", {
  id: serial("id").primaryKey(),
  userId: int("user_id").notNull(),
  ayahId: int("ayah_id").notNull(),
  createdAt: datetime("created_at").default(sql`CURRENT_TIMESTAMP`),
});

/* =========================
   user_statistics
========================= */
export const userStatistics = mysqlTable("user_statistics", {
  id: serial("id").primaryKey(),
  userId: int("user_id").notNull(),
  totalReadAyahs: int("total_read_ayahs"),
  totalSavedAyahs: int("total_saved_ayahs"),
  lastReadDate: datetime("last_read_date"),
  streakCount: int("streak_count"),
  longestStreak: int("longest_streak"),
  createdAt: datetime("created_at").default(sql`CURRENT_TIMESTAMP`),
  updatedAt: datetime("updated_at").default(sql`CURRENT_TIMESTAMP`),
});

/* =========================
   daily_tips
========================= */
export const dailyTips = mysqlTable("daily_tips", {
  id: serial("id").primaryKey(),
  text: text("text").notNull(),
  date: date("date").notNull(),
  category: varchar("category", { length: 255 }),
  createdAt: datetime("created_at").default(sql`CURRENT_TIMESTAMP`),
});
