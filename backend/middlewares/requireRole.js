// middlewares/requireRole.js
module.exports = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        status: 403,
        message: 'ไม่มีสิทธิ์เข้าถึงส่วนนี้',
      });
    }
    return next();
  };
};
