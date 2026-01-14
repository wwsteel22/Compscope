/console.log('DEBUG: Current Folder is:', process.cwd()); require('dotenv').config(); console.log('DEBUG: SUPABASE_URL is:', process.env.SUPABASE_URL ? 'FOUND' : 'MISSING');**
 * CompScope Secure Backend Server
 * Express + Supabase with JWT Auth, Rate Limiting, CORS, Input Sanitization
 */

require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const { body, validationResult } = require('express-validator');

const authRoutes = require('./routes/auth');
const apiRoutes = require('./routes/api');
const { corsOptions } = require('./config/cors');
const { authenticateToken } = require('./middleware/auth');

const app = express();
const PORT = process.env.SERVER_PORT || 3001;

// ═══════════════════════════════════════════════════════════════════════════════
// SECURITY MIDDLEWARE
// ═══════════════════════════════════════════════════════════════════════════════

// Helmet - Security headers (XSS, clickjacking, MIME sniffing protection)
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", 'data:', 'https:'],
    },
  },
  crossOriginEmbedderPolicy: false,
}));

// CORS - Restrict origins
app.use(cors(corsOptions));

// Body parsing with size limits (DDoS protection)
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

// ═══════════════════════════════════════════════════════════════════════════════
// RATE LIMITING & DDoS PROTECTION
// ═══════════════════════════════════════════════════════════════════════════════

// Global rate limiter - 100 requests per 15 minutes per IP
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  message: { error: 'Too many requests, please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.ip || req.headers['x-forwarded-for'] || 'unknown',
});

// Auth rate limiter - 5 attempts per 15 minutes (brute force protection)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: { error: 'Too many login attempts, please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// API rate limiter - 30 requests per minute per user
const apiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 30,
  message: { error: 'API rate limit exceeded.' },
  standardHeaders: true,
  legacyHeaders: false,
});

app.use(globalLimiter);

// ═══════════════════════════════════════════════════════════════════════════════
// IP FILTERING / FIREWALL
// ═══════════════════════════════════════════════════════════════════════════════

// Blocked IPs (add malicious IPs here)
const BLOCKED_IPS = new Set(process.env.BLOCKED_IPS?.split(',') || []);

// IP filtering middleware
app.use((req, res, next) => {
  const clientIP = req.ip || req.headers['x-forwarded-for']?.split(',')[0] || '';

  if (BLOCKED_IPS.has(clientIP)) {
    return res.status(403).json({ error: 'Access denied.' });
  }

  next();
});

// ═══════════════════════════════════════════════════════════════════════════════
// REQUEST LOGGING & MONITORING
// ═══════════════════════════════════════════════════════════════════════════════

app.use((req, res, next) => {
  const timestamp = new Date().toISOString();
  const ip = req.ip || req.headers['x-forwarded-for'] || 'unknown';
  console.log(`[${timestamp}] ${req.method} ${req.path} - IP: ${ip}`);
  next();
});

// ═══════════════════════════════════════════════════════════════════════════════
// ROUTES
// ═══════════════════════════════════════════════════════════════════════════════

// Health check (public)
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Auth routes (rate limited)
app.use('/auth', authLimiter, authRoutes);

// Protected API routes (requires JWT + rate limited)
app.use('/api', apiLimiter, authenticateToken, apiRoutes);

// ═══════════════════════════════════════════════════════════════════════════════
// ERROR HANDLING
// ═══════════════════════════════════════════════════════════════════════════════

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Not found.' });
});

// Global error handler (don't leak stack traces)
app.use((err, req, res, next) => {
  console.error(`[ERROR] ${err.message}`);
  res.status(err.status || 500).json({
    error: process.env.NODE_ENV === 'production'
      ? 'Internal server error.'
      : err.message,
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
// START SERVER
// ═══════════════════════════════════════════════════════════════════════════════

app.listen(PORT, () => {
  console.log(`[CompScope Server] Running on port ${PORT}`);
  console.log(`[Security] Helmet, CORS, Rate Limiting, IP Filtering enabled`);
});

module.exports = app;
