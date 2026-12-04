// middlewares/requireAuth.js
const jwt = require('jsonwebtoken');

module.exports = (req, res, next) => {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7).trim() : null;
    if (!token) {
      return res.status(401).json({
        success: false,
        status: 401,
        message: 'กรุณาเข้าสู่ระบบ (ไม่พบ Token)',
      });
    }
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'testing123');
    req.user = {
      id: Number(payload.sub || payload.id),
      role: payload.role,
      name: payload.name,
      email: payload.email,
    };
    next();
  } catch (e) {
    return res.status(401).json({
      success: false,
      status: 401,
      message: e.name === 'TokenExpiredError' ? 'Token หมดอายุ กรุณาเข้าสู่ระบบใหม่' : 'Token ไม่ถูกต้อง',
    });
  }
};
