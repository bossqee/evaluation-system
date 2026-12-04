// middlewares/validate.js
const { validationResult } = require('express-validator');

module.exports = (req, res, next) => {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    return res.status(400).json({
      success: false,
      status: 400,
      message: 'ข้อมูลไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง',
      errors: result.array().map((err) => ({
        field: err.path || err.param,
        message: err.msg,
      })),
    });
  }
  return next();
};
