// controllers/indicators.controller.js
const db = require('../db/knex');
const { SCALE_DESCRIPTIONS } = require('../utils/scoring');

async function getEnrichedIndicator(id) {
  const row = await db('indicators as i')
    .leftJoin('evaluation_topics as t', 't.id', 'i.topic_id')
    .select('i.*', 't.title_th as topic_title')
    .where('i.id', id)
    .first();
  if (!row) return null;

  const evidence_types = await db('indicator_evidence as ie')
    .join('evidence_types as et', 'et.id', 'ie.evidence_type_id')
    .select('et.id', 'et.code', 'et.name_th', 'et.description')
    .where('ie.indicator_id', id);

  return {
    ...row,
    evidence_types,
    scale_descriptions: row.type === 'score_1_4' ? SCALE_DESCRIPTIONS : [],
  };
}

exports.list = async (req, res, next) => {
  try {
    const { topic_id, active } = req.query || {};
    let q = db('indicators as i')
      .leftJoin('evaluation_topics as t', 't.id', 'i.topic_id')
      .select('i.*', 't.title_th as topic_title')
      .orderBy('i.topic_id', 'asc')
      .orderBy('i.id', 'asc');

    if (topic_id) q = q.where('i.topic_id', Number(topic_id));
    if (active !== undefined) q = q.where('i.active', Number(active) ? 1 : 0);

    const [rows, mappings] = await Promise.all([
      q,
      db('indicator_evidence as ie')
        .join('evidence_types as et', 'et.id', 'ie.evidence_type_id')
        .select('ie.indicator_id', 'et.id', 'et.code', 'et.name_th', 'et.description'),
    ]);

    const evByInd = new Map();
    for (const m of mappings) {
      if (!evByInd.has(m.indicator_id)) evByInd.set(m.indicator_id, []);
      evByInd.get(m.indicator_id).push({
        id: m.id,
        code: m.code,
        name_th: m.name_th,
        description: m.description,
      });
    }

    const items = rows.map((r) => ({
      ...r,
      evidence_types: evByInd.get(r.id) || [],
      scale_descriptions: r.type === 'score_1_4' ? SCALE_DESCRIPTIONS : [],
    }));

    return res.json({
      success: true,
      status: 200,
      message: 'ดึงข้อมูลตัวชี้วัดสำเร็จ',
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
      topic_id,
      code,
      name_th,
      description = null,
      type = 'score_1_4',
      weight = 1.0,
      min_score = 1,
      max_score = 4,
      evidence_requirement = null,
      active = 1,
      evidence_type_ids = [],
    } = req.body || {};

    const topic = await db('evaluation_topics').where({ id: Number(topic_id) }).first();
    if (!topic) {
      return res.status(404).json({ success: false, status: 404, message: 'ไม่พบหัวข้อการประเมิน' });
    }

    const dup = await db('indicators').where({ code: String(code).trim() }).first();
    if (dup) {
      return res.status(409).json({ success: false, status: 409, message: 'รหัสตัวชี้วัดซ้ำในระบบ' });
    }

    const [id] = await db('indicators').insert({
      topic_id: Number(topic_id),
      code: String(code).trim(),
      name_th: String(name_th).trim(),
      description: description ? String(description).trim() : null,
      type,
      weight: Number(weight),
      min_score: type === 'yes_no' ? 0 : Number(min_score),
      max_score: type === 'yes_no' ? 1 : Number(max_score),
      evidence_requirement: evidence_requirement ? String(evidence_requirement).trim() : null,
      active: Number(active) ? 1 : 0,
    });

    if (Array.isArray(evidence_type_ids) && evidence_type_ids.length > 0) {
      const rows = evidence_type_ids.map((evId) => ({
        indicator_id: id,
        evidence_type_id: Number(evId),
      }));
      await db('indicator_evidence').insert(rows);
    }

    const created = await getEnrichedIndicator(id);
    return res.status(201).json({
      success: true,
      status: 201,
      message: 'เพิ่มตัวชี้วัดสำเร็จ',
      data: created,
    });
  } catch (e) {
    next(e);
  }
};

exports.update = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const existing = await db('indicators').where({ id }).first();
    if (!existing) {
      return res.status(404).json({ success: false, status: 404, message: 'ไม่พบตัวชี้วัด' });
    }

    const {
      topic_id,
      code,
      name_th,
      description,
      type,
      weight,
      min_score,
      max_score,
      evidence_requirement,
      active,
      evidence_type_ids,
    } = req.body || {};

    const payload = {};
    if (topic_id !== undefined) payload.topic_id = Number(topic_id);
    if (code !== undefined) payload.code = String(code).trim();
    if (name_th !== undefined) payload.name_th = String(name_th).trim();
    if (description !== undefined) payload.description = description ? String(description).trim() : null;
    if (type !== undefined) payload.type = type;
    if (weight !== undefined) payload.weight = Number(weight);
    if (min_score !== undefined) payload.min_score = Number(min_score);
    if (max_score !== undefined) payload.max_score = Number(max_score);
    if (evidence_requirement !== undefined) {
      payload.evidence_requirement = evidence_requirement ? String(evidence_requirement).trim() : null;
    }
    if (active !== undefined) payload.active = Number(active) ? 1 : 0;

    if (payload.code) {
      const dup = await db('indicators').where({ code: payload.code }).andWhereNot({ id }).first();
      if (dup) {
        return res.status(409).json({ success: false, status: 409, message: 'รหัสตัวชี้วัดซ้ำในระบบ' });
      }
    }

    if (Object.keys(payload).length > 0) {
      await db('indicators').where({ id }).update(payload);
    }

    if (Array.isArray(evidence_type_ids)) {
      await db('indicator_evidence').where({ indicator_id: id }).del();
      if (evidence_type_ids.length > 0) {
        await db('indicator_evidence').insert(
          evidence_type_ids.map((evId) => ({
            indicator_id: id,
            evidence_type_id: Number(evId),
          }))
        );
      }
    }

    const updated = await getEnrichedIndicator(id);
    return res.json({
      success: true,
      status: 200,
      message: 'แก้ไขตัวชี้วัดสำเร็จ',
      data: updated,
    });
  } catch (e) {
    next(e);
  }
};

exports.remove = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const affected = await db('indicators').where({ id }).del();
    if (!affected) {
      return res.status(404).json({ success: false, status: 404, message: 'ไม่พบตัวชี้วัด' });
    }
    return res.json({
      success: true,
      status: 200,
      message: 'ลบตัวชี้วัดสำเร็จ',
    });
  } catch (e) {
    next(e);
  }
};
