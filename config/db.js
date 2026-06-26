const mysql = require("mysql2/promise"); // ambil library MySQL buat koneksi database
require("dotenv").config(); // baca file .env biar bisa pakai variabel environment

let db; // bikin variabel kosong buat nyimpen koneksi database nanti

const initDb = async () => { // bikin function buat inisialisasi database
  try {
    db = await mysql.createConnection({ // koneksi ke database MySQL pakai setting dari .env
      host: process.env.DB_HOST, // alamat server database
      user: process.env.DB_USER, // username database
      password: process.env.DB_PASSWORD, // password database
      database: process.env.DB_NAME // nama databasenya
    });
    console.log("MySQL connected"); // kasih tau kalo koneksi berhasil
    return db; // balikin object koneksi
  } catch (error) {
    console.error("Database connection failed:", error.message); // kasih tau kalo koneksi gagal
    process.exit(1); // keluar dari program karena gagal koneksi
  }
};

module.exports = { db: () => db, initDb }; // export biar file lain bisa pake db & initDb