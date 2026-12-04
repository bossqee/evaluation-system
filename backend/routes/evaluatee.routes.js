// routes/evaluatee.routes.js
const express = require('express');
const { body, param } = require('express-validator');
const router = express.Router();
const evaluateeController = require('../controllers/evaluatee.controller');
const requireAuth = require('../middlewares/requireAuth');
const requireRole = require('../middlewares/requireRole');
const validate = require('../middlewares/validate');
const { uploadEvidence } = require('../middlewares/upload');

router.get('/workspace', requireAuth, requireRole('evaluatee', 'admin'), evaluateeController.workspace);

router.post(
  '/details',
  requireAuth,
  requireRole('evaluatee'),
  [
    body('period_id').isInt().withMessage('กรุณาระบุรอบการประเมิน'),
    body('indicator_id').isInt().withMessage('กรุณาระบุตัวชี้วัด'),
    body('title').trim().notEmpty().withMessage('กรุณากรอกหัวข้อรายละเอียด'),
    body('description').trim().notEmpty().withMessage('กรุณากรอกคำอธิบายรายละเอียด'),
    validate,
  ],
  evaluateeController.addDetail
);

router.put(
  '/details/:id',
  requireAuth,
  requireRole('evaluatee', 'admin'),
  [param('id').isInt().withMessage('รหัสรายละเอียดไม่ถูกต้อง'), validate],
  evaluateeController.updateDetail
);

router.delete(
  '/details/:id',
  requireAuth,
  requireRole('evaluatee', 'admin'),
  [param('id').isInt().withMessage('รหัสรายละเอียดไม่ถูกต้อง'), validate],
  evaluateeController.deleteDetail
);

router.post(
  '/evidences/file',
  requireAuth,
  requireRole('evaluatee'),
  uploadEvidence.single('file'),
  evaluateeController.uploadEvidenceFile
);

router.post(
  '/evidences/url',
  requireAuth,
  requireRole('evaluatee'),
  [
    body('period_id').isInt().withMessage('กรุณาระบุรอบการประเมิน'),
    body('indicator_id').isInt().withMessage('กรุณาระบุตัวชี้วัด'),
    body('url').trim().notEmpty().withMessage('กรุณากรอก URL หลักฐาน'),
    validate,
  ],
  evaluateeController.attachEvidenceUrl
);

router.delete(
  '/evidences/:id',
  requireAuth,
  requireRole('evaluatee', 'admin'),
  [param('id').isInt().withMessage('รหัสหลักฐานไม่ถูกต้อง'), validate],
  evaluateeController.deleteEvidence
);

router.put(
  '/self-evaluations/:indicatorId',
  requireAuth,
  requireRole('evaluatee'),
  [
    param('indicatorId').isInt().withMessage('รหัสตัวชี้วัดไม่ถูกต้อง'),
    body('period_id').isInt().withMessage('กรุณาระบุรอบการประเมิน'),
    validate,
  ],
  evaluateeController.upsertSelfEvaluation
);

module.exports = router;
