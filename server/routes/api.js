/**
 * Protected API Routes
 * Proxies external APIs - keeps API keys secure on server
 */

const express = require('express');
const router = express.Router();
const { sanitizeInputs } = require('../middleware/sanitize');
const { logApiRequest } = require('../config/supabase');

// Apply input sanitization to all API routes
router.use(sanitizeInputs);

// API Keys (server-side only - never exposed to client)
const APIFY_TOKEN = process.env.EXPO_PUBLIC_APIFY_TOKEN;
const NEWS_API_KEY = process.env.EXPO_PUBLIC_NEWS_API_KEY;
const TWITTER_ACTOR = process.env.EXPO_PUBLIC_TWITTER_ACTOR;

// ═══════════════════════════════════════════════════════════════════════════════
// TWITTER / SOCIAL DATA
// ═══════════════════════════════════════════════════════════════════════════════

router.get('/twitter/feed', async (req, res) => {
  try {
    // Log request for audit
    await logApiRequest(req.user.id, '/api/twitter/feed', 'GET', req.ip);

    if (!APIFY_TOKEN || !TWITTER_ACTOR) {
      return res.status(503).json({ error: 'Twitter service unavailable.' });
    }

    const response = await fetch(
      `https://api.apify.com/v2/acts/${TWITTER_ACTOR}/runs/last/dataset/items?token=${APIFY_TOKEN}`
    );

    if (!response.ok) {
      throw new Error(`Apify returned ${response.status}`);
    }

    const data = await response.json();

    res.json({
      status: 'ONLINE',
      items: data,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error('[API] Twitter fetch error:', err.message);
    res.status(500).json({
      status: 'OFFLINE',
      error: 'Failed to fetch Twitter data.',
    });
  }
});

// ═══════════════════════════════════════════════════════════════════════════════
// NEWS DATA
// ═══════════════════════════════════════════════════════════════════════════════

router.get('/news/feed', async (req, res) => {
  try {
    await logApiRequest(req.user.id, '/api/news/feed', 'GET', req.ip);

    if (!NEWS_API_KEY) {
      return res.status(503).json({ error: 'News service unavailable.' });
    }

    const query = encodeURIComponent(
      'bonds OR treasuries OR "interest rates" OR "central bank" OR yields'
    );

    const response = await fetch(
      `https://newsapi.org/v2/everything?q=${query}&language=en&sortBy=publishedAt&pageSize=50&apiKey=${NEWS_API_KEY}`
    );

    if (!response.ok) {
      throw new Error(`NewsAPI returned ${response.status}`);
    }

    const data = await response.json();

    res.json({
      status: 'ONLINE',
      articles: data.articles || [],
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error('[API] News fetch error:', err.message);
    res.status(500).json({
      status: 'OFFLINE',
      error: 'Failed to fetch news data.',
    });
  }
});

// ═══════════════════════════════════════════════════════════════════════════════
// COMBINED STREAMS
// ═══════════════════════════════════════════════════════════════════════════════

router.get('/streams', async (req, res) => {
  try {
    await logApiRequest(req.user.id, '/api/streams', 'GET', req.ip);

    const results = {
      twitter: { status: 'OFFLINE', items: [] },
      news: { status: 'OFFLINE', articles: [] },
    };

    // Fetch in parallel
    const [twitterResult, newsResult] = await Promise.allSettled([
      fetch(`https://api.apify.com/v2/acts/${TWITTER_ACTOR}/runs/last/dataset/items?token=${APIFY_TOKEN}`)
        .then(r => r.ok ? r.json() : Promise.reject(new Error('Twitter fetch failed'))),
      fetch(`https://newsapi.org/v2/everything?q=${encodeURIComponent('bonds OR treasuries')}&language=en&sortBy=publishedAt&pageSize=50&apiKey=${NEWS_API_KEY}`)
        .then(r => r.ok ? r.json() : Promise.reject(new Error('News fetch failed'))),
    ]);

    if (twitterResult.status === 'fulfilled') {
      results.twitter = { status: 'ONLINE', items: twitterResult.value };
    }

    if (newsResult.status === 'fulfilled') {
      results.news = { status: 'ONLINE', articles: newsResult.value.articles || [] };
    }

    res.json({
      ...results,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error('[API] Streams fetch error:', err.message);
    res.status(500).json({ error: 'Failed to fetch streams.' });
  }
});

// ═══════════════════════════════════════════════════════════════════════════════
// USER DATA (Supabase)
// ═══════════════════════════════════════════════════════════════════════════════

router.get('/user/profile', async (req, res) => {
  try {
    const { getUserById } = require('../config/supabase');
    const user = await getUserById(req.user.id);

    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    res.json({
      id: user.id,
      email: user.email,
      role: user.role,
      createdAt: user.created_at,
    });
  } catch (err) {
    console.error('[API] Profile fetch error:', err.message);
    res.status(500).json({ error: 'Failed to fetch profile.' });
  }
});

// ═══════════════════════════════════════════════════════════════════════════════
// WATCHLIST (if database exists)
// ═══════════════════════════════════════════════════════════════════════════════

router.get('/watchlist', async (req, res) => {
  try {
    const { supabaseAdmin } = require('../config/supabase');

    if (!supabaseAdmin) {
      return res.json({ items: [] });
    }

    const { data, error } = await supabaseAdmin
      .from('watchlist')
      .select('*')
      .eq('user_id', req.user.id);

    if (error) throw error;

    res.json({ items: data || [] });
  } catch (err) {
    console.error('[API] Watchlist fetch error:', err.message);
    res.status(500).json({ error: 'Failed to fetch watchlist.' });
  }
});

router.post('/watchlist', async (req, res) => {
  try {
    const { supabaseAdmin } = require('../config/supabase');
    const { term, type } = req.body;

    if (!supabaseAdmin) {
      return res.status(503).json({ error: 'Database unavailable.' });
    }

    if (!term || !type) {
      return res.status(400).json({ error: 'Term and type required.' });
    }

    const { data, error } = await supabaseAdmin
      .from('watchlist')
      .insert([{
        user_id: req.user.id,
        term,
        type,
        created_at: new Date().toISOString(),
      }])
      .select()
      .single();

    if (error) throw error;

    res.status(201).json(data);
  } catch (err) {
    console.error('[API] Watchlist add error:', err.message);
    res.status(500).json({ error: 'Failed to add to watchlist.' });
  }
});

router.delete('/watchlist/:id', async (req, res) => {
  try {
    const { supabaseAdmin } = require('../config/supabase');
    const { id } = req.params;

    if (!supabaseAdmin) {
      return res.status(503).json({ error: 'Database unavailable.' });
    }

    const { error } = await supabaseAdmin
      .from('watchlist')
      .delete()
      .eq('id', id)
      .eq('user_id', req.user.id); // Ensure user owns the item

    if (error) throw error;

    res.json({ message: 'Deleted successfully.' });
  } catch (err) {
    console.error('[API] Watchlist delete error:', err.message);
    res.status(500).json({ error: 'Failed to delete from watchlist.' });
  }
});

module.exports = router;
