'use strict';

// Industry detection + theme palette generation.
// Each theme returns CSS variables consumed by generator.js.

const THEMES = {
  restaurant: {
    label: 'Restaurant / Cafe',
    primary: '#C8102E', primaryDark: '#8B0A1F', accent: '#F2B233',
    bg: '#FFF8F1', surface: '#FFFFFF', text: '#1F1410', muted: '#6B5750',
    font: "'Playfair Display', Georgia, serif", fontBody: "'Inter', system-ui, sans-serif",
    hero: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1600&q=70',
    cta: 'Reserve a Table', icon: '🍽️'
  },
  salon: {
    label: 'Salon / Spa / Beauty',
    primary: '#C2185B', primaryDark: '#880E4F', accent: '#F8BBD0',
    bg: '#FFF5F8', surface: '#FFFFFF', text: '#2A0B1A', muted: '#7A5260',
    font: "'Playfair Display', Georgia, serif", fontBody: "'Inter', system-ui, sans-serif",
    hero: 'https://images.unsplash.com/photo-1560066984-138dadb4c035?w=1600&q=70',
    cta: 'Book an Appointment', icon: '💇'
  },
  clinic: {
    label: 'Clinic / Hospital / Pharmacy',
    primary: '#0277BD', primaryDark: '#01579B', accent: '#26A69A',
    bg: '#F4FAFD', surface: '#FFFFFF', text: '#0E2233', muted: '#54707F',
    font: "'Inter', system-ui, sans-serif", fontBody: "'Inter', system-ui, sans-serif",
    hero: 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?w=1600&q=70',
    cta: 'Book Consultation', icon: '🩺'
  },
  education: {
    label: 'Coaching / School / Education',
    primary: '#1E3A8A', primaryDark: '#172554', accent: '#F59E0B',
    bg: '#F8FAFC', surface: '#FFFFFF', text: '#0F172A', muted: '#475569',
    font: "'Inter', system-ui, sans-serif", fontBody: "'Inter', system-ui, sans-serif",
    hero: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=1600&q=70',
    cta: 'Enroll Now', icon: '🎓'
  },
  retail: {
    label: 'Retail / Shop / Boutique',
    primary: '#6A1B9A', primaryDark: '#4A148C', accent: '#FFC107',
    bg: '#FAF7FB', surface: '#FFFFFF', text: '#1F1233', muted: '#6B5C7C',
    font: "'Playfair Display', Georgia, serif", fontBody: "'Inter', system-ui, sans-serif",
    hero: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1600&q=70',
    cta: 'Visit the Store', icon: '🛍️'
  },
  service: {
    label: 'Service / Repair / Trades',
    primary: '#1565C0', primaryDark: '#0D47A1', accent: '#FF8F00',
    bg: '#F6F8FB', surface: '#FFFFFF', text: '#11202E', muted: '#5A6B7A',
    font: "'Inter', system-ui, sans-serif", fontBody: "'Inter', system-ui, sans-serif",
    hero: 'https://images.unsplash.com/photo-1581094288338-2314dddb7ece?w=1600&q=70',
    cta: 'Request a Quote', icon: '🛠️'
  },
  hotel: {
    label: 'Hotel / Guest House',
    primary: '#5D4037', primaryDark: '#3E2723', accent: '#D4AF37',
    bg: '#FBF8F3', surface: '#FFFFFF', text: '#1F1410', muted: '#6B5750',
    font: "'Playfair Display', Georgia, serif", fontBody: "'Inter', system-ui, sans-serif",
    hero: 'https://images.unsplash.com/photo-1564501049412-61c2a3083791?w=1600&q=70',
    cta: 'Book a Room', icon: '🏨'
  },
  fitness: {
    label: 'Gym / Fitness / Yoga',
    primary: '#212121', primaryDark: '#000000', accent: '#00E676',
    bg: '#F4F4F5', surface: '#FFFFFF', text: '#0A0A0A', muted: '#52525B',
    font: "'Inter', system-ui, sans-serif", fontBody: "'Inter', system-ui, sans-serif",
    hero: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=1600&q=70',
    cta: 'Start a Free Trial', icon: '💪'
  },
  auto: {
    label: 'Automotive / Garage',
    primary: '#D84315', primaryDark: '#BF360C', accent: '#263238',
    bg: '#F5F5F5', surface: '#FFFFFF', text: '#1A1A1A', muted: '#555555',
    font: "'Inter', system-ui, sans-serif", fontBody: "'Inter', system-ui, sans-serif",
    hero: 'https://images.unsplash.com/photo-1486006920555-c77dcf18193c?w=1600&q=70',
    cta: 'Book Service', icon: '🚗'
  },
  default: {
    label: 'Local Business',
    primary: '#FF6F00', primaryDark: '#E65100', accent: '#138808',
    bg: '#FFFBF5', surface: '#FFFFFF', text: '#1F1410', muted: '#6B5750',
    font: "'Playfair Display', Georgia, serif", fontBody: "'Inter', system-ui, sans-serif",
    hero: 'https://images.unsplash.com/photo-1519750013411-9b5b6c5b6f8a?w=1600&q=70',
    cta: 'Get in Touch', icon: '🏪'
  }
};

const KEYWORDS = [
  ['restaurant', /restaurant|cafe|dhaba|bakery|sweet|food|biryani|pizza|bhojanalaya|kitchen|caterer|tiffin|chai|tea\b|coffee/i],
  ['salon', /salon|parlour|parlor|spa|beauty|barber|makeup|nail|hair/i],
  ['clinic', /clinic|hospital|pharmacy|chemist|dental|doctor|nursing home|diagnostic|pathology|optical|ayurved/i],
  ['education', /school|coaching|institute|academy|classes|tutor|college|library|education/i],
  ['hotel', /hotel|lodge|guest house|resort|inn|homestay/i],
  ['fitness', /gym|fitness|yoga|crossfit|aerobic/i],
  ['auto', /garage|automobile|car repair|bike repair|motors|workshop|tyre|service station/i],
  ['service', /plumber|electrician|carpenter|repair|service|cleaning|laundry|tailor|courier|movers|packers/i],
  ['retail', /shop|store|boutique|mart|emporium|showroom|kirana|grocery|electronics|mobile|jewell?ery|saree|fashion/i]
];

function detect(category, name, description, services) {
  const hay = [category, name, description, ...(services || [])].filter(Boolean).join(' ').toLowerCase();
  for (const [key, rx] of KEYWORDS) {
    if (rx.test(hay)) return key;
  }
  return 'default';
}

function pick(category, name, description, services) {
  const key = detect(category, name, description, services);
  return { key, ...THEMES[key] };
}

module.exports = { pick, detect, THEMES };
