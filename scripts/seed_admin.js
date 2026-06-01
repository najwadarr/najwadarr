/*
Seed admin user script.
Usage:
  - create a .env file with DB_HOST, DB_USER, DB_PASSWORD, DB_NAME
  - optionally set ADMIN_EMAIL and ADMIN_PASSWORD env vars
  - run: node scripts/seed_admin.js
*/

require('dotenv').config();
const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');

const DB_HOST = process.env.DB_HOST || 'localhost';
const DB_USER = process.env.DB_USER || 'root';
const DB_PASSWORD = process.env.DB_PASSWORD || '';
const DB_NAME = process.env.DB_NAME || 'procurement_db';
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@local';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'secret123';

(async () => {
  const conn = await mysql.createConnection({
    host: DB_HOST,
    user: DB_USER,
    password: DB_PASSWORD,
    database: DB_NAME,
    multipleStatements: true
  });

  try {
    console.log('Ensuring roles exist...');
    const roles = ['admin','requester','supervisor','finance','purchasing','warehouse'];
    for (const r of roles) {
      await conn.query('INSERT IGNORE INTO roles (name) VALUES (?)', [r]);
    }

    const [rows] = await conn.query('SELECT id FROM roles WHERE name = ?', ['admin']);
    if (!rows || rows.length === 0) throw new Error('Failed to get admin role id');
    const adminRoleId = rows[0].id;

    const [existing] = await conn.query('SELECT id FROM users WHERE email = ?', [ADMIN_EMAIL]);
    if (existing.length > 0) {
      console.log('Admin user already exists. Skipping insert.');
      process.exit(0);
    }

    console.log('Hashing password...');
    const hash = await bcrypt.hash(ADMIN_PASSWORD, 10);

    const [res] = await conn.query(
      'INSERT INTO users (name,email,password,role_id) VALUES (?,?,?,?)',
      ['Admin', ADMIN_EMAIL, hash, adminRoleId]
    );

    console.log('Inserted admin with id', res.insertId);
    process.exit(0);
  } catch (err) {
    console.error('Error seeding admin:', err.message || err);
    process.exit(1);
  } finally {
    conn.end();
  }
})();
