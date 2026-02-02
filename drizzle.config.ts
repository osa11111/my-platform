import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./drizzle/schema.ts",   // ملف المخطط (schema)
  out: "./drizzle",                // مكان ملفات الترحيل (migrations)
  dialect: "mysql",                // نوع قاعدة البيانات
  dbCredentials: {
    url: "mysql://root:1234@localhost:3306/nasaih_quran", // بيانات الاتصال بقاعدة البيانات
  },
});
