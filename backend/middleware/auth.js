const jwt = require('jsonwebtoken');
const { config, pool } = require('../config');
const { AppError, asyncHandler } = require('./errorHandler');

/**
 * Factory for JWT authentication middleware, allowing pool injection in tests.
 */
function createAuthenticate(dbPool = pool) {
  return asyncHandler(async (req, res, next) => {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      throw new AppError(401, 'Authentication required. Provide a Bearer token.');
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new AppError(401, 'Authentication token is missing.');
    }

    const decoded = jwt.verify(token, config.jwt.secret);

    const [rows] = await dbPool.execute(
      `SELECT u.id, u.full_name, u.email, r.name AS role
       FROM users u
       INNER JOIN roles r ON u.role_id = r.id
       WHERE u.id = ?
       LIMIT 1`,
      [decoded.userId]
    );

    if (rows.length === 0) {
      throw new AppError(401, 'User account associated with this token no longer exists.');
    }

    req.user = {
      id: rows[0].id,
      fullName: rows[0].full_name,
      email: rows[0].email,
      role: rows[0].role,
    };

    next();
  });
}

const authenticate = createAuthenticate(pool);

/**
 * Attaches req.user when a valid Bearer token is provided, without rejecting anonymous requests.
 */
function createOptionalAuthenticate(dbPool = pool) {
  return async (req, res, next) => {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return next();
    }
    const token = authHeader.slice(7).trim();
    if (!token) {
      return next();
    }
    try {
      const decoded = jwt.verify(token, config.jwt.secret);
      const [rows] = await dbPool.execute(
        `SELECT u.id, u.full_name, u.email, r.name AS role
         FROM users u
         INNER JOIN roles r ON u.role_id = r.id
         WHERE u.id = ?
         LIMIT 1`,
        [decoded.userId]
      );
      if (rows.length > 0) {
        req.user = {
          id: rows[0].id,
          fullName: rows[0].full_name,
          email: rows[0].email,
          role: rows[0].role,
        };
      }
    } catch {
      // Ignore invalid optional token and continue as anonymous
    }
    return next();
  };
}

const optionalAuthenticate = createOptionalAuthenticate(pool);

/**
 * Role-based authorization middleware.
 */
function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError(401, 'Authentication required.'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError(403, 'You do not have permission to perform this action.'));
    }
    return next();
  };
}

module.exports = {
  createAuthenticate,
  createOptionalAuthenticate,
  authenticate,
  optionalAuthenticate,
  authorize,
};
