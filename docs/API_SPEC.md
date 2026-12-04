# RESTful API Specification — ระบบประเมินบุคลากร (PES)

เอกสารนี้อธิบายการออกแบบ RESTful API Service สำหรับระบบประเมินบุคลากรด้วยระบบเทคโนโลยีสารสนเทศสมัยใหม่ (สอดคล้องเกณฑ์ส่วนที่ 4 และส่วนที่ 6) พร้อมรองรับ Swagger UI ที่ `GET /docs` และ OpenAPI JSON ที่ `GET /openapi.json`

---

## 1. หลักการออกแบบและความปลอดภัย (API Design & Security)

- **Base URL**: `http://localhost:7000`
- **Authentication**: ใช้ **JWT (JSON Web Token)** แบบ Bearer Token (`Authorization: Bearer <token>`)
- **Role-Based Access Control (RBAC)**:
  - `admin`: ฝ่ายบุคลากร (จัดการรอบ, หัวข้อ, ตัวชี้วัด, บุคลากร, มอบหมาย, รายงาน, Backup/Restore)
  - `evaluatee`: ผู้รับการประเมิน (แก้ไขโปรไฟล์, เพิ่มรายละเอียด, แนบไฟล์/URL, ประเมินตนเอง, ดูผล, Export PDF)
  - `evaluator`: กรรมการผู้ประเมิน (ดูผู้รับการประเมินที่ได้รับมอบหมาย, ให้คะแนน, บันทึกร่าง, แนบลายเซ็น, ยืนยันส่งผล)
