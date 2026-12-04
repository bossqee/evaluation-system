// middlewares/upload.js
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const MAX_MB = Number(process.env.UPLOAD_MAX_MB || 10);
const MAX_BYTES = MAX_MB * 1024 * 1024;

const EVIDENCE_ALLOWED = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/zip',
  'application/x-zip-compressed',
]);

const SIGNATURE_ALLOWED = new Set(['image/png', 'image/jpeg', 'image/webp']);

function ensureDir(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

const evidenceStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const base = path.join(__dirname, '..', 'uploads', 'evidence');
    const period = String(req.body?.period_id || 'misc').replace(/[^0-9a-zA-Z_-]/g, '');
    const evaluatee = String((req.user && req.user.id) || req.body?.evaluatee_id || 'unknown').replace(/[^0-9a-zA-Z_-]/g, '');
    const dest = path.join(base, period, evaluatee);
    ensureDir(dest);
    cb(null, dest);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safe = path.basename(file.originalname, ext).replace(/[^a-zA-Z0-9._-]/g, '_') || 'file';
    cb(null, `${Date.now()}_${safe}${ext}`);
  },
});

const signatureStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dest = path.join(__dirname, '..', 'uploads', 'signatures');
    ensureDir(dest);
    cb(null, dest);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.png';
    const asgId = String(req.params?.assignmentId || 'sig').replace(/[^0-9a-zA-Z_-]/g, '');
    cb(null, `sig_${asgId}_${Date.now()}${ext}`);
  },
});

const uploadEvidence = multer({
  storage: evidenceStorage,
  fileFilter: (req, file, cb) => {
    if (!EVIDENCE_ALLOWED.has(file.mimetype)) {
      const err = new Error('ประเภทไฟล์ไม่ได้รับอนุญาต (รองรับ PDF, รูปภาพ, Office, ZIP)');
      err.status = 400;
      return cb(err, false);
    }
    return cb(null, true);
  },
  limits: { fileSize: MAX_BYTES },
});

const uploadSignature = multer({
  storage: signatureStorage,
  fileFilter: (req, file, cb) => {
    if (!SIGNATURE_ALLOWED.has(file.mimetype)) {
      const err = new Error('ลายเซ็นต้องเป็นไฟล์รูปภาพ PNG, JPG หรือ WEBP เท่านั้น');
      err.status = 400;
      return cb(err, false);
    }
    return cb(null, true);
  },
  limits: { fileSize: 5 * 1024 * 1024 },
});

const uploadBackup = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 },
});

module.exports = uploadEvidence;
module.exports.uploadEvidence = uploadEvidence;
module.exports.uploadSignature = uploadSignature;
module.exports.uploadBackup = uploadBackup;
