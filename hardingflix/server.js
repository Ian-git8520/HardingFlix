const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

loadEnv(path.join(__dirname, '.env'));

const HOST = '0.0.0.0';
const PORT = Number(process.env.PORT || 3000);
const RECEIVER_MPESA = process.env.RECEIVER_MPESA || '+254700455058';

const TMDB_API_KEY = process.env.TMDB_API_KEY || '';
const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || '';
const STRIPE_PUBLISHABLE_KEY = process.env.STRIPE_PUBLISHABLE_KEY || '';
const PAYPAL_CLIENT_ID = process.env.PAYPAL_CLIENT_ID || '';
const PAYPAL_CLIENT_SECRET = process.env.PAYPAL_CLIENT_SECRET || '';
const PAYPAL_BASE_URL = process.env.PAYPAL_BASE_URL || 'https://api-m.sandbox.paypal.com';
const MPESA_BASE_URL = process.env.MPESA_BASE_URL || 'https://sandbox.safaricom.co.ke';
const MPESA_CONSUMER_KEY = process.env.MPESA_CONSUMER_KEY || '';
const MPESA_CONSUMER_SECRET = process.env.MPESA_CONSUMER_SECRET || '';
const MPESA_SHORTCODE = process.env.MPESA_SHORTCODE || '';
const MPESA_PASSKEY = process.env.MPESA_PASSKEY || '';
const MPESA_CALLBACK_URL = process.env.MPESA_CALLBACK_URL || '';
const ALLOW_DEMO_PAYMENTS = String(process.env.ALLOW_DEMO_PAYMENTS || 'true').toLowerCase() !== 'false';

const rootDir = __dirname;
const publicDir = path.join(rootDir, 'public');
const dataDir = path.join(rootDir, 'data');
const usersFile = path.join(dataDir, 'users.json');
const txFile = path.join(dataDir, 'transactions.json');

const fallbackGenres = [
  { id: 28, name: 'Action' },
  { id: 12, name: 'Adventure' },
  { id: 16, name: 'Animation' },
  { id: 35, name: 'Comedy' },
  { id: 80, name: 'Crime' },
  { id: 99, name: 'Documentary' },
  { id: 18, name: 'Drama' },
  { id: 10751, name: 'Family' },
  { id: 14, name: 'Fantasy' },
  { id: 27, name: 'Horror' },
  { id: 10402, name: 'Music' },
  { id: 9648, name: 'Mystery' },
  { id: 10749, name: 'Romance' },
  { id: 878, name: 'Sci-Fi' },
  { id: 53, name: 'Thriller' },
  { id: 10752, name: 'War' },
  { id: 37, name: 'Western' }
];

const fallbackGenreMap = Object.fromEntries(fallbackGenres.map(g => [g.id, g.name]));

