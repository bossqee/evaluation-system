// controllers/assignments.controller.js
const db = require('../db/knex');
const { calculateEvaluateeProgress } = require('../utils/scoring');

exports.list = async (req, res, next) => {
  try {
    const { period_id, status, evaluator_id, evaluatee_id } = req.query || {};
    let q = db('assignments as a')
      .join('evaluation_periods as p', 'p.id', 'a.period_id')
      .join('users as evalr', 'evalr.id', 'a.evaluator_id')
      .join('users as evale', 'evale.id', 'a.evaluatee_id')
      .leftJoin('departments as d', 'd.id', 'a.dept_id')
      .select(
        'a.id',
        'a.period_id',
        'p.name_th as period_name',
        'p.code as period_code',
        'a.evaluator_id',
        'evalr.name_th as evaluator_name',
        'evalr.email as evaluator_email',
        'a.evaluatee_id',
        'evale.name_th as evaluatee_name',
        'evale.email as evaluatee_email',
        'evale.position as evaluatee_position',
        'a.dept_id',
        'd.name_th as department_name',
        'a.committee_role',
        'a.status',
        'a.overall_comment',
        'a.signature_path',
        'a.submitted_at',
        'a.created_at'
      )
      .orderBy('a.id', 'desc');

    if (req.user.role === 'evaluator') {
      q = q.where('a.evaluator_id', req.user.id);
    } else if (req.user.role === 'evaluatee') {
      q = q.where('a.evaluatee_id', req.user.id);
    }

    if (period_id) q = q.where('a.period_id', Number(period_id));
    if (status) q = q.where('a.status', String(status));
    if (evaluator_id && req.user.role === 'admin') q = q.where('a.evaluator_id', Number(evaluator_id));
    if (evaluatee_id && req.user.role !== 'evaluatee') q = q.where('a.evaluatee_id', Number(evaluatee_id));

    const items = await q;
    return res.json({
      success: true,
      status: 200,
      message: 'ดึงข้อมูลการมอบหมายกรรมการสำเร็จ',
      items,
      total: items.length,
    });
  } catch (e) {
    next(e);
  }
};

exports.create = async (req, res, next) => {
  try {
    const {
      period_id,
      evaluator_id,
      evaluatee_id,
      dept_id = null,
      committee_role = 'member',
    } = req.body || {};

    const [period, evaluator, evaluatee] = await Promise.all([
      db('evaluation_periods').where({ id: Number(period_id) }).first(),
      db('users').where({ id: Number(evaluator_id) }).first(),
      db('users').where({ id: Number(evaluatee_id) }).first(),
    ]);

    if (!period) return res.status(404).json({ success: false, status: 404, message: 'ไม่พบรอบการประเมิน' });
    if (!evaluator || evaluator.role !== 'evaluator') {
      return res.status(400).json({ success: false, status: 400, message: 'ผู้ใช้งานที่เลือกไม่ใช่กรรมการผู้ประเมิน' });
    }
    if (!evaluatee || evaluatee.role !== 'evaluatee') {
      return res.status(400).json({ success: false, status: 400, message: 'ผู้ใช้งานที่เลือกไม่ใช่ผู้รับการประเมิน' });
    }

    const dup = await db('assignments')
      .where({
        period_id: Number(period_id),
        evaluator_id: Number(evaluator_id),
        evaluatee_id: Number(evaluatee_id),
      })
      .first();
    if (dup) {
      return res.status(409).json({
        success: false,
        status: 409,
        message: 'มีการมอบหมายกรรมการคู่นี้ในรอบการประเมินนี้แล้ว',
      });
    }

    const [id] = await db('assignments').insert({
      period_id: Number(period_id),
      evaluator_id: Number(evaluator_id),
      evaluatee_id: Number(evaluatee_id),
      dept_id: dept_id ? Number(dept_id) : evaluatee.department_id,
      committee_role: committee_role === 'chair' ? 'chair' : 'member',
      status: 'not_started',
    });

    const created = await db('assignments').where({ id }).first();
    return res.status(201).json({
      success: true,
      status: 201,
      message: 'มอบหมายกรรมการประเมินสำเร็จ',
      data: created,
    });
  } catch (e) {
    next(e);
  }
};

exports.update = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { committee_role, dept_id, status } = req.body || {};
    const payload = {};
    if (committee_role !== undefined) payload.committee_role = committee_role === 'chair' ? 'chair' : 'member';
    if (dept_id !== undefined) payload.dept_id = dept_id ? Number(dept_id) : null;
    if (status !== undefined) payload.status = status;

    const affected = await db('assignments').where({ id }).update(payload);
    if (!affected) {
      return res.status(404).json({ success: false, status: 404, message: 'ไม่พบข้อมูลการมอบหมาย' });
    }

    const updated = await db('assignments').where({ id }).first();
    return res.json({
      success: true,
      status: 200,
      message: 'อัปเดตข้อมูลการมอบหมายสำเร็จ',
      data: updated,
    });
  } catch (e) {
    next(e);
  }
};

exports.remove = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const affected = await db('assignments').where({ id }).del();
    if (!affected) {
      return res.status(404).json({ success: false, status: 404, message: 'ไม่พบข้อมูลการมอบหมาย' });
    }
    return res.json({
      success: true,
      status: 200,
      message: 'ยกเลิกการมอบหมายกรรมการสำเร็จ',
    });
  } catch (e) {
    next(e);
  }
};
