const mysql = require('mysql2/promise');
(async function(){
  try{
    const pool = await mysql.createPool({host:'127.0.0.1',user:'root',password:'1234',database:'nasaih_quran',port:3306});
    const [r1] = await pool.query("SELECT COUNT(*) AS cnt_imported_from FROM hadiths WHERE imported_from LIKE '%ahmedbaset%'");
    console.log('imported_from:', (r1[0] && r1[0].cnt_imported_from) || 0);
    const [r2] = await pool.query("SELECT COUNT(*) AS cnt_source FROM hadiths WHERE source LIKE '%ahmedbaset%'");
    console.log('source:', (r2[0] && r2[0].cnt_source) || 0);
    await pool.end();
  }catch(e){
    console.error('ERROR', e);
    process.exit(1);
  }
})();
