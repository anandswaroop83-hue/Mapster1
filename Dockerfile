# Telegram Bot — get from @BotFather
TELEGRAM_BOT_TOKEN=1234567890:ABCdefGHIjklMNOpqrSTUvwxYZ

# Firecrawl scraping API key — free tier at https://firecrawl.dev
FIRECRAWL_API_KEY=fc-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx

# Any random string — used to validate Telegram webhook callbacks
WEBHOOK_SECRET=replace-with-a-long-random-string

# Public HTTPS URL of your deployed app (no trailing slash).
# On Railway / Render / Fly.io the platform gives you one (e.g. https://myapp.up.railway.app).
# Set this AFTER first deploy, then redeploy so the webhook auto-registers.
PUBLIC_URL=https://your-app.onrender.com

# Port — most platforms inject this automatically, leave blank to default to 3000.
# PORT=3000

# SQLite file path. Use a persistent volume mount on your platform.
# Defaults to ./data/bot.db relative to the project root.
DB_PATH=/data/bot.db
