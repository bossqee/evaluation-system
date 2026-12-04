// controllers/evaluatee.controller.js
const fs = require('fs');
const path = require('path');
const db = require('../db/knex');
const {
  SCALE_DESCRIPTIONS,
  calculateEvaluateeProgress,
  calculateOverallEvaluation,
  validateUrl,
} = require('../utils/scoring');

function relFromUploads(absPath) {
  return path.relative(path.join(__dirname, '..', 'uploads'), absPath).replace(/\\/g, '/');
}

function safeUnlink(absPath) {
  try {
    if (absPath && fs.existsSync(absPath)) fs.unlinkSync(absPath);
  } catch {
    // ignore unlink failure
  }
}

async function resolvePeriod(periodId) {
  if (periodId) {
    return db('evaluation_periods').where({ id: Number(periodId) }).first();
  }
  let p = await db('evaluation_periods').where({ is_active: 1 }).orderBy('id', 'desc').first();
  if (!p) p = await db('evaluation_periods').orderBy('id', 'desc').first();
  return p;
}

async function assertPeriodOpen(periodId) {
  const p = await db('evaluation_periods').where({ id: Number(periodId) }).first();
  if (!p) {
    const err = new Error('ไม่พบรอบการประเมิน');
    err.status = 404;
    throw err;
  }
  if (Number(p.is_active) !== 1) {
    const err = new Error('ระบบประเมินปิดรับข้อมูลแล้ว ไม่สามารถแก้ไขหรือส่งหลักฐานได้');
    err.status = 403;
    throw err;
  }
  return p;
}

/**
 * GET /api/evaluatee/workspace?period_id=...
 */
exports.workspace = async (req, res, next) => {
  try {
    const evaluateeId = req.user.role === 'admin' && req.query.evaluatee_id
      ? Number(req.query.evaluatee_id)
      : req.user.id;

    const period = await resolvePeriod(req.query.period_id);
    if (!period) {
      return res.json({
        success: true,
        status: 200,
        message: 'ยังไม่มีรอบการประเมินในระบบ',
        data: null,
      });
    }

    const [topics, indicators, mappings, details, attachments, selfEvals, assignments, evalResults] = await Promise.all([
      db('evaluation_topics').where({ active: 1 }).orderBy('id', 'asc'),
      db('indicators').where({ active: 1 }).orderBy('topic_id', 'asc').orderBy('id', 'asc'),
      db('indicator_evidence as ie')
        .join('evidence_types as et', 'et.id', 'ie.evidence_type_id')
        .select('ie.indicator_id', 'et.id', 'et.code', 'et.name_th'),
      db('evaluatee_details')
        .where({ period_id: period.id, evaluatee_id: evaluateeId })
        .orderBy('id', 'asc'),
      db('attachments as a')
        .leftJoin('evidence_types as et', 'et.id', 'a.evidence_type_id')
        .select('a.*', 'et.name_th as evidence_type_name')
        .where({ 'a.period_id': period.id, 'a.evaluatee_id': evaluateeId })
        .orderBy('a.id', 'desc'),
      db('self_evaluations')
        .where({ period_id: period.id, evaluatee_id: evaluateeId }),
      db('assignments as a')
        .join('users as u', 'u.id', 'a.evaluator_id')
        .select(
          'a.id',
          'a.evaluator_id',
          'u.name_th as evaluator_name',
          'u.position as evaluator_position',
          'a.committee_role',
          'a.status',
          'a.overall_comment',
          'a.signature_path',
          'a.submitted_at'
        )
        .where({ 'a.period_id': period.id, 'a.evaluatee_id': evaluateeId }),
      db('evaluation_results')
        .where({ period_id: period.id, evaluatee_id: evaluateeId, status: 'submitted' }),
    ]);

    const evMap = new Map();
    for (const m of mappings) {
      if (!evMap.has(m.indicator_id)) evMap.set(m.indicator_id, []);
      evMap.get(m.indicator_id).push({ id: m.id, code: m.code, name_th: m.name_th });
    }

    const enrichedIndicators = indicators.map((ind) => ({
      ...ind,
      evidence_types: evMap.get(ind.id) || [],
      scale_descriptions: ind.type === 'score_1_4' ? SCALE_DESCRIPTIONS : [],
    }));

    const enrichedAttachments = attachments.map((att) => ({
      ...att,
      url: att.source_type === 'url' ? att.external_url : `/uploads/${att.storage_path}`,
    }));

    const progress = calculateEvaluateeProgress(indicators, selfEvals, details, attachments);
    const selfSummary = calculateOverallEvaluation(topics, indicators, selfEvals, 100);

    // Group submitted evaluator results by evaluator_id for committee feedback (5.2.9)
    const resultsByEvalr = new Map();
    for (const r of evalResults) {
      if (!resultsByEvalr.has(r.evaluator_id)) resultsByEvalr.set(r.evaluator_id, []);
      resultsByEvalr.get(r.evaluator_id).push(r);
    }

    const committee_feedback = assignments.map((asg) => {
      const myRes = resultsByEvalr.get(asg.evaluator_id) || [];
      const summary = asg.status === 'submitted'
        ? calculateOverallEvaluation(topics, indicators, myRes, 100)
        : null;
      return {
        ...asg,
        signature_url: asg.signature_path ? `/uploads/${asg.signature_path}` : null,
        summary,
        indicator_results: asg.status === 'submitted' ? myRes : [],
      };
    });

    return res.json({
      success: true,
      status: 200,
      message: 'ดึงข้อมูลพื้นที่ทำงานผู้รับการประเมินสำเร็จ',
      data: {
        period,
        topics,
        indicators: enrichedIndicators,
        details,
        attachments: enrichedAttachments,
        self_evaluations: selfEvals,
        progress,
        self_summary: selfSummary,
        committee_feedback,
        scale_descriptions: SCALE_DESCRIPTIONS,
      },
    });
  } catch (e) {
    next(e);
  }
};