const fallbackCatalog = [
  { id: 'hfx-001', title: 'Neon Frontier', year: 2025, rating: 'PG-13', duration: '2h 08m', synopsis: 'A rebel coder discovers a city-scale AI is rewriting human memory.', thumbnail: 'https://images.unsplash.com/photo-1478720568477-152d9b164e26?auto=format&fit=crop&w=1200&q=80', genreIds: [878, 53], hero: true },
  { id: 'hfx-002', title: 'Savanna Drift', year: 2024, rating: 'PG', duration: '1h 54m', synopsis: 'A family races across East Africa to uncover a hidden migration code.', thumbnail: 'https://images.unsplash.com/photo-1516426122078-c23e76319801?auto=format&fit=crop&w=1200&q=80', genreIds: [12, 10751] },
  { id: 'hfx-003', title: 'Code of the Ocean', year: 2026, rating: 'R', duration: '2h 03m', synopsis: 'An underwater data vault goes dark and a team must recover it.', thumbnail: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80', genreIds: [53, 28] },
  { id: 'hfx-004', title: 'Pulse District', year: 2023, rating: 'PG-13', duration: '1h 47m', synopsis: 'A blackout forces unlikely allies to keep a city hospital alive.', thumbnail: 'https://images.unsplash.com/photo-1469474968028-56623f02e42e?auto=format&fit=crop&w=1200&q=80', genreIds: [18] },
  { id: 'hfx-005', title: 'Last Orbit', year: 2026, rating: 'PG-13', duration: '2h 16m', synopsis: 'Earths final defense pilot returns to a station lost in time.', thumbnail: 'https://images.unsplash.com/photo-1462331940025-496dfbfc7564?auto=format&fit=crop&w=1200&q=80', genreIds: [878, 28] },
  { id: 'hfx-006', title: 'The Quiet Market', year: 2022, rating: 'PG-13', duration: '1h 39m', synopsis: 'A journalist decodes market signals that predict violent crimes.', thumbnail: 'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=1200&q=80', genreIds: [9648, 80] },
  { id: 'hfx-007', title: 'Golden River', year: 2021, rating: 'PG', duration: '1h 44m', synopsis: 'A brother and sister journey through mountain towns chasing family myths.', thumbnail: 'https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1200&q=80', genreIds: [12, 18] },
  { id: 'hfx-008', title: 'Night Courier', year: 2025, rating: 'R', duration: '1h 58m', synopsis: 'A bike courier delivers encrypted drives across a city at war.', thumbnail: 'https://images.unsplash.com/photo-1480714378408-67cf0d13bc1f?auto=format&fit=crop&w=1200&q=80', genreIds: [80, 53] },
  { id: 'hfx-009', title: 'Tiny Giants', year: 2020, rating: 'G', duration: '1h 22m', synopsis: 'Animated insects build a floating city after a flood.', thumbnail: 'https://images.unsplash.com/photo-1501004318641-b39e6451bec6?auto=format&fit=crop&w=1200&q=80', genreIds: [16, 10751] },
  { id: 'hfx-010', title: 'Laugh Track 2040', year: 2024, rating: 'PG-13', duration: '1h 36m', synopsis: 'Comedians battle a synthetic audience algorithm gone rogue.', thumbnail: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1200&q=80', genreIds: [35, 878] },
  { id: 'hfx-011', title: 'Dustline', year: 2023, rating: 'PG-13', duration: '2h 04m', synopsis: 'A desert convoy escorts medical supplies through sniper territory.', thumbnail: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1200&q=80', genreIds: [28, 10752] },
  { id: 'hfx-012', title: 'Velvet Letters', year: 2022, rating: 'PG-13', duration: '1h 42m', synopsis: 'Two writers fall in love through anonymous city-wide notes.', thumbnail: 'https://images.unsplash.com/photo-1516589178581-6cd7833ae3b2?auto=format&fit=crop&w=1200&q=80', genreIds: [10749, 18] },
  { id: 'hfx-013', title: 'Archive Zero', year: 2025, rating: 'R', duration: '1h 55m', synopsis: 'A forensic analyst reopens a case erased from official records.', thumbnail: 'https://images.unsplash.com/photo-1489515217757-5fd1be406fef?auto=format&fit=crop&w=1200&q=80', genreIds: [9648, 53] },
  { id: 'hfx-014', title: 'Soundcheck', year: 2021, rating: 'PG', duration: '1h 49m', synopsis: 'A backup singer leads a world tour after the headliner disappears.', thumbnail: 'https://images.unsplash.com/photo-1507838153414-b4b713384a76?auto=format&fit=crop&w=1200&q=80', genreIds: [10402, 18] },
  { id: 'hfx-015', title: 'The Pale Hall', year: 2024, rating: 'R', duration: '1h 41m', synopsis: 'A crew films inside a cursed estate that shifts every midnight.', thumbnail: 'https://images.unsplash.com/photo-1503437313881-503a91226419?auto=format&fit=crop&w=1200&q=80', genreIds: [27, 53] },
  { id: 'hfx-016', title: 'Sunrise Ledger', year: 2020, rating: 'PG-13', duration: '1h 46m', synopsis: 'A bank auditor uncovers charity embezzlement linked to city leaders.', thumbnail: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=80', genreIds: [80, 18] },
  { id: 'hfx-017', title: 'Ranchfire', year: 2023, rating: 'PG-13', duration: '1h 52m', synopsis: 'A retired marshal returns when oil interests threaten her town.', thumbnail: 'https://images.unsplash.com/photo-1472396961693-142e6e269027?auto=format&fit=crop&w=1200&q=80', genreIds: [37, 28] },
  { id: 'hfx-018', title: 'World Below Ice', year: 2026, rating: 'PG-13', duration: '2h 01m', synopsis: 'Researchers drill beneath Antarctic ice and find an ancient signal.', thumbnail: 'https://images.unsplash.com/photo-1457269449834-928af64c684d?auto=format&fit=crop&w=1200&q=80', genreIds: [878, 12] },
  { id: 'hfx-019', title: 'Kitchen Hearts', year: 2021, rating: 'PG', duration: '1h 34m', synopsis: 'Competing chefs fake a relationship to save their shared restaurant.', thumbnail: 'https://images.unsplash.com/photo-1466978913421-dad2ebd01d17?auto=format&fit=crop&w=1200&q=80', genreIds: [10749, 35] },
  { id: 'hfx-020', title: 'Paper Planets', year: 2019, rating: 'PG', duration: '1h 29m', synopsis: 'Kids launch handmade satellites to reconnect a remote village.', thumbnail: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1200&q=80', genreIds: [10751, 12] },
  { id: 'hfx-021', title: 'Witness Code', year: 2024, rating: 'R', duration: '1h 57m', synopsis: 'A protected witness speaks only in software commits and diffs.', thumbnail: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=80', genreIds: [80, 53] },
  { id: 'hfx-022', title: 'Forest Tape', year: 2022, rating: 'PG-13', duration: '1h 38m', synopsis: 'A documentary crew follows an impossible migration through old forests.', thumbnail: 'https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=1200&q=80', genreIds: [99, 12] },
  { id: 'hfx-023', title: 'Castle of Light', year: 2020, rating: 'PG', duration: '1h 43m', synopsis: 'A young inventor unlocks a floating castle with a prism key.', thumbnail: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=1200&q=80', genreIds: [14, 10751] },
  { id: 'hfx-024', title: 'Thunder Season', year: 2025, rating: 'PG-13', duration: '2h 05m', synopsis: 'Storm chasers and rescue pilots confront the largest cyclone on record.', thumbnail: 'https://images.unsplash.com/photo-1463107971871-fbac9ddb920f?auto=format&fit=crop&w=1200&q=80', genreIds: [28, 53] }
];

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8'
};

function loadEnv(filePath) {
  if (!fs.existsSync(filePath)) return;
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIndex = line.indexOf('=');
    if (eqIndex === -1) continue;
    const key = line.slice(0, eqIndex).trim();
    const value = line.slice(eqIndex + 1).trim();
    if (!process.env[key]) process.env[key] = value;
  }
}

function ensureDataFiles() {
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
  if (!fs.existsSync(usersFile)) fs.writeFileSync(usersFile, '[]');
  if (!fs.existsSync(txFile)) fs.writeFileSync(txFile, '[]');
}

ensureDataFiles();

function sendJson(res, statusCode, body) {
  const json = JSON.stringify(body);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(json),
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'no-store'
  });
  res.end(json);
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk;
      if (body.length > 1e6) {
        reject(new Error('Payload too large'));
        req.destroy();
      }
    });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch {
        reject(new Error('Invalid JSON payload'));
      }
    });
  });
}

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.pbkdf2Sync(password, salt, 120000, 64, 'sha512').toString('hex');
  return { salt, hash };
}

