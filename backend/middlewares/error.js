// middlewares/error.js
module.exports = (err, req, res, next) => {
  let status = err.status || err.statusCode || 500;
  let message = err.message || 'Internal Server Error';

  if (err.name === 'MulterError') {
    status = 400;
    if (err.code === 'LIMIT_FILE_SIZE') {
      message = 'ขนาดไฟล์เกินกำหนด';
    }
  } else if (err.code === 'ER_DUP_ENTRY') {
    status = 409;
    message = 'ข้อมูลซ้ำในระบบ';
  } else if (err.code === 'ER_ROW_IS_REFERENCED_2') {
    status = 409;
    message = 'ไม่สามารถลบข้อมูลได้เนื่องจากมีข้อมูลอื่นอ้างอิงอยู่';
  } else if (err.code === 'ER_NO_REFERENCED_ROW_2') {
    status = 400;
    message = 'ไม่พบข้อมูลอ้างอิงที่ระบุ';
  } else if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    status = 401;
    message = 'Token ไม่ถูกต้องหรือหมดอายุ';
  }

  if (process.env.NODE_ENV !== 'production' && process.env.NODE_ENV !== 'test') {
    console.error('[ERROR]', err);
  }

  res.status(status).json({
    success: false,
    status,
    message,
  });
};
