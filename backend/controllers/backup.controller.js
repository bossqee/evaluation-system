// controllers/backup.controller.js
const db = require('../db/knex');

// Order matters for parent -> child foreign keys
const BACKUP_TABLES = [
  'vocational_categories',
  'vocational_fields',
  'org_groups',
  'departments',
  'dept_fields',
  'users',
  'evaluation_periods',
  'evaluation_topics',
  'indicators',
  'evidence_types',
  'indicator_evidence',
  'assignments',
  'evaluatee_details',
  'self_evaluations',
  'evaluation_results',
  'attachments',
];

/**
 * GET /api/backup/export (8.3, 8.4)
 */
exports.exportBackup = async (req, res, next) => {
  try {
    const tables = {};
    for (const table of BACKUP_TABLES) {
      tables[table] = await db(table).select('*');
    }

    const payload = {
      app: 'PES-Personnel-Evaluation-System',
      version: '1.0',
      exported_at: new Date().toISOString(),
      exported_by: req.user?.email || 'admin',
      tables,
    };

    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="pes-backup-${stamp}.json"`);
    return res.send(JSON.stringify(payload, null, 2));
  } catch (e) {
    next(e);
  }
};

/**
 * POST /api/backup/restore (8.4)
 */
exports.restoreBackup = async (req, res, next) => {
  try {
    let backupData = null;
    if (req.file && req.file.buffer) {
      try {
        backupData = JSON.parse(req.file.buffer.toString('utf8'));
      } catch {
        return res.status(400).json({
          success: false,
          status: 400,
          message: 'ไฟล์สำรองข้อมูลไม่ใช่ JSON ที่ถูกต้อง',
        });
      }
    } else if (req.body && req.body.tables) {
      backupData = req.body;
    }

    if (!backupData || !backupData.tables || typeof backupData.tables !== 'object') {
      return res.status(400).json({
        success: false,
        status: 400,
        message: 'โครงสร้างไฟล์สำรองข้อมูลไม่ถูกต้อง (ไม่พบข้อมูล tables)',
      });
    }

    const summary = {};
    await db.transaction(async (trx) => {
      await trx.raw('SET FOREIGN_KEY_CHECKS = 0');
      try {
        // Truncate in reverse dependency order
        for (const table of [...BACKUP_TABLES].reverse()) {
          if (Array.isArray(backupData.tables[table])) {
            await trx(table).del();
          }
        }
        // Insert in dependency order
        for (const table of BACKUP_TABLES) {
          const rows = backupData.tables[table];
          if (Array.isArray(rows) && rows.length > 0) {
            // Normalize ISO timestamp strings to MySQL DATETIME format if needed
            const cleaned = rows.map((row) => {
              const out = { ...row };
              for (const k of ['created_at', 'updated_at', 'submitted_at']) {
                if (typeof out[k] === 'string' && out[k].includes('T')) {
                  out[k] = out[k].slice(0, 19).replace('T', ' ');
                }
              }
              for (const k of ['start_date', 'end_date', 'work_date']) {
                if (typeof out[k] === 'string' && out[k].includes('T')) {
                  out[k] = out[k].slice(0, 10);
                }
              }
              return out;
            });
            await trx(table).insert(cleaned);
            summary[table] = cleaned.length;
          } else if (Array.isArray(rows)) {
            summary[table] = 0;
          }
        }
      } finally {
        await trx.raw('SET FOREIGN_KEY_CHECKS = 1');
      }
    });

    return res.json({
      success: true,
      status: 200,
      message: 'กู้คืนข้อมูลจากไฟล์สำรองสำเร็จ',
      data: { restored_tables: summary },
    });
  } catch (e) {
    next(e);
  }
};
