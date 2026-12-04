// tests/api.integration.test.js
import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcrypt';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const dbModule = require('../db/knex');

// In-memory store backing a lightweight Knex-compatible query builder mock
function createInMemoryState(passwordHash) {
  return {
    users: [
      {
        id: 1,
        email: 'admin@ccollege.ac.th',
        password_hash: passwordHash,
        name_th: 'ผู้ดูแลระบบ',
        role: 'admin',
        status: 'active',
        department_id: 1,
        org_group_id: 1,
        position: 'หัวหน้างานบุคลากร',
        phone: '02-111-0001',
        must_change_password: 0,
        created_at: new Date().toISOString(),
      },
      {
        id: 2,
        email: 't.it01@ccollege.ac.th',
        password_hash: passwordHash,
        name_th: 'ครูไอที 01',
        role: 'evaluatee',
        status: 'active',
        department_id: 1,
        org_group_id: 1,
        position: 'ครู คศ.1',
        phone: '081-234-5678',
        must_change_password: 0,
        created_at: new Date().toISOString(),
      },
    ],
    departments: [{ id: 1, code: 'IT', name_th: 'แผนกวิชาเทคโนโลยีสารสนเทศ', category_id: 8, org_group_id: 1 }],
    org_groups: [{ id: 1, code: 'ACD', name_th: 'ฝ่ายวิชาการ' }],
    evaluation_topics: [
      { id: 1, code: 'TOP1', title_th: 'การจัดการเรียนการสอน', description: 'รายละเอียด', weight: 0.5, active: 1 },
    ],
    indicators: [],
    indicator_evidence: [],
  };
}

function buildMockKnex(state) {
  const normalizeTable = (raw) => String(raw).split(/\s+as\s+/i)[0].trim();

  function makeBuilder(tableRaw) {
    const tableName = normalizeTable(tableRaw);
    const filters = [];
    const notFilters = [];
    let orderCols = [];

    const applyFilter = (rows) => {
      return rows.filter((row) => {
        for (const f of filters) {
          if (typeof f === 'function') continue;
          for (const [k, v] of Object.entries(f)) {
            const col = k.includes('.') ? k.split('.')[1] : k;
            if (row[col] !== v) return false;
          }
        }
        for (const nf of notFilters) {
          for (const [k, v] of Object.entries(nf)) {
            const col = k.includes('.') ? k.split('.')[1] : k;
            if (row[col] === v) return false;
          }
        }
        return true;
      });
    };

    const getJoinedRows = () => {
      const base = (state[tableName] || []).map((r) => ({ ...r }));
      if (tableName === 'users') {
        return base.map((u) => {
          const dept = state.departments.find((d) => d.id === u.department_id);
          const og = state.org_groups.find((g) => g.id === u.org_group_id);
          return {
            ...u,
            department_name: dept ? dept.name_th : null,
            org_group_name: og ? og.name_th : null,
          };
        });
      }
      return base;
    };

    const builder = {
      leftJoin() { return builder; },
      join() { return builder; },
      select() { return builder; },
      where(arg, val) {
        if (typeof arg === 'string' && val !== undefined) {
          filters.push({ [arg]: val });
        } else if (typeof arg === 'object' && arg !== null) {
          filters.push(arg);
        }
        return builder;
      },
      andWhere(arg, val) {
        return builder.where(arg, val);
      },
      andWhereNot(obj) {
        notFilters.push(obj);
        return builder;
      },
      orderBy(col, dir = 'asc') {
        orderCols.push({ col, dir });
        return builder;
      },
      async first() {
        const rows = applyFilter(getJoinedRows());
        return rows[0] || undefined;
      },
      async insert(payload) {
        const arr = state[tableName] || (state[tableName] = []);
        const items = Array.isArray(payload) ? payload : [payload];
        const ids = [];
        for (const item of items) {
          const nextId = arr.length > 0 ? Math.max(...arr.map((x) => Number(x.id) || 0)) + 1 : 1;
          const row = { id: nextId, created_at: new Date().toISOString(), ...item };
          arr.push(row);
          ids.push(nextId);
        }
        return ids;
      },
      async update(payload) {
        const rows = applyFilter(state[tableName] || []);
        for (const row of rows) {
          Object.assign(row, payload);
        }
        return rows.length;
      },
      async del() {
        const all = state[tableName] || [];
        const matched = new Set(applyFilter(all));
        state[tableName] = all.filter((r) => !matched.has(r));
        return matched.size;
      },
      then(resolve, reject) {
        try {
          const rows = applyFilter(getJoinedRows());
          if (orderCols.length > 0) {
            const { col, dir } = orderCols[0];
            const cleanCol = col.includes('.') ? col.split('.')[1] : col;
            rows.sort((a, b) => (dir.toLowerCase() === 'desc' ? (b[cleanCol] > a[cleanCol] ? 1 : -1) : (a[cleanCol] > b[cleanCol] ? 1 : -1)));
          }
          resolve(rows);
        } catch (err) {
          reject(err);
        }
      },
    };
    return builder;
  }

  return makeBuilder;
}

