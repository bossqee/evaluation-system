// routes/indicators.routes.js
const express = require('express');
const { body, param } = require('express-validator');
const router = express.Router();
const indicatorsController = require('../controllers/indicators.controller');
const requireAuth = require('../middlewares/requireAuth');
const requireRole = require('../middlewares/requireRole');
const validate = require('../middlewares/validate');

router.get('/', requireAuth, indicatorsController.list);

router.post(
  '/',
  requireAuth,
  requireRole('admin'),
  [
    body('topic_id').isInt().withMessage('กรุณาเลือกหัวข้อการประเมิน'),
    body('code').trim().notEmpty().withMessage('กรุณากรอกรหัสตัวชี้วัด'),
    body('name_th').trim().notEmpty().withMessage('กรุณากรอกชื่อตัวชี้วัด'),
    body('type').optional().isIn(['score_1_4', 'yes_no', 'file_url']).withMessage('รูปแบบการประเมินไม่ถูกต้อง'),
    body('weight').optional().isFloat({ min: 0.01 }).withMessage('น้ำหนักคะแนนต้องมากกว่า 0'),
    validate,
  ],
  indicatorsController.create
);

router.put(
  '/:id',
  requireAuth,
  requireRole('admin'),
  [
    param('id').isInt().withMessage('รหัสตัวชี้วัดไม่ถูกต้อง'),
    body('type').optional().isIn(['score_1_4', 'yes_no', 'file_url']).withMessage('รูปแบบการประเมินไม่ถูกต้อง'),
    validate,
  ],
  indicatorsController.update
);

router.delete(
  '/:id',
  requireAuth,
  requireRole('admin'),
  [param('id').isInt().withMessage('รหัสตัวชี้วัดไม่ถูกต้อง'), validate],
  indicatorsController.remove
);

module.exports = router;
