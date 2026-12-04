# ระบบประเมินบุคลากรด้วยระบบเทคโนโลยีสารสนเทศสมัยใหม่ (PES)

พัฒนาตาม **เกณฑ์การแข่งขันทักษะวิชาชีพ ทักษะการพัฒนาระบบประเมินบุคลากรด้วยระบบเทคโนโลยีสารสนเทศสมัยใหม่ ระดับ ปวช. ปีการศึกษา 2569 – 2572**

## โครงสร้างโปรเจกต์

- `backend/` — Node.js (v24) + Express + Knex + MySQL2 + JWT + Bcrypt + Multer + Express-Validator + Swagger UI (`/docs`)
- `frontend/` — Vue 3 + Vite + Pinia + Vue Router + Axios + TailwindCSS v4 + Lucide Icons (Responsive Mobile & Desktop + Export PDF)
- `schema.sql` — ฐานข้อมูล MySQL 8.x / MariaDB พร้อมข้อมูลตั้งต้น (Seed Data)
- `docs/diagrams/` — แผนภาพ Draw.io แบบ Offline ครบทุกหัวข้อ (Flow Diagrams, ER & Class Diagram, UI Wireframes)
- `docs/API_SPEC.md` — เอกสารออกแบบ RESTful API Service ฉบับสมบูรณ์
- `docker-compose.yml` — Docker Compose สำหรับรัน MySQL, phpMyAdmin, Backend API (7000), Frontend (3000)

---

## บัญชีผู้ใช้ตัวอย่าง (รหัสผ่านทุกบัญชี: `12345678`)

| บทบาท | อีเมล | หมายเหตุ |
| --- | --- | --- |
| งานบุคลากร (Admin) | `admin@ccollege.ac.th` | จัดการระบบทั้งหมด |
| กรรมการผู้ประเมิน (IT) | `eva.it@ccollege.ac.th` | ประธาน/กรรมการประเมิน |
| กรรมการผู้ประเมิน (ME) | `eva.me@ccollege.ac.th` | กรรมการประเมิน |
| ผู้รับการประเมิน (IT01) | `t.it01@ccollege.ac.th` | มีตัวอย่างรายละเอียด/หลักฐาน/ผลตนเอง |
| ผู้รับการประเมิน (ใหม่) | `t.new01@ccollege.ac.th` | ทดสอบบังคับเปลี่ยนรหัสผ่านเมื่อเข้าใช้งานครั้งแรก |

---

## การติดตั้งและรันระบบ (Local Development)

### 1. เตรียมฐานข้อมูล MySQL / MariaDB
ตั้งค่าเชื่อมต่อใน `backend/.env` แล้วรันสคริปต์สร้างฐานข้อมูล:
```bash
cd backend
npm install
npm run db:init
```

### 2. รัน Backend API (พอร์ต 7000)
```bash
cd backend
npm run dev
# Swagger Docs: http://localhost:7000/docs
```

### 3. รัน Frontend Web Application (พอร์ต 3000)
```bash
cd frontend
npm install
npm run dev
# เปิดใช้งานที่ http://localhost:3000
```

### 4. การทดสอบโปรแกรม (Unit & Integration Tests)
```bash
cd backend
npm test
```

### 5. รันผ่าน Docker Compose
```bash
docker-compose up -d --build
```
