'use strict';

const themes = require('./themes');

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function escAttr(s) { return esc(s); }

function telHref(phone) {
  if (!phone) return '';
  return 'tel:' + phone.replace(/[^+\d]/g, '');
}

function waHref(phone) {
  if (!phone) return '';
  const num = phone.replace(/[^\d]/g, '');
  return 'https://wa.me/' + (num.length === 10 ? '91' + num : num);
}

function mapEmbed(data) {
  const q = encodeURIComponent([data.name, data.address].filter(Boolean).join(' '));
  return `https://www.google.com/maps?q=${q}&output=embed`;
}

function mapLink(data) {
  if (data._source) return data._source;
  const q = encodeURIComponent([data.name, data.address].filter(Boolean).join(' '));
  return `https://www.google.com/maps/search/?api=1&query=${q}`;
}

function renderHours(hours) {
  if (!hours || !hours.length) return '';
  const rows = hours.map(h => `
    <li><span>${esc(h.day || '')}</span><span>${esc(h.open || '')} – ${esc(h.close || '')}</span></li>
  `).join('');
  return `<ul class="hours">${rows}</ul>`;
}

function renderServices(services, theme) {
  if (!services || !services.length) return '';
  const items = services.map(s => `<div class="chip">${esc(s)}</div>`).join('');
  return `
    <section class="section services">
      <div class="container">
        <h2><span class="kicker">What we offer</span>Services & Specialties</h2>
        <div class="chips">${items}</div>
      </div>
    </section>`;
}

function renderReviews(reviews) {
  if (!reviews || !reviews.length) return '';
  const cards = reviews.map(r => {
    const stars = '★'.repeat(Math.round(r.rating || 5)) + '☆'.repeat(5 - Math.round(r.rating || 5));
    return `
      <article class="review">
        <div class="stars">${stars}</div>
        <p class="quote">${esc(r.text || '')}</p>
        <footer>— ${esc(r.author || 'Verified Customer')}</footer>
      </article>`;
  }).join('');
  return `
    <section class="section reviews">
      <div class="container">
        <h2><span class="kicker">Reviews</span>What our customers say</h2>
        <div class="review-grid">${cards}</div>
      </div>
    </section>`;
}

function renderGallery(images, name) {
  if (!images || !images.length) return '';
  const tiles = images.map((u, i) =>
    `<a class="tile" href="${escAttr(u)}" target="_blank" rel="noopener"><img loading="lazy" src="${escAttr(u)}" alt="${escAttr(name)} photo ${i + 1}"></a>`
  ).join('');
  return `
    <section class="section gallery">
      <div class="container">
        <h2><span class="kicker">Gallery</span>A look inside</h2>
        <div class="grid">${tiles}</div>
      </div>
    </section>`;
}

function ratingBadge(data) {
  if (data.rating == null) return '';
  const r = Number(data.rating).toFixed(1);
  const n = data.reviewCount ? ` · ${data.reviewCount} reviews` : '';
  return `<div class="badge">★ ${esc(r)}${esc(n)}</div>`;
}

