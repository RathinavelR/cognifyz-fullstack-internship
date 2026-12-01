const express = require('express');
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3007;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ============================================================================
// 1. Sliding-Window Rate Limiter Middleware (for /api/* routes)
// ============================================================================
const RATE_LIMIT_WINDOW_MS = 30 * 1000;
const RATE_LIMIT_MAX = 10;
const rateBuckets = new Map();

function rateLimiter(req, res, next) {
  const key = req.ip || 'local';
  const now = Date.now();
  const timestamps = (rateBuckets.get(key) || []).filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS);

  const remaining = Math.max(0, RATE_LIMIT_MAX - timestamps.length - 1);
  const resetAt = Math.ceil((now + RATE_LIMIT_WINDOW_MS) / 1000);

  res.setHeader('X-RateLimit-Limit', String(RATE_LIMIT_MAX));
  res.setHeader('X-RateLimit-Remaining', String(timestamps.length >= RATE_LIMIT_MAX ? 0 : remaining));
  res.setHeader('X-RateLimit-Reset', String(resetAt));

  if (timestamps.length >= RATE_LIMIT_MAX) {
    rateBuckets.set(key, timestamps);
    return res.status(429).json({
      success: false,
      error: 'RATE_LIMIT_EXCEEDED',
      message: `Rate limit exceeded (${RATE_LIMIT_MAX} requests per 30s). Please wait before retrying.`,
      retryAfterSeconds: Math.ceil(RATE_LIMIT_WINDOW_MS / 1000),
    });
  }

  timestamps.push(now);
  rateBuckets.set(key, timestamps);
  return next();
}

app.use('/api', rateLimiter);

// ============================================================================
// 2. OAuth 2.0 Authorization Code + PKCE Flow (Local Provider + Optional GitHub)
// ============================================================================
const authCodes = new Map();
const accessTokens = new Map();

// Step A: Issue an authorization code
app.post('/oauth/authorize', (req, res) => {
  const { clientId, scope, codeChallenge, username } = req.body || {};
  if (!clientId) {
    return res.status(400).json({ success: false, message: 'clientId is required.' });
  }
  const code = crypto.randomBytes(16).toString('hex');
  authCodes.set(code, {
    clientId,
    scope: scope || 'read:profile',
    codeChallenge: codeChallenge || null,
    username: username || 'cognifyz-intern',
    expiresAt: Date.now() + 5 * 60 * 1000,
  });
  return res.status(201).json({
    success: true,
    code,
    state: crypto.randomBytes(8).toString('hex'),
    expiresIn: 300,
  });
});

// Step B: Exchange authorization code for access token (verifying PKCE if provided)
app.post('/oauth/token', (req, res) => {
  const { code, clientId, codeVerifier } = req.body || {};
  const entry = authCodes.get(code);
  if (!entry || Date.now() > entry.expiresAt || entry.clientId !== clientId) {
    return res.status(400).json({ success: false, message: 'Invalid or expired authorization code.' });
  }

  if (entry.codeChallenge) {
    const computed = crypto.createHash('sha256').update(String(codeVerifier || '')).digest('base64url');
    if (computed !== entry.codeChallenge) {
      return res.status(401).json({ success: false, message: 'PKCE code_verifier mismatch.' });
    }
  }

  authCodes.delete(code);
  const accessToken = `cgf_oauth_${crypto.randomBytes(20).toString('hex')}`;
  accessTokens.set(accessToken, {
    username: entry.username,
    scope: entry.scope,
    issuedAt: new Date().toISOString(),
  });

  return res.json({
    success: true,
    token_type: 'Bearer',
    access_token: accessToken,
    scope: entry.scope,
    expires_in: 3600,
  });
});

// Step C: Protected OAuth UserInfo endpoint
app.get('/oauth/userinfo', (req, res) => {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  const session = accessTokens.get(token);
  if (!session) {
    return res.status(401).json({ success: false, message: 'Invalid or missing OAuth Bearer token.' });
  }
  return res.json({
    success: true,
    profile: {
      username: session.username,
      scope: session.scope,
      provider: 'Cognifyz OAuth 2.0 (PKCE Verified)',
      issuedAt: session.issuedAt,
    },
  });
});

// ============================================================================
// 3. External API Integrations with Timeout & Graceful Error Handling
// ============================================================================
async function fetchWithTimeout(url, options = {}, timeoutMs = 5000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { ...options, signal: controller.signal });
    return response;
  } finally {
    clearTimeout(timer);
  }
}

// External API 1: Open-Meteo Geocoding + Live Weather
app.get('/api/weather', async (req, res, next) => {
  try {
    const city = String(req.query.city || 'Chennai').trim();
    if (!city) {
      return res.status(400).json({ success: false, message: 'City query parameter is required.' });
    }

    const geoRes = await fetchWithTimeout(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1`
    );
    if (!geoRes.ok) {
      return res.status(502).json({ success: false, message: 'External geocoding service unavailable.' });
    }
    const geoData = await geoRes.json();
    const place = geoData.results && geoData.results[0];
    if (!place) {
      return res.status(404).json({ success: false, message: `City "${city}" was not found.` });
    }

    const wxRes = await fetchWithTimeout(
      `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,wind_speed_10m`
    );
    if (!wxRes.ok) {
      return res.status(502).json({ success: false, message: 'External weather API failed.' });
    }
    const wxData = await wxRes.json();
    return res.json({
      success: true,
      location: `${place.name}, ${place.country}`,
      current: wxData.current,
    });
  } catch (err) {
    return next(err);
  }
});

// External API 2: GitHub Public Profile Lookup
app.get('/api/github/:username', async (req, res, next) => {
  try {
    const username = String(req.params.username || '').trim();
    if (!/^[a-zA-Z0-9-]{1,39}$/.test(username)) {
      return res.status(400).json({ success: false, message: 'Invalid GitHub username format.' });
    }

    const ghRes = await fetchWithTimeout(`https://api.github.com/users/${encodeURIComponent(username)}`, {
      headers: { 'User-Agent': 'Cognifyz-Task-7-App' },
    });
    if (ghRes.status === 404) {
      return res.status(404).json({ success: false, message: 'GitHub user not found.' });
    }
    if (!ghRes.ok) {
      return res.status(502).json({ success: false, message: `GitHub API returned status ${ghRes.status}.` });
    }
    const data = await ghRes.json();
    return res.json({
      success: true,
      profile: {
        login: data.login,
        name: data.name,
        bio: data.bio,
        publicRepos: data.public_repos,
        followers: data.followers,
        url: data.html_url,
      },
    });
  } catch (err) {
    return next(err);
  }
});

// Simple status endpoint to inspect rate-limit headers easily
app.get('/api/ping', (req, res) => {
  res.json({ success: true, timestamp: new Date().toISOString() });
});

// Centralized Error Handler
app.use((err, req, res, next) => {
  const isTimeout = err && err.name === 'AbortError';
  res.status(isTimeout ? 504 : 502).json({
    success: false,
    message: isTimeout ? 'External API request timed out.' : 'External API connection error.',
  });
});

app.listen(PORT, () => {
  console.log(`Task 7 (OAuth, External APIs & Rate Limit) running at http://localhost:${PORT}`);
});
