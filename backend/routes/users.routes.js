// routes/users.routes.js
const express = require('express');
const { body, param } = require('express-validator');
const router = express.Router();
const usersController = require('../controllers/users.controller');
const requireAuth = require('../middlewares/requireAuth');
const requireRole = require('../middlewares/requireRole');
const validate = require('../middlewares/validate');

router.get('/', requireAuth, usersController.list);
router.get('/server', requireAuth, requireRole('admin'), usersController.listServer);
router.get('/:id', requireAuth, [param('id').isInt().withMessage('รหัสผู้ใช้ต้องเป็นตัวเลข'), validate], usersController.get);

router.post(
  '/',
  requireAuth,
  requireRole('admin'),
  [
    body('name_th').trim().notEmpty().withMessage('กรุณากรอกชื่อ-นามสกุล'),
    body('email').isEmail().withMessage('รูปแบบอีเมลไม่ถูกต้อง'),
    body('password').isLength({ min: 6 }).withMessage('รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร'),
    body('role').optional().isIn(['admin', 'evaluator', 'evaluatee']).withMessage('บทบาทไม่ถูกต้อง'),
    validate,
  ],
  usersController.create
);

router.put(
  '/:id',
  requireAuth,
  [
    param('id').isInt().withMessage('รหัสผู้ใช้ต้องเป็นตัวเลข'),
    body('email').optional().isEmail().withMessage('รูปแบบอีเมลไม่ถูกต้อง'),
    body('role').optional().isIn(['admin', 'evaluator', 'evaluatee']).withMessage('บทบาทไม่ถูกต้อง'),
    validate,
  ],
  usersController.update
);

router.delete(
  '/:id',
  requireAuth,
  requireRole('admin'),
  [param('id').isInt().withMessage('รหัสผู้ใช้ต้องเป็นตัวเลข'), validate],
  usersController.remove
);

router.post(
  '/:id/reset-password',
  requireAuth,
  requireRole('admin'),
  [param('id').isInt().withMessage('รหัสผู้ใช้ต้องเป็นตัวเลข'), validate],
  usersController.resetPassword
);

module.exports = router;