/**
 * POST /api/evaluatee/details (5.2.3 - add multiple items per indicator)
 */
exports.addDetail = async (req, res, next) => {
  try {
    const { period_id, indicator_id, title, description, work_date = null } = req.body || {};
    await assertPeriodOpen(period_id);

    const indicator = await db('indicators').where({ id: Number(indicator_id) }).first();
    if (!indicator) {
      return res.status(404).json({ success: false, status: 404, message: 'ไม่พบตัวชี้วัดที่ระบุ' });
    }

    const [id] = await db('evaluatee_details').insert({
      period_id: Number(period_id),
      evaluatee_id: req.user.id,
      indicator_id: Number(indicator_id),
      title: String(title).trim(),
      description: String(description).trim(),
      work_date: work_date ? String(work_date).slice(0, 10) : null,
    });

    const created = await db('evaluatee_details').where({ id }).first();
    return res.status(201).json({
      success: true,
      status: 201,
      message: 'เพิ่มรายละเอียดประกอบการประเมินสำเร็จ',
      data: created,
    });
  } catch (e) {
    next(e);
  }
};

/**
 * PUT /api/evaluatee/details/:id
 */
exports.updateDetail = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const existing = await db('evaluatee_details').where({ id }).first();
    if (!existing || (existing.evaluatee_id !== req.user.id && req.user.role !== 'admin')) {
      return res.status(404).json({ success: false, status: 404, message: 'ไม่พบรายละเอียดที่ระบุ' });
    }
    await assertPeriodOpen(existing.period_id);

    const { title, description, work_date } = req.body || {};
    const payload = {};
    if (title !== undefined) payload.title = String(title).trim();
    if (description !== undefined) payload.description = String(description).trim();
    if (work_date !== undefined) payload.work_date = work_date ? String(work_date).slice(0, 10) : null;

    await db('evaluatee_details').where({ id }).update(payload);
    const updated = await db('evaluatee_details').where({ id }).first();
    return res.json({
      success: true,
      status: 200,
      message: 'แก้ไขรายละเอียดสำเร็จ',
      data: updated,
    });
  } catch (e) {
    next(e);
  }
};

/**
 * DELETE /api/evaluatee/details/:id
 */