function readJsonFile(file) {
  return JSON.parse(fs.readFileSync(file, 'utf-8'));
}

function writeJsonFile(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

function createToken(payload) {
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto.createHmac('sha256', process.env.SESSION_SECRET || 'hardingflix-dev-secret').update(encoded).digest('base64url');
  return `${encoded}.${signature}`;
}

function verifyToken(token) {
  if (!token || !token.includes('.')) return null;
  const [encoded, signature] = token.split('.');
  const expected = crypto.createHmac('sha256', process.env.SESSION_SECRET || 'hardingflix-dev-secret').update(encoded).digest('base64url');
  if (expected !== signature) return null;
  try {
    return JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8'));
  } catch {
    return null;
  }
}

function cleanPath(urlPath) {
  const safePath = path.normalize(urlPath).replace(/^([.][.][/\\])+/, '');
  return safePath === '/' ? '/index.html' : safePath;
}

function requireUser(req) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
  return verifyToken(token);
}

function formatTmdbMovie(movie, genreMap) {
  const genreNames = (movie.genre_ids || []).map(id => genreMap[id]).filter(Boolean);
  return {
    id: `tmdb-${movie.id}`,
    title: movie.title,
    genre: genreNames.join(', ') || 'Unknown',
    year: movie.release_date ? Number(movie.release_date.slice(0, 4)) : null,
    rating: movie.adult ? 'R' : 'PG-13',
    duration: 'N/A',
    synopsis: movie.overview || 'No synopsis available.',
    hero: false,
    thumbnail: movie.backdrop_path
      ? `https://image.tmdb.org/t/p/w780${movie.backdrop_path}`
      : (movie.poster_path ? `https://image.tmdb.org/t/p/w500${movie.poster_path}` : '')
  };
}

function formatFallbackMovie(movie) {
  const genre = (movie.genreIds || []).map(id => fallbackGenreMap[id]).filter(Boolean).join(', ') || 'Unknown';
  return {
    id: movie.id,
    title: movie.title,
    genre,
    year: movie.year || null,
    rating: movie.rating || 'PG-13',
    duration: movie.duration || 'N/A',
    synopsis: movie.synopsis || 'No synopsis available.',
    hero: Boolean(movie.hero),
    thumbnail: movie.thumbnail || ''
  };
}

function listFallbackMovies({ page = 1, genre = '', query = '' }) {
  const pageSize = 18;
  const safePage = Math.max(1, Number(page) || 1);
  const normalizedQuery = String(query || '').trim().toLowerCase();
  const genreId = genre ? Number(genre) : 0;

  const filtered = fallbackCatalog.filter(movie => {
    const matchesGenre = !genreId || (movie.genreIds || []).includes(genreId);
    if (!matchesGenre) return false;
    if (!normalizedQuery) return true;
    const haystack = `${movie.title} ${movie.synopsis}`.toLowerCase();
    return haystack.includes(normalizedQuery);
  });

  const totalResults = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalResults / pageSize));
  const currentPage = Math.min(safePage, totalPages);
  const start = (currentPage - 1) * pageSize;
  const movies = filtered.slice(start, start + pageSize).map(formatFallbackMovie);

  return {
    movies,
    page: currentPage,
    totalPages,
    totalResults
  };
}

async function fetchJson(url, options = {}) {
  const response = await fetch(url, options);
  const text = await response.text();
  let data;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    throw new Error(`Invalid JSON from upstream: ${url}`);
  }

  if (!response.ok) {
    const message = data.error?.message || data.message || `${response.status} ${response.statusText}`;
    throw new Error(message);
  }
  return data;
}

function toFormUrlEncoded(payload) {
  return Object.entries(payload)
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join('&');
}

async function getTmdbGenres() {
  if (!TMDB_API_KEY) return {};
  const data = await fetchJson(`https://api.themoviedb.org/3/genre/movie/list?language=en&api_key=${encodeURIComponent(TMDB_API_KEY)}`);
  const map = {};
  for (const genre of data.genres || []) map[genre.id] = genre.name;
  return map;
}

async function listMoviesFromTmdb({ page = 1, genre = '', query = '' }) {
  const genreMap = await getTmdbGenres();
  const useNowPlaying = !query && !genre;
  const route = query ? 'search/movie' : (useNowPlaying ? 'movie/now_playing' : 'discover/movie');
  const params = new URLSearchParams({
    api_key: TMDB_API_KEY,
    language: 'en-US',
    include_adult: 'false',
    page: String(page)
  });
  if (query) params.set('query', query);
  if (!query && !useNowPlaying) params.set('sort_by', 'popularity.desc');
  if (genre) params.set('with_genres', genre);

  const data = await fetchJson(`https://api.themoviedb.org/3/${route}?${params.toString()}`);
  return {
    movies: (data.results || []).map(movie => formatTmdbMovie(movie, genreMap)).filter(m => !!m.thumbnail),
    page: data.page || page,
    totalPages: data.total_pages || 1,
    totalResults: data.total_results || 0
  };
}