function renderFullPage(data, slug, baseUrl) {
  const theme = themes.pick(data.category, data.name, data.description, data.services);
  const heroImg = (data.images && data.images[0]) || theme.hero;
  const title = `${data.name} | ${data.locality || 'Patna'}`;
  const desc = (data.description || `${data.name} — ${theme.label} in ${data.locality || 'Patna'}.`).slice(0, 160);

  const css = renderCSS(theme);
  const hours = renderHours(data.hours);
  const services = renderServices(data.services, theme);
  const reviews = renderReviews(data.reviews);
  const gallery = renderGallery(data.images, data.name);

  const aboutText = data.description
    || `Welcome to ${esc(data.name)}. A trusted ${theme.label.toLowerCase()} serving ${esc(data.locality || 'Patna')} with quality and care.`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${escAttr(desc)}">
<meta property="og:title" content="${escAttr(title)}">
<meta property="og:description" content="${escAttr(desc)}">
<meta property="og:image" content="${escAttr(heroImg)}">
<meta property="og:type" content="website">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Playfair+Display:wght@600;700&display=swap" rel="stylesheet">
<style>${css}</style>
</head>
<body>
<header class="site-header">
  <div class="container nav">
    <a class="brand" href="#top"><span class="brand-icon">${theme.icon}</span>${esc(data.name)}</a>
    <nav class="links">
      <a href="#about">About</a>
      ${data.services && data.services.length ? '<a href="#services">Services</a>' : ''}
      ${data.reviews && data.reviews.length ? '<a href="#reviews">Reviews</a>' : ''}
      <a href="#contact">Contact</a>
    </nav>
    ${data.phone ? `<a class="cta-sm" href="${escAttr(telHref(data.phone))}">Call</a>` : ''}
  </div>
</header>

<section class="hero" id="top" style="background-image:linear-gradient(180deg,rgba(0,0,0,.15),rgba(0,0,0,.55)),url('${escAttr(heroImg)}')">
  <div class="container hero-inner">
    <span class="eyebrow">${esc(theme.label)} · ${esc(data.locality || 'Patna')}</span>
    <h1>${esc(data.name)}</h1>
    ${data.description ? `<p class="tagline">${esc(data.description.slice(0, 140))}</p>` : `<p class="tagline">Trusted ${esc(theme.label.toLowerCase())} in ${esc(data.locality || 'Patna')}.</p>`}
    ${ratingBadge(data)}
    <div class="cta-row">
      ${data.phone ? `<a class="btn primary" href="${escAttr(telHref(data.phone))}">📞 ${esc(theme.cta)}</a>` : `<a class="btn primary" href="#contact">${esc(theme.cta)}</a>`}
      ${data.phone ? `<a class="btn ghost" href="${escAttr(waHref(data.phone))}" target="_blank" rel="noopener">WhatsApp</a>` : ''}
      <a class="btn ghost" href="${escAttr(mapLink(data))}" target="_blank" rel="noopener">Get Directions</a>
    </div>
  </div>
</section>

<section class="section about" id="about">
  <div class="container two-col">
    <div>
      <h2><span class="kicker">About</span>${esc(data.name)}</h2>
      <p class="lead">${esc(aboutText)}</p>
      ${data.priceRange ? `<p class="meta">Price range: <strong>${esc(data.priceRange)}</strong></p>` : ''}
      ${data.website ? `<p class="meta">Website: <a href="${escAttr(data.website)}" target="_blank" rel="noopener">${esc(data.website)}</a></p>` : ''}
    </div>
    <aside class="card">
      <h3>Visit us</h3>
      ${data.address ? `<p class="addr">📍 ${esc(data.address)}</p>` : ''}
      ${data.phone ? `<p class="addr">📞 <a href="${escAttr(telHref(data.phone))}">${esc(data.phone)}</a></p>` : ''}
      ${hours ? `<h4>Hours</h4>${hours}` : ''}
    </aside>
  </div>
</section>

${services.replace('<section class="section services">', '<section class="section services" id="services">')}

${gallery}

${reviews.replace('<section class="section reviews">', '<section class="section reviews" id="reviews">')}

<section class="section contact" id="contact">
  <div class="container two-col">
    <div>
      <h2><span class="kicker">Contact</span>Get in touch</h2>
      ${data.address ? `<p class="lead">${esc(data.address)}</p>` : ''}
      <div class="cta-row">
        ${data.phone ? `<a class="btn primary" href="${escAttr(telHref(data.phone))}">📞 Call ${esc(data.phone)}</a>` : ''}
        ${data.phone ? `<a class="btn ghost" href="${escAttr(waHref(data.phone))}" target="_blank" rel="noopener">WhatsApp</a>` : ''}
        <a class="btn ghost" href="${escAttr(mapLink(data))}" target="_blank" rel="noopener">Open in Google Maps</a>
      </div>
    </div>
    <div class="map-wrap">
      <iframe src="${escAttr(mapEmbed(data))}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>
    </div>
  </div>
</section>

<footer class="site-foot">
  <div class="container">
    <p>© ${new Date().getFullYear()} ${esc(data.name)} · ${esc(data.locality || 'Patna')}</p>
    <p class="small">Site generated by <a href="${escAttr(baseUrl)}">Patna Site Bot</a> · <a href="${escAttr(mapLink(data))}" target="_blank" rel="noopener">View on Google Maps</a></p>
  </div>
</footer>
</body>
</html>`;
}

function renderCSS(t) {
  return `
:root{--primary:${t.primary};--primary-dark:${t.primaryDark};--accent:${t.accent};--bg:${t.bg};--surface:${t.surface};--text:${t.text};--muted:${t.muted};--font:${t.font};--font-body:${t.fontBody};}
*{box-sizing:border-box}html,body{margin:0;padding:0}
body{font-family:var(--font-body);color:var(--text);background:var(--bg);line-height:1.55;-webkit-font-smoothing:antialiased}
.container{max-width:1100px;margin:0 auto;padding:0 22px}
h1,h2,h3{font-family:var(--font);line-height:1.15;margin:0 0 .4em}
h1{font-size:clamp(2.2rem,5vw,3.6rem);font-weight:700;color:#fff}
h2{font-size:clamp(1.6rem,3vw,2.2rem);color:var(--text);margin-bottom:.7em}
.kicker{display:block;font-family:var(--font-body);font-size:.78rem;letter-spacing:.18em;text-transform:uppercase;color:var(--primary);margin-bottom:.35em;font-weight:600}
.site-header{position:sticky;top:0;z-index:20;background:rgba(255,255,255,.92);backdrop-filter:blur(10px);border-bottom:1px solid rgba(0,0,0,.06)}
.nav{display:flex;align-items:center;gap:18px;height:64px}
.brand{font-family:var(--font);font-weight:700;color:var(--text);text-decoration:none;font-size:1.15rem;display:flex;align-items:center;gap:.5rem}
.brand-icon{font-size:1.4rem}
.links{margin-left:auto;display:flex;gap:18px}
.links a{color:var(--muted);text-decoration:none;font-weight:500;font-size:.95rem}
.links a:hover{color:var(--primary)}
.cta-sm{background:var(--primary);color:#fff;padding:8px 16px;border-radius:999px;text-decoration:none;font-weight:600;font-size:.9rem}
@media(max-width:680px){.links{display:none}}
.hero{min-height:78vh;display:flex;align-items:center;background-size:cover;background-position:center;color:#fff;padding:90px 0}
.hero-inner{max-width:760px}
.eyebrow{display:inline-block;background:rgba(255,255,255,.15);color:#fff;padding:6px 14px;border-radius:999px;font-size:.85rem;letter-spacing:.08em;margin-bottom:18px;backdrop-filter:blur(6px)}
.tagline{font-size:clamp(1.05rem,1.6vw,1.2rem);color:rgba(255,255,255,.92);margin:.4em 0 1.2em;max-width:560px}
.badge{display:inline-block;background:var(--accent);color:#1a1a1a;padding:8px 16px;border-radius:999px;font-weight:700;margin-bottom:20px}
.cta-row{display:flex;flex-wrap:wrap;gap:12px;margin-top:18px}
.btn{display:inline-flex;align-items:center;gap:8px;padding:14px 24px;border-radius:999px;text-decoration:none;font-weight:600;transition:transform .15s,box-shadow .15s;border:1px solid transparent}
.btn.primary{background:var(--primary);color:#fff;box-shadow:0 10px 30px -10px var(--primary)}
.btn.primary:hover{transform:translateY(-2px);background:var(--primary-dark)}
.btn.ghost{background:rgba(255,255,255,.15);color:#fff;border-color:rgba(255,255,255,.3);backdrop-filter:blur(6px)}
.btn.ghost:hover{background:rgba(255,255,255,.25)}
.section{padding:80px 0}
.section:nth-of-type(even){background:var(--surface)}
.two-col{display:grid;grid-template-columns:1.2fr .8fr;gap:48px;align-items:start}
@media(max-width:820px){.two-col{grid-template-columns:1fr;gap:32px}.section{padding:56px 0}}
.lead{font-size:1.1rem;color:var(--muted);margin:0 0 1em}
.meta{color:var(--muted);margin:.4em 0}
.meta a{color:var(--primary)}
.card{background:var(--surface);border:1px solid rgba(0,0,0,.08);border-radius:16px;padding:28px;box-shadow:0 10px 40px -20px rgba(0,0,0,.18)}
.card h3{margin-top:0;font-size:1.2rem}.card h4{margin:1.2em 0 .4em;font-size:.95rem;text-transform:uppercase;letter-spacing:.1em;color:var(--muted)}
.addr{margin:.4em 0;color:var(--text)}
.addr a{color:var(--primary);text-decoration:none}
.hours{list-style:none;padding:0;margin:0}
.hours li{display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px dashed rgba(0,0,0,.08);font-size:.95rem;color:var(--muted)}
.chips{display:flex;flex-wrap:wrap;gap:10px;margin-top:8px}
.chip{background:var(--surface);border:1px solid rgba(0,0,0,.08);padding:10px 16px;border-radius:999px;font-weight:500;color:var(--text);font-size:.95rem}
.review-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:20px;margin-top:8px}
.review{background:var(--surface);border:1px solid rgba(0,0,0,.06);border-radius:16px;padding:24px;box-shadow:0 8px 28px -18px rgba(0,0,0,.2)}
.review .stars{color:var(--accent);font-size:1.1rem;letter-spacing:2px;margin-bottom:10px}
.review .quote{color:var(--text);margin:.2em 0 1em;font-style:italic}
.review footer{color:var(--muted);font-size:.9rem;font-weight:600}
.gallery .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:14px;margin-top:8px}
.tile{display:block;aspect-ratio:1/1;border-radius:14px;overflow:hidden;background:#eee}
.tile img{width:100%;height:100%;object-fit:cover;transition:transform .4s}
.tile:hover img{transform:scale(1.05)}
.map-wrap{aspect-ratio:4/3;border-radius:16px;overflow:hidden;box-shadow:0 12px 40px -20px rgba(0,0,0,.25)}
.map-wrap iframe{width:100%;height:100%;border:0;display:block}
.site-foot{background:var(--text);color:rgba(255,255,255,.7);padding:36px 0;text-align:center}
.site-foot a{color:#fff;text-decoration:none}.site-foot .small{font-size:.85rem;opacity:.7;margin-top:6px}
`;
}

module.exports = { renderFullPage };
