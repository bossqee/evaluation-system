// controllers/reports.controller.js
const db = require('../db/knex');
const {
  calculateOverallEvaluation,
  calculateEvaluateeProgress,
  getPerformanceLabel,
} = require('../utils/scoring');

async function resolvePeriod(periodId) {
  if (periodId) return db('evaluation_periods').where({ id: Number(periodId) }).first();
  let p = await db('evaluation_periods').where({ is_active: 1 }).orderBy('id', 'desc').first();
  if (!p) p = await db('evaluation_periods').orderBy('id', 'desc').first();
  return p;
}

/**
 * GET /api/reports/dashboard (3.2.5.1(9), 8.1)
 */
exports.dashboard = async (req, res, next) => {
  try {
    const period = await resolvePeriod(req.query.period_id);
    if (!period) {
      return res.json({
        success: true,
        status: 200,
        message: 'ยังไม่มีข้อมูลรอบการประเมิน',
        data: null,
      });
    }

    const [users, assignments, topics, indicators, evalResults, selfEvals, details, attachments, departments] =
      await Promise.all([
        db('users').select('id', 'name_th', 'role', 'department_id', 'status'),
        db('assignments').where({ period_id: period.id }),
        db('evaluation_topics').where({ active: 1 }).orderBy('id', 'asc'),
        db('indicators').where({ active: 1 }).orderBy('id', 'asc'),
        db('evaluation_results').where({ period_id: period.id }),
        db('self_evaluations').where({ period_id: period.id }),
        db('evaluatee_details').where({ period_id: period.id }),
        db('attachments').where({ period_id: period.id }),
        db('departments').select('id', 'code', 'name_th'),
      ]);

    const evaluatees = users.filter((u) => u.role === 'evaluatee');
    const evaluators = users.filter((u) => u.role === 'evaluator');

    const statusCounts = {
      not_started: assignments.filter((a) => a.status === 'not_started').length,
      draft: assignments.filter((a) => a.status === 'draft').length,
      submitted: assignments.filter((a) => a.status === 'submitted').length,
    };

    // Average score per submitted assignment
    const submittedAssignments = assignments.filter((a) => a.status === 'submitted');
    let scoreSum = 0;
    const deptScores = new Map();

    for (const asg of submittedAssignments) {
      const rows = evalResults.filter(
        (r) => Number(r.evaluatee_id) === Number(asg.evaluatee_id) && Number(r.evaluator_id) === Number(asg.evaluator_id)
      );
      const summary = calculateOverallEvaluation(topics, indicators, rows, 100);
      scoreSum += summary.percent;

      const evale = evaluatees.find((u) => Number(u.id) === Number(asg.evaluatee_id));
      const deptId = evale?.department_id || asg.dept_id;
      if (deptId) {
        if (!deptScores.has(deptId)) deptScores.set(deptId, []);
        deptScores.get(deptId).push(summary.percent);
      }
    }

    const averageScore =
      submittedAssignments.length > 0 ? Number((scoreSum / submittedAssignments.length).toFixed(2)) : 0;

    // Average self-progress across evaluatees
    let progressSum = 0;
    for (const ev of evaluatees) {
      const p = calculateEvaluateeProgress(
        indicators,
        selfEvals.filter((s) => Number(s.evaluatee_id) === Number(ev.id)),
        details.filter((d) => Number(d.evaluatee_id) === Number(ev.id)),
        attachments.filter((a) => Number(a.evaluatee_id) === Number(ev.id))
      );
      progressSum += p.percent;
    }
    const averageSelfProgress =
      evaluatees.length > 0 ? Number((progressSum / evaluatees.length).toFixed(2)) : 0;

    const departmentBreakdown = departments.map((d) => {
      const deptEvaluatees = evaluatees.filter((u) => Number(u.department_id) === Number(d.id));
      const deptAsg = assignments.filter((a) =>
        deptEvaluatees.some((u) => Number(u.id) === Number(a.evaluatee_id))
      );
      const deptSubmitted = deptAsg.filter((a) => a.status === 'submitted').length;
      const scores = deptScores.get(d.id) || [];
      const avg = scores.length > 0 ? Number((scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(2)) : 0;
      return {
        id: d.id,
        code: d.code,
        name_th: d.name_th,
        evaluatee_count: deptEvaluatees.length,
        assignment_count: deptAsg.length,
        submitted_count: deptSubmitted,
        completion_percent: deptAsg.length > 0 ? Number(((deptSubmitted / deptAsg.length) * 100).toFixed(2)) : 0,
        average_score: avg,
      };
    });

    return res.json({
      success: true,
      status: 200,
      message: 'ดึงข้อมูลสถิติภาพรวม Dashboard สำเร็จ',
      data: {
        period,
        kpis: {
          total_evaluatees: evaluatees.length,
          total_evaluators: evaluators.length,
          total_assignments: assignments.length,
          submitted_evaluations: statusCounts.submitted,
          average_score: averageScore,
          average_self_progress: averageSelfProgress,
          total_attachments: attachments.length,
        },
        status_counts: statusCounts,
        department_breakdown: departmentBreakdown,
      },
    });
  } catch (e) {
    next(e);
  }
};

/**
 * GET /api/reports/committee-summary (5.1.10, 5.1.11)
 */
exports.committeeSummary = async (req, res, next) => {
  try {
    const period = await resolvePeriod(req.query.period_id);
    if (!period) {
      return res.json({ success: true, status: 200, items: [], total: 0 });
    }

    const [assignments, topics, indicators, evalResults] = await Promise.all([
      db('assignments as a')
        .join('users as evalr', 'evalr.id', 'a.evaluator_id')
        .join('users as evale', 'evale.id', 'a.evaluatee_id')
        .leftJoin('departments as d', 'd.id', 'evale.department_id')
        .select(
          'a.*',
          'evalr.name_th as evaluator_name',
          'evalr.email as evaluator_email',
          'evale.name_th as evaluatee_name',
          'evale.email as evaluatee_email',
          'd.name_th as department_name'
        )
        .where('a.period_id', period.id)
        .orderBy('evalr.name_th', 'asc')
        .orderBy('evale.name_th', 'asc'),
      db('evaluation_topics').where({ active: 1 }).orderBy('id', 'asc'),
      db('indicators').where({ active: 1 }).orderBy('id', 'asc'),
      db('evaluation_results').where({ period_id: period.id }),
    ]);

    const items = assignments.map((asg) => {
      const rows = evalResults.filter(
        (r) => Number(r.evaluatee_id) === Number(asg.evaluatee_id) && Number(r.evaluator_id) === Number(asg.evaluator_id)
      );
      const summary = calculateOverallEvaluation(topics, indicators, rows, 100);
      return {
        assignment_id: asg.id,
        period_id: asg.period_id,
        evaluator_id: asg.evaluator_id,
        evaluator_name: asg.evaluator_name,
        evaluatee_id: asg.evaluatee_id,
        evaluatee_name: asg.evaluatee_name,
        department_name: asg.department_name,
        committee_role: asg.committee_role,
        status: asg.status,
        submitted_at: asg.submitted_at,
        scored_indicators: summary.scoredIndicators,
        total_indicators: summary.totalIndicators,
        total_score: summary.totalScore,
        percent: summary.percent,
        grade_label: summary.gradeLabel,
        topics: summary.topics,
      };
    });

    return res.json({
      success: true,
      status: 200,
      message: 'ดึงสรุปผลการประเมินรายกรรมการสำเร็จ',
      data: { period, items },
      items,
      total: items.length,
    });
  } catch (e) {
    next(e);
  }
};

/**
 * GET /api/reports/evaluatee-progress (5.1.12)
 */
exports.evaluateeProgress = async (req, res, next) => {
  try {
    const period = await resolvePeriod(req.query.period_id);
    if (!period) {
      return res.json({ success: true, status: 200, items: [], total: 0 });
    }

    const [evaluatees, indicators, selfEvals, details, attachments, assignments] = await Promise.all([
      db('users as u')
        .leftJoin('departments as d', 'd.id', 'u.department_id')
        .select('u.id', 'u.name_th', 'u.email', 'u.position', 'd.name_th as department_name')
        .where('u.role', 'evaluatee')
        .orderBy('u.id', 'asc'),
      db('indicators').where({ active: 1 }),
      db('self_evaluations').where({ period_id: period.id }),
      db('evaluatee_details').where({ period_id: period.id }),
      db('attachments').where({ period_id: period.id }),
      db('assignments').where({ period_id: period.id }),
    ]);

    const items = evaluatees.map((ev) => {
      const evSelf = selfEvals.filter((s) => Number(s.evaluatee_id) === Number(ev.id));
      const evDet = details.filter((d) => Number(d.evaluatee_id) === Number(ev.id));
      const evAtt = attachments.filter((a) => Number(a.evaluatee_id) === Number(ev.id));
      const evAsg = assignments.filter((a) => Number(a.evaluatee_id) === Number(ev.id));
      const prog = calculateEvaluateeProgress(indicators, evSelf, evDet, evAtt);

      return {
        evaluatee_id: ev.id,
        name_th: ev.name_th,
        email: ev.email,
        position: ev.position,
        department_name: ev.department_name,
        total_indicators: prog.totalIndicators,
        completed_indicators: prog.completedIndicators,
        progress_percent: prog.percent,
        details_count: evDet.length,
        attachments_count: evAtt.length,
        assigned_evaluators: evAsg.length,
        submitted_evaluators: evAsg.filter((a) => a.status === 'submitted').length,
      };
    });

    return res.json({
      success: true,
      status: 200,
      message: 'ดึงร้อยละการบันทึกข้อมูลของผู้รับการประเมินสำเร็จ',
      data: { period, items },
      items,
      total: items.length,
    });
  } catch (e) {
    next(e);
  }
};

/**
 * GET /api/reports/individual/:evaluateeId (5.1.13, 5.2.8, 5.2.9, 8.5)
 */
exports.individualReport = async (req, res, next) => {
  try {
    const evaluateeId = Number(req.params.evaluateeId);
    const period = await resolvePeriod(req.query.period_id);
    if (!period) {
      return res.status(404).json({ success: false, status: 404, message: 'ไม่พบรอบการประเมิน' });
    }

    // RBAC check
    if (req.user.role === 'evaluatee' && req.user.id !== evaluateeId) {
      return res.status(403).json({ success: false, status: 403, message: 'ไม่มีสิทธิ์ดูรายงานของผู้อื่น' });
    }
    if (req.user.role === 'evaluator') {
      const assigned = await db('assignments')
        .where({ evaluator_id: req.user.id, evaluatee_id: evaluateeId, period_id: period.id })
        .first();
      if (!assigned) {
        return res.status(403).json({ success: false, status: 403, message: 'ไม่มีสิทธิ์ดูรายงานผู้รับการประเมินนี้' });
      }
    }

    const evaluatee = await db('users as u')
      .leftJoin('departments as d', 'd.id', 'u.department_id')
      .leftJoin('org_groups as og', 'og.id', 'u.org_group_id')
      .select(
        'u.id',
        'u.name_th',
        'u.email',
        'u.position',
        'u.phone',
        'd.name_th as department_name',
        'og.name_th as org_group_name'
      )
      .where('u.id', evaluateeId)
      .first();

    if (!evaluatee) {
      return res.status(404).json({ success: false, status: 404, message: 'ไม่พบข้อมูลผู้รับการประเมิน' });
    }

    const [topics, indicators, selfEvals, details, attachments, assignments, evalResults] = await Promise.all([
      db('evaluation_topics').where({ active: 1 }).orderBy('id', 'asc'),
      db('indicators').where({ active: 1 }).orderBy('topic_id', 'asc').orderBy('id', 'asc'),
      db('self_evaluations').where({ period_id: period.id, evaluatee_id: evaluateeId }),
      db('evaluatee_details').where({ period_id: period.id, evaluatee_id: evaluateeId }),
      db('attachments').where({ period_id: period.id, evaluatee_id: evaluateeId }),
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
        .where({ 'a.period_id': period.id, 'a.evaluatee_id': evaluateeId })
        .orderBy('a.committee_role', 'asc'),
      db('evaluation_results').where({ period_id: period.id, evaluatee_id: evaluateeId }),
    ]);

    const selfSummary = calculateOverallEvaluation(topics, indicators, selfEvals, 100);
    const progress = calculateEvaluateeProgress(indicators, selfEvals, details, attachments);

    const committeeEvaluations = assignments.map((asg) => {
      const myRows = evalResults.filter((r) => Number(r.evaluator_id) === Number(asg.evaluator_id));
      const summary = calculateOverallEvaluation(topics, indicators, myRows, 100);
      return {
        ...asg,
        signature_url: asg.signature_path ? `/uploads/${asg.signature_path}` : null,
        summary,
        results: myRows,
      };
    });

    const submittedCommittees = committeeEvaluations.filter((c) => c.status === 'submitted');
    const avgCommitteeScore =
      submittedCommittees.length > 0
        ? Number(
            (
              submittedCommittees.reduce((acc, c) => acc + c.summary.percent, 0) /
              submittedCommittees.length
            ).toFixed(2)
          )
        : null;

    return res.json({
      success: true,
      status: 200,
      message: 'ดึงรายงานผลการประเมินรายบุคคลสำเร็จ',
      data: {
        period,
        evaluatee,
        progress,
        self_summary: selfSummary,
        self_evaluations: selfEvals,
        details_count: details.length,
        attachments_count: attachments.length,
        topics,
        indicators,
        committee_evaluations: committeeEvaluations,
        final_score: avgCommitteeScore,
        final_grade: avgCommitteeScore !== null ? getPerformanceLabel(avgCommitteeScore) : 'รอผลประเมิน',
      },
    });
  } catch (e) {
    next(e);
  }
};

/**
 * GET /api/reports/export/csv (8.5)
 */
exports.exportCsv = async (req, res, next) => {
  try {
    const period = await resolvePeriod(req.query.period_id);
    if (!period) {
      return res.status(404).json({ success: false, status: 404, message: 'ไม่พบรอบการประเมิน' });
    }

    const [assignments, topics, indicators, evalResults] = await Promise.all([
      db('assignments as a')
        .join('users as evalr', 'evalr.id', 'a.evaluator_id')
        .join('users as evale', 'evale.id', 'a.evaluatee_id')
        .leftJoin('departments as d', 'd.id', 'evale.department_id')
        .select(
          'a.id',
          'a.evaluator_id',
          'a.evaluatee_id',
          'evale.name_th as evaluatee_name',
          'd.name_th as department_name',
          'evalr.name_th as evaluator_name',
          'a.committee_role',
          'a.status'
        )
        .where('a.period_id', period.id),
      db('evaluation_topics').where({ active: 1 }),
      db('indicators').where({ active: 1 }),
      db('evaluation_results').where({ period_id: period.id }),
    ]);

    const header = ['รหัสการมอบหมาย', 'ผู้รับการประเมิน', 'แผนกวิชา', 'กรรมการผู้ประเมิน', 'บทบาท', 'สถานะ', 'คะแนนรวม(%)', 'ระดับผลประเมิน'];
    const lines = [header.join(',')];

    for (const asg of assignments) {
      const rows = evalResults.filter(
        (r) => Number(r.evaluatee_id) === Number(asg.evaluatee_id) && Number(r.evaluator_id) === Number(asg.evaluator_id)
      );
      const summary = calculateOverallEvaluation(topics, indicators, rows, 100);
      const roleLabel = asg.committee_role === 'chair' ? 'ประธาน' : 'กรรมการร่วม';
      const statusLabel = asg.status === 'submitted' ? 'ยืนยันผลแล้ว' : asg.status === 'draft' ? 'บันทึกร่าง' : 'ยังไม่ประเมิน';
      const cols = [
        asg.id,
        `"${(asg.evaluatee_name || '').replace(/"/g, '""')}"`,
        `"${(asg.department_name || '-').replace(/"/g, '""')}"`,
        `"${(asg.evaluator_name || '').replace(/"/g, '""')}"`,
        `"${roleLabel}"`,
        `"${statusLabel}"`,
        summary.percent,
        `"${summary.gradeLabel}"`,
      ];
      lines.push(cols.join(','));
    }

    const csvContent = '\uFEFF' + lines.join('\r\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="pes-report-${period.code}.csv"`);
    return res.send(csvContent);
  } catch (e) {
    next(e);
  }
};

/**
 * Legacy compatibility: GET /api/reports/normalized & /api/reports/progress
 */
exports.normalized = async (req, res, next) => {
  try {
    const period = await resolvePeriod(req.query.period_id);
    const base = Number(req.query.base || 60);
    if (!period) return res.json({ success: true, status: 200, items: [] });

    const [assignments, topics, indicators, evalResults] = await Promise.all([
      db('assignments as a')
        .join('users as evale', 'evale.id', 'a.evaluatee_id')
        .select('a.*', 'evale.name_th as evaluatee_name')
        .where({ 'a.period_id': period.id, 'a.status': 'submitted' }),
      db('evaluation_topics').where({ active: 1 }),
      db('indicators').where({ active: 1 }),
      db('evaluation_results').where({ period_id: period.id, status: 'submitted' }),
    ]);

    const items = assignments.map((asg) => {
      const rows = evalResults.filter(
        (r) => Number(r.evaluatee_id) === Number(asg.evaluatee_id) && Number(r.evaluator_id) === Number(asg.evaluator_id)
      );
      const summary = calculateOverallEvaluation(topics, indicators, rows, base);
      return {
        evaluatee_id: asg.evaluatee_id,
        evaluatee_name: asg.evaluatee_name,
        evaluator_id: asg.evaluator_id,
        normalized_score: summary.totalScore,
        base,
        percent: summary.percent,
      };
    });

    return res.json({ success: true, status: 200, items });
  } catch (e) {
    next(e);
  }
};
