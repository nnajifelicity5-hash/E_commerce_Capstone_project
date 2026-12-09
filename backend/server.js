const express = require('express');
const cors = require('cors');
const { config, testConnection } = require('./config');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
const { UPLOAD_ROOT } = require('./middleware/upload');

const authRoutes = require('./routes/authRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const productRoutes = require('./routes/productRoutes');
const cartRoutes = require('./routes/cartRoutes');
const orderRoutes = require('./routes/orderRoutes');

const app = express();

const allowedOrigins = config.clientUrl
  .split(',')
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean);

app.use(
  cors({
    origin: allowedOrigins.length > 0 ? allowedOrigins : '*',
    credentials: true,
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(UPLOAD_ROOT));


app.get("/", async (req, res)=>{
    return res.json({message: "welcome to oderas ecommerce website"})
})
app.get('/api/health', async (req, res) => {
  let database = 'connected';
  try {
    await testConnection();
  } catch {
    database = 'disconnected';
  }
  res.json({
    success: true,
    service: 'mini-ecommerce-backend',
    status: 'ok',
    database,
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/products', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

if (require.main === module) {
  app.listen(config.port, async () => {
    console.log(`Server running on http://localhost:${config.port} (${config.nodeEnv})`);
    try {
      await testConnection();
      console.log(`Connected to MySQL database "${config.db.database}"`);
    } catch (err) {
      const reason = err?.errors?.map((e) => e.message || e.code).join('; ') || err.message || err.code;
      console.warn(
        `Warning: MySQL connection check failed (${reason}). Configure .env and run "npm run db:init".`
      );
    }
  });
}

module.exports = app;
