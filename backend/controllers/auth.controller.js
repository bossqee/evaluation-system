// controllers/auth.controller.js
const db = require('../db/knex');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');

const JWT_SECRET = () => process.env.JWT_SECRET || 'testing123';
const JWT_EXPIRES = () => process.env.JWT_EXPIRES || '8h';

const formatPublicUser = (row) => {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name_th,
    name_th: row.name_th,
    email: row.email,
    role: row.role,
    status: row.status,
    department_id: row.department_id ?? null,
    department_name: row.department_name ?? null,
    org_group_id: row.org_group_id ?? null,
    org_group_name: row.org_group_name ?? null,
    position: row.position ?? null,
    phone: row.phone ?? null,
    must_change_password: Boolean(row.must_change_password),
    created_at: row.created_at,
  };
};

async function fetchUserWithOrg(whereClause) {
  return db('users as u')
    .leftJoin('departments as d', 'd.id', 'u.department_id')
    .leftJoin('org_groups as og', 'og.id', 'u.org_group_id')
    .select(
      'u.id',
      'u.email',
      'u.password_hash',
      'u.name_th',
      'u.role',
      'u.status',
      'u.department_id',
      'd.name_th as department_name',
      'u.org_group_id',
      'og.name_th as org_group_name',
      'u.position',
      'u.phone',
      'u.must_change_password',
      'u.created_at'
    )
    .where(whereClause)
    .first();
}

function signUserToken(user) {
  return jwt.sign(
    { id: user.id, role: user.role, name: user.name_th, email: user.email },
    JWT_SECRET(),
    { expiresIn: JWT_EXPIRES() }
  );
}

/**
 * POST /api/auth/login
 */
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        status: 400,
        message: 'กรุณากรอกอีเมลและรหัสผ่าน',
      });
    }

    const user = await fetchUserWithOrg({ 'u.email': String(email).trim() });
    if (!user) {
      return res.status(401).json({
        success: false,
        status: 401,
        message: 'อีเมลหรือรหัสผ่านไม่ถูกต้อง',
      });
    }

    if (user.status && user.status !== 'active') {
      return res.status(403).json({
        success: false,
        status: 403,
        message: 'บัญชีผู้ใช้นี้ถูกระงับการใช้งาน',
      });
    }

    const ok = await bcrypt.compare(String(password), user.password_hash);
    if (!ok) {
      return res.status(401).json({
        success: false,
        status: 401,
        message: 'อีเมลหรือรหัสผ่านไม่ถูกต้อง',
      });
    }

    const token = signUserToken(user);
    return res.json({
      success: true,
      status: 200,
      message: 'เข้าสู่ระบบสำเร็จ',
      accessToken: token,
      user: formatPublicUser(user),
    });
  } catch (e) {
    next(e);
  }
};

/**
 * POST /api/auth/register (Self-registration for Evaluatee)
 */
exports.register = async (req, res, next) => {
  try {
    const {
      name_th,
      email,
      password,
      department_id = null,
      org_group_id = null,
      position = null,
      phone = null,
    } = req.body || {};

    const cleanEmail = String(email || '').trim().toLowerCase();
    const existing = await db('users').where({ email: cleanEmail }).first();
    if (existing) {
      return res.status(409).json({
        success: false,
        status: 409,
        message: 'อีเมลนี้ถูกใช้งานในระบบแล้ว',
      });
    }

    const password_hash = await bcrypt.hash(String(password), 10);
    const [insertId] = await db('users').insert({
      name_th: String(name_th).trim(),
      email: cleanEmail,
      password_hash,
      role: 'evaluatee',
      status: 'active',
      department_id: department_id ? Number(department_id) : null,
      org_group_id: org_group_id ? Number(org_group_id) : null,
      position: position ? String(position).trim() : null,
      phone: phone ? String(phone).trim() : null,
      must_change_password: 0,
    });

    const user = await fetchUserWithOrg({ 'u.id': insertId });
    const token = signUserToken(user);

    return res.status(201).json({
      success: true,
      status: 201,
      message: 'ลงทะเบียนผู้รับการประเมินสำเร็จ',
      accessToken: token,
      user: formatPublicUser(user),
    });
  } catch (e) {
    next(e);
  }
};

