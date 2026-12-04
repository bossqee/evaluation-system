// routes/topics.routes.js
const express = require('express');
const { body, param } = require('express-validator');
const router = express.Router();
const topicsController = require('../controllers/topics.controller');
const requireAuth = require('../middlewares/requireAuth');
const requireRole = require('../middlewares/requireRole');
const validate = require('../middlewares/validate');

router.get('/', requireAuth, topicsController.list);

router.post(
  '/',
  requireAuth,
  requireRole('admin'),
  [
    body('code').trim().notEmpty().withMessage('กรุณากรอกรหัสหัวข้อ'),
    body('title_th').trim().notEmpty().withMessage('กรุณากรอกชื่อหัวข้อการประเมิน'),
    body('weight').optional().isFloat({ min: 0, max: 100 }).withMessage('ค่าน้ำหนักต้องเป็นตัวเลข'),
    validate,
  ],
  topicsController.create
);

router.put(
  '/:id',
  requireAuth,
  requireRole('admin'),
  [param('id').isInt().withMessage('รหัสหัวข้อไม่ถูกต้อง'), validate],
  topicsController.update
);

router.delete(
  '/:id',
  requireAuth,
  requireRole('admin'),
  [param('id').isInt().withMessage('รหัสหัวข้อไม่ถูกต้อง'), validate],
  topicsController.remove
);

module.exports = router;
