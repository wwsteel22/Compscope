/**
 * Input Sanitization Middleware
 * Prevents XSS, SQL injection, and other injection attacks
 */

const validator = require('validator');

/**
 * Sanitize string input - removes HTML, trims whitespace
 */
function sanitizeString(str) {
  if (typeof str !== 'string') return str;
  return validator.escape(validator.trim(str));
}

/**
 * Sanitize email
 */
function sanitizeEmail(email) {
  if (typeof email !== 'string') return '';
  const trimmed = validator.trim(email).toLowerCase();
  return validator.isEmail(trimmed) ? validator.normalizeEmail(trimmed) : '';
}

/**
 * Sanitize numeric input
 */
function sanitizeNumber(num) {
  const parsed = parseFloat(num);
  return isNaN(parsed) ? null : parsed;
}

/**
 * Deep sanitize object (recursively sanitize all string values)
 */
function sanitizeObject(obj) {
  if (obj === null || obj === undefined) return obj;

  if (typeof obj === 'string') {
    return sanitizeString(obj);
  }

  if (Array.isArray(obj)) {
    return obj.map(sanitizeObject);
  }

  if (typeof obj === 'object') {
    const sanitized = {};
    for (const [key, value] of Object.entries(obj)) {
      // Sanitize keys too (prevent prototype pollution)
      const safeKey = sanitizeString(key);
      if (safeKey !== '__proto__' && safeKey !== 'constructor' && safeKey !== 'prototype') {
        sanitized[safeKey] = sanitizeObject(value);
      }
    }
    return sanitized;
  }

  return obj;
}

/**
 * Middleware to sanitize all request inputs
 */
function sanitizeInputs(req, res, next) {
  if (req.body) {
    req.body = sanitizeObject(req.body);
  }

  if (req.query) {
    req.query = sanitizeObject(req.query);
  }

  if (req.params) {
    req.params = sanitizeObject(req.params);
  }

  next();
}

/**
 * Validation rules for common inputs
 */
const validationRules = {
  email: (email) => validator.isEmail(email || ''),
  password: (pwd) => typeof pwd === 'string' && pwd.length >= 8 && pwd.length <= 128,
  uuid: (id) => validator.isUUID(id || ''),
  alphanumeric: (str) => validator.isAlphanumeric(str || ''),
  numeric: (num) => !isNaN(parseFloat(num)),
  url: (url) => validator.isURL(url || '', { require_protocol: true }),
};

/**
 * Validate request body against schema
 */
function validateSchema(schema) {
  return (req, res, next) => {
    const errors = [];

    for (const [field, rules] of Object.entries(schema)) {
      const value = req.body[field];

      if (rules.required && (value === undefined || value === null || value === '')) {
        errors.push(`${field} is required`);
        continue;
      }

      if (value !== undefined && rules.type) {
        const validator = validationRules[rules.type];
        if (validator && !validator(value)) {
          errors.push(`${field} is invalid`);
        }
      }

      if (value !== undefined && rules.maxLength && value.length > rules.maxLength) {
        errors.push(`${field} exceeds maximum length`);
      }

      if (value !== undefined && rules.minLength && value.length < rules.minLength) {
        errors.push(`${field} is too short`);
      }
    }

    if (errors.length > 0) {
      return res.status(400).json({ errors });
    }

    next();
  };
}

module.exports = {
  sanitizeString,
  sanitizeEmail,
  sanitizeNumber,
  sanitizeObject,
  sanitizeInputs,
  validateSchema,
  validationRules,
};
