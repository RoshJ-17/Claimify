const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const dbPath = path.resolve(__dirname, '../../claimify.db');
const db = new Database(dbPath);

function initDB() {
  // Users Table (Role: 'Claimant', 'Verifier', 'Admin')
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'Claimant',
      email TEXT,
      mfa_secret TEXT,
      is_verified INTEGER DEFAULT 0
    )
  `);

  try {
    db.exec('ALTER TABLE users ADD COLUMN is_verified INTEGER DEFAULT 0');
  } catch (e) {
    // Column likely exists
  }

  // Claims Table (Encrypted Data)
  // medical_data is AES-256 encrypted
  // signature is the HMAC/Hash of the integrity
  db.exec(`
    CREATE TABLE IF NOT EXISTS claims (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      policy_no TEXT NOT NULL,
      amount REAL NOT NULL,
      medical_data TEXT NOT NULL,
      status TEXT DEFAULT 'Pending',
      signature TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(user_id) REFERENCES users(id)
    )
  `);

  // Create default Admin if not exists (password: admin123)
  // Note: specific secure password creation happens in auth, but for init we skip or handle later
  console.log('Database initialized at ' + dbPath);
}

module.exports = { db, initDB };