exports.deleteDetail = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const existing = await db('evaluatee_details').where({ id }).first();
    if (!existing || (existing.evaluatee_id !== req.user.id && req.user.role !== 'admin')) {
      return res.status(404).json({ success: false, status: 404, message: 'ไม่พบรายละเอียดที่ระบุ' });
    }
    await assertPeriodOpen(existing.period_id);

    await db('evaluatee_details').where({ id }).del();
    return res.json({
      success: true,
      status: 200,
      message: 'ลบรายละเอียดสำเร็จ',
    });
  } catch (e) {
    next(e);
  }
};

/**
 * POST /api/evaluatee/evidences/file (5.2.4, 6.5)
 */
exports.uploadEvidenceFile = async (req, res, next) => {
  try {
    const { period_id, indicator_id, detail_id = null, evidence_type_id = null } = req.body || {};
    if (!req.file) {
      return res.status(400).json({ success: false, status: 400, message: 'กรุณาเลือกไฟล์ที่ต้องการอัปโหลด' });
    }

    await assertPeriodOpen(period_id);
    const indicator = await db('indicators').where({ id: Number(indicator_id) }).first();
    if (!indicator) {
      safeUnlink(req.file.path);
      return res.status(404).json({ success: false, status: 404, message: 'ไม่พบตัวชี้วัด' });
    }

    const storage_path = relFromUploads(req.file.path);
    const [id] = await db('attachments').insert({
      period_id: Number(period_id),
      evaluatee_id: req.user.id,
      indicator_id: Number(indicator_id),
      detail_id: detail_id ? Number(detail_id) : null,
      evidence_type_id: evidence_type_id ? Number(evidence_type_id) : null,
      source_type: 'file',
      file_name: req.file.originalname,
      mime_type: req.file.mimetype,
      size_bytes: req.file.size,
      storage_path,
      external_url: null,
    });

    const created = await db('attachments').where({ id }).first();
    return res.status(201).json({
      success: true,
      status: 201,
      message: 'อัปโหลดหลักฐานสำเร็จ',
      data: { ...created, url: `/uploads/${created.storage_path}` },
    });
  } catch (e) {
    if (req.file) safeUnlink(req.file.path);
    next(e);
  }
};

/**
 * POST /api/evaluatee/evidences/url (5.2.4)
 */
exports.attachEvidenceUrl = async (req, res, next) => {
  try {
    const { period_id, indicator_id, detail_id = null, evidence_type_id = null, title, url } = req.body || {};
    await assertPeriodOpen(period_id);

    if (!validateUrl(url)) {
      return res.status(400).json({
        success: false,
        status: 400,
        message: 'รูปแบบ URL ไม่ถูกต้อง (ต้องขึ้นต้นด้วย http:// หรือ https://)',
      });
    }

    const indicator = await db('indicators').where({ id: Number(indicator_id) }).first();
    if (!indicator) {
      return res.status(404).json({ success: false, status: 404, message: 'ไม่พบตัวชี้วัด' });
    }

    const [id] = await db('attachments').insert({
      period_id: Number(period_id),
      evaluatee_id: req.user.id,
      indicator_id: Number(indicator_id),
      detail_id: detail_id ? Number(detail_id) : null,
      evidence_type_id: evidence_type_id ? Number(evidence_type_id) : null,
      source_type: 'url',
      file_name: String(title || url).trim(),
      mime_type: 'text/uri-list',
      size_bytes: null,
      storage_path: null,
      external_url: String(url).trim(),
    });

    const created = await db('attachments').where({ id }).first();
    return res.status(201).json({
      success: true,
      status: 201,
      message: 'แนบลิงก์หลักฐาน (URL) สำเร็จ',
      data: { ...created, url: created.external_url },
    });
  } catch (e) {
    next(e);
  }
};

/**
 * DELETE /api/evaluatee/evidences/:id
 */
exports.deleteEvidence = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const row = await db('attachments').where({ id }).first();
    if (!row || (row.evaluatee_id !== req.user.id && req.user.role !== 'admin')) {
      return res.status(404).json({ success: false, status: 404, message: 'ไม่พบหลักฐานที่ระบุ' });
    }
    await assertPeriodOpen(row.period_id);

    await db('attachments').where({ id }).del();
    if (row.source_type === 'file' && row.storage_path) {
      safeUnlink(path.join(__dirname, '..', 'uploads', row.storage_path));
    }

    return res.json({
      success: true,
      status: 200,
      message: 'ลบหลักฐานสำเร็จ',
    });
  } catch (e) {
    next(e);
  }
};

