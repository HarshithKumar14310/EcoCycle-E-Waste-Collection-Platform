const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
require('dotenv').config();

const { testConnection } = require('./config/db');
const { errorHandler, AppError } = require('./utils/errors');

const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const requestRoutes = require('./routes/requestRoutes');
const recyclerPublicRoutes = require('./routes/recyclerPublicRoutes');
const recyclerPortalRoutes = require('./routes/recyclerPortalRoutes');
const pickupRoutes = require('./routes/pickupRoutes');
const recyclingRoutes = require('./routes/recyclingRoutes');
const adminRoutes = require('./routes/adminRoutes');
const publicRoutes = require('./routes/publicRoutes');
const aiRoutes = require('./routes/aiRoutes');

const app = express();

// Security & CORS
app.use(helmet());
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

// Health check
app.get('/api/health', async (req, res, next) => {
  try {
    await testConnection();
    res.json({
      success: true,
      status: 'OK',
      service: 'EcoCycle API',
      database: 'connected',
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    next(new AppError('Database connection unavailable', 503));
  }
});

// API Routes
app.use('/api/public', publicRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/requests', requestRoutes);
app.use('/api/recyclers', recyclerPublicRoutes);
app.use('/api/recycler', recyclerPortalRoutes);
app.use('/api/pickups', pickupRoutes);
app.use('/api/recycling', recyclingRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/ai', aiRoutes);

// 404 handler
app.use((req, res, next) => {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
});

// Global Error Handler
app.use(errorHandler);

const PORT = Number(process.env.PORT) || 5000;

if (require.main === module) {
  testConnection()
    .then(() => {
      app.listen(PORT, () => {
        console.log(`EcoCycle API server running on http://localhost:${PORT}`);
      });
    })
    .catch((err) => {
      console.error('Failed to connect to MySQL on startup:', err.message);
      process.exit(1);
    });
}

module.exports = app;
