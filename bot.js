'use strict';

const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '..', 'data', 'bot.db');
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');

function init() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS sites (
      slug TEXT PRIMARY KEY,
      owner_chat_id INTEGER,
      business_name TEXT,
      category TEXT,
      data TEXT,
      created_at INTEGER DEFAULT (strftime('%s','now')),
      updated_at INTEGER DEFAULT (strftime('%s','now'))
    );
    CREATE TABLE IF NOT EXISTS sessions (
      chat_id INTEGER PRIMARY KEY,
      state TEXT,
      payload TEXT,
      updated_at INTEGER DEFAULT (strftime('%s','now'))
    );
    CREATE TABLE IF NOT EXISTS meta (
      k TEXT PRIMARY KEY,
      v TEXT
    );
  `);
}

const stmts = {
  getMeta: db.prepare('SELECT v FROM meta WHERE k = ?'),
  setMeta: db.prepare(`INSERT INTO meta (k, v) VALUES (?, ?)
                       ON CONFLICT(k) DO UPDATE SET v = excluded.v`),
  getSession: db.prepare('SELECT state, payload FROM sessions WHERE chat_id = ?'),
  setSession: db.prepare(`INSERT INTO sessions (chat_id, state, payload, updated_at)
                          VALUES (?, ?, ?, strftime('%s','now'))
                          ON CONFLICT(chat_id) DO UPDATE SET
                            state = excluded.state,
                            payload = excluded.payload,
                            updated_at = excluded.updated_at`),
  delSession: db.prepare('DELETE FROM sessions WHERE chat_id = ?'),
  saveSite: db.prepare(`INSERT INTO sites (slug, owner_chat_id, business_name, category, data)
                        VALUES (?, ?, ?, ?, ?)
                        ON CONFLICT(slug) DO UPDATE SET
                          business_name = excluded.business_name,
                          category = excluded.category,
                          data = excluded.data,
                          updated_at = strftime('%s','now')`),
  getSite: db.prepare('SELECT * FROM sites WHERE slug = ?'),
  listSites: db.prepare(`SELECT slug, business_name, created_at FROM sites
                         WHERE owner_chat_id = ? ORDER BY created_at DESC LIMIT 20`)
};

function getMeta(k) {
  const row = stmts.getMeta.get(k);
  return row ? row.v : null;
}
function setMeta(k, v) { stmts.setMeta.run(k, String(v)); }

function getSession(chatId) {
  const row = stmts.getSession.get(chatId);
  if (!row) return { state: null, payload: {} };
  return { state: row.state, payload: row.payload ? JSON.parse(row.payload) : {} };
}
function setSession(chatId, state, payload) {
  stmts.setSession.run(chatId, state, JSON.stringify(payload || {}));
}
function clearSession(chatId) { stmts.delSession.run(chatId); }

function saveSite({ slug, ownerChatId, businessName, category, data }) {
  stmts.saveSite.run(slug, ownerChatId, businessName, category, JSON.stringify(data));
}
function getSite(slug) { return stmts.getSite.get(slug); }
function listSitesFor(chatId) { return stmts.listSites.all(chatId); }

module.exports = { init, getMeta, setMeta, getSession, setSession, clearSession, saveSite, getSite, listSitesFor };
