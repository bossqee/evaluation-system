// controllers/topics.controller.js
const db = require('../db/knex');
const { SCALE_DESCRIPTIONS } = require('../utils/scoring');

exports.list = async (req, res, next) => {
  try {
    const includeIndicators = String(req.query.includeIndicators || 'false') === 'true';
    const topics = await db('evaluation_topics').orderBy('id', 'asc');

    if (!includeIndicators) {
      return res.json({
        success: true,
        status: 200,
        message: 'ดึงข้อมูลหัวข้อการประเมินสำเร็จ',
        items: topics,
        total: topics.length,
      });
    }

    const [indicators, mappings] = await Promise.all([
      db('indicators').orderBy('id', 'asc'),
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

    const indByTopic = new Map();
    for (const ind of indicators) {
      if (!indByTopic.has(ind.topic_id)) indByTopic.set(ind.topic_id, []);
      indByTopic.get(ind.topic_id).push({
        ...ind,
        evidence_types: evByInd.get(ind.id) || [],
        scale_descriptions: ind.type === 'score_1_4' ? SCALE_DESCRIPTIONS : [],
      });
    }

    const items = topics.map((t) => ({
      ...t,
      indicators: indByTopic.get(t.id) || [],
    }));

    return res.json({
      success: true,
      status: 200,
      message: 'ดึงข้อมูลหัวข้อและตัวชี้วัดสำเร็จ',
      items,
      total: items.length,
    });
  } catch (e) {
    next(e);
  }
};

exports.create = async (req, res, next) => {
  try {
    const { code, title_th, description = null, weight = 0.25, active = 1 } = req.body || {};
    const exists = await db('evaluation_topics').where({ code: String(code).trim() }).first();
    if (exists) {
      return res.status(409).json({
        success: false,
        status: 409,
        message: 'รหัสหัวข้อการประเมินนี้มีอยู่แล้ว',
      });
    }

    const [id] = await db('evaluation_topics').insert({
      code: String(code).trim(),
      title_th: String(title_th).trim(),
      description: description ? String(description).trim() : null,
      weight: Number(weight),
      active: Number(active) ? 1 : 0,
    });

    const created = await db('evaluation_topics').where({ id }).first();
    return res.status(201).json({
      success: true,
      status: 201,
      message: 'เพิ่มหัวข้อการประเมินสำเร็จ',
      data: created,
    });
  } catch (e) {
    next(e);
  }
};

exports.update = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { code, title_th, description, weight, active } = req.body || {};
    const payload = {};
    if (code !== undefined) payload.code = String(code).trim();
    if (title_th !== undefined) payload.title_th = String(title_th).trim();
    if (description !== undefined) payload.description = description ? String(description).trim() : null;
    if (weight !== undefined) payload.weight = Number(weight);
    if (active !== undefined) payload.active = Number(active) ? 1 : 0;

    if (payload.code) {
      const dup = await db('evaluation_topics').where({ code: payload.code }).andWhereNot({ id }).first();
      if (dup) {
        return res.status(409).json({
          success: false,
          status: 409,
          message: 'รหัสหัวข้อการประเมินซ้ำในระบบ',
        });
      }
    }

    const affected = await db('evaluation_topics').where({ id }).update(payload);
    if (!affected) {
      return res.status(404).json({
        success: false,
        status: 404,
        message: 'ไม่พบหัวข้อการประเมิน',
      });
    }

    const updated = await db('evaluation_topics').where({ id }).first();
    return res.json({
      success: true,
      status: 200,
      message: 'แก้ไขหัวข้อการประเมินสำเร็จ',
      data: updated,
    });
  } catch (e) {
    next(e);
  }
};

exports.remove = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const affected = await db('evaluation_topics').where({ id }).del();
    if (!affected) {
      return res.status(404).json({
        success: false,
        status: 404,
        message: 'ไม่พบหัวข้อการประเมิน',
      });
    }
    return res.json({
      success: true,
      status: 200,
      message: 'ลบหัวข้อการประเมินสำเร็จ',
    });
  } catch (e) {
    next(e);
  }
};
