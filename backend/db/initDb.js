// backend/db/initDb.js
// Initializes skills_db by executing ../../schema.sql using mysql2/promise.
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

async function initDb() {
  const schemaPath = path.resolve(__dirname, '../../schema.sql');
  const sql = fs.readFileSync(schemaPath, 'utf8');

  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASS ?? process.env.DB_PASSWORD ?? '12345678',
    multipleStatements: true,
    charset: 'utf8mb4',
  });

  try {
    await connection.query(sql);
    console.log('[DB-INIT] Successfully initialized database from schema.sql');
  } finally {
    await connection.end();
  }
}

initDb().catch((err) => {
  console.error('[DB-INIT] Failed:', err.message);
  process.exit(1);
});