/**
 * GET /api/auth/me
 */
exports.me = async (req, res, next) => {
  try {
    const user = await fetchUserWithOrg({ 'u.id': req.user.id });
    if (!user) {
      return res.status(404).json({
        success: false,
        status: 404,
        message: 'ไม่พบข้อมูลผู้ใช้งาน',
      });
    }
    return res.json({
      success: true,
      status: 200,
      message: 'ดึงข้อมูลผู้ใช้สำเร็จ',
      data: formatPublicUser(user),
    });
  } catch (e) {
    next(e);
  }
};

/**
 * PUT /api/auth/profile
 */
exports.updateProfile = async (req, res, next) => {
  try {
    const { name_th, department_id, org_group_id, position, phone } = req.body || {};
    const payload = {};
    if (name_th !== undefined) payload.name_th = String(name_th).trim();
    if (department_id !== undefined) payload.department_id = department_id ? Number(department_id) : null;
    if (org_group_id !== undefined) payload.org_group_id = org_group_id ? Number(org_group_id) : null;
    if (position !== undefined) payload.position = position ? String(position).trim() : null;
    if (phone !== undefined) payload.phone = phone ? String(phone).trim() : null;

    if (Object.keys(payload).length === 0) {
      return res.status(400).json({
        success: false,
        status: 400,
        message: 'ไม่มีข้อมูลสำหรับอัปเดต',
      });
    }

    const affected = await db('users').where({ id: req.user.id }).update(payload);
    if (!affected) {
      return res.status(404).json({ success: false, status: 404, message: 'ไม่พบผู้ใช้งาน' });
    }

    const user = await fetchUserWithOrg({ 'u.id': req.user.id });
    return res.json({
      success: true,
      status: 200,
      message: 'อัปเดตข้อมูลส่วนตัวสำเร็จ',
      data: formatPublicUser(user),
    });
  } catch (e) {
    next(e);
  }
};

/**
 * POST /api/auth/change-password
 */
exports.changePassword = async (req, res, next) => {
  try {
    const { current_password, new_password } = req.body || {};
    if (!current_password || !new_password) {
      return res.status(400).json({
        success: false,
        status: 400,
        message: 'กรุณากรอกรหัสผ่านเดิมและรหัสผ่านใหม่',
      });
    }

    if (String(new_password).trim().length < 6) {
      return res.status(400).json({
        success: false,
        status: 400,
        message: 'รหัสผ่านใหม่ต้องมีอย่างน้อย 6 ตัวอักษร',
      });
    }

    if (current_password === new_password) {
      return res.status(400).json({
        success: false,
        status: 400,
        message: 'รหัสผ่านใหม่ต้องไม่ซ้ำกับรหัสผ่านเดิม',
      });
    }

    const user = await db('users').where({ id: req.user.id }).first();
    if (!user) {
      return res.status(404).json({ success: false, status: 404, message: 'ไม่พบผู้ใช้งาน' });
    }

    const ok = await bcrypt.compare(String(current_password), user.password_hash);
    if (!ok) {
      return res.status(400).json({
        success: false,
        status: 400,
        message: 'รหัสผ่านเดิมไม่ถูกต้อง',
      });
    }

    const newHash = await bcrypt.hash(String(new_password), 10);
    await db('users').where({ id: req.user.id }).update({
      password_hash: newHash,
      must_change_password: 0,
    });

    const updated = await fetchUserWithOrg({ 'u.id': req.user.id });
    return res.json({
      success: true,
      status: 200,
      message: 'เปลี่ยนรหัสผ่านสำเร็จ',
      data: formatPublicUser(updated),
    });
  } catch (e) {
    next(e);
  }
};
