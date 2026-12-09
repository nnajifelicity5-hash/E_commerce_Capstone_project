const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');
const { config } = require('../config');

async function seedDemoUser(connection, { roleName, fullName, email, password, phone, address }) {
  const [roles] = await connection.execute('SELECT id FROM roles WHERE name = ?', [roleName]);
  if (roles.length === 0) {
    throw new Error(`Role "${roleName}" not found in roles table.`);
  }
  const roleId = roles[0].id;
  const passwordHash = await bcrypt.hash(password, config.bcryptSaltRounds);

  await connection.execute(
    `INSERT INTO users (role_id, full_name, email, password_hash, phone, address)
     VALUES (?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       full_name = VALUES(full_name),
       role_id = VALUES(role_id)`,
    [roleId, fullName, email, passwordHash, phone, address]
  );

  const [users] = await connection.execute('SELECT id FROM users WHERE email = ?', [email]);
  const userId = users[0].id;

  await connection.execute(
    'INSERT IGNORE INTO carts (user_id) VALUES (?)',
    [userId]
  );
}

async function initDatabase() {
  const dbName = config.db.database;
  if (!/^[a-zA-Z0-9_]+$/.test(dbName)) {
    throw new Error(`Invalid DB_NAME "${dbName}". Only letters, numbers, and underscores are allowed.`);
  }

  const connection = await mysql.createConnection({
    host: config.db.host,
    port: config.db.port,
    user: config.db.user,
    password: config.db.password,
    ssl: config.db.ssl,
    multipleStatements: true,
  });

  try {
    console.log(`Connecting to MySQL at ${config.db.host}:${config.db.port}...`);
    const schemaSql = fs
      .readFileSync(path.join(__dirname, '..', 'sql', 'schema.sql'), 'utf8')
      .replace(/mini_ecommerce/g, dbName);
    const seedSql = fs
      .readFileSync(path.join(__dirname, '..', 'sql', 'seed.sql'), 'utf8')
      .replace(/mini_ecommerce/g, dbName);

    await connection.query(schemaSql);
    console.log(`Schema initialized for database "${dbName}".`);

    await connection.query(seedSql);
    console.log('Roles, categories, and sample products seeded.');

    await connection.query(`USE \`${dbName}\``);

    await seedDemoUser(connection, {
      roleName: 'admin',
      fullName: 'Store Administrator',
      email: 'admin@shop.local',
      password: 'Admin123!',
      phone: '+1-555-0100',
      address: '100 Commerce Way, Tech City',
    });

    await seedDemoUser(connection, {
      roleName: 'customer',
      fullName: 'Alex Rivera',
      email: 'customer@shop.local',
      password: 'Customer123!',
      phone: '+1-555-0199',
      address: '42 Market Street, Apt 4B',
    });

    console.log('Demo accounts ready:');
    console.log('  Admin:    admin@shop.local / Admin123!');
    console.log('  Customer: customer@shop.local / Customer123!');
  } finally {
    await connection.end();
  }
}

function formatError(err) {
  if (err?.errors && Array.isArray(err.errors) && err.errors.length > 0) {
    return err.errors.map((e) => e.message || e.code || String(e)).join('; ');
  }
  return err?.message || err?.code || String(err);
}

initDatabase()
  .then(() => {
    console.log('Database initialization complete.');
    process.exit(0);
  })
  .catch((err) => {
    console.error('Database initialization failed:', formatError(err));
    console.error(
      `Check that MySQL is running on ${config.db.host}:${config.db.port} and verify DB_USER/DB_PASSWORD in backend/.env.`
    );
    process.exit(1);
  });