const passwordHash = bcrypt.hashSync('12345678', 4);
const state = createInMemoryState(passwordHash);
const mockFn = buildMockKnex(state);

// Patch knex module export properties before importing app
Object.assign(dbModule, mockFn);
// Replace module cache export for ../db/knex so controllers get the callable mock directly
const knexCacheKey = require.resolve('../db/knex');
require.cache[knexCacheKey].exports = mockFn;

const app = require('../app');

describe('Backend API Integration Tests (7.1, 7.2, 7.3, 7.6)', () => {
  let adminToken = '';
  let evaluateeToken = '';

  beforeEach(async () => {
    const fresh = createInMemoryState(passwordHash);
    Object.keys(state).forEach((k) => delete state[k]);
    Object.assign(state, fresh);

    const adminRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@ccollege.ac.th', password: '12345678' });
    adminToken = adminRes.body.accessToken;

    const evaleRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 't.it01@ccollege.ac.th', password: '12345678' });
    evaluateeToken = evaleRes.body.accessToken;
  });

  it('GET /health returns 200', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('7.1 Login succeeds with valid credentials and fails with wrong password', async () => {
    const okRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@ccollege.ac.th', password: '12345678' });
    expect(okRes.status).toBe(200);
    expect(okRes.body.accessToken).toBeTruthy();
    expect(okRes.body.user.role).toBe('admin');

    const failRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@ccollege.ac.th', password: 'wrongpassword' });
    expect(failRes.status).toBe(401);
    expect(failRes.body.success).toBe(false);
  });

  it('7.4 Validation rejects malformed registration input and accepts valid registration', async () => {
    const badRes = await request(app)
      .post('/api/auth/register')
      .send({ name_th: '', email: 'bad-email', password: '123' });
    expect(badRes.status).toBe(400);
    expect(badRes.body.success).toBe(false);

    const goodRes = await request(app)
      .post('/api/auth/register')
      .send({ name_th: 'ครูใหม่ ทดสอบ', email: 'new.teacher@ccollege.ac.th', password: 'password123' });
    expect(goodRes.status).toBe(201);
    expect(goodRes.body.user.role).toBe('evaluatee');
  });

  it('7.2, 7.3, 7.6 CRUD Topic API (GET, POST, PUT, DELETE) & RBAC protection', async () => {
    // Unauthorized without token
    const unauth = await request(app).get('/api/topics');
    expect(unauth.status).toBe(401);

    // Forbidden for non-admin POST
    const forbidden = await request(app)
      .post('/api/topics')
      .set('Authorization', `Bearer ${evaluateeToken}`)
      .send({ code: 'TOP2', title_th: 'Forbidden Topic', weight: 0.2 });
    expect(forbidden.status).toBe(403);

    // Insert (POST)
    const created = await request(app)
      .post('/api/topics')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ code: 'TOP2', title_th: 'การบริหารจัดการชั้นเรียน', weight: 0.3 });
    expect(created.status).toBe(201);
    const topicId = created.body.data.id;

    // Read (GET)
    const listRes = await request(app)
      .get('/api/topics')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.items.length).toBe(2);

    // Update (PUT)
    const updateRes = await request(app)
      .put(`/api/topics/${topicId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ title_th: 'การบริหารชั้นเรียน (แก้ไขแล้ว)' });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.title_th).toBe('การบริหารชั้นเรียน (แก้ไขแล้ว)');

    // Delete (DELETE)
    const delRes = await request(app)
      .delete(`/api/topics/${topicId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(delRes.status).toBe(200);
  });

  it('7.2, 7.3 User creation & Reset Password sets must_change_password=1', async () => {
    const createRes = await request(app)
      .post('/api/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name_th: 'กรรมการใหม่', email: 'eva.new@ccollege.ac.th', password: 'password123', role: 'evaluator' });
    expect(createRes.status).toBe(201);
    const uid = createRes.body.data.id;

    const resetRes = await request(app)
      .post(`/api/users/${uid}/reset-password`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ new_password: 'reset1234' });
    expect(resetRes.status).toBe(200);
    expect(resetRes.body.data.must_change_password).toBe(true);
  });
});
