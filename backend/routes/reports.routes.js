// routes/reports.routes.js
const express = require('express');
const { param } = require('express-validator');
const router = express.Router();
const reportsController = require('../controllers/reports.controller');
const requireAuth = require('../middlewares/requireAuth');
const requireRole = require('../middlewares/requireRole');
const validate = require('../middlewares/validate');

router.get('/dashboard', requireAuth, reportsController.dashboard);
router.get('/committee-summary', requireAuth, requireRole('admin'), reportsController.committeeSummary);
router.get('/evaluatee-progress', requireAuth, requireRole('admin'), reportsController.evaluateeProgress);
router.get('/normalized', requireAuth, reportsController.normalized);
router.get('/progress', requireAuth, requireRole('admin'), reportsController.evaluateeProgress);
router.get('/export/csv', requireAuth, requireRole('admin'), reportsController.exportCsv);
router.get(
  '/individual/:evaluateeId',
  requireAuth,
  [param('evaluateeId').isInt().withMessage('รหัสผู้รับการประเมินไม่ถูกต้อง'), validate],
  reportsController.individualReport
);

module.exports = router;
