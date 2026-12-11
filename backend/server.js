const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const connectDB = require('./config/db');
const errorHandler = require('./middleware/errorHandler');
const { createRateLimiter } = require('./middleware/rateLimiter');

// Load env vars
dotenv.config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false }));

const apiLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 500 });
const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 60,
  message: 'Too many authentication attempts, please try again later.',
});

// Health check route
app.get('/', (req, res) => {
  res.json({ success: true, message: 'Productivity App API is running' });
});

// Ensure database connection before handling API requests (serverless-safe)
app.use('/api', apiLimiter, async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (error) {
    res.status(500).json({ message: 'Database connection failed' });
  }
});

// Routes
app.use('/api/auth', authLimiter, require('./routes/auth'));
app.use('/api/tasks', require('./routes/tasks'));
app.use('/api/analytics', require('./routes/analytics'));
app.use('/api/badges', require('./routes/badges'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/activities', require('./routes/activities'));
app.use('/api/challenges', require('./routes/challenges'));
app.use('/api/leaderboard', require('./routes/leaderboard'));
app.use('/api/friends', require('./routes/friends'));
app.use('/api/focus', require('./routes/focus'));
app.use('/api/progression', require('./routes/progression'));
app.use('/api/boss', require('./routes/boss'));
app.use('/api/skills', require('./routes/skills'));
app.use('/api/season', require('./routes/season'));
app.use('/api/armory', require('./routes/armory'));
app.use('/api/battles', require('./routes/battles'));
app.use('/api/search', require('./routes/search'));

// Error handler
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

if (require.main === module) {
  connectDB()
    .then(() => {
      app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
      });
    })
    .catch(() => {
      process.exit(1);
    });
}

module.exports = app;