async function getMovieDetailFromTmdb(tmdbId) {
  const data = await fetchJson(`https://api.themoviedb.org/3/movie/${tmdbId}?language=en-US&api_key=${encodeURIComponent(TMDB_API_KEY)}`);
  return {
    id: `tmdb-${data.id}`,
    title: data.title,
    genre: (data.genres || []).map(g => g.name).join(', ') || 'Unknown',
    year: data.release_date ? Number(data.release_date.slice(0, 4)) : null,
    rating: data.adult ? 'R' : 'PG-13',
    duration: data.runtime ? `${data.runtime} min` : 'N/A',
    synopsis: data.overview || 'No synopsis available.',
    hero: false,
    thumbnail: data.backdrop_path
      ? `https://image.tmdb.org/t/p/w1280${data.backdrop_path}`
      : (data.poster_path ? `https://image.tmdb.org/t/p/w500${data.poster_path}` : '')
  };
}

async function getTmdbWatchSource(tmdbId) {
  const data = await fetchJson(`https://api.themoviedb.org/3/movie/${tmdbId}/videos?language=en-US&api_key=${encodeURIComponent(TMDB_API_KEY)}`);
  const candidates = (data.results || []).filter(v => v.site === 'YouTube' && (v.type === 'Trailer' || v.type === 'Teaser' || v.type === 'Clip'));
  const pick = candidates[0] || (data.results || []).find(v => v.site === 'YouTube');
  if (!pick?.key) return null;
  return {
    mode: 'youtube',
    title: pick.name || 'Trailer',
    embedUrl: `https://www.youtube.com/embed/${pick.key}?autoplay=1&rel=0`
  };
}

function getFallbackWatchSource(movieId) {
  const demoVideos = [
    'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
    'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4',
    'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4'
  ];
  const movie = fallbackCatalog.find(m => m.id === movieId);
  if (!movie) return null;
  const index = Math.abs(movieId.split('').reduce((a, c) => a + c.charCodeAt(0), 0)) % demoVideos.length;
  return {
    mode: 'video',
    title: `${movie.title} - Demo Stream`,
    url: demoVideos[index]
  };
}

async function getPayPalAccessToken() {
  if (!PAYPAL_CLIENT_ID || !PAYPAL_CLIENT_SECRET) {
    throw new Error('PayPal credentials are not configured.');
  }
  const basicAuth = Buffer.from(`${PAYPAL_CLIENT_ID}:${PAYPAL_CLIENT_SECRET}`).toString('base64');
  const data = await fetchJson(`${PAYPAL_BASE_URL}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${basicAuth}`,
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: 'grant_type=client_credentials'
  });
  return data.access_token;
}

async function getMpesaAccessToken() {
  if (!MPESA_CONSUMER_KEY || !MPESA_CONSUMER_SECRET) {
    throw new Error('M-Pesa credentials are not configured.');
  }
  const basicAuth = Buffer.from(`${MPESA_CONSUMER_KEY}:${MPESA_CONSUMER_SECRET}`).toString('base64');
  const data = await fetchJson(`${MPESA_BASE_URL}/oauth/v1/generate?grant_type=client_credentials`, {
    method: 'GET',
    headers: { Authorization: `Basic ${basicAuth}` }
  });
  return data.access_token;
}

function normalizeKenyaPhone(phone) {
  const trimmed = String(phone || '').trim().replace(/\s+/g, '');
  if (!trimmed) return '';
  if (trimmed.startsWith('+')) return trimmed.slice(1);
  if (trimmed.startsWith('0')) return `254${trimmed.slice(1)}`;
  return trimmed;
}

function nowTimestamp() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const h = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  const s = String(d.getSeconds()).padStart(2, '0');
  return `${y}${m}${day}${h}${min}${s}`;
}

function persistTransaction(tx) {
  const txs = readJsonFile(txFile);
  txs.push(tx);
  writeJsonFile(txFile, txs);
}

function updateUserPlan(userId, plan) {
  const users = readJsonFile(usersFile);
  const user = users.find(u => u.id === userId);
  if (!user) return null;
  user.plan = plan;
  writeJsonFile(usersFile, users);
  return user;
}

function isStripeConfigured() {
  return Boolean(STRIPE_SECRET_KEY && STRIPE_PUBLISHABLE_KEY);
}

function isPayPalConfigured() {
  return Boolean(PAYPAL_CLIENT_ID && PAYPAL_CLIENT_SECRET);
}

function isMpesaConfigured() {
  return Boolean(MPESA_CONSUMER_KEY && MPESA_CONSUMER_SECRET && MPESA_SHORTCODE && MPESA_PASSKEY && MPESA_CALLBACK_URL);
}

function ensureDemoAllowed() {
  if (!ALLOW_DEMO_PAYMENTS) {
    throw new Error('Live gateway is not configured and demo fallback is disabled.');
  }
}

