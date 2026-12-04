// controllers/evaluator.controller.js
const fs = require('fs');
const path = require('path');
const db = require('../db/knex');
const {
  SCALE_DESCRIPTIONS,
  calculateOverallEvaluation,
  calculateEvaluateeProgress,
} = require('../utils/scoring');

function relFromUploads(absPath) {
  return path.relative(path.join(__dirname, '..', 'uploads'), absPath).replace(/\\/g, '/');
}

function ensureDir(dir) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

async function resolveAssignmentForActor(assignmentId, user) {
  const row = await db('assignments as a')
    .join('evaluation_periods as p', 'p.id', 'a.period_id')
    .join('users as evale', 'evale.id', 'a.evaluatee_id')
    .join('users as evalr', 'evalr.id', 'a.evaluator_id')
    .leftJoin('departments as d', 'd.id', 'evale.department_id')
    .select(
      'a.*',
      'p.name_th as period_name',
      'p.code as period_code',
      'p.buddhist_year',
      'p.is_active as period_is_active',
      'evale.name_th as evaluatee_name',
      'evale.email as evaluatee_email',
      'evale.position as evaluatee_position',
      'evale.phone as evaluatee_phone',
      'd.name_th as department_name',
      'evalr.name_th as evaluator_name',
      'evalr.position as evaluator_position'
    )
    .where('a.id', Number(assignmentId))
    .first();

  if (!row) {
    const err = new Error('ไม่พบข้อมูลการมอบหมายการประเมิน');
    err.status = 404;
    throw err;
  }
  if (user.role !== 'admin' && Number(row.evaluator_id) !== Number(user.id)) {
    const err = new Error('คุณไม่มีสิทธิ์เข้าถึงการประเมินของผู้รับการประเมินรายนี้');
    err.status = 403;
    throw err;
  }
  return row;
}

/**
 * GET /api/evaluator/assignments (5.3.1)
 */
exports.listMyAssignments = async (req, res, next) => {
  try {
    const { period_id } = req.query || {};
    let targetPeriodId = period_id ? Number(period_id) : null;
    if (!targetPeriodId) {
      const activeP = await db('evaluation_periods').where({ is_active: 1 }).orderBy('id', 'desc').first();
      targetPeriodId = activeP ? activeP.id : null;
    }

    let q = db('assignments as a')
      .join('evaluation_periods as p', 'p.id', 'a.period_id')
      .join('users as evale', 'evale.id', 'a.evaluatee_id')
      .leftJoin('departments as d', 'd.id', 'evale.department_id')
      .select(
        'a.id',
        'a.period_id',
        'p.name_th as period_name',
        'a.evaluator_id',
        'a.evaluatee_id',
        'evale.name_th as evaluatee_name',
        'evale.email as evaluatee_email',
        'evale.position as evaluatee_position',
        'd.name_th as department_name',
        'a.committee_role',
        'a.status',
        'a.overall_comment',
        'a.signature_path',
        'a.submitted_at'
      )
      .orderBy('a.id', 'asc');

    if (req.user.role !== 'admin') {
      q = q.where('a.evaluator_id', req.user.id);
    }
    if (targetPeriodId) {
      q = q.where('a.period_id', targetPeriodId);
    }

    const [assignments, topics, indicators] = await Promise.all([
      q,
      db('evaluation_topics').where({ active: 1 }).orderBy('id', 'asc'),
      db('indicators').where({ active: 1 }).orderBy('id', 'asc'),
    ]);

    const items = await Promise.all(
      assignments.map(async (asg) => {
        const [selfEvals, details, attachments, results] = await Promise.all([
          db('self_evaluations').where({ period_id: asg.period_id, evaluatee_id: asg.evaluatee_id }),
          db('evaluatee_details').where({ period_id: asg.period_id, evaluatee_id: asg.evaluatee_id }),
          db('attachments').where({ period_id: asg.period_id, evaluatee_id: asg.evaluatee_id }),
          db('evaluation_results').where({
            period_id: asg.period_id,
            evaluatee_id: asg.evaluatee_id,
            evaluator_id: asg.evaluator_id,
          }),
        ]);

        const selfProgress = calculateEvaluateeProgress(indicators, selfEvals, details, attachments);
        const evalSummary = calculateOverallEvaluation(topics, indicators, results, 100);

        return {
          ...asg,
          signature_url: asg.signature_path ? `/uploads/${asg.signature_path}` : null,
          self_progress_percent: selfProgress.percent,
          scored_indicators: evalSummary.scoredIndicators,
          total_indicators: evalSummary.totalIndicators,
          total_score_percent: evalSummary.percent,
          grade_label: evalSummary.gradeLabel,
        };
      })
    );

    return res.json({
      success: true,
      status: 200,
      message: 'ดึงรายชื่อผู้รับการประเมินที่ต้องประเมินสำเร็จ',
      items,
      total: items.length,
    });
  } catch (e) {
    next(e);
  }
};

/**
 * GET /api/evaluator/assignments/:assignmentId (5.3.2, 5.3.3, 5.3.6)
 */
