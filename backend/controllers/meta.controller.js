// controllers/meta.controller.js
const db = require('../db/knex');
const { SCALE_DESCRIPTIONS } = require('../utils/scoring');

exports.departments = async (req, res, next) => {
  try {
    const [departments, orgGroups] = await Promise.all([
      db('departments').select('id', 'code', 'name_th', 'category_id', 'org_group_id').orderBy('id', 'asc'),
      db('org_groups').select('id', 'code', 'name_th').orderBy('id', 'asc'),
    ]);
    return res.json({
      success: true,
      status: 200,
      message: 'ดึงข้อมูลแผนกวิชาและฝ่ายงานสำเร็จ',
      data: {
        departments,
        org_groups: orgGroups,
      },
    });
  } catch (e) {
    next(e);
  }
};

exports.evidenceTypes = async (req, res, next) => {
  try {
    const items = await db('evidence_types').select('id', 'code', 'name_th', 'description').orderBy('id', 'asc');
    return res.json({
      success: true,
      status: 200,
      message: 'ดึงข้อมูลประเภทหลักฐานสำเร็จ',
      items,
      total: items.length,
    });
  } catch (e) {
    next(e);
  }
};

exports.scaleLevels = async (req, res) => {
  return res.json({
    success: true,
    status: 200,
    message: 'ดึงคำอธิบายเกณฑ์ระดับคะแนนสำเร็จ',
    items: SCALE_DESCRIPTIONS,
  });
};