- **รูปแบบ Response มาตรฐาน**:
  - สำเร็จ (`200 OK`, `201 Created`):
    ```json
    {
      "success": true,
      "status": 200,
      "message": "คำอธิบายผลลัพธ์",
      "data": { }
    }
    ```
    (สำหรับรายการ List จะมี `"items": [...], "total": 10`)
  - ข้อผิดพลาด (`400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `409 Conflict`, `500 Internal Server Error`):
    ```json
    {
      "success": false,
      "status": 401,
      "message": "กรุณาเข้าสู่ระบบ (ไม่พบ Token)"
    }
    ```

---

## 2. ตัวอย่าง Error Responses ตาม HTTP Status Code

| Status Code | กรณีการใช้งาน | ตัวอย่าง Response Body |
| --- | --- | --- |
| `400 Bad Request` | ข้อมูลส่งมาไม่ครบ / Validate ไม่ผ่าน | `{"success":false,"status":400,"message":"ข้อมูลไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง","errors":[{"field":"email","message":"รูปแบบอีเมลไม่ถูกต้อง"}]}` |
| `401 Unauthorized` | ไม่มี Token, Token ผิด หรือหมดอายุ | `{"success":false,"status":401,"message":"Token ไม่ถูกต้องหรือหมดอายุ"}` |
| `403 Forbidden` | สิทธิ์ Role ไม่ตรง หรือปิดรอบการประเมินแล้ว | `{"success":false,"status":403,"message":"ไม่มีสิทธิ์เข้าถึงส่วนนี้"}` |
| `404 Not Found` | ไม่พบ Resource ตาม `id` ที่ระบุ | `{"success":false,"status":404,"message":"ไม่พบผู้ใช้งานที่ระบุ"}` |
| `409 Conflict` | ข้อมูลซ้ำ (เช่น Email ซ้ำ หรือมอบหมายซ้ำ) | `{"success":false,"status":409,"message":"อีเมลนี้มีอยู่ในระบบแล้ว"}` |

---

## 3. รายการ Endpoints ทั้งหมด

### 3.1 Authentication & Profile (`/api/auth`)

| Method | Endpoint | Auth | Parameters (Path / Query / Body) | Description |
| --- | --- | --- | --- | --- |
| `POST` | `/api/auth/login` | Public | Body: `{ email, password }` | เข้าสู่ระบบและรับ JWT Token (`accessToken`, `user`) |
| `POST` | `/api/auth/register` | Public | Body: `{ name_th, email, password, department_id?, org_group_id?, position?, phone? }` | ลงทะเบียนผู้รับการประเมินใหม่ |
| `GET` | `/api/auth/me` | JWT | Header: `Authorization` | ดึงข้อมูลผู้ใช้ปัจจุบัน |
| `PUT` | `/api/auth/profile` | JWT | Body: `{ name_th?, department_id?, org_group_id?, position?, phone? }` | แก้ไขข้อมูลส่วนตัวเบื้องต้น |
| `POST` | `/api/auth/change-password` | JWT | Body: `{ current_password, new_password }` | เปลี่ยนรหัสผ่านและปลดล็อก `must_change_password` |

### 3.2 Metadata (`/api/meta`)

| Method | Endpoint | Auth | Parameters | Description |
| --- | --- | --- | --- | --- |
| `GET` | `/api/meta/departments` | Public | - | ดึงรายการแผนกวิชาและฝ่ายงาน |
| `GET` | `/api/meta/evidence-types` | Public | - | ดึงประเภทหลักฐานประกอบการประเมิน |
| `GET` | `/api/meta/scale-levels` | Public | - | ดึงคำอธิบายเกณฑ์คะแนนระดับ 1–4 |

### 3.3 Users Management (`/api/users`)

| Method | Endpoint | Auth | Parameters (Path / Query / Body) | Description |
| --- | --- | --- | --- | --- |
| `GET` | `/api/users` | JWT | Query: `role?`, `department_id?`, `search?` | แสดงรายชื่อผู้ใช้ (admin เห็นทั้งหมด, บทบาทอื่นเห็นตัวเอง) |
| `GET` | `/api/users/server` | Admin | Query: `page?`, `itemsPerPage?`, `sortBy?`, `sortDesc?`, `search?`, `role?` | แบ่งหน้า Server-side Pagination |
| `GET` | `/api/users/{id}` | JWT | Path: `id` | ดึงข้อมูลผู้ใช้รายบุคคล |
| `POST` | `/api/users` | Admin | Body: `{ name_th, email, password, role, department_id?, position?, phone? }` | เพิ่มผู้รับการประเมินหรือกรรมการ |
| `PUT` | `/api/users/{id}` | JWT | Path: `id`, Body: `{ name_th?, email?, role?, status?, department_id?, position?, phone?, password? }` | แก้ไขข้อมูลผู้ใช้ |
| `DELETE` | `/api/users/{id}` | Admin | Path: `id` | ลบผู้ใช้ |
| `POST` | `/api/users/{id}/reset-password` | Admin | Path: `id`, Body: `{ new_password? }` | คืนค่ารหัสผ่าน (Reset Password) |

### 3.4 Evaluation Periods, Topics & Indicators (`/api/periods`, `/api/topics`, `/api/indicators`)

| Method | Endpoint | Auth | Parameters | Description |
| --- | --- | --- | --- | --- |
| `GET` | `/api/periods` | JWT | - | รายการช่วงเวลาประเมินทั้งหมด |
| `GET` | `/api/periods/active` | JWT | - | รอบการประเมินที่เปิดใช้งานปัจจุบัน |
| `POST` | `/api/periods` | Admin | Body: `{ code, name_th, buddhist_year, start_date, end_date, is_active? }` | สร้างรอบการประเมิน |
| `PUT` | `/api/periods/{id}` | Admin | Path: `id`, Body: `{ name_th?, start_date?, end_date?, is_active? }` | แก้ไข / เปิด-ปิดระบบประเมิน |
| `DELETE` | `/api/periods/{id}` | Admin | Path: `id` | ลบรอบการประเมิน |
| `GET` | `/api/topics` | JWT | Query: `includeIndicators=true|false` | รายการหัวข้อการประเมิน |
| `POST` | `/api/topics` | Admin | Body: `{ code, title_th, description?, weight?, active? }` | เพิ่มหัวข้อการประเมิน |
| `PUT` | `/api/topics/{id}` | Admin | Path: `id`, Body: `{ code?, title_th?, description?, weight?, active? }` | แก้ไขหัวข้อการประเมิน |
| `DELETE` | `/api/topics/{id}` | Admin | Path: `id` | ลบหัวข้อการประเมิน |
| `GET` | `/api/indicators` | JWT | Query: `topic_id?`, `active?` | รายการตัวชี้วัด |
| `POST` | `/api/indicators` | Admin | Body: `{ topic_id, code, name_th, description?, type, weight, evidence_requirement?, evidence_type_ids? }` | เพิ่มตัวชี้วัด |
| `PUT` | `/api/indicators/{id}` | Admin | Path: `id`, Body: `{ ... }` | แก้ไขตัวชี้วัด |
| `DELETE` | `/api/indicators/{id}` | Admin | Path: `id` | ลบตัวชี้วัด |

### 3.5 Assignments (`/api/assignments`)

| Method | Endpoint | Auth | Parameters | Description |
| --- | --- | --- | --- | --- |
| `GET` | `/api/assignments` | JWT | Query: `period_id?`, `status?`, `evaluator_id?`, `evaluatee_id?` | ดูรายการมอบหมายกรรมการ |
| `POST` | `/api/assignments` | Admin | Body: `{ period_id, evaluator_id, evaluatee_id, dept_id?, committee_role }` | มอบหมายกรรมการและบทบาท (`chair`/`member`) |
| `PUT` | `/api/assignments/{id}` | Admin | Path: `id`, Body: `{ committee_role?, dept_id?, status? }` | แก้ไขบทบาทกรรมการหรือสถานะ |
| `DELETE` | `/api/assignments/{id}` | Admin | Path: `id` | ยกเลิกการมอบหมาย |

### 3.6 Evaluatee Workspace (`/api/evaluatee`) & File Download

| Method | Endpoint | Auth | Parameters | Description |
| --- | --- | --- | --- | --- |
| `GET` | `/api/evaluatee/workspace` | Evaluatee/Admin | Query: `period_id?` | ดึงหัวข้อ ตัวชี้วัด รายละเอียด หลักฐาน ผลตนเอง และความเห็นกรรมการ |
| `POST` | `/api/evaluatee/details` | Evaluatee | Body: `{ period_id, indicator_id, title, description, work_date? }` | เพิ่มรายละเอียดประกอบ (เพิ่มได้มากกว่า 1 รายการต่อตัวชี้วัด) |
| `PUT` | `/api/evaluatee/details/{id}` | Evaluatee/Admin | Path: `id`, Body: `{ title?, description?, work_date? }` | แก้ไขรายละเอียด |
| `DELETE` | `/api/evaluatee/details/{id}` | Evaluatee/Admin | Path: `id` | ลบรายละเอียด |
| `POST` | `/api/evaluatee/evidences/file` | Evaluatee | Multipart FormData: `period_id`, `indicator_id`, `evidence_type_id?`, `file` | อัปโหลดไฟล์หลักฐาน (PDF, รูปภาพ, Office, ZIP) |
| `POST` | `/api/evaluatee/evidences/url` | Evaluatee | Body: `{ period_id, indicator_id, title?, url }` | แนบลิงก์ URL หลักฐาน |
| `DELETE` | `/api/evaluatee/evidences/{id}` | Evaluatee/Admin | Path: `id` | ลบหลักฐาน |
| `GET` | `/api/evidences/{id}/download` | JWT | Path: `id` | ดาวน์โหลดไฟล์หลักฐาน (ตรวจสิทธิ์ RBAC) |
| `PUT` | `/api/evaluatee/self-evaluations/{indicatorId}` | Evaluatee | Path: `indicatorId`, Body: `{ period_id, score?, value_yes_no?, note? }` | บันทึก/แก้ไขคะแนนประเมินตนเอง |

### 3.7 Evaluator Workspace (`/api/evaluator`)

| Method | Endpoint | Auth | Parameters | Description |
| --- | --- | --- | --- | --- |
| `GET` | `/api/evaluator/assignments` | Evaluator/Admin | Query: `period_id?` | รายชื่อผู้รับการประเมินที่ต้องประเมิน |
| `GET` | `/api/evaluator/assignments/{assignmentId}` | Evaluator/Admin | Path: `assignmentId` | ดูรายละเอียด หลักฐาน และคะแนนตนเองของผู้รับการประเมิน |
| `PUT` | `/api/evaluator/assignments/{assignmentId}/draft` | Evaluator/Admin | Path: `assignmentId`, Body: `{ results: [...], overall_comment }` | บันทึกร่างคะแนนและความเห็นสรุป |
| `POST` | `/api/evaluator/assignments/{assignmentId}/signature` | Evaluator/Admin | Path: `assignmentId`, FormData `signature` หรือ JSON `{ signatureDataUrl }` | บันทึกลายเซ็นกรรมการ |
| `POST` | `/api/evaluator/assignments/{assignmentId}/submit` | Evaluator/Admin | Path: `assignmentId`, Body: `{ results?, overall_comment? }` | ยืนยันและส่งผลการประเมิน |

### 3.8 Reports & Backup/Restore (`/api/reports`, `/api/backup`)

| Method | Endpoint | Auth | Parameters | Description |
| --- | --- | --- | --- | --- |
| `GET` | `/api/reports/dashboard` | JWT | Query: `period_id?` | สรุปสถิติภาพรวม Dashboard |
| `GET` | `/api/reports/committee-summary` | Admin | Query: `period_id?` | สรุปผลและติดตามสถานะรายกรรมการ/รายบุคคล |
| `GET` | `/api/reports/evaluatee-progress` | Admin | Query: `period_id?` | ค่าร้อยละการบันทึกข้อมูลผู้รับการประเมิน |
| `GET` | `/api/reports/individual/{evaluateeId}` | JWT | Path: `evaluateeId`, Query: `period_id?` | รายงานผลการประเมินรายบุคคล |
| `GET` | `/api/reports/export/csv` | Admin | Query: `period_id?` | ส่งออกไฟล์ CSV |
| `GET` | `/api/backup/export` | Admin | - | ดาวน์โหลดไฟล์สำรองข้อมูลทั้งระบบ (.json) |
| `POST` | `/api/backup/restore` | Admin | Multipart FormData: `file` (.json) | กู้คืนข้อมูลจากไฟล์สำรอง |
