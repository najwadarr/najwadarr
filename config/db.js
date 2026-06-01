const mysql = require("mysql2/promise");
require("dotenv").config();

let db;

const initDb = async () => {
  try {
    db = await mysql.createConnection({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME
    });
    console.log("✓ MySQL connected");
    return db;
  } catch (error) {
    console.error("✗ Database connection failed:", error.message);
    process.exit(1);
  }
};

module.exports = { db: () => db, initDb };