// controllers/users.controller.js
const db = require('../db/knex');
const bcrypt = require('bcrypt');

const PUBLIC_COLS = [
  'u.id',
  'u.name_th',
  'u.email',
  'u.role',
  'u.status',
  'u.department_id',
  'd.name_th as department_name',
  'u.org_group_id',
  'og.name_th as org_group_name',
  'u.position',
  'u.phone',
  'u.must_change_password',
  'u.created_at',
];

function baseUserQuery() {
  return db('users as u')
    .leftJoin('departments as d', 'd.id', 'u.department_id')
    .leftJoin('org_groups as og', 'og.id', 'u.org_group_id')
    .select(PUBLIC_COLS);
}

/**
 * GET /api/users
 */
exports.list = async (req, res, next) => {
  try {
    if (req.user?.role === 'admin') {
      const { role, department_id, search } = req.query || {};
      let q = baseUserQuery().orderBy('u.id', 'desc');
      if (role) q = q.where('u.role', String(role));
      if (department_id) q = q.where('u.department_id', Number(department_id));
      if (search && String(search).trim()) {
        const like = `%${String(search).trim()}%`;
        q = q.where((qb) => {
          qb.where('u.name_th', 'like', like)
            .orWhere('u.email', 'like', like)
            .orWhere('u.position', 'like', like);
        });
      }
      const items = await q;
      return res.json({
        success: true,
        status: 200,
        message: 'ดึงรายชื่อผู้ใช้งานสำเร็จ',
        items,
        total: items.length,
      });
    }

    const me = await baseUserQuery().where('u.id', req.user.id).first();
    return res.json({
      success: true,
      status: 200,
      message: 'ดึงข้อมูลผู้ใช้สำเร็จ',
      items: me ? [me] : [],
      total: me ? 1 : 0,
    });
  } catch (e) {
    next(e);
  }
};

/**
 * GET /api/users/server
 */
exports.listServer = async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const itemsPerPage = Math.max(1, Math.min(100, Number(req.query.itemsPerPage || 10)));
    const sortBy = String(req.query.sortBy || 'id');
    const sortDesc = req.query.sortDesc === 'false' ? false : true;
    const search = String(req.query.search || '').trim();
    const roleFilter = req.query.role ? String(req.query.role) : null;

    const allowed = new Set(['id', 'name_th', 'email', 'role', 'status', 'created_at']);
    const column = allowed.has(sortBy) ? `u.${sortBy}` : 'u.id';
    const dir = sortDesc ? 'DESC' : 'ASC';
    const off = (page - 1) * itemsPerPage;
    const like = `%${search}%`;

    let countQ = db('users as u').count({ cnt: '*' });
    let dataQ = baseUserQuery();

    if (roleFilter) {
      countQ = countQ.where('u.role', roleFilter);
      dataQ = dataQ.where('u.role', roleFilter);
    }

    if (search) {
      const applySearch = (qb) => {
        qb.where('u.name_th', 'like', like)
          .orWhere('u.email', 'like', like)
          .orWhere('u.role', 'like', like);
      };
      countQ = countQ.where(applySearch);
      dataQ = dataQ.where(applySearch);
    }

    const [{ cnt }] = await countQ;
    const items = await dataQ.orderBy(column, dir).limit(itemsPerPage).offset(off);

    return res.json({
      success: true,
      status: 200,
      message: 'ดึงรายชื่อผู้ใช้งานสำเร็จ',
      items,
      total: Number(cnt || 0),
      page,
      itemsPerPage,
    });
  } catch (e) {
    next(e);
  }
};

/**
 * GET /api/users/:id
 */
exports.get = async (req, res, next) => {
  try {
    const targetId = Number(req.params.id);
    if (req.user.role !== 'admin' && req.user.id !== targetId) {
      return res.status(403).json({
        success: false,
        status: 403,
        message: 'ไม่มีสิทธิ์เข้าถึงข้อมูลผู้ใช้นี้',
      });
    }

    const row = await baseUserQuery().where('u.id', targetId).first();
    if (!row) {
      return res.status(404).json({
        success: false,
        status: 404,
        message: 'ไม่พบผู้ใช้งานที่ระบุ',
      });
    }
    return res.json({
      success: true,
      status: 200,
      message: 'ดึงข้อมูลผู้ใช้สำเร็จ',
      data: row,
    });
  } catch (e) {
    next(e);
  }
};

/**
 * POST /api/users (admin only)
 */
exports.create = async (req, res, next) => {
  try {
    const {
      name_th,
      email,
      password,
      role = 'evaluatee',
      department_id = null,
      org_group_id = null,
      position = null,
      phone = null,
      must_change_password = 1,
    } = req.body || {};

    const cleanEmail = String(email || '').trim().toLowerCase();
    const exists = await db('users').where({ email: cleanEmail }).first();
    if (exists) {
      return res.status(409).json({
        success: false,
        status: 409,
        message: 'อีเมลนี้มีอยู่ในระบบแล้ว',
      });
    }

    const password_hash = await bcrypt.hash(String(password), 10);
    const [insertId] = await db('users').insert({
      name_th: String(name_th).trim(),
      email: cleanEmail,
      password_hash,
      role,
      status: 'active',
      department_id: department_id ? Number(department_id) : null,
      org_group_id: org_group_id ? Number(org_group_id) : null,
      position: position ? String(position).trim() : null,
      phone: phone ? String(phone).trim() : null,
      must_change_password: must_change_password ? 1 : 0,
    });

    const created = await baseUserQuery().where('u.id', insertId).first();
    return res.status(201).json({
      success: true,
      status: 201,
      message: 'เพิ่มข้อมูลผู้ใช้งานสำเร็จ',
      data: created,
    });
  } catch (e) {
    next(e);
  }
};

/**
 * PUT /api/users/:id
 */
exports.update = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, status: 400, message: 'รหัสผู้ใช้ไม่ถูกต้อง' });
    }

    const isAdmin = req.user.role === 'admin';
    if (!isAdmin && req.user.id !== id) {
      return res.status(403).json({
        success: false,
        status: 403,
        message: 'ไม่มีสิทธิ์แก้ไขข้อมูลผู้ใช้นี้',
      });
    }

    const {
      name_th,
      email,
      role,
      status,
      department_id,
      org_group_id,
      position,
      phone,
      password,
      must_change_password,
    } = req.body || {};

    const payload = {};
    if (name_th !== undefined) payload.name_th = String(name_th).trim();
    if (department_id !== undefined) payload.department_id = department_id ? Number(department_id) : null;
    if (org_group_id !== undefined) payload.org_group_id = org_group_id ? Number(org_group_id) : null;
    if (position !== undefined) payload.position = position ? String(position).trim() : null;
    if (phone !== undefined) payload.phone = phone ? String(phone).trim() : null;

    if (isAdmin) {
      if (email !== undefined) payload.email = String(email).trim().toLowerCase();
      if (role !== undefined) payload.role = role;
      if (status !== undefined) payload.status = status;
      if (must_change_password !== undefined) payload.must_change_password = must_change_password ? 1 : 0;
    }

    if (password && String(password).trim() !== '') {
      payload.password_hash = await bcrypt.hash(String(password).trim(), 10);
    }

    if (payload.email) {
      const dup = await db('users')
        .where({ email: payload.email })
        .andWhereNot({ id })
        .first();
      if (dup) {
        return res.status(409).json({
          success: false,
          status: 409,
          message: 'อีเมลนี้ถูกใช้งานแล้ว',
        });
      }
    }

    if (Object.keys(payload).length === 0) {
      return res.status(400).json({ success: false, status: 400, message: 'ไม่มีข้อมูลสำหรับอัปเดต' });
    }

    const affected = await db('users').where({ id }).update(payload);
    if (!affected) {
      return res.status(404).json({ success: false, status: 404, message: 'ไม่พบผู้ใช้งาน' });
    }

    const updated = await baseUserQuery().where('u.id', id).first();
    return res.json({
      success: true,
      status: 200,
      message: 'อัปเดตข้อมูลผู้ใช้งานสำเร็จ',
      data: updated,
    });
  } catch (e) {
    next(e);
  }
};

/**
 * DELETE /api/users/:id (admin only)
 */
exports.remove = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (id === req.user.id) {
      return res.status(400).json({
        success: false,
        status: 400,
        message: 'ไม่สามารถลบบัญชีของตนเองได้',
      });
    }

    const affected = await db('users').where({ id }).del();
    if (!affected) {
      return res.status(404).json({ success: false, status: 404, message: 'ไม่พบผู้ใช้งาน' });
    }

    return res.json({
      success: true,
      status: 200,
      message: 'ลบผู้ใช้งานสำเร็จ',
    });
  } catch (e) {
    next(e);
  }
};

/**
 * POST /api/users/:id/reset-password (admin only - 5.1.7)
 */
exports.resetPassword = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const target = await db('users').select('id', 'email', 'name_th').where({ id }).first();
    if (!target) {
      return res.status(404).json({ success: false, status: 404, message: 'ไม่พบผู้ใช้งาน' });
    }

    const tempPassword = String(req.body?.new_password || '12345678').trim();
    if (tempPassword.length < 6) {
      return res.status(400).json({
        success: false,
        status: 400,
        message: 'รหัสผ่านชั่วคราวต้องมีอย่างน้อย 6 ตัวอักษร',
      });
    }

    const password_hash = await bcrypt.hash(tempPassword, 10);
    await db('users').where({ id }).update({
      password_hash,
      must_change_password: 1,
    });

    return res.json({
      success: true,
      status: 200,
      message: `คืนค่ารหัสผ่านของ ${target.name_th} สำเร็จ`,
      data: {
        id: target.id,
        email: target.email,
        temp_password: tempPassword,
        must_change_password: true,
      },
    });
  } catch (e) {
    next(e);
  }
};
