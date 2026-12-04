// routes/backup.routes.js
const express = require('express');
const router = express.Router();
const backupController = require('../controllers/backup.controller');
const requireAuth = require('../middlewares/requireAuth');
const requireRole = require('../middlewares/requireRole');
const { uploadBackup } = require('../middlewares/upload');

router.get('/export', requireAuth, requireRole('admin'), backupController.exportBackup);
router.post('/restore', requireAuth, requireRole('admin'), uploadBackup.single('file'), backupController.restoreBackup);

module.exports = router;
