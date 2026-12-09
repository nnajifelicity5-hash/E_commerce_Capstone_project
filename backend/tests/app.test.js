const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

const { config, pool } = require('../config');
const app = require('../server');
const {
  parsePositiveInt,
  validateRegister,
  validateLogin,
  validateCategory,
  validateProduct,
  validateCartAdd,
  validateCreateOrder,
  validateOrderStatus,
} = require('../middleware/validate');
const { createAuthenticate, authorize } = require('../middleware/auth');
const { slugify } = require('../utils/slugify');

async function startTestServer() {
  return new Promise((resolve) => {
    const server = app.listen(0, () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

test('slugify converts product and category names into clean slugs', () => {
  assert.equal(slugify('Wireless Noise-Canceling Headphones!'), 'wireless-noise-canceling-headphones');
  assert.equal(slugify('  Home & Living  '), 'home-living');
});

test('validators accept valid payloads and reject invalid payloads with 400 AppError', () => {
  const reg = validateRegister({
    fullName: 'Ada Lovelace',
    email: 'ADA@Example.com',
    password: 'password123',
  });
  assert.equal(reg.email, 'ada@example.com');

  assert.throws(
    () => validateRegister({ fullName: 'A', email: 'bad-email', password: '123' }),
    (err) => err.statusCode === 400 && Array.isArray(err.details) && err.details.length === 3
  );

  assert.throws(
    () => validateLogin({ email: 'bad', password: '' }),
    (err) => err.statusCode === 400
  );

  const cat = validateCategory({ name: 'Electronics', description: 'Devices' });
  assert.equal(cat.name, 'Electronics');

  const prod = validateProduct({
    name: 'Laptop Stand',
    categoryId: 1,
    price: 29.995,
    stockQuantity: 10,
  });
  assert.equal(prod.price, 30);

  assert.throws(
    () => validateProduct({ name: 'X', categoryId: -1, price: -5, stockQuantity: 1.5 }),
    (err) => err.statusCode === 400 && err.details.length === 4
  );

  assert.deepEqual(validateCartAdd({ productId: 2, quantity: 3 }), { productId: 2, quantity: 3 });
  assert.equal(validateOrderStatus({ status: 'SHIPPED' }), 'shipped');
  assert.throws(() => validateOrderStatus({ status: 'unknown' }), (err) => err.statusCode === 400);
  assert.throws(() => validateCreateOrder({ shippingAddress: '123' }), (err) => err.statusCode === 400);
  assert.equal(parsePositiveInt('42', 'id'), 42);
  assert.throws(() => parsePositiveInt('abc', 'id'), (err) => err.statusCode === 400);
});

test('auth middleware verifies JWT and authorize enforces roles', async () => {
  const mockPool = {
    async execute() {
      return [[{ id: 7, full_name: 'Test Customer', email: 'c@shop.local', role: 'customer' }]];
    },
  };

  const authMw = createAuthenticate(mockPool);
  const token = jwt.sign({ userId: 7, role: 'customer' }, config.jwt.secret, { expiresIn: '1h' });

  const req = { headers: { authorization: `Bearer ${token}` } };
  await new Promise((resolve, reject) => {
    authMw(req, {}, (err) => (err ? reject(err) : resolve()));
  });

  assert.equal(req.user.id, 7);
  assert.equal(req.user.role, 'customer');

  await new Promise((resolve) => {
    authorize('admin')(req, {}, (err) => {
      assert.equal(err.statusCode, 403);
      resolve();
    });
  });

  await new Promise((resolve) => {
    authorize('customer', 'admin')(req, {}, (err) => {
      assert.equal(err, undefined);
      resolve();
    });
  });
});

test('Express HTTP routes handle health, 404, auth protection, and mocked product queries', async () => {
  const originalExecute = pool.execute.bind(pool);
  const originalQuery = pool.query.bind(pool);
  const originalGetConnection = pool.getConnection.bind(pool);

  pool.getConnection = async () => ({
    async ping() {
      return true;
    },
    release() {},
  });

  pool.execute = async (sql) => {
    if (sql.includes('SELECT COUNT(*) AS total')) {
      return [[{ total: 1 }]];
    }
    if (sql.includes('FROM users u')) {
      return [[{ id: 1, full_name: 'Customer', email: 'c@shop.local', role: 'customer' }]];
    }
    return [[]];
  };

  pool.query = async () => {
    return [[
      {
        id: 1,
        category_id: 1,
        category_name: 'Electronics',
        category_slug: 'electronics',
        name: 'Sample Headphones',
        slug: 'sample-headphones',
        description: 'Great sound',
        price: 79.99,
        stock_quantity: 10,
        image_url: null,
        is_active: 1,
      },
    ]];
  };

  const { server, baseUrl } = await startTestServer();
  try {
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const healthJson = await healthRes.json();
    assert.equal(healthJson.status, 'ok');
    assert.equal(healthJson.database, 'connected');

    const productsRes = await fetch(`${baseUrl}/api/products?search=Headphones`);
    assert.equal(productsRes.status, 200);
    const productsJson = await productsRes.json();
    assert.equal(productsJson.data.length, 1);
    assert.equal(productsJson.data[0].name, 'Sample Headphones');

    const unauthCartRes = await fetch(`${baseUrl}/api/cart`);
    assert.equal(unauthCartRes.status, 401);

    const customerToken = jwt.sign({ userId: 1, role: 'customer' }, config.jwt.secret);
    const forbiddenCreateRes = await fetch(`${baseUrl}/api/products`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${customerToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name: 'Test', categoryId: 1, price: 10, stockQuantity: 5 }),
    });
    assert.equal(forbiddenCreateRes.status, 403);

    const notFoundRes = await fetch(`${baseUrl}/api/non-existent-route`);
    assert.equal(notFoundRes.status, 404);
  } finally {
    pool.execute = originalExecute;
    pool.query = originalQuery;
    pool.getConnection = originalGetConnection;
    await new Promise((resolve) => server.close(resolve));
  }
});
