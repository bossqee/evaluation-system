const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');
const dotenv = require('dotenv');
const swaggerUi = require('swagger-ui-express');

dotenv.config();

const app = express();

app.use(
  cors({
    origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : '*',
  })
);
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(express.json({ limit: '10mb' }));
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/public', express.static(path.join(__dirname, 'public')));

// Health check
app.get('/health', (req, res) => {
  res.json({
    success: true,
    status: 200,
    service: 'pes-evaluation-api',
    time: new Date().toISOString(),
  });
});

// OpenAPI & Swagger docs
app.get('/openapi.json', (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.sendFile(path.join(__dirname, 'openapi.json'));
});

app.use(
  '/docs',
  swaggerUi.serve,
  swaggerUi.setup(null, {
    swaggerOptions: { url: '/openapi.json' },
  })
);

// Routes
const authRoutes = require('./routes/auth.routes');
const metaRoutes = require('./routes/meta.routes');
const userRoutes = require('./routes/users.routes');
const periodRoutes = require('./routes/periods.routes');
const topicRoutes = require('./routes/topics.routes');
const indicatorRoutes = require('./routes/indicators.routes');
const assignmentRoutes = require('./routes/assignments.routes');
const evaluateeRoutes = require('./routes/evaluatee.routes');
const evaluatorRoutes = require('./routes/evaluator.routes');
const reportRoutes = require('./routes/reports.routes');
const backupRoutes = require('./routes/backup.routes');
const requireAuth = require('./middlewares/requireAuth');
const evaluateeController = require('./controllers/evaluatee.controller');

app.use('/api/auth', authRoutes);
app.use('/api/meta', metaRoutes);
app.use('/api/users', userRoutes);
app.use('/api/periods', periodRoutes);
app.use('/api/topics', topicRoutes);
app.use('/api/indicators', indicatorRoutes);
app.use('/api/assignments', assignmentRoutes);
app.use('/api/evaluatee', evaluateeRoutes);
app.use('/api/evaluator', evaluatorRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/backup', backupRoutes);

// Shared Evidence Download endpoint (RBAC protected)
app.get('/api/evidences/:id/download', requireAuth, evaluateeController.downloadEvidence);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    status: 404,
    message: 'ไม่พบเส้นทาง API ที่ร้องขอ',
  });
});

// Centralized Error Handler
const errorHandler = require('./middlewares/error');
app.use(errorHandler);

module.exports = app;
