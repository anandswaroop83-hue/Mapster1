# Patna Site Bot

A Telegram bot that turns a Google Maps business listing into a beautiful, mobile-friendly one-page website. Built for local businesses in the Patna region. Themes auto-pick based on category (restaurant, salon, clinic, coaching, hotel, gym, garage, shop, services).

```
[ Customer on Telegram ]
        │  pastes https://maps.app.goo.gl/...
        ▼
[ Your bot (this app) ]
        │  scrapes via Firecrawl
        │  generates HTML site (industry theme)
        │  stores in SQLite
        ▼
[ Public URL ]  https://your-app.example.com/site/bansi-vihar-x1y2z
```

## Features

- Send a Google Maps URL → receive a public site URL in ~30 seconds
- Auto-extracts: name, category, address, phone, hours, rating, reviews, photos, services
- 10 industry-adaptive themes (colors, fonts, hero imagery, CTA copy)
- Inline edit buttons to add missing phone / about
- `/mysites` lists everything you've generated
- Embedded Google Maps + call / WhatsApp / directions buttons on every site
- Single SQLite file — easy backup

## Prerequisites — get these BEFORE deploying

1. **Telegram Bot Token** — message [@BotFather](https://t.me/BotFather), send `/newbot`, follow prompts. Copy the token (looks like `1234567890:ABC...`).
2. **Firecrawl API Key** — sign up at https://firecrawl.dev (free tier = 500 scrapes/month). Copy the key from the dashboard (looks like `fc-...`).
3. **A random webhook secret** — any long random string. On Linux/Mac: `openssl rand -hex 24`.

You will also need a GitHub account (to push this code) for Render and Railway one-click deploys.

---

## Deployment

Pick **one** platform. All three have free tiers that work for low-medium traffic.

| Platform   | Free tier sleeps? | Free volume? | Easiest if you… |
|------------|-------------------|--------------|-----------------|
| Railway    | No (uses $5/mo credit) | Yes | Want the simplest setup |
| Fly.io     | Sleeps + wakes on traffic | Yes (3 GB) | Want servers in Mumbai (closer to Patna) |
| Render     | Sleeps after 15 min idle (free) | Persistent disk on Starter plan ($7/mo) | Already use Render |

### Option A — Railway (recommended for first-timers)

1. Push this folder to a **new GitHub repository** (private is fine).
2. Go to https://railway.app → **New Project** → **Deploy from GitHub repo** → pick the repo.
3. Once it starts building, click the service → **Settings** → **Variables** → add:
   - `TELEGRAM_BOT_TOKEN` = your bot token
   - `FIRECRAWL_API_KEY` = your Firecrawl key
   - `WEBHOOK_SECRET` = your random string
   - `DB_PATH` = `/data/bot.db`
4. **Volumes** tab → **+ New Volume** → mount path `/data`.
5. **Settings → Networking → Generate Domain**. Copy the URL (e.g. `https://patna-bot.up.railway.app`).
6. Back in **Variables**, add `PUBLIC_URL` = that URL. The app redeploys.
7. Open the URL in a browser. Within a few seconds, the bot's username appears.
8. Open Telegram → message your bot → send a Google Maps link. Done.

### Option B — Fly.io (best latency for Patna users)

1. Install the Fly CLI: https://fly.io/docs/hands-on/install-flyctl/
2. `fly auth signup` (or `fly auth login` if you already have an account — free trial gives credit).
3. From the project directory:
   ```bash
   fly launch --no-deploy --copy-config --name <pick-a-unique-name>
   fly volumes create bot_data --size 1 --region bom
   fly secrets set \
     TELEGRAM_BOT_TOKEN="1234:ABC..." \
     FIRECRAWL_API_KEY="fc-..." \
     WEBHOOK_SECRET="$(openssl rand -hex 24)" \
     PUBLIC_URL="https://<your-app-name>.fly.dev"
   fly deploy
   ```
4. Visit `https://<your-app-name>.fly.dev` to confirm it's up, then message your bot.

### Option C — Render

1. Push to GitHub.
2. https://render.com → **New +** → **Web Service** → connect your repo.
3. Render auto-detects `render.yaml`. Confirm region **Singapore**.
4. Add the secret env vars (`TELEGRAM_BOT_TOKEN`, `FIRECRAWL_API_KEY`, `PUBLIC_URL`).
   - `PUBLIC_URL` = the URL Render gives you (e.g. `https://patna-site-bot.onrender.com`)
5. Note: Render's **free tier has no persistent disk** — your generated sites will be wiped on each cold start. Either:
   - Upgrade to **Starter ($7/mo)** so the bundled disk works, or
   - Remove the `disk:` block from `render.yaml` and accept ephemeral storage (only for testing).

---

## Local development

```bash
cp .env.example .env
# edit .env with your real keys
npm install
node server.js
```

Then use a tunnel like `cloudflared` or `ngrok` to expose `http://localhost:3000` and set that as `PUBLIC_URL`. The webhook registers itself on startup.

---

## How the bot works

1. **User** opens the bot on Telegram, types `/start`, then pastes a Google Maps URL.
2. **bot.js** detects the URL, calls **scraper.js** (Firecrawl JSON-schema extraction on `maps.app.goo.gl/...`).
3. **themes.js** matches keywords from the category/name/description to one of 10 industry themes.
4. **generator.js** renders a full HTML page (hero, about, services, gallery, reviews, contact + embedded map) styled with the chosen theme.
5. The page is saved to **SQLite** (`sites` table). The bot replies with `https://your-domain/site/<slug>`.
6. **server.js** serves any saved site on `GET /site/:slug`.

---

## File layout

```
.
├── server.js              # Express app + webhook auto-registration
├── package.json
├── Dockerfile             # used by Render and Fly
├── render.yaml            # Render service definition
├── railway.json           # Railway build settings
├── fly.toml               # Fly.io app definition (Mumbai region)
├── .env.example           # all env vars documented
├── data/                  # SQLite DB lives here (auto-created)
├── src/
│   ├── bot.js             # Telegram update handler + commands
│   ├── scraper.js         # Firecrawl Google Maps scraping
│   ├── themes.js          # 10 industry themes + category detection
│   ├── generator.js       # HTML site renderer
│   └── db.js              # SQLite (better-sqlite3) wrapper
└── views/
    └── landing.html       # Public landing page at /
```

---

## Troubleshooting

| Problem | Cause | Fix |
|---------|-------|-----|
| Landing page loads but `@botname` shows "Connecting…" forever | Webhook didn't register | Check logs. Most common cause: `PUBLIC_URL` doesn't match the actual deployed URL. Update it and redeploy. |
| Telegram replies "couldn't read that link" | Firecrawl couldn't extract | Make sure you copied the link from the **business page** on Google Maps, not from a search result. |
| Sites disappear after redeploy | No persistent volume | Mount a volume to `/data` (Railway, Fly) or upgrade to Render Starter. |
| 502 / cold-start delays | Free tier sleeping | Use Railway (no sleep) or Fly.io (instant wake). |
| `Webhook registration failed: Wrong response` | Your deployed URL isn't HTTPS or isn't reachable | Telegram only accepts HTTPS webhooks on standard ports (443, 80, 88, 8443). The platform URL satisfies this automatically. |

---

## Customizing themes

Edit `src/themes.js`. Each theme is a single object with colors, fonts, hero image, CTA text. The `KEYWORDS` array maps category/name patterns to themes — add your own rules at the top of the array for higher priority.

To add a brand-new industry (e.g. wedding planner):

```js
weddings: {
  label: 'Wedding Planner',
  primary: '#E91E63', primaryDark: '#AD1457', accent: '#FFC107',
  bg: '#FFF5F7', surface: '#FFFFFF', text: '#1F0F18', muted: '#7A5260',
  font: "'Playfair Display', Georgia, serif", fontBody: "'Inter', system-ui, sans-serif",
  hero: 'https://images.unsplash.com/photo-1519741497674-611481863552?w=1600&q=70',
  cta: 'Plan My Wedding', icon: '💍'
},
```

And in `KEYWORDS`:

```js
['weddings', /wedding|marriage|shaadi|banquet hall|wedding planner/i],
```

---

## License

MIT. Use freely, modify, ship.

---

Built for the Patna region. 🇮🇳
