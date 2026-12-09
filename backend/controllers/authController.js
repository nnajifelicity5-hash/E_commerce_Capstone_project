const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { config, pool } = require('../config');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const {
  validateRegister,
  validateLogin,
  validateProfileUpdate,
} = require('../middleware/validate');

function signToken(user) {
  return jwt.sign(
    { userId: user.id, role: user.role },
    config.jwt.secret,
    { expiresIn: config.jwt.expiresIn }
  );
}

const register = asyncHandler(async (req, res) => {
  const { fullName, email, password, phone, address } = validateRegister(req.body);

  const [existing] = await pool.execute('SELECT id FROM users WHERE email = ? LIMIT 1', [email]);
  if (existing.length > 0) {
    throw new AppError(409, 'An account with this email already exists.');
  }

  const [roles] = await pool.execute('SELECT id, name FROM roles WHERE name = ? LIMIT 1', ['customer']);
  if (roles.length === 0) {
    throw new AppError(500, 'Default customer role is not configured in the database.');
  }
  const role = roles[0];
  const passwordHash = await bcrypt.hash(password, config.bcryptSaltRounds);

  const connection = await pool.getConnection();
  let userId;
  try {
    await connection.beginTransaction();

    const [result] = await connection.execute(
      `INSERT INTO users (role_id, full_name, email, password_hash, phone, address)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [role.id, fullName, email, passwordHash, phone, address]
    );
    userId = result.insertId;

    await connection.execute('INSERT INTO carts (user_id) VALUES (?)', [userId]);

    await connection.commit();
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }

  const user = {
    id: userId,
    fullName,
    email,
    phone,
    address,
    role: role.name,
  };

  const token = signToken(user);

  res.status(201).json({
    success: true,
    message: 'Account registered successfully.',
    token,
    user,
  });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = validateLogin(req.body);

  const [rows] = await pool.execute(
    `SELECT u.id, u.full_name, u.email, u.password_hash, u.phone, u.address, r.name AS role
     FROM users u
     INNER JOIN roles r ON u.role_id = r.id
     WHERE u.email = ?
     LIMIT 1`,
    [email]
  );

  if (rows.length === 0) {
    throw new AppError(401, 'Invalid email or password.');
  }

  const record = rows[0];
  const passwordMatches = await bcrypt.compare(password, record.password_hash);
  if (!passwordMatches) {
    throw new AppError(401, 'Invalid email or password.');
  }

  const user = {
    id: record.id,
    fullName: record.full_name,
    email: record.email,
    phone: record.phone,
    address: record.address,
    role: record.role,
  };

  const token = signToken(user);

  res.json({
    success: true,
    message: 'Login successful.',
    token,
    user,
  });
});

const getProfile = asyncHandler(async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT u.id, u.full_name, u.email, u.phone, u.address, r.name AS role, u.created_at, u.updated_at
     FROM users u
     INNER JOIN roles r ON u.role_id = r.id
     WHERE u.id = ?
     LIMIT 1`,
    [req.user.id]
  );

  if (rows.length === 0) {
    throw new AppError(404, 'User not found.');
  }

  const u = rows[0];
  res.json({
    success: true,
    user: {
      id: u.id,
      fullName: u.full_name,
      email: u.email,
      phone: u.phone,
      address: u.address,
      role: u.role,
      createdAt: u.created_at,
      updatedAt: u.updated_at,
    },
  });
});

const updateProfile = asyncHandler(async (req, res) => {
  const updates = validateProfileUpdate(req.body);
  const fields = [];
  const values = [];

  if (updates.fullName !== undefined) {
    fields.push('full_name = ?');
    values.push(updates.fullName);
  }
  if (updates.phone !== undefined) {
    fields.push('phone = ?');
    values.push(updates.phone);
  }
  if (updates.address !== undefined) {
    fields.push('address = ?');
    values.push(updates.address);
  }

  values.push(req.user.id);

  await pool.execute(
    `UPDATE users SET ${fields.join(', ')} WHERE id = ?`,
    values
  );

  const [rows] = await pool.execute(
    `SELECT u.id, u.full_name, u.email, u.phone, u.address, r.name AS role
     FROM users u
     INNER JOIN roles r ON u.role_id = r.id
     WHERE u.id = ?
     LIMIT 1`,
    [req.user.id]
  );

  const u = rows[0];
  res.json({
    success: true,
    message: 'Profile updated successfully.',
    user: {
      id: u.id,
      fullName: u.full_name,
      email: u.email,
      phone: u.phone,
      address: u.address,
      role: u.role,
    },
  });
});

module.exports = {
  register,
  login,
  getProfile,
  updateProfile,
};
