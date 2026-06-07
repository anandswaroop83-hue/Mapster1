'use strict';

const express = require('express');
const path = require('path');
const fs = require('fs');
const db = require('./src/db');
const bot = require('./src/bot');
const generator = require('./src/generator');

// --- Required env vars ---
const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const FIRECRAWL_API_KEY = process.env.FIRECRAWL_API_KEY;
const WEBHOOK_SECRET = process.env.WEBHOOK_SECRET || 'change-me-' + Math.random().toString(36).slice(2);
const PUBLIC_URL = (process.env.PUBLIC_URL || '').replace(/\/$/, '');
const PORT = parseInt(process.env.PORT || '3000', 10);

if (!TELEGRAM_BOT_TOKEN) {
  console.error('FATAL: TELEGRAM_BOT_TOKEN env var is required (get from @BotFather).');
  process.exit(1);
}
if (!FIRECRAWL_API_KEY) {
  console.error('FATAL: FIRECRAWL_API_KEY env var is required (get from firecrawl.dev).');
  process.exit(1);
}

const cfg = { telegram_token: TELEGRAM_BOT_TOKEN, firecrawl_key: FIRECRAWL_API_KEY };

const app = express();
app.use(express.json({ limit: '2mb' }));

function readView(name) { return fs.readFileSync(path.join(__dirname, 'views', name), 'utf8'); }
function render(tpl, vars) { return tpl.replace(/\{\{(\w+)\}\}/g, (_, k) => (vars[k] == null ? '' : String(vars[k]))); }

function publicBaseUrl(req) {
  if (PUBLIC_URL) return PUBLIC_URL;
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  const proto = req.headers['x-forwarded-proto'] || 'https';
  return `${proto}://${host}`;
}

// --- Auto-register Telegram webhook ---
let webhookRegistered = false;
async function ensureWebhook(baseUrl) {
  if (webhookRegistered) return;
  try {
    const hookUrl = `${baseUrl}/webhook/${WEBHOOK_SECRET}`;
    const r = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/setWebhook`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ url: hookUrl, allowed_updates: ['message', 'callback_query'] })
    });
    const json = await r.json();
    if (json.ok) {
      console.log('Webhook registered:', hookUrl);
      const me = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/getMe`).then(x => x.json());
      if (me.ok) {
        db.setMeta('bot_username', me.result.username);
        console.log('Bot live: @' + me.result.username);
      }
      webhookRegistered = true;
    } else {
      console.error('Webhook registration failed:', json.description);
    }
  } catch (e) { console.error('ensureWebhook error:', e.message); }
}

// --- Landing ---
app.get('/', async (req, res) => {
  const baseUrl = publicBaseUrl(req);
  ensureWebhook(baseUrl);
  const botUsername = db.getMeta('bot_username') || '';
  res.type('html').send(render(readView('landing.html'), {
    botLink: botUsername ? `https://t.me/${botUsername}` : '#',
    botName: botUsername ? '@' + botUsername : 'Connecting…'
  }));
});

// --- Health ---
app.get('/health', (req, res) => res.json({ ok: true, webhook: webhookRegistered, ts: Date.now() }));

// --- Telegram webhook ---
app.post('/webhook/:secret', async (req, res) => {
  if (req.params.secret !== WEBHOOK_SECRET) return res.status(403).end();
  res.status(200).end();
  try {
    await bot.handleUpdate(req.body, cfg, publicBaseUrl(req));
  } catch (e) { console.error('handleUpdate error:', e); }
});

// --- Generated sites ---
app.get('/site/:slug', (req, res) => {
  const site = db.getSite(req.params.slug);
  if (!site) return res.status(404).type('html').send('<h1>Site not found</h1>');
  const html = generator.renderFullPage(JSON.parse(site.data), site.slug, publicBaseUrl(req));
  res.type('html').send(html);
});

db.init();
app.listen(PORT, '0.0.0.0', () => {
  console.log('Server on :' + PORT);
  if (PUBLIC_URL) ensureWebhook(PUBLIC_URL);
  else console.log('PUBLIC_URL not set — webhook will register on first HTTP request.');
});
