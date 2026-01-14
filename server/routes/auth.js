/**
 * Authentication Routes
 * Login, Register, Refresh Token, Logout
 */

const express = require('express');
const bcrypt = require('bcryptjs');
const router = express.Router();

const { generateToken, generateRefreshToken, verifyRefreshToken } = require('../middleware/auth');
const { sanitizeEmail, validateSchema } = require('../middleware/sanitize');
const { getUserByEmail, createUser, storeRefreshToken, revokeRefreshToken } = require('../config/supabase');

const SALT_ROUNDS = 12;

// ═══════════════════════════════════════════════════════════════════════════════
// LOGIN
// ═══════════════════════════════════════════════════════════════════════════════

router.post('/login',
  validateSchema({
    email: { required: true, type: 'email' },
    password: { required: true, minLength: 8 },
  }),
  async (req, res) => {
    try {
      const email = sanitizeEmail(req.body.email);
      const { password } = req.body;

      if (!email) {
        return res.status(400).json({ error: 'Invalid email format.' });
      }

      const user = await getUserByEmail(email);

      if (!user) {
        // Don't reveal if user exists
        return res.status(401).json({ error: 'Invalid credentials.' });
      }

      const validPassword = await bcrypt.compare(password, user.password_hash);

      if (!validPassword) {
        return res.status(401).json({ error: 'Invalid credentials.' });
      }

      const accessToken = generateToken(user);
      const refreshToken = generateRefreshToken(user);

      // Store refresh token
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days
      await storeRefreshToken(user.id, refreshToken, expiresAt);

      res.json({
        accessToken,
        refreshToken,
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
        },
      });
    } catch (err) {
      console.error('[Auth] Login error:', err.message);
      res.status(500).json({ error: 'Authentication failed.' });
    }
  }
);

// ═══════════════════════════════════════════════════════════════════════════════
// REGISTER
// ═══════════════════════════════════════════════════════════════════════════════

router.post('/register',
  validateSchema({
    email: { required: true, type: 'email' },
    password: { required: true, minLength: 8, maxLength: 128 },
  }),
  async (req, res) => {
    try {
      const email = sanitizeEmail(req.body.email);
      const { password } = req.body;

      if (!email) {
        return res.status(400).json({ error: 'Invalid email format.' });
      }

      // Check if user exists
      const existingUser = await getUserByEmail(email);
      if (existingUser) {
        return res.status(409).json({ error: 'Email already registered.' });
      }

      // Hash password
      const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

      // Create user
      const user = await createUser({
        email,
        passwordHash,
        role: 'user',
      });

      if (!user) {
        return res.status(500).json({ error: 'Failed to create account.' });
      }

      const accessToken = generateToken(user);
      const refreshToken = generateRefreshToken(user);

      res.status(201).json({
        accessToken,
        refreshToken,
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
        },
      });
    } catch (err) {
      console.error('[Auth] Register error:', err.message);
      res.status(500).json({ error: 'Registration failed.' });
    }
  }
);

// ═══════════════════════════════════════════════════════════════════════════════
// REFRESH TOKEN
// ═══════════════════════════════════════════════════════════════════════════════

router.post('/refresh', async (req, res) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(400).json({ error: 'Refresh token required.' });
    }

    const decoded = verifyRefreshToken(refreshToken);

    if (!decoded) {
      return res.status(401).json({ error: 'Invalid refresh token.' });
    }

    // Get user
    const { getUserById } = require('../config/supabase');
    const user = await getUserById(decoded.id);

    if (!user) {
      return res.status(401).json({ error: 'User not found.' });
    }

    // Revoke old token and issue new ones
    await revokeRefreshToken(refreshToken);

    const newAccessToken = generateToken(user);
    const newRefreshToken = generateRefreshToken(user);

    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await storeRefreshToken(user.id, newRefreshToken, expiresAt);

    res.json({
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
    });
  } catch (err) {
    console.error('[Auth] Refresh error:', err.message);
    res.status(500).json({ error: 'Token refresh failed.' });
  }
});

// ═══════════════════════════════════════════════════════════════════════════════
// LOGOUT
// ═══════════════════════════════════════════════════════════════════════════════

router.post('/logout', async (req, res) => {
  try {
    const { refreshToken } = req.body;

    if (refreshToken) {
      await revokeRefreshToken(refreshToken);
    }

    res.json({ message: 'Logged out successfully.' });
  } catch (err) {
    console.error('[Auth] Logout error:', err.message);
    res.status(500).json({ error: 'Logout failed.' });
  }
});

module.exports = router;
