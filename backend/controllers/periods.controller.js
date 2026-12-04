// controllers/periods.controller.js
const db = require('../db/knex');

function formatDateOnly(val) {
  if (!val) return null;
  if (val instanceof Date) return val.toISOString().slice(0, 10);
  return String(val).slice(0, 10);
}

function enrichPeriod(row) {
  if (!row) return null;
  const start = formatDateOnly(row.start_date);
  const end = formatDateOnly(row.end_date);
  const today = new Date().toISOString().slice(0, 10);
  const withinWindow = start && end ? today >= start && today <= end : true;
  return {
    ...row,
    start_date: start,
    end_date: end,
    is_active: Number(row.is_active),
    is_open: Number(row.is_active) === 1 && withinWindow,
  };
}

exports.list = async (req, res, next) => {
  try {
    const rows = await db('evaluation_periods').orderBy('id', 'desc');
    const items = rows.map(enrichPeriod);
    return res.json({
      success: true,
      status: 200,
      message: 'ดึงข้อมูลรอบการประเมินสำเร็จ',
      items,
      total: items.length,
    });
  } catch (e) {
    next(e);
  }
};

exports.getActive = async (req, res, next) => {
  try {
    let row = await db('evaluation_periods').where({ is_active: 1 }).orderBy('id', 'desc').first();
    if (!row) {
      row = await db('evaluation_periods').orderBy('id', 'desc').first();
    }
    return res.json({
      success: true,
      status: 200,
      message: row ? 'ดึงข้อมูลรอบการประเมินปัจจุบันสำเร็จ' : 'ยังไม่มีรอบการประเมิน',
      data: enrichPeriod(row),
    });
  } catch (e) {
    next(e);
  }
};

exports.create = async (req, res, next) => {
  try {
    const { code, name_th, buddhist_year, start_date, end_date, is_active = 1 } = req.body || {};
    if (String(end_date) < String(start_date)) {
      return res.status(400).json({
        success: false,
        status: 400,
        message: 'วันสิ้นสุดต้องมากกว่าหรือเท่ากับวันเริ่มต้น',
      });
    }

    const exists = await db('evaluation_periods').where({ code: String(code).trim() }).first();
    if (exists) {
      return res.status(409).json({
        success: false,
        status: 409,
        message: 'รหัสรอบการประเมินนี้มีอยู่แล้ว',
      });
    }

    const [id] = await db('evaluation_periods').insert({
      code: String(code).trim(),
      name_th: String(name_th).trim(),
      buddhist_year: Number(buddhist_year),
      start_date: formatDateOnly(start_date),
      end_date: formatDateOnly(end_date),
      is_active: Number(is_active) ? 1 : 0,
    });

    const created = await db('evaluation_periods').where({ id }).first();
    return res.status(201).json({
      success: true,
      status: 201,
      message: 'สร้างรอบการประเมินสำเร็จ',
      data: enrichPeriod(created),
    });
  } catch (e) {
    next(e);
  }
};

exports.update = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const existing = await db('evaluation_periods').where({ id }).first();
    if (!existing) {
      return res.status(404).json({
        success: false,
        status: 404,
        message: 'ไม่พบรอบการประเมิน',
      });
    }

    const { code, name_th, buddhist_year, start_date, end_date, is_active } = req.body || {};
    const payload = {};
    if (code !== undefined) payload.code = String(code).trim();
    if (name_th !== undefined) payload.name_th = String(name_th).trim();
    if (buddhist_year !== undefined) payload.buddhist_year = Number(buddhist_year);
    if (start_date !== undefined) payload.start_date = formatDateOnly(start_date);
    if (end_date !== undefined) payload.end_date = formatDateOnly(end_date);
    if (is_active !== undefined) payload.is_active = Number(is_active) ? 1 : 0;

    const finalStart = payload.start_date || formatDateOnly(existing.start_date);
    const finalEnd = payload.end_date || formatDateOnly(existing.end_date);
    if (finalEnd < finalStart) {
      return res.status(400).json({
        success: false,
        status: 400,
        message: 'วันสิ้นสุดต้องมากกว่าหรือเท่ากับวันเริ่มต้น',
      });
    }

    await db('evaluation_periods').where({ id }).update(payload);
    const updated = await db('evaluation_periods').where({ id }).first();
    return res.json({
      success: true,
      status: 200,
      message: 'อัปเดตรอบการประเมินสำเร็จ',
      data: enrichPeriod(updated),
    });
  } catch (e) {
    next(e);
  }
};

exports.remove = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const affected = await db('evaluation_periods').where({ id }).del();
    if (!affected) {
      return res.status(404).json({
        success: false,
        status: 404,
        message: 'ไม่พบรอบการประเมิน',
      });
    }
    return res.json({
      success: true,
      status: 200,
      message: 'ลบรอบการประเมินสำเร็จ',
    });
  } catch (e) {
    next(e);
  }
};
