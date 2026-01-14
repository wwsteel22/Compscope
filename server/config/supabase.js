/**
 * Supabase Client Configuration
 * Secure connection with service role key for backend operations
 */

const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY; // Service role key (backend only!)
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY;

if (!SUPABASE_URL) {
  console.warn('[Supabase] SUPABASE_URL not set - database features disabled');
}

// Admin client (bypasses RLS - use carefully!)
const supabaseAdmin = SUPABASE_URL && SUPABASE_SERVICE_KEY
  ? createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })
  : null;

// Public client (respects RLS)
const supabase = SUPABASE_URL && SUPABASE_ANON_KEY
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

/**
 * Get user by ID from Supabase
 */
async function getUserById(userId) {
  if (!supabaseAdmin) return null;

  const { data, error } = await supabaseAdmin
    .from('users')
    .select('*')
    .eq('id', userId)
    .single();

  if (error) {
    console.error('[Supabase] Error fetching user:', error.message);
    return null;
  }

  return data;
}

/**
 * Get user by email from Supabase
 */
async function getUserByEmail(email) {
  if (!supabaseAdmin) return null;

  const { data, error } = await supabaseAdmin
    .from('users')
    .select('*')
    .eq('email', email.toLowerCase())
    .single();

  if (error && error.code !== 'PGRST116') { // Not found is ok
    console.error('[Supabase] Error fetching user:', error.message);
    return null;
  }

  return data;
}

/**
 * Create new user in Supabase
 */
async function createUser(userData) {
  if (!supabaseAdmin) return null;

  const { data, error } = await supabaseAdmin
    .from('users')
    .insert([{
      email: userData.email.toLowerCase(),
      password_hash: userData.passwordHash,
      role: userData.role || 'user',
      created_at: new Date().toISOString(),
    }])
    .select()
    .single();

  if (error) {
    console.error('[Supabase] Error creating user:', error.message);
    return null;
  }

  return data;
}

/**
 * Store refresh token
 */
async function storeRefreshToken(userId, token, expiresAt) {
  if (!supabaseAdmin) return false;

  const { error } = await supabaseAdmin
    .from('refresh_tokens')
    .insert([{
      user_id: userId,
      token,
      expires_at: expiresAt,
    }]);

  return !error;
}

/**
 * Revoke refresh token
 */
async function revokeRefreshToken(token) {
  if (!supabaseAdmin) return false;

  const { error } = await supabaseAdmin
    .from('refresh_tokens')
    .delete()
    .eq('token', token);

  return !error;
}

/**
 * Log API request for audit
 */
async function logApiRequest(userId, endpoint, method, ip) {
  if (!supabaseAdmin) return;

  await supabaseAdmin
    .from('api_logs')
    .insert([{
      user_id: userId,
      endpoint,
      method,
      ip_address: ip,
      timestamp: new Date().toISOString(),
    }]);
}

module.exports = {
  supabase,
  supabaseAdmin,
  getUserById,
  getUserByEmail,
  createUser,
  storeRefreshToken,
  revokeRefreshToken,
  logApiRequest,
};
