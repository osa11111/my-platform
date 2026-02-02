import fs from 'fs/promises';
import path from 'path';
import mysql from 'mysql2/promise';

// إعداد اتصال قاعدة البيانات
const connection = await mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: '1234',
  database: 'nasaih_quran',
  port: 3306,
});

const dataDir = path.join(process.cwd(), 'scripts', 'data');

// retrieve existing columns from hadiths table to make INSERTs compatible
const [hadithColumnsRows] = await connection.execute('SHOW COLUMNS FROM hadiths');
const hadithColumns = (hadithColumnsRows || []).map((c) => c.Field);
console.log('Detected hadiths table columns:', hadithColumns.join(', '));

async function loadJsonFiles(dir) {
  const results = [];
  async function walk(d) {
    try {
      const entries = await fs.readdir(d, { withFileTypes: true });
      for (const e of entries) {
        const full = path.join(d, e.name);
        if (e.isDirectory()) await walk(full);
        else if (e.isFile() && e.name.endsWith('.json')) results.push(full);
      }
    } catch (err) {
      // ignore
    }
  }
  await walk(dir);
  return results;
}

async function importHadithFile(filePath) {
  const raw = await fs.readFile(filePath, 'utf-8');
  const parsed = JSON.parse(raw);
  let items = [];
  if (Array.isArray(parsed)) {
    items = parsed;
  } else if (parsed && typeof parsed === 'object') {
    // collect any arrays of hadith-like objects nested inside
    const collected = [];
    function walk(v) {
      if (!v) return;
      if (Array.isArray(v)) {
        if (v.length > 0 && (typeof v[0] === 'object')) {
          // heuristics: pick arrays that contain hadith-like objects
          const sample = v[0];
          if (sample && (sample.arabic || sample.text || sample.hadith || sample.english)) {
            collected.push(...v);
            return;
          }
        }
        // otherwise recurse elements
        for (const e of v) walk(e);
      } else if (typeof v === 'object') {
        for (const val of Object.values(v)) walk(val);
      }
    }
    walk(parsed);
    items = collected;
    if (items.length === 0) {
      console.warn('Parsed object but found no hadith arrays in', filePath);
    }
  }

  let inserted = 0;
  for (const it of items) {
    const text = (it.arabic || it.text || it.hadith || it.body || (it.english && it.english.text) || '').toString().trim();
    if (!text) continue;
    // prefer explicit source/book, otherwise use parent folder name (e.g. bukhari/muslim)
    const rel = path.relative(dataDir, filePath).replace(/\\/g, '/');
    const parent = path.basename(path.dirname(filePath));
    const base = path.basename(filePath, '.json');
    const sourceRaw = it.source || it.book || parent || base;
    const source = sourceRaw ? sourceRaw.toString().trim().slice(0, 255) : null;
    const category = (it.category || it.chapter || it.book || null);
    let narrator = it.narrator || (it.english && it.english.narrator) || it.reporter || null;
    if (narrator) narrator = narrator.toString().slice(0, 255);
    const reference = it.reference || it.bookNumber || it.hadithNumber || null;
    const grade = it.grade || null;
    const referenceUrl = it.referenceUrl || it.url || null;
    const provenance = (it.provenance || it.sourceDetail || null);
    const importedFrom = rel;

    // check existing by text+source (if source column exists)
    try {
      const hasSource = hadithColumns.includes('source');
      const selectSql = hasSource
        ? 'SELECT id FROM hadiths WHERE text = ? AND source = ? LIMIT 1'
        : 'SELECT id FROM hadiths WHERE text = ? LIMIT 1';
      const selectParams = hasSource ? [text, source] : [text];
      const [rows] = await connection.execute(selectSql, selectParams);
      if (rows.length > 0) continue;

      // prepare dynamic insert based on available columns
      const insertFields = [];
      const insertValues = [];
      function pushField(col, val) {
        if (hadithColumns.includes(col)) {
          insertFields.push(col);
          insertValues.push(val);
        }
      }

      pushField('text', text);
      pushField('source', source && source.slice(0, 255));
      pushField('category', category && category.toString().slice(0, 255));
      pushField('narrator', narrator && narrator.slice(0, 255));
      pushField('reference', reference && reference.toString().slice(0, 255));
      pushField('reference_url', referenceUrl && referenceUrl.toString().slice(0, 512));
      pushField('provenance', provenance && provenance.toString().slice(0, 255));
      pushField('imported_from', importedFrom && importedFrom.toString().slice(0, 255));
      pushField('grade', grade && grade.toString().slice(0, 50));

      if (insertFields.length === 0) continue;
      const placeholders = insertFields.map(() => '?').join(', ');
      const sql = `INSERT INTO hadiths (${insertFields.join(', ')}) VALUES (${placeholders})`;
      await connection.execute(sql, insertValues);
    } catch (e) {
      console.error('Error importing', filePath, e.message || e);
    }
    inserted++;
  }
  return inserted;
}

(async function main() {
  const files = await loadJsonFiles(dataDir);
  if (files.length === 0) {
    console.error('لم يتم العثور على ملفات JSON في مسار scripts/data/. ضع ملفات البخاري/مسلم/الترمذي بصيغة JSON هناك.');
    process.exit(1);
  }

  console.log('Found files:', files.map((f) => path.basename(f)).join(', '));
  let total = 0;
  for (const f of files) {
    console.log('Importing', path.basename(f));
    try {
      const n = await importHadithFile(f);
      console.log(`Inserted ${n} hadiths from ${path.basename(f)}`);
      total += n;
    } catch (err) {
      console.error('Error importing', f, err.message || err);
    }
  }
  console.log('\nDone. Total inserted:', total);

  // deduplicate: for texts with multiple rows keep the one with non-numeric source when possible
  try {
    console.log('Running deduplication pass...');
    const [dupes] = await connection.execute(
      `SELECT text, COUNT(*) as c FROM hadiths GROUP BY text HAVING c > 1 LIMIT 10000`
    );
    let removed = 0;
    for (const d of dupes) {
      const txt = d.text;
      const [rowsForText] = await connection.execute(
        `SELECT id, source FROM hadiths WHERE text = ? ORDER BY (source REGEXP '^[0-9]+$') ASC, id ASC`,
        [txt]
      );
      if (rowsForText.length <= 1) continue;
      const keep = rowsForText[0].id;
      const idsToDelete = rowsForText.slice(1).map((r) => r.id);
      await connection.execute(`DELETE FROM hadiths WHERE id IN (${idsToDelete.map(()=>'?').join(',')})`, idsToDelete);
      removed += idsToDelete.length;
    }
    console.log('Deduplication removed', removed, 'rows');
  } catch (e) {
    console.error('Deduplication error', e.message || e);
  }
  await connection.end();
  process.exit(0);
})();
