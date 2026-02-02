import fs from 'fs/promises';
import path from 'path';

const outDir = path.resolve(process.cwd(), 'scripts', 'data');
const urls = [
  {
    url: 'https://raw.githubusercontent.com/AhmedBaset/hadith-json/main/db/by_book/the_9_books/bukhari.json',
    name: 'ahmedbaset_bukhari.json',
    source: 'https://github.com/AhmedBaset/hadith-json',
  },
  {
    url: 'https://raw.githubusercontent.com/AhmedBaset/hadith-json/main/db/by_book/the_9_books/muslim.json',
    name: 'ahmedbaset_muslim.json',
    source: 'https://github.com/AhmedBaset/hadith-json',
  }
];

async function fetchAndSave(u){
  try{
    const res = await fetch(u.url);
    if(!res.ok) throw new Error(`Failed ${res.status} ${res.statusText}`);
    const text = await res.text();
    const dest = path.join(outDir, u.name);
    await fs.writeFile(dest, text, 'utf8');
    console.log(`Saved ${u.name} (${dest})`);
    return { ok: true, file: dest };
  }catch(e){
    console.error(`Error fetching ${u.url}:`, e.message);
    return { ok: false, url: u.url, error: e.message };
  }
}

async function main(){
  await fs.mkdir(outDir, { recursive: true });
  const results = [];
  for(const u of urls){
    // small delay to be polite
    await new Promise(r=>setTimeout(r, 300));
    results.push(await fetchAndSave(u));
  }
  console.log('Done. Results:', results.map(r=>({ ok: r.ok, file: r.file || r.url, error: r.error }))); 
}

main().catch(e=>{ console.error(e); process.exit(1); });
