// scripts/seed-data.mjs
import axios from "axios";
import mysql from "mysql2/promise";
import dotenv from "dotenv";

dotenv.config();

// إعدادات قاعدة البيانات مباشرة
const connection = await mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "1234",
  database: "nasaih_quran",
  port: 3306,
});

// دالة لجلب البيانات مع إعادة المحاولة
async function fetchWithRetry(url, retries = 3, delay = 3000, timeout = 60000) {
  for (let i = 0; i < retries; i++) {
    try {
      const res = await axios.get(url, { timeout });
      return res;
    } catch (err) {
      console.warn(`⚠️ فشل الطلب (${i + 1}/${retries}) لـ: ${url} - إعادة المحاولة بعد ${delay}ms`);
      await new Promise(r => setTimeout(r, delay));
    }
  }
  throw new Error(`❌ فشل جلب البيانات بعد ${retries} محاولات: ${url}`);
}

console.log("🔄 جاري جلب بيانات القرآن الكريم من Quran Cloud API...");

try {
  // جلب جميع السور
  const surahsResponse = await fetchWithRetry("https://api.alquran.cloud/v1/surah");
  const surahs = surahsResponse.data.data;
  console.log(`✅ تم جلب ${surahs.length} سورة`);

  const surahIdMap = {};

  // إدراج السور في قاعدة البيانات
  for (const surah of surahs) {
    await connection.execute(
      `INSERT INTO surahs (number, name, englishName, englishNameTranslation, revelationType, totalAyahs)
       VALUES (?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE name = VALUES(name)`,
      [
        surah.number,
        surah.name,
        surah.englishName,
        surah.englishNameTranslation || "",
        surah.revelationType === "Meccan" ? "مكية" : "مدنية",
        surah.numberOfAyahs,
      ]
    );

    const [rows] = await connection.execute(
      `SELECT id FROM surahs WHERE number = ?`,
      [surah.number]
    );
    const id = rows[0].id;
    surahIdMap[surah.number] = id;
  }
  console.log("✅ تم إدراج جميع السور بنجاح");

  // إدراج الآيات لكل سورة
  let ayahCount = 0;
  for (const surah of surahs) {
    const ayahsResponse = await fetchWithRetry(
      `https://api.alquran.cloud/v1/surah/${surah.number}/ar.alafasy`
    );
    const ayahs = ayahsResponse.data.data.ayahs;

    for (const ayah of ayahs) {
      await connection.execute(
        `INSERT INTO ayahs (surahId, ayahNumber, text, textUthmani, textSimple)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE text = VALUES(text)`,
        [
          surahIdMap[surah.number],
          ayah.numberInSurah,
          ayah.text,
          ayah.text,
          ayah.text,
        ]
      );
      ayahCount++;
    }

    if (surah.number % 5 === 0) await new Promise(r => setTimeout(r, 1000)); // توقف 1 ثانية كل 5 سور
    if (surah.number % 10 === 0) console.log(`✅ تم معالجة ${surah.number} سورة...`);
  }

  console.log(`✅ تم إدراج ${ayahCount} آية بنجاح`);

  // إضافة الأحاديث النبوية
  console.log("🔄 جاري إضافة الأحاديث النبوية...");
  const hadiths = [
    { text: "الكلمة الطيبة صدقة", source: "البخاري", category: "الأخلاق", narrator: "أبو هريرة" },
    { text: "خيركم خيركم لأهله وأنا خيركم لأهلي", source: "الترمذي", category: "الأخلاق", narrator: "عائشة" },
    { text: "مثل المؤمن الذي يقرأ القرآن مثل الأترجة ريحها طيب وطعمها طيب", source: "البخاري", category: "العبادة", narrator: "أبو موسى الأشعري" },
    { text: "من دعا إلى هدى كان له من الأجر مثل أجور من تبعه لا ينقص من أجورهم شيء", source: "مسلم", category: "الإيمان", narrator: "أبو هريرة" },
    { text: "الأعمال بالنيات وإنما لكل امرئ ما نوى", source: "البخاري", category: "الإيمان", narrator: "عمر بن الخطاب" },
    { text: "لا تحقرن من المعروف شيء ولو أن تلقى أخاك بوجه طليق", source: "مسلم", category: "الأخلاق", narrator: "أبو هريرة" },
    { text: "من قال لا إله إلا الله وحده لا شريك له له الملك وله الحمد وهو على كل شيء قدير مائة مرة كان له عدل عشر رقاب", source: "البخاري", category: "العبادة", narrator: "جابر بن عبد الله" },
    { text: "من صام رمضان إيماناً واحتساباً غفر له ما تقدم من ذنبه", source: "البخاري", category: "العبادة", narrator: "أبو هريرة" },
    { text: "من أحب لقاء الله أحب الله لقاءه ومن كره لقاء الله كره الله لقاءه", source: "البخاري", category: "الإيمان", narrator: "أنس بن مالك" },
    { text: "إن الصدق يهدي إلى البر وإن البر يهدي إلى الجنة", source: "مسلم", category: "الأخلاق", narrator: "عبد الله بن مسعود" }
  ];

  for (const hadith of hadiths) {
    await connection.execute(
      `INSERT INTO hadiths (text, source, category, narrator) VALUES (?, ?, ?, ?)`,
      [hadith.text, hadith.source, hadith.category, hadith.narrator]
    );
  }

  console.log(`✅ تم إضافة ${hadiths.length} حديث نبوي بنجاح`);
  console.log("\n✅ تم ملء قاعدة البيانات بنجاح!");
} catch (error) {
  console.error("❌ خطأ:", error.message);
} finally {
  await connection.end();
}
