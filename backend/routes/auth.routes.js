// routes/auth.routes.js
const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const requireAuth = require('../middlewares/requireAuth');
const validate = require('../middlewares/validate');

router.post(
  '/login',
  [
    body('email').isEmail().withMessage('รูปแบบอีเมลไม่ถูกต้อง'),
    body('password').notEmpty().withMessage('กรุณากรอกรหัสผ่าน'),
    validate,
  ],
  authController.login
);

router.post(
  '/register',
  [
    body('name_th').trim().notEmpty().withMessage('กรุณากรอกชื่อ-นามสกุล'),
    body('email').isEmail().withMessage('รูปแบบอีเมลไม่ถูกต้อง'),
    body('password').isLength({ min: 6 }).withMessage('รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร'),
    validate,
  ],
  authController.register
);

router.get('/me', requireAuth, authController.me);

router.put(
  '/profile',
  requireAuth,
  [
    body('name_th').optional().trim().notEmpty().withMessage('ชื่อ-นามสกุลห้ามเป็นค่าว่าง'),
    validate,
  ],
  authController.updateProfile
);

router.post(
  '/change-password',
  requireAuth,
  [
    body('current_password').notEmpty().withMessage('กรุณากรอกรหัสผ่านเดิม'),
    body('new_password').isLength({ min: 6 }).withMessage('รหัสผ่านใหม่ต้องมีอย่างน้อย 6 ตัวอักษร'),
    validate,
  ],
  authController.changePassword
);

module.exports = router;