exports.getAssignmentDetail = async (req, res, next) => {
  try {
    const asg = await resolveAssignmentForActor(req.params.assignmentId, req.user);

    const [topics, indicators, details, attachments, selfEvals, results] = await Promise.all([
      db('evaluation_topics').where({ active: 1 }).orderBy('id', 'asc'),
      db('indicators').where({ active: 1 }).orderBy('topic_id', 'asc').orderBy('id', 'asc'),
      db('evaluatee_details')
        .where({ period_id: asg.period_id, evaluatee_id: asg.evaluatee_id })
        .orderBy('id', 'asc'),
      db('attachments as a')
        .leftJoin('evidence_types as et', 'et.id', 'a.evidence_type_id')
        .select('a.*', 'et.name_th as evidence_type_name')
        .where({ 'a.period_id': asg.period_id, 'a.evaluatee_id': asg.evaluatee_id })
        .orderBy('a.id', 'desc'),
      db('self_evaluations').where({ period_id: asg.period_id, evaluatee_id: asg.evaluatee_id }),
      db('evaluation_results').where({
        period_id: asg.period_id,
        evaluatee_id: asg.evaluatee_id,
        evaluator_id: asg.evaluator_id,
      }),
    ]);

    const enrichedAttachments = attachments.map((att) => ({
      ...att,
      url: att.source_type === 'url' ? att.external_url : `/uploads/${att.storage_path}`,
    }));

    const summary = calculateOverallEvaluation(topics, indicators, results, 100);
    const selfSummary = calculateOverallEvaluation(topics, indicators, selfEvals, 100);

    return res.json({
      success: true,
      status: 200,
      message: 'ดึงรายละเอียดการประเมินสำเร็จ',
      data: {
        assignment: {
          ...asg,
          signature_url: asg.signature_path ? `/uploads/${asg.signature_path}` : null,
        },
        topics,
        indicators: indicators.map((i) => ({
          ...i,
          scale_descriptions: i.type === 'score_1_4' ? SCALE_DESCRIPTIONS : [],
        })),
        details,
        attachments: enrichedAttachments,
        self_evaluations: selfEvals,
        results,
        summary,
        self_summary: selfSummary,
        scale_descriptions: SCALE_DESCRIPTIONS,
      },
    });
  } catch (e) {
    next(e);
  }
};

async function persistDraftScores(asg, items, overallComment, statusToSave = 'draft') {
  const indicators = await db('indicators').where({ active: 1 });
  const indMap = new Map(indicators.map((i) => [Number(i.id), i]));

  for (const item of items || []) {
    const indId = Number(item.indicator_id);
    const ind = indMap.get(indId);
    if (!ind) continue;

    let finalScore = null;
    let finalYn = null;

    if (ind.type === 'score_1_4') {
      if (item.score !== null && item.score !== undefined && item.score !== '') {
        const s = Number(item.score);
        if (Number.isNaN(s) || s < 1 || s > 4) {
          const err = new Error(`คะแนนตัวชี้วัด ${ind.code} ต้องอยู่ระหว่าง 1 ถึง 4`);
          err.status = 400;
          throw err;
        }
        finalScore = s;
      }
    } else if (item.value_yes_no !== null && item.value_yes_no !== undefined && item.value_yes_no !== '') {
      finalYn = Number(item.value_yes_no) ? 1 : 0;
    }

    if (finalScore === null && finalYn === null && !item.notes) {
      continue;
    }

    const existing = await db('evaluation_results')
      .where({
        period_id: asg.period_id,
        evaluatee_id: asg.evaluatee_id,
        evaluator_id: asg.evaluator_id,
        indicator_id: indId,
      })
      .first();

    if (existing) {
      await db('evaluation_results').where({ id: existing.id }).update({
        score: finalScore,
        value_yes_no: finalYn,
        notes: item.notes ? String(item.notes).trim() : null,
        status: statusToSave,
      });
    } else {
      await db('evaluation_results').insert({
        period_id: asg.period_id,
        evaluatee_id: asg.evaluatee_id,
        evaluator_id: asg.evaluator_id,
        topic_id: ind.topic_id,
        indicator_id: indId,
        score: finalScore,
        value_yes_no: finalYn,
        notes: item.notes ? String(item.notes).trim() : null,
        status: statusToSave,
      });
    }
  }

  const updatePayload = {};
  if (overallComment !== undefined) {
    updatePayload.overall_comment = overallComment ? String(overallComment).trim() : null;
  }
  if (statusToSave === 'draft' && asg.status === 'not_started') {
    updatePayload.status = 'draft';
  }
  if (Object.keys(updatePayload).length > 0) {
    await db('assignments').where({ id: asg.id }).update(updatePayload);
  }
}

/**
 * PUT /api/evaluator/assignments/:assignmentId/draft (5.3.4, 5.3.5, 5.3.8)
 */