function createDemoPayment({ userId, method, amount, currency, planName, mpesaPhone = null, status = 'completed' }) {
  const providerRef = `DEMO-${method.toUpperCase()}-${crypto.randomBytes(4).toString('hex')}`;
  persistTransaction({
    id: crypto.randomUUID(),
    provider: `${method}-demo`,
    providerRef,
    userId,
    amount: Number(amount),
    currency: String(currency || '').toUpperCase(),
    planName: planName || 'Premium',
    status,
    receiverMpesa: RECEIVER_MPESA,
    payerMpesa: mpesaPhone,
    createdAt: new Date().toISOString()
  });

  const user = updateUserPlan(userId, planName || 'Premium');
  return { providerRef, user };
}

async function handleApi(req, res, url) {
  if (req.method === 'GET' && url.pathname === '/api/health') {
    return sendJson(res, 200, { ok: true, app: 'HardingFlix', date: new Date().toISOString() });
  }

  if (req.method === 'GET' && url.pathname === '/api/payments/config') {
    return sendJson(res, 200, {
      stripePublishableKey: STRIPE_PUBLISHABLE_KEY,
      paypalClientId: PAYPAL_CLIENT_ID,
      mpesaReceiver: RECEIVER_MPESA,
      stripeEnabled: isStripeConfigured(),
      paypalEnabled: isPayPalConfigured(),
      mpesaEnabled: isMpesaConfigured(),
      demoPaymentsEnabled: ALLOW_DEMO_PAYMENTS
    });
  }

  if (req.method === 'POST' && url.pathname === '/api/payments/fallback') {
    try {
      const decoded = requireUser(req);
      if (!decoded) return sendJson(res, 401, { error: 'Unauthorized' });
      ensureDemoAllowed();

      const { method, amount, currency, planName, mpesaPhone } = await parseBody(req);
      const supported = ['mpesa', 'card', 'apple-pay', 'paypal'];
      if (!supported.includes(method)) return sendJson(res, 400, { error: 'Unsupported payment method.' });
      if (!amount || Number(amount) <= 0) return sendJson(res, 400, { error: 'Invalid amount.' });

      const out = createDemoPayment({
        userId: decoded.sub,
        method,
        amount,
        currency: currency || (method === 'mpesa' ? 'KES' : 'USD'),
        planName,
        mpesaPhone: method === 'mpesa' ? normalizeKenyaPhone(mpesaPhone) : null
      });

      if (!out.user) return sendJson(res, 404, { error: 'User not found' });
      return sendJson(res, 200, {
        message: `Demo ${method} payment completed.`,
        providerRef: out.providerRef,
        receiverMpesa: RECEIVER_MPESA,
        mode: 'demo',
        user: { id: out.user.id, name: out.user.name, email: out.user.email, plan: out.user.plan }
      });
    } catch (error) {
      return sendJson(res, 400, { error: error.message });
    }
  }

  if (req.method === 'GET' && url.pathname === '/api/movies') {
    const page = Math.max(1, Number(url.searchParams.get('page') || '1'));
    const genre = url.searchParams.get('genre') || '';
    const query = url.searchParams.get('query') || '';
    if (!TMDB_API_KEY) {
      const result = listFallbackMovies({ page, genre, query });
      return sendJson(res, 200, { ...result, source: 'fallback' });
    }
    try {
      const result = await listMoviesFromTmdb({ page, genre, query });
      return sendJson(res, 200, { ...result, source: 'tmdb' });
    } catch {
      const result = listFallbackMovies({ page, genre, query });
      return sendJson(res, 200, { ...result, source: 'fallback' });
    }
  }

  if (req.method === 'GET' && url.pathname === '/api/movies/genres') {
    if (!TMDB_API_KEY) return sendJson(res, 200, { genres: fallbackGenres, source: 'fallback' });
    try {
      const map = await getTmdbGenres();
      const genres = Object.entries(map).map(([id, name]) => ({ id: Number(id), name }));
      return sendJson(res, 200, { genres, source: 'tmdb' });
    } catch {
      return sendJson(res, 200, { genres: fallbackGenres, source: 'fallback' });
    }
  }

  if (req.method === 'GET' && url.pathname.startsWith('/api/movies/') && url.pathname.endsWith('/watch')) {
    const movieId = url.pathname.replace('/api/movies/', '').replace('/watch', '');
    if (!movieId) return sendJson(res, 404, { error: 'Movie not found' });

    if (movieId.startsWith('tmdb-') && TMDB_API_KEY) {
      try {
        const watch = await getTmdbWatchSource(movieId.replace('tmdb-', ''));
        if (watch) return sendJson(res, 200, { watch, source: 'tmdb' });
        return sendJson(res, 404, { error: 'No official trailer/clip available for this title yet.' });
      } catch {}
    }

    const fallbackWatch = getFallbackWatchSource(movieId);
    if (fallbackWatch) return sendJson(res, 200, { watch: fallbackWatch, source: 'fallback' });
    return sendJson(res, 404, { error: 'No playable source found for this movie.' });
  }

  if (req.method === 'GET' && url.pathname.startsWith('/api/movies/')) {
    const movieId = url.pathname.split('/').pop();
    if (!movieId) return sendJson(res, 404, { error: 'Movie not found' });

    if (movieId.startsWith('tmdb-') && TMDB_API_KEY) {
      try {
        const movie = await getMovieDetailFromTmdb(movieId.replace('tmdb-', ''));
        return sendJson(res, 200, { movie });
      } catch (error) {
        return sendJson(res, 502, { error: `Movie details error: ${error.message}` });
      }
    }

    const movie = fallbackCatalog.find(m => m.id === movieId);
    if (!movie) return sendJson(res, 404, { error: 'Movie not found' });
    return sendJson(res, 200, { movie: formatFallbackMovie(movie) });
  }

  if (req.method === 'POST' && url.pathname === '/api/auth/register') {
    try {
      const { name, email, password } = await parseBody(req);
      if (!name || !email || !password || password.length < 8) {
        return sendJson(res, 400, { error: 'Name, email and password (8+ chars) are required.' });
      }

      const users = readJsonFile(usersFile);
      const normalizedEmail = String(email).trim().toLowerCase();
      if (users.some(u => u.email === normalizedEmail)) {
        return sendJson(res, 409, { error: 'Email already exists.' });
      }

      const { salt, hash } = hashPassword(password);
      const user = {
        id: crypto.randomUUID(),
        name: String(name).trim(),
        email: normalizedEmail,
        passwordSalt: salt,
        passwordHash: hash,
        plan: 'Free',
        createdAt: new Date().toISOString()
      };
      users.push(user);
      writeJsonFile(usersFile, users);

      const token = createToken({ sub: user.id, email: user.email, issuedAt: Date.now() });
      return sendJson(res, 201, {
        token,
        user: { id: user.id, name: user.name, email: user.email, plan: user.plan }
      });
    } catch (error) {
      return sendJson(res, 400, { error: error.message });
    }
  }

  if (req.method === 'POST' && url.pathname === '/api/auth/login') {
    try {
      const { email, password } = await parseBody(req);
      const users = readJsonFile(usersFile);
      const normalizedEmail = String(email || '').trim().toLowerCase();
      const user = users.find(u => u.email === normalizedEmail);
      if (!user) return sendJson(res, 401, { error: 'Invalid credentials.' });

      const { hash } = hashPassword(password || '', user.passwordSalt);
      if (hash !== user.passwordHash) return sendJson(res, 401, { error: 'Invalid credentials.' });

      const token = createToken({ sub: user.id, email: user.email, issuedAt: Date.now() });
      return sendJson(res, 200, {
        token,
        user: { id: user.id, name: user.name, email: user.email, plan: user.plan }
      });
    } catch (error) {
      return sendJson(res, 400, { error: error.message });
    }
  }

  if (req.method === 'GET' && url.pathname === '/api/me') {
    const decoded = requireUser(req);
    if (!decoded) return sendJson(res, 401, { error: 'Unauthorized' });

    const users = readJsonFile(usersFile);
    const user = users.find(u => u.id === decoded.sub);
    if (!user) return sendJson(res, 401, { error: 'User not found' });

    return sendJson(res, 200, {
      user: { id: user.id, name: user.name, email: user.email, plan: user.plan }
    });
  }

  if (req.method === 'POST' && url.pathname === '/api/payments/stripe/intent') {
    try {
      const decoded = requireUser(req);
      if (!decoded) return sendJson(res, 401, { error: 'Unauthorized' });

      const { amount, currency, planName } = await parseBody(req);
      const amountInCents = Number(amount);
      if (!Number.isFinite(amountInCents) || amountInCents <= 0) {
        return sendJson(res, 400, { error: 'Invalid amount.' });
      }

      if (!isStripeConfigured()) {
        ensureDemoAllowed();
        const demoIntentId = `pi_demo_${crypto.randomBytes(8).toString('hex')}`;
        persistTransaction({
          id: crypto.randomUUID(),
          provider: 'stripe-demo',
          providerRef: demoIntentId,
          userId: decoded.sub,
          amount: amountInCents / 100,
          currency: (currency || 'usd').toUpperCase(),
          planName: planName || 'Premium',
          status: 'succeeded',
          createdAt: new Date().toISOString()
        });
        return sendJson(res, 200, {
          clientSecret: `demo_secret_${demoIntentId}`,
          paymentIntentId: demoIntentId,
          publishableKey: '',
          mode: 'demo'
        });
      }

      const formBody = toFormUrlEncoded({
        amount: String(amountInCents),
        currency: (currency || 'usd').toLowerCase(),
        'automatic_payment_methods[enabled]': 'true',
        'metadata[user_id]': decoded.sub,
        'metadata[plan]': planName || 'Premium'
      });

      const intent = await fetchJson('https://api.stripe.com/v1/payment_intents', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${STRIPE_SECRET_KEY}`,
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: formBody
      });

      persistTransaction({
        id: crypto.randomUUID(),
        provider: 'stripe',
        providerRef: intent.id,
        userId: decoded.sub,
        amount: amountInCents / 100,
        currency: (currency || 'usd').toUpperCase(),
        planName: planName || 'Premium',
        status: intent.status,
        createdAt: new Date().toISOString()
      });

      return sendJson(res, 200, {
        clientSecret: intent.client_secret,
        paymentIntentId: intent.id,
        publishableKey: STRIPE_PUBLISHABLE_KEY
      });
    } catch (error) {
      return sendJson(res, 502, { error: `Stripe error: ${error.message}` });
    }
  }

  if (req.method === 'POST' && url.pathname === '/api/payments/stripe/confirm') {
    try {
      const decoded = requireUser(req);
      if (!decoded) return sendJson(res, 401, { error: 'Unauthorized' });

      const { paymentIntentId, planName } = await parseBody(req);
      if (!paymentIntentId) return sendJson(res, 400, { error: 'paymentIntentId is required.' });

      if (!isStripeConfigured() || paymentIntentId.startsWith('pi_demo_')) {
        ensureDemoAllowed();
        const user = updateUserPlan(decoded.sub, planName || 'Premium');
        if (!user) return sendJson(res, 404, { error: 'User not found' });
        return sendJson(res, 200, {
          message: 'Demo Stripe payment completed and subscription upgraded.',
          providerRef: paymentIntentId,
          mode: 'demo',
          user: { id: user.id, name: user.name, email: user.email, plan: user.plan }
        });
      }

      const intent = await fetchJson(`https://api.stripe.com/v1/payment_intents/${encodeURIComponent(paymentIntentId)}`, {
        method: 'GET',
        headers: { Authorization: `Bearer ${STRIPE_SECRET_KEY}` }
      });

      if (intent.status !== 'succeeded') {
        return sendJson(res, 400, { error: `Payment is not complete. Current status: ${intent.status}` });
      }

      const user = updateUserPlan(decoded.sub, planName || 'Premium');
      if (!user) return sendJson(res, 404, { error: 'User not found' });

      return sendJson(res, 200, {
        message: 'Stripe payment verified and subscription upgraded.',
        providerRef: intent.id,
        user: { id: user.id, name: user.name, email: user.email, plan: user.plan }
      });
    } catch (error) {
      return sendJson(res, 502, { error: `Stripe verification error: ${error.message}` });
    }
  }

  if (req.method === 'POST' && url.pathname === '/api/payments/paypal/create-order') {
    try {
      const decoded = requireUser(req);
      if (!decoded) return sendJson(res, 401, { error: 'Unauthorized' });
      const { amount, currency, planName } = await parseBody(req);
      if (!amount || Number(amount) <= 0) return sendJson(res, 400, { error: 'Invalid amount.' });

      if (!isPayPalConfigured()) {
        ensureDemoAllowed();
        const demoOrderId = `PAYPAL-DEMO-${crypto.randomBytes(4).toString('hex')}`;
        persistTransaction({
          id: crypto.randomUUID(),
          provider: 'paypal-demo',
          providerRef: demoOrderId,
          userId: decoded.sub,
          amount: Number(amount),
          currency: (currency || 'USD').toUpperCase(),
          planName: planName || 'Premium',
          status: 'CREATED',
          createdAt: new Date().toISOString()
        });
        return sendJson(res, 200, { orderId: demoOrderId, status: 'CREATED', approveUrl: '', mode: 'demo' });
      }

      const accessToken = await getPayPalAccessToken();
      const order = await fetchJson(`${PAYPAL_BASE_URL}/v2/checkout/orders`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          intent: 'CAPTURE',
          purchase_units: [
            {
              reference_id: decoded.sub,
              description: `HardingFlix ${planName || 'Premium'} plan`,
              amount: { currency_code: (currency || 'USD').toUpperCase(), value: Number(amount).toFixed(2) }
            }
          ]
        })
      });

      persistTransaction({
        id: crypto.randomUUID(),
        provider: 'paypal',
        providerRef: order.id,
        userId: decoded.sub,
        amount: Number(amount),
        currency: (currency || 'USD').toUpperCase(),
        planName: planName || 'Premium',
        status: order.status,
        createdAt: new Date().toISOString()
      });

      const approveUrl = (order.links || []).find(link => link.rel === 'approve')?.href || '';
      return sendJson(res, 200, { orderId: order.id, status: order.status, approveUrl });
    } catch (error) {
      return sendJson(res, 502, { error: `PayPal error: ${error.message}` });
    }
  }

  if (req.method === 'POST' && url.pathname === '/api/payments/paypal/capture') {
    try {
      const decoded = requireUser(req);
      if (!decoded) return sendJson(res, 401, { error: 'Unauthorized' });
      const { orderId, planName } = await parseBody(req);
      if (!orderId) return sendJson(res, 400, { error: 'orderId is required.' });

      if (!isPayPalConfigured() || orderId.startsWith('PAYPAL-DEMO-')) {
        ensureDemoAllowed();
        const user = updateUserPlan(decoded.sub, planName || 'Premium');
        if (!user) return sendJson(res, 404, { error: 'User not found' });
        return sendJson(res, 200, {
          message: 'Demo PayPal capture completed and subscription upgraded.',
          providerRef: orderId,
          mode: 'demo',
          user: { id: user.id, name: user.name, email: user.email, plan: user.plan }
        });
      }

      const accessToken = await getPayPalAccessToken();
      const capture = await fetchJson(`${PAYPAL_BASE_URL}/v2/checkout/orders/${encodeURIComponent(orderId)}/capture`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: '{}'
      });

      if (capture.status !== 'COMPLETED') {
        return sendJson(res, 400, { error: `PayPal capture not completed: ${capture.status}` });
      }

      const user = updateUserPlan(decoded.sub, planName || 'Premium');
      if (!user) return sendJson(res, 404, { error: 'User not found' });

      return sendJson(res, 200, {
        message: 'PayPal payment captured and subscription upgraded.',
        providerRef: orderId,
        user: { id: user.id, name: user.name, email: user.email, plan: user.plan }
      });
    } catch (error) {
      return sendJson(res, 502, { error: `PayPal capture error: ${error.message}` });
    }
  }

  if (req.method === 'POST' && url.pathname === '/api/payments/mpesa/stk-push') {
    try {
      const decoded = requireUser(req);
      if (!decoded) return sendJson(res, 401, { error: 'Unauthorized' });

      const { amount, mpesaPhone, planName } = await parseBody(req);
      const numericAmount = Number(amount);
      if (!numericAmount || numericAmount <= 0) return sendJson(res, 400, { error: 'Invalid amount.' });

      const phone = normalizeKenyaPhone(mpesaPhone);
      if (!phone) return sendJson(res, 400, { error: 'M-Pesa phone is required.' });

      if (!isMpesaConfigured()) {
        ensureDemoAllowed();
        const out = createDemoPayment({
          userId: decoded.sub,
          method: 'mpesa',
          amount: numericAmount,
          currency: 'KES',
          planName: planName || 'Premium',
          mpesaPhone: phone
        });
        if (!out.user) return sendJson(res, 404, { error: 'User not found' });
        return sendJson(res, 200, {
          message: 'Demo M-Pesa payment completed.',
          merchantRequestID: `DEMO-MERCHANT-${crypto.randomBytes(4).toString('hex')}`,
          checkoutRequestID: `DEMO-CHECKOUT-${crypto.randomBytes(4).toString('hex')}`,
          responseCode: '0',
          receiverMpesa: RECEIVER_MPESA,
          providerRef: out.providerRef,
          mode: 'demo',
          user: { id: out.user.id, name: out.user.name, email: out.user.email, plan: out.user.plan }
        });
      }

      const timestamp = nowTimestamp();
      const password = Buffer.from(`${MPESA_SHORTCODE}${MPESA_PASSKEY}${timestamp}`).toString('base64');
      const accessToken = await getMpesaAccessToken();

      const payload = {
        BusinessShortCode: MPESA_SHORTCODE,
        Password: password,
        Timestamp: timestamp,
        TransactionType: 'CustomerPayBillOnline',
        Amount: Math.round(numericAmount),
        PartyA: phone,
        PartyB: MPESA_SHORTCODE,
        PhoneNumber: phone,
        CallBackURL: MPESA_CALLBACK_URL,
        AccountReference: 'HardingFlix',
        TransactionDesc: `${planName || 'Premium'} subscription`
      };

      const response = await fetchJson(`${MPESA_BASE_URL}/mpesa/stkpush/v1/processrequest`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      persistTransaction({
        id: crypto.randomUUID(),
        provider: 'mpesa',
        providerRef: response.CheckoutRequestID,
        merchantRequestID: response.MerchantRequestID,
        userId: decoded.sub,
        amount: numericAmount,
        currency: 'KES',
        planName: planName || 'Premium',
        status: 'pending',
        receiverMpesa: RECEIVER_MPESA,
        payerMpesa: phone,
        createdAt: new Date().toISOString()
      });

      return sendJson(res, 200, {
        message: response.CustomerMessage || 'STK push sent.',
        merchantRequestID: response.MerchantRequestID,
        checkoutRequestID: response.CheckoutRequestID,
        responseCode: response.ResponseCode,
        receiverMpesa: RECEIVER_MPESA
      });
    } catch (error) {
      return sendJson(res, 502, { error: `M-Pesa error: ${error.message}` });
    }
  }

  if (req.method === 'POST' && url.pathname === '/api/payments/mpesa/callback') {
    try {
      const body = await parseBody(req);
      const callback = body.Body?.stkCallback;
      if (!callback || !callback.CheckoutRequestID) return sendJson(res, 200, { ok: true });

      const txs = readJsonFile(txFile);
      const tx = txs.find(t => t.provider === 'mpesa' && t.providerRef === callback.CheckoutRequestID);
      if (tx) {
        tx.status = callback.ResultCode === 0 ? 'completed' : 'failed';
        tx.mpesaResultCode = callback.ResultCode;
        tx.mpesaResultDesc = callback.ResultDesc;
        tx.updatedAt = new Date().toISOString();
        writeJsonFile(txFile, txs);

        if (tx.status === 'completed') {
          updateUserPlan(tx.userId, tx.planName || 'Premium');
        }
      }

      return sendJson(res, 200, { ok: true });
    } catch {
      return sendJson(res, 200, { ok: true });
    }
  }

  return sendJson(res, 404, { error: 'API route not found' });
}

