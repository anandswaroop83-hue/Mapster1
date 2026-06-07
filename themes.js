'use strict';

// Scrape a Google Maps business listing using Firecrawl.
// Strategy:
// 1. If the input is a short maps link (maps.app.goo.gl/...), unshorten by following redirects.
// 2. Call Firecrawl /v1/scrape with `formats: ["markdown"]` and a JSON-schema extract.
// 3. Normalize the result into a stable shape.

const SCHEMA = {
  type: 'object',
  properties: {
    name: { type: 'string', description: 'Business name shown on the Google Maps listing' },
    category: { type: 'string', description: 'Primary business category (e.g. Restaurant, Salon, Clinic)' },
    address: { type: 'string', description: 'Full street address' },
    locality: { type: 'string', description: 'City / area, e.g. Patna, Boring Road' },
    phone: { type: 'string', description: 'Primary phone number with country code if available' },
    website: { type: 'string', description: 'Business website URL if listed' },
    rating: { type: 'number', description: 'Average star rating, e.g. 4.3' },
    reviewCount: { type: 'number', description: 'Total number of reviews' },
    priceRange: { type: 'string', description: 'Price range indicator like ₹, ₹₹' },
    description: { type: 'string', description: 'Short business description / about text' },
    services: { type: 'array', items: { type: 'string' }, description: 'Services or product categories offered' },
    hours: {
      type: 'array',
      description: 'Weekly opening hours',
      items: {
        type: 'object',
        properties: {
          day: { type: 'string' },
          open: { type: 'string' },
          close: { type: 'string' }
        }
      }
    },
    reviews: {
      type: 'array',
      description: 'Up to 5 recent customer reviews',
      items: {
        type: 'object',
        properties: {
          author: { type: 'string' },
          rating: { type: 'number' },
          text: { type: 'string' }
        }
      }
    },
    images: {
      type: 'array',
      items: { type: 'string' },
      description: 'Up to 6 image URLs of the business / products'
    }
  },
  required: ['name']
};

async function unshorten(url) {
  try {
    const r = await fetch(url, { method: 'GET', redirect: 'follow' });
    return r.url || url;
  } catch {
    return url;
  }
}

async function scrapeGoogleMaps(rawUrl, firecrawlKey) {
  if (!firecrawlKey) throw new Error('Firecrawl API key not configured');
  let url = rawUrl.trim();
  if (/maps\.app\.goo\.gl|goo\.gl\/maps/i.test(url)) {
    url = await unshorten(url);
  }

  const body = {
    url,
    formats: [
      { type: 'json', schema: SCHEMA, prompt: 'Extract the Google Maps business listing details following the schema. Use null for unknown fields. Pull up to 5 review snippets and up to 6 image URLs visible on the page.' },
      'markdown'
    ],
    onlyMainContent: true,
    waitFor: 3000
  };

  const res = await fetch('https://api.firecrawl.dev/v2/scrape', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'authorization': `Bearer ${firecrawlKey}`
    },
    body: JSON.stringify(body)
  });

  if (!res.ok) {
    const t = await res.text();
    // Fallback to v1 API shape
    return await scrapeV1(url, firecrawlKey, t);
  }
  const json = await res.json();
  return normalize(json?.data?.json || {}, json?.data?.markdown || '', url);
}

async function scrapeV1(url, key, prevErr) {
  const body = {
    url,
    formats: ['markdown', 'extract'],
    extract: {
      schema: SCHEMA,
      prompt: 'Extract the Google Maps business listing details following the schema.'
    },
    onlyMainContent: true,
    waitFor: 3000
  };
  const res = await fetch('https://api.firecrawl.dev/v1/scrape', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
    body: JSON.stringify(body)
  });
  if (!res.ok) {
    const t = await res.text();
    throw new Error(`Firecrawl failed (v1): ${t}\nPrev: ${prevErr}`);
  }
  const json = await res.json();
  return normalize(json?.data?.extract || json?.data?.json || {}, json?.data?.markdown || '', url);
}

function normalize(extract, markdown, sourceUrl) {
  const data = extract || {};
  // Best-effort defaults
  data.name = (data.name || '').trim() || 'Local Business';
  data.category = (data.category || '').trim();
  data.address = (data.address || '').trim();
  data.locality = (data.locality || guessLocality(data.address)).trim();
  data.phone = (data.phone || '').trim();
  data.website = (data.website || '').trim();
  data.description = (data.description || '').trim();
  data.services = Array.isArray(data.services) ? data.services.slice(0, 8) : [];
  data.hours = Array.isArray(data.hours) ? data.hours.slice(0, 7) : [];
  data.reviews = Array.isArray(data.reviews) ? data.reviews.slice(0, 5) : [];
  data.images = Array.isArray(data.images) ? data.images.filter(u => /^https?:\/\//.test(u)).slice(0, 6) : [];
  data.rating = typeof data.rating === 'number' ? data.rating : null;
  data.reviewCount = typeof data.reviewCount === 'number' ? data.reviewCount : null;
  data.priceRange = (data.priceRange || '').trim();
  data._source = sourceUrl;
  return data;
}

function guessLocality(addr) {
  if (!addr) return 'Patna';
  if (/patna/i.test(addr)) return 'Patna';
  return '';
}

module.exports = { scrapeGoogleMaps };