exports.saveDraft = async (req, res, next) => {
  try {
    const asg = await resolveAssignmentForActor(req.params.assignmentId, req.user);
    if (asg.status === 'submitted') {
      return res.status(400).json({
        success: false,
        status: 400,
        message: 'แบบประเมินนี้ยืนยันส่งผลแล้ว ไม่สามารถแก้ไขร่างได้',
      });
    }

    const { results = [], overall_comment } = req.body || {};
    await persistDraftScores(asg, results, overall_comment, 'draft');

    return res.json({
      success: true,
      status: 200,
      message: 'บันทึกร่างผลการประเมินสำเร็จ',
    });
  } catch (e) {
    next(e);
  }
};

/**
 * POST /api/evaluator/assignments/:assignmentId/signature (5.3.7, 5.3.9)
 */
exports.saveSignature = async (req, res, next) => {
  try {
    const asg = await resolveAssignmentForActor(req.params.assignmentId, req.user);
    if (asg.status === 'submitted') {
      return res.status(400).json({
        success: false,
        status: 400,
        message: 'แบบประเมินนี้ยืนยันส่งผลแล้ว ไม่สามารถแก้ไขลายเซ็นได้',
      });
    }

    let sigRelPath = null;
    if (req.file) {
      sigRelPath = relFromUploads(req.file.path);
    } else if (req.body?.signatureDataUrl) {
      const raw = String(req.body.signatureDataUrl);
      const match = raw.match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/i);
      if (!match) {
        return res.status(400).json({
          success: false,
          status: 400,
          message: 'รูปแบบข้อมูลลายเซ็นไม่ถูกต้อง',
        });
      }
      const ext = match[1].toLowerCase() === 'jpeg' ? 'jpg' : match[1].toLowerCase();
      const buffer = Buffer.from(match[2], 'base64');
      const sigDir = path.join(__dirname, '..', 'uploads', 'signatures');
      ensureDir(sigDir);
      const filename = `sig_${asg.id}_${Date.now()}.${ext}`;
      const absPath = path.join(sigDir, filename);
      fs.writeFileSync(absPath, buffer);
      sigRelPath = relFromUploads(absPath);
    } else {
      return res.status(400).json({
        success: false,
        status: 400,
        message: 'กรุณาวาดลายเซ็นหรืออัปโหลดไฟล์รูปลายเซ็น',
      });
    }

    await db('assignments').where({ id: asg.id }).update({ signature_path: sigRelPath });

    return res.json({
      success: true,
      status: 200,
      message: 'บันทึกลายเซ็นกรรมการสำเร็จ',
      data: {
        signature_path: sigRelPath,
        signature_url: `/uploads/${sigRelPath}`,
      },
    });
  } catch (e) {
    next(e);
  }
};

/**
 * POST /api/evaluator/assignments/:assignmentId/submit (5.3.10)
 */
exports.submitEvaluation = async (req, res, next) => {
  try {
    const asg = await resolveAssignmentForActor(req.params.assignmentId, req.user);
    if (asg.status === 'submitted') {
      return res.status(400).json({
        success: false,
        status: 400,
        message: 'ยืนยันส่งผลการประเมินไปแล้ว',
      });
    }

    const { results, overall_comment } = req.body || {};
    if (Array.isArray(results) || overall_comment !== undefined) {
      await persistDraftScores(asg, results || [], overall_comment, 'draft');
    }

    const refreshedAsg = await db('assignments').where({ id: asg.id }).first();
    if (!refreshedAsg.signature_path) {
      return res.status(400).json({
        success: false,
        status: 400,
        message: 'กรุณาลงนามและแนบลายเซ็นก่อนยืนยันส่งผลการประเมิน',
      });
    }

    const [activeIndicators, savedResults] = await Promise.all([
      db('indicators').where({ active: 1 }),
      db('evaluation_results').where({
        period_id: asg.period_id,
        evaluatee_id: asg.evaluatee_id,
        evaluator_id: asg.evaluator_id,
      }),
    ]);

    const resMap = new Map(savedResults.map((r) => [Number(r.indicator_id), r]));
    const missing = [];
    for (const ind of activeIndicators) {
      const r = resMap.get(Number(ind.id));
      const ok =
        r &&
        ((ind.type === 'score_1_4' && r.score !== null && r.score !== undefined) ||
          (ind.type !== 'score_1_4' && r.value_yes_no !== null && r.value_yes_no !== undefined));
      if (!ok) missing.push(ind.code);
    }

    if (missing.length > 0) {
      return res.status(400).json({
        success: false,
        status: 400,
        message: `กรุณาให้คะแนนให้ครบทุกตัวชี้วัดก่อนส่งผล (ขาด: ${missing.slice(0, 5).join(', ')}${missing.length > 5 ? '...' : ''})`,
      });
    }

    await db.transaction(async (trx) => {
      await trx('evaluation_results')
        .where({
          period_id: asg.period_id,
          evaluatee_id: asg.evaluatee_id,
          evaluator_id: asg.evaluator_id,
        })
        .update({ status: 'submitted' });

      await trx('assignments').where({ id: asg.id }).update({
        status: 'submitted',
        submitted_at: new Date(),
      });
    });

    return res.json({
      success: true,
      status: 200,
      message: 'ยืนยันและส่งผลการประเมินเรียบร้อยแล้ว',
    });
  } catch (e) {
    next(e);
  }
};
