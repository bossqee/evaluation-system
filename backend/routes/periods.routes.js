// routes/periods.routes.js
const express = require('express');
const { body, param } = require('express-validator');
const router = express.Router();
const periodsController = require('../controllers/periods.controller');
const requireAuth = require('../middlewares/requireAuth');
const requireRole = require('../middlewares/requireRole');
const validate = require('../middlewares/validate');

router.get('/', requireAuth, periodsController.list);
router.get('/active', requireAuth, periodsController.getActive);

router.post(
  '/',
  requireAuth,
  requireRole('admin'),
  [
    body('code').trim().notEmpty().withMessage('กรุณากรอกรหัสรอบการประเมิน'),
    body('name_th').trim().notEmpty().withMessage('กรุณากรอกชื่อรอบการประเมิน'),
    body('buddhist_year').isInt({ min: 2500, max: 2700 }).withMessage('ปี พ.ศ. ไม่ถูกต้อง'),
    body('start_date').isISO8601().withMessage('วันเริ่มต้นไม่ถูกต้อง'),
    body('end_date').isISO8601().withMessage('วันสิ้นสุดไม่ถูกต้อง'),
    validate,
  ],
  periodsController.create
);

router.put(
  '/:id',
  requireAuth,
  requireRole('admin'),
  [param('id').isInt().withMessage('รหัสรอบไม่ถูกต้อง'), validate],
  periodsController.update
);

router.delete(
  '/:id',
  requireAuth,
  requireRole('admin'),
  [param('id').isInt().withMessage('รหัสรอบไม่ถูกต้อง'), validate],
  periodsController.remove
);

module.exports = router;
