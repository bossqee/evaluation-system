// routes/assignments.routes.js
const express = require('express');
const { body, param } = require('express-validator');
const router = express.Router();
const assignmentsController = require('../controllers/assignments.controller');
const requireAuth = require('../middlewares/requireAuth');
const requireRole = require('../middlewares/requireRole');
const validate = require('../middlewares/validate');

router.get('/', requireAuth, assignmentsController.list);

router.post(
  '/',
  requireAuth,
  requireRole('admin'),
  [
    body('period_id').isInt().withMessage('กรุณาเลือกรอบการประเมิน'),
    body('evaluator_id').isInt().withMessage('กรุณาเลือกกรรมการผู้ประเมิน'),
    body('evaluatee_id').isInt().withMessage('กรุณาเลือกผู้รับการประเมิน'),
    body('committee_role').optional().isIn(['chair', 'member']).withMessage('บทบาทกรรมการต้องเป็น chair หรือ member'),
    validate,
  ],
  assignmentsController.create
);

router.put(
  '/:id',
  requireAuth,
  requireRole('admin'),
  [param('id').isInt().withMessage('รหัสการมอบหมายไม่ถูกต้อง'), validate],
  assignmentsController.update
);

router.delete(
  '/:id',
  requireAuth,
  requireRole('admin'),
  [param('id').isInt().withMessage('รหัสการมอบหมายไม่ถูกต้อง'), validate],
  assignmentsController.remove
);

module.exports = router;
