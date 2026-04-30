const express = require('express');
const cors = require('cors');
const path = require('path');
const dotenv = require('dotenv');
const compression = require('compression');

dotenv.config();

const app = express();

app.use(cors());

app.use(compression({
  filter: (req, res) => {
    if (req.path && req.path.startsWith('/api/voshan/socket.io')) {
      return false;
    }
    if (req.headers['x-no-compression']) {
      return false;
    }
    return compression.filter(req, res);
  },
  level: 6
}));

app.use(express.json({ limit: '500mb' }));
app.use(express.urlencoded({ extended: true, limit: '500mb' }));

app.use((req, res, next) => {
  res.setHeader('Connection', 'keep-alive');
  next();
});

const alertFramesDir = path.resolve(__dirname, '../ml-service/outputs/alert_frames');
app.use('/api/voshan/detection/alert-frames', (req, res, next) => {
  res.setHeader('Cache-Control', 'no-cache, must-revalidate');
  next();
}, express.static(alertFramesDir));

app.use('/api/voshan/detection', require('./routes/voshan/detectionRoutes'));

app.get('/api/health', (req, res) => {
  res.json({ status: 'healthy', message: 'Server is running' });
});

app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  if (res.headersSent) {
    return next(err);
  }
  res.status(err.status || 500).json({
    success: false,
    message: 'Something went wrong!',
    error: process.env.NODE_ENV === 'development' ? err.message : 'Internal server error',
    details: process.env.NODE_ENV === 'development' ? {
      stack: err.stack,
      name: err.name
    } : undefined
  });
});

app.use((req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

module.exports = app;
