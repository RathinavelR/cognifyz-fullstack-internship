const express = require('express');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { DatabaseSync } = require('node:sqlite');

const app = express();
const PORT = process.env.PORT || 3006;
const TOKEN_SECRET = process.env.TOKEN_SECRET || 'cognifyz-task6-dev-secret-change-in-prod';

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ============================================================================
// SQLite Database Setup (Built-in node:sqlite)
// ============================================================================
const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

const db = new DatabaseSync(path.join(dataDir, 'app.db'));
db.exec(`
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    details TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );
`);

// ============================================================================
// Password Hashing & Token Helpers
// ============================================================================
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 32).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  const [salt, keyHex] = String(storedHash).split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 32);
  const storedBuf = Buffer.from(keyHex, 'hex');
  return derived.length === storedBuf.length && crypto.timingSafeEqual(derived, storedBuf);
}

function createToken(payload) {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify({ ...payload, exp: Date.now() + 2 * 60 * 60 * 1000 })).toString('base64url');
  const sig = crypto.createHmac('sha256', TOKEN_SECRET).update(`${header}.${body}`).digest('base64url');
  return `${header}.${body}.${sig}`;
}

function verifyToken(token) {
  const parts = String(token || '').split('.');
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', TOKEN_SECRET).update(`${header}.${body}`).digest('base64url');
  if (sig.length !== expectedSig.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig))) return null;
  const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
  if (!parsed.exp || Date.now() > parsed.exp) return null;
  return parsed;
}

// ============================================================================
// Authorization Middleware
// ============================================================================
function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
  const decoded = verifyToken(token);
  if (!decoded) {
    return res.status(401).json({ success: false, message: 'Unauthorized. Please log in.' });
  }
  req.user = decoded;
  return next();
}

// ============================================================================
// Authentication Endpoints
// ============================================================================
app.post('/api/auth/register', (req, res) => {
  const { fullName, email, password } = req.body || {};
  const cleanName = String(fullName || '').trim();
  const cleanEmail = String(email || '').trim().toLowerCase();

  if (cleanName.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail) || String(password || '').length < 6) {
    return res.status(400).json({
      success: false,
      message: 'Provide a valid name, email, and password (min 6 characters).',
    });
  }

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail);
  if (existing) {
    return res.status(409).json({ success: false, message: 'Email is already registered.' });
  }

  const createdAt = new Date().toISOString();
  const result = db
    .prepare('INSERT INTO users (full_name, email, password_hash, created_at) VALUES (?, ?, ?, ?)')
    .run(cleanName, cleanEmail, hashPassword(password), createdAt);

  const user = { id: Number(result.lastInsertRowid), fullName: cleanName, email: cleanEmail };
  const token = createToken(user);
  return res.status(201).json({ success: true, user, token });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  const cleanEmail = String(email || '').trim().toLowerCase();
  const row = db.prepare('SELECT id, full_name, email, password_hash FROM users WHERE email = ?').get(cleanEmail);

  if (!row || !verifyPassword(String(password || ''), row.password_hash)) {
    return res.status(401).json({ success: false, message: 'Invalid email or password.' });
  }

  const user = { id: row.id, fullName: row.full_name, email: row.email };
  const token = createToken(user);
  return res.json({ success: true, user, token });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({ success: true, user: req.user });
});

// ============================================================================
// Protected Database Endpoints (Requires Valid Bearer Token)
// ============================================================================
app.get('/api/records', requireAuth, (req, res) => {
  const rows = db
    .prepare('SELECT id, title, details, created_at FROM records WHERE user_id = ? ORDER BY id DESC')
    .all(req.user.id);
  res.json({ success: true, records: rows });
});

app.post('/api/records', requireAuth, (req, res) => {
  const { title, details } = req.body || {};
  if (!title || !details) {
    return res.status(400).json({ success: false, message: 'Title and details are required.' });
  }
  const createdAt = new Date().toISOString();
  const info = db
    .prepare('INSERT INTO records (user_id, title, details, created_at) VALUES (?, ?, ?, ?)')
    .run(req.user.id, String(title).trim(), String(details).trim(), createdAt);

  return res.status(201).json({
    success: true,
    record: {
      id: Number(info.lastInsertRowid),
      title: String(title).trim(),
      details: String(details).trim(),
      created_at: createdAt,
    },
  });
});

app.delete('/api/records/:id', requireAuth, (req, res) => {
  const id = Number(req.params.id);
  const info = db.prepare('DELETE FROM records WHERE id = ? AND user_id = ?').run(id, req.user.id);
  if (info.changes === 0) {
    return res.status(404).json({ success: false, message: 'Record not found or not owned by you.' });
  }
  return res.json({ success: true, deletedId: id });
});

app.listen(PORT, () => {
  console.log(`Task 6 (SQLite + Auth Server) running at http://localhost:${PORT}`);
});
