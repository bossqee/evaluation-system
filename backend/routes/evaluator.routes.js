// routes/evaluator.routes.js
const express = require('express');
const { param } = require('express-validator');
const router = express.Router();
const evaluatorController = require('../controllers/evaluator.controller');
const requireAuth = require('../middlewares/requireAuth');
const requireRole = require('../middlewares/requireRole');
const validate = require('../middlewares/validate');
const { uploadSignature } = require('../middlewares/upload');

router.get('/assignments', requireAuth, requireRole('evaluator', 'admin'), evaluatorController.listMyAssignments);

router.get(
  '/assignments/:assignmentId',
  requireAuth,
  requireRole('evaluator', 'admin'),
  [param('assignmentId').isInt().withMessage('รหัสการมอบหมายไม่ถูกต้อง'), validate],
  evaluatorController.getAssignmentDetail
);

router.put(
  '/assignments/:assignmentId/draft',
  requireAuth,
  requireRole('evaluator', 'admin'),
  [param('assignmentId').isInt().withMessage('รหัสการมอบหมายไม่ถูกต้อง'), validate],
  evaluatorController.saveDraft
);

router.post(
  '/assignments/:assignmentId/signature',
  requireAuth,
  requireRole('evaluator', 'admin'),
  [param('assignmentId').isInt().withMessage('รหัสการมอบหมายไม่ถูกต้อง'), validate],
  uploadSignature.single('signature'),
  evaluatorController.saveSignature
);

router.post(
  '/assignments/:assignmentId/submit',
  requireAuth,
  requireRole('evaluator', 'admin'),
  [param('assignmentId').isInt().withMessage('รหัสการมอบหมายไม่ถูกต้อง'), validate],
  evaluatorController.submitEvaluation
);

module.exports = router;