/**
 * GET /api/evidences/:id/download (8.3)
 */
exports.downloadEvidence = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const row = await db('attachments').where({ id }).first();
    if (!row) {
      return res.status(404).json({ success: false, status: 404, message: 'ไม่พบไฟล์หลักฐาน' });
    }

    // RBAC check: owner, admin, or assigned evaluator
    if (req.user.role === 'evaluatee' && row.evaluatee_id !== req.user.id) {
      return res.status(403).json({ success: false, status: 403, message: 'ไม่มีสิทธิ์ดาวน์โหลดไฟล์นี้' });
    }
    if (req.user.role === 'evaluator') {
      const assigned = await db('assignments')
        .where({ evaluator_id: req.user.id, evaluatee_id: row.evaluatee_id, period_id: row.period_id })
        .first();
      if (!assigned) {
        return res.status(403).json({ success: false, status: 403, message: 'ไม่มีสิทธิ์ดาวน์โหลดไฟล์นี้' });
      }
    }

    if (row.source_type === 'url') {
      return res.json({
        success: true,
        status: 200,
        data: { source_type: 'url', url: row.external_url, file_name: row.file_name },
      });
    }

    const abs = path.join(__dirname, '..', 'uploads', row.storage_path || '');
    if (!fs.existsSync(abs)) {
      return res.status(404).json({ success: false, status: 404, message: 'ไม่พบไฟล์บนเครื่องแม่ข่าย' });
    }
    return res.download(abs, row.file_name || path.basename(abs));
  } catch (e) {
    next(e);
  }
};

/**
 * PUT /api/evaluatee/self-evaluations/:indicatorId (5.2.5, 5.2.6)
 */
exports.upsertSelfEvaluation = async (req, res, next) => {
  try {
    const indicatorId = Number(req.params.indicatorId);
    const { period_id, score = null, value_yes_no = null, note = null } = req.body || {};

    await assertPeriodOpen(period_id);
    const indicator = await db('indicators').where({ id: indicatorId }).first();
    if (!indicator) {
      return res.status(404).json({ success: false, status: 404, message: 'ไม่พบตัวชี้วัด' });
    }

    let finalScore = null;
    let finalYn = null;

    if (indicator.type === 'score_1_4') {
      const s = Number(score);
      if (score === null || score === undefined || Number.isNaN(s) || s < 1 || s > 4) {
        return res.status(400).json({
          success: false,
          status: 400,
          message: 'คะแนนประเมินตนเองต้องอยู่ระหว่าง 1 ถึง 4',
        });
      }
      finalScore = s;
    } else {
      if (value_yes_no === null || value_yes_no === undefined) {
        return res.status(400).json({
          success: false,
          status: 400,
          message: 'กรุณาเลือก มี หรือ ไม่มี',
        });
      }
      finalYn = Number(value_yes_no) ? 1 : 0;
    }

    const existing = await db('self_evaluations')
      .where({ period_id: Number(period_id), evaluatee_id: req.user.id, indicator_id: indicatorId })
      .first();

    if (existing) {
      await db('self_evaluations').where({ id: existing.id }).update({
        score: finalScore,
        value_yes_no: finalYn,
        note: note ? String(note).trim() : null,
      });
    } else {
      await db('self_evaluations').insert({
        period_id: Number(period_id),
        evaluatee_id: req.user.id,
        topic_id: indicator.topic_id,
        indicator_id: indicatorId,
        score: finalScore,
        value_yes_no: finalYn,
        note: note ? String(note).trim() : null,
      });
    }

    const saved = await db('self_evaluations')
      .where({ period_id: Number(period_id), evaluatee_id: req.user.id, indicator_id: indicatorId })
      .first();

    return res.json({
      success: true,
      status: 200,
      message: 'บันทึกผลการประเมินตนเองสำเร็จ',
      data: saved,
    });
  } catch (e) {
    next(e);
  }
};