function serveStatic(req, res, url) {
  const safePath = cleanPath(url.pathname);
  const filePath = path.join(publicDir, safePath);

  if (!filePath.startsWith(publicDir)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Forbidden');
  }

  fs.stat(filePath, (error, stats) => {
    if (error || !stats.isFile()) {
      const fallback = path.join(publicDir, 'index.html');
      fs.readFile(fallback, (fallbackErr, data) => {
        if (fallbackErr) {
          res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
          return res.end('Not found');
        }
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        return res.end(data);
      });
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const type = mimeTypes[ext] || 'application/octet-stream';
    fs.readFile(filePath, (readError, data) => {
      if (readError) {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
        return res.end('Server error');
      }
      res.writeHead(200, {
        'Content-Type': type,
        'X-Content-Type-Options': 'nosniff'
      });
      return res.end(data);
    });
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  try {
    if (url.pathname.startsWith('/api/')) {
      await handleApi(req, res, url);
      return;
    }
    serveStatic(req, res, url);
  } catch (error) {
    sendJson(res, 500, { error: 'Unexpected server error', detail: error.message });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`HardingFlix running on http://localhost:${PORT}`);
  console.log(`Configured M-Pesa receiver: ${RECEIVER_MPESA}`);
  if (!TMDB_API_KEY) console.log('TMDB_API_KEY is missing. Using fallback movies.');
});
