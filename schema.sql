-- Single-file init: schema + seed
-- MySQL 8.x / MariaDB
SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS=0;

CREATE DATABASE IF NOT EXISTS skills_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
USE skills_db;

-- Drop old objects (order matters)
DROP VIEW IF EXISTS v_evidence_progress;

DROP TABLE IF EXISTS attachments;
DROP TABLE IF EXISTS self_evaluations;
DROP TABLE IF EXISTS evaluatee_details;
DROP TABLE IF EXISTS evaluation_results;
DROP TABLE IF EXISTS assignments;
DROP TABLE IF EXISTS indicator_evidence;
DROP TABLE IF EXISTS evidence_types;
DROP TABLE IF EXISTS indicators;
DROP TABLE IF EXISTS evaluation_topics;
DROP TABLE IF EXISTS evaluation_periods;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS dept_fields;
DROP TABLE IF EXISTS departments;
DROP TABLE IF EXISTS org_groups;
DROP TABLE IF EXISTS vocational_fields;
DROP TABLE IF EXISTS vocational_categories;

SET FOREIGN_KEY_CHECKS=1;

-- =========================
-- SCHEMA
-- =========================

CREATE TABLE vocational_categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(10) NOT NULL UNIQUE,
  name_th VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE vocational_fields (
  code VARCHAR(10) PRIMARY KEY,
  name_th VARCHAR(255) NOT NULL,
  category_id INT NOT NULL,
  CONSTRAINT fk_vf_cat
    FOREIGN KEY (category_id) REFERENCES vocational_categories(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE org_groups (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(20) NOT NULL UNIQUE,
  name_th VARCHAR(255) NOT NULL
) ENGINE=InnoDB;

CREATE TABLE departments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(20) NOT NULL UNIQUE,
  name_th VARCHAR(255) NOT NULL,
  category_id INT NOT NULL,
  org_group_id INT NOT NULL,
  CONSTRAINT fk_dept_cat
    FOREIGN KEY (category_id) REFERENCES vocational_categories(id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_dept_org
    FOREIGN KEY (org_group_id) REFERENCES org_groups(id)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE dept_fields (
  dept_id INT NOT NULL,
  field_code VARCHAR(10) NOT NULL,
  PRIMARY KEY (dept_id, field_code),
  CONSTRAINT fk_df_dept
    FOREIGN KEY (dept_id) REFERENCES departments(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_df_field
    FOREIGN KEY (field_code) REFERENCES vocational_fields(code)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE users (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  name_th VARCHAR(255) NOT NULL,
  role ENUM('admin','evaluator','evaluatee') NOT NULL,
  status ENUM('active','disabled') NOT NULL DEFAULT 'active',
  department_id INT NULL,
  org_group_id INT NULL,
  position VARCHAR(150) NULL,
  phone VARCHAR(30) NULL,
  must_change_password TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_users_dept
    FOREIGN KEY (department_id) REFERENCES departments(id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_users_org
    FOREIGN KEY (org_group_id) REFERENCES org_groups(id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE evaluation_periods (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(30) NOT NULL UNIQUE,
  name_th VARCHAR(255) NOT NULL,
  buddhist_year INT NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE evaluation_topics (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(30) NOT NULL UNIQUE,
  title_th VARCHAR(255) NOT NULL,
  description TEXT NULL,
  weight DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE indicators (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  topic_id BIGINT UNSIGNED NOT NULL,
  code VARCHAR(40) NOT NULL UNIQUE,
  name_th VARCHAR(255) NOT NULL,
  description TEXT NULL,
  type ENUM('score_1_4','yes_no','file_url') NOT NULL DEFAULT 'score_1_4',
  weight DECIMAL(5,2) NOT NULL DEFAULT 1.00,
  min_score TINYINT NOT NULL DEFAULT 1,
  max_score TINYINT NOT NULL DEFAULT 4,
  evidence_requirement VARCHAR(255) NULL,
  active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_ind_topic
    FOREIGN KEY (topic_id) REFERENCES evaluation_topics(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  KEY idx_ind_topic (topic_id)
) ENGINE=InnoDB;

CREATE TABLE evidence_types (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(30) NOT NULL UNIQUE,
  name_th VARCHAR(255) NOT NULL,
  description TEXT NULL
) ENGINE=InnoDB;

CREATE TABLE indicator_evidence (
  indicator_id BIGINT UNSIGNED NOT NULL,
  evidence_type_id INT NOT NULL,
  PRIMARY KEY (indicator_id, evidence_type_id),
  CONSTRAINT fk_ie_ind
    FOREIGN KEY (indicator_id) REFERENCES indicators(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_ie_ev
    FOREIGN KEY (evidence_type_id) REFERENCES evidence_types(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE assignments (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  period_id BIGINT UNSIGNED NOT NULL,
  evaluator_id BIGINT UNSIGNED NOT NULL,
  evaluatee_id BIGINT UNSIGNED NOT NULL,
  dept_id INT NULL,
  committee_role ENUM('chair','member') NOT NULL DEFAULT 'member',
  status ENUM('not_started','draft','submitted') NOT NULL DEFAULT 'not_started',
  overall_comment TEXT NULL,
  signature_path VARCHAR(1024) NULL,
  submitted_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_asg_period
    FOREIGN KEY (period_id) REFERENCES evaluation_periods(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_asg_evalr
    FOREIGN KEY (evaluator_id) REFERENCES users(id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_asg_evale
    FOREIGN KEY (evaluatee_id) REFERENCES users(id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_asg_dept
    FOREIGN KEY (dept_id) REFERENCES departments(id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT uniq_asg UNIQUE (period_id, evaluator_id, evaluatee_id),
  KEY idx_asg_evalr (evaluator_id, period_id),
  KEY idx_asg_evale (evaluatee_id, period_id)
) ENGINE=InnoDB;

CREATE TABLE evaluatee_details (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  period_id BIGINT UNSIGNED NOT NULL,
  evaluatee_id BIGINT UNSIGNED NOT NULL,
  indicator_id BIGINT UNSIGNED NOT NULL,
  title VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  work_date DATE NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_ed_period FOREIGN KEY (period_id) REFERENCES evaluation_periods(id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_ed_evale FOREIGN KEY (evaluatee_id) REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_ed_ind FOREIGN KEY (indicator_id) REFERENCES indicators(id) ON DELETE CASCADE ON UPDATE CASCADE,
  KEY idx_ed_evale (evaluatee_id, period_id, indicator_id)
) ENGINE=InnoDB;

CREATE TABLE self_evaluations (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  period_id BIGINT UNSIGNED NOT NULL,
  evaluatee_id BIGINT UNSIGNED NOT NULL,
  topic_id BIGINT UNSIGNED NOT NULL,
  indicator_id BIGINT UNSIGNED NOT NULL,
  score DECIMAL(5,2) NULL,
  value_yes_no TINYINT(1) NULL,
  note TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_se_period FOREIGN KEY (period_id) REFERENCES evaluation_periods(id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_se_evale FOREIGN KEY (evaluatee_id) REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_se_topic FOREIGN KEY (topic_id) REFERENCES evaluation_topics(id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_se_ind FOREIGN KEY (indicator_id) REFERENCES indicators(id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT uniq_self_eval UNIQUE (period_id, evaluatee_id, indicator_id),
  KEY idx_se_evale (evaluatee_id, period_id)
) ENGINE=InnoDB;

CREATE TABLE evaluation_results (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  period_id BIGINT UNSIGNED NOT NULL,
  evaluatee_id BIGINT UNSIGNED NOT NULL,
  evaluator_id BIGINT UNSIGNED NOT NULL,
  topic_id BIGINT UNSIGNED NOT NULL,
  indicator_id BIGINT UNSIGNED NOT NULL,
  score DECIMAL(5,2) NULL,
  value_yes_no TINYINT(1) NULL,
  notes TEXT NULL,
  status ENUM('draft','submitted') NOT NULL DEFAULT 'draft',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_res_period  FOREIGN KEY (period_id)    REFERENCES evaluation_periods(id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_res_evale   FOREIGN KEY (evaluatee_id) REFERENCES users(id)              ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_res_evalr   FOREIGN KEY (evaluator_id) REFERENCES users(id)              ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_res_topic   FOREIGN KEY (topic_id)     REFERENCES evaluation_topics(id)  ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_res_ind     FOREIGN KEY (indicator_id) REFERENCES indicators(id)         ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT uniq_eval_res  UNIQUE (period_id, evaluatee_id, evaluator_id, indicator_id),
  KEY idx_results_evale (evaluatee_id, period_id),
  KEY idx_results_indicator (indicator_id)
) ENGINE=InnoDB;

CREATE TABLE attachments (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  period_id BIGINT UNSIGNED NOT NULL,
  evaluatee_id BIGINT UNSIGNED NOT NULL,
  indicator_id BIGINT UNSIGNED NOT NULL,
  detail_id BIGINT UNSIGNED NULL,
  evidence_type_id INT NULL,
  source_type ENUM('file','url') NOT NULL DEFAULT 'file',
  file_name VARCHAR(255) NULL,
  mime_type VARCHAR(100) NULL,
  size_bytes INT UNSIGNED NULL,
  storage_path VARCHAR(1024) NULL,
  external_url VARCHAR(1024) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_att_period  FOREIGN KEY (period_id)       REFERENCES evaluation_periods(id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_att_evale   FOREIGN KEY (evaluatee_id)    REFERENCES users(id)              ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_att_ind     FOREIGN KEY (indicator_id)    REFERENCES indicators(id)         ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_att_detail  FOREIGN KEY (detail_id)       REFERENCES evaluatee_details(id)  ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_att_evtype  FOREIGN KEY (evidence_type_id) REFERENCES evidence_types(id)    ON DELETE RESTRICT ON UPDATE CASCADE,
  KEY idx_attach_evale (evaluatee_id, period_id)
) ENGINE=InnoDB;

-- Helpful indexes
CREATE INDEX idx_users_dept ON users(department_id);

-- =========================
-- SEED DATA
-- =========================

-- Categories
INSERT INTO vocational_categories (code, name_th) VALUES
('CAT01','อุตสาหกรรม'),
('CAT02','บริหารธุรกิจ'),
('CAT03','ศิลปกรรมและเศรษฐกิจสร้างสรรค์'),
('CAT04','คหกรรม'),
('CAT05','เกษตรกรรมและประมง'),
('CAT06','อุตสาหกรรมท่องเที่ยว'),
('CAT07','อุตสาหกรรมแฟชั่นและสิ่งทอ'),
('CAT08','อุตสาหกรรมดิจิทัลและเทคโนโลยีสารสนเทศ'),
('CAT09','โลจิสติกส์'),
('CAT10','อุตสาหกรรมสุขภาพและความงาม'),
('CAT11','อุตสาหกรรมบันเทิง');

-- Fields
INSERT INTO vocational_fields (code, name_th, category_id)
SELECT '20101','ช่างยนต์', id FROM vocational_categories WHERE code='CAT01';
INSERT INTO vocational_fields (code, name_th, category_id)
SELECT '20102','ช่างกลโรงงาน', id FROM vocational_categories WHERE code='CAT01';
INSERT INTO vocational_fields (code, name_th, category_id)
SELECT '20103','ช่างเชื่อมโลหะ', id FROM vocational_categories WHERE code='CAT01';
INSERT INTO vocational_fields (code, name_th, category_id)
SELECT '20104','ช่างไฟฟ้ากำลัง', id FROM vocational_categories WHERE code='CAT01';
INSERT INTO vocational_fields (code, name_th, category_id)
SELECT '20105','อิเล็กทรอนิกส์', id FROM vocational_categories WHERE code='CAT01';
INSERT INTO vocational_fields (code, name_th, category_id)
SELECT '20127','เมคคาทรอนิกส์และหุ่นยนต์', id FROM vocational_categories WHERE code='CAT01';

INSERT INTO vocational_fields (code, name_th, category_id)
SELECT '20201','การบัญชี', id FROM vocational_categories WHERE code='CAT02';
INSERT INTO vocational_fields (code, name_th, category_id)
SELECT '20202','การตลาด', id FROM vocational_categories WHERE code='CAT02';
INSERT INTO vocational_fields (code, name_th, category_id)
SELECT '20216','การจัดการสำนักงานดิจิทัล', id FROM vocational_categories WHERE code='CAT02';
INSERT INTO vocational_fields (code, name_th, category_id)
SELECT '21910','เทคโนโลยีธุรกิจดิจิทัล', id FROM vocational_categories WHERE code='CAT02';

INSERT INTO vocational_fields (code, name_th, category_id)
SELECT '21602','การออกแบบ', id FROM vocational_categories WHERE code='CAT03';
INSERT INTO vocational_fields (code, name_th, category_id)
SELECT '21606','การถ่ายภาพและมัลติมีเดีย', id FROM vocational_categories WHERE code='CAT03';
INSERT INTO vocational_fields (code, name_th, category_id)
SELECT '21619','ออกแบบนิเทศศิลป์', id FROM vocational_categories WHERE code='CAT03';

INSERT INTO vocational_fields (code, name_th, category_id)
SELECT '21804','แฟชั่นและสิ่งทอ', id FROM vocational_categories WHERE code='CAT04';
INSERT INTO vocational_fields (code, name_th, category_id)
SELECT '21504','อาหารและโภชนาการ', id FROM vocational_categories WHERE code='CAT04';
INSERT INTO vocational_fields (code, name_th, category_id)
SELECT '20406','คหกรรมศาสตร์', id FROM vocational_categories WHERE code='CAT04';

INSERT INTO vocational_fields (code, name_th, category_id)
SELECT '21701','เกษตรศาสตร์', id FROM vocational_categories WHERE code='CAT05';
INSERT INTO vocational_fields (code, name_th, category_id)
SELECT '21709','นวัตกรรมเกษตร', id FROM vocational_categories WHERE code='CAT05';
INSERT INTO vocational_fields (code, name_th, category_id)
SELECT '21715','ประมง', id FROM vocational_categories WHERE code='CAT05';

INSERT INTO vocational_fields (code, name_th, category_id)
SELECT '20701','การโรงแรม', id FROM vocational_categories WHERE code='CAT06';
INSERT INTO vocational_fields (code, name_th, category_id)
SELECT '20702','การท่องเที่ยว', id FROM vocational_categories WHERE code='CAT06';

INSERT INTO vocational_fields (code, name_th, category_id)
SELECT '21801','เทคโนโลยีสิ่งทอ', id FROM vocational_categories WHERE code='CAT07';
INSERT INTO vocational_fields (code, name_th, category_id)
SELECT '21802','เคมีสิ่งทอ', id FROM vocational_categories WHERE code='CAT07';
INSERT INTO vocational_fields (code, name_th, category_id)
SELECT '21803','เทคโนโลยีเครื่องนุ่งห่ม', id FROM vocational_categories WHERE code='CAT07';

INSERT INTO vocational_fields (code, name_th, category_id)
SELECT '21901','เทคโนโลยีสารสนเทศ', id FROM vocational_categories WHERE code='CAT08';
INSERT INTO vocational_fields (code, name_th, category_id)
SELECT '21903','คอมพิวเตอร์โปรแกรมเมอร์', id FROM vocational_categories WHERE code='CAT08';
INSERT INTO vocational_fields (code, name_th, category_id)
SELECT '21906','เทคโนโลยีปัญญาประดิษฐ์', id FROM vocational_categories WHERE code='CAT08';
INSERT INTO vocational_fields (code, name_th, category_id)
SELECT '21907','เทคโนโลยีโลกเสมือนจริง', id FROM vocational_categories WHERE code='CAT08';

INSERT INTO vocational_fields (code, name_th, category_id)
SELECT '21401','โลจิสติกส์', id FROM vocational_categories WHERE code='CAT09';

INSERT INTO vocational_fields (code, name_th, category_id)
SELECT '21302','การจัดการงานบริการสถานพยาบาล', id FROM vocational_categories WHERE code='CAT10';
INSERT INTO vocational_fields (code, name_th, category_id)
SELECT '21303','ธุรกิจการกีฬา', id FROM vocational_categories WHERE code='CAT10';
INSERT INTO vocational_fields (code, name_th, category_id)
SELECT '21305','ธุรกิจเสริมสวย', id FROM vocational_categories WHERE code='CAT10';

INSERT INTO vocational_fields (code, name_th, category_id)
SELECT '22001','อุตสาหกรรมแสงและเสียง', id FROM vocational_categories WHERE code='CAT11';
INSERT INTO vocational_fields (code, name_th, category_id)
SELECT '22002','อุตสาหกรรมดนตรี', id FROM vocational_categories WHERE code='CAT11';

-- Org groups
INSERT INTO org_groups (code, name_th) VALUES
('ACD','ฝ่ายวิชาการ'),
('STD','ฝ่ายพัฒนากิจการนักเรียนนักศึกษา'),
('FIN','ฝ่ายบริหารทรัพยากร'),
('PLA','ฝ่ายแผนงานและความร่วมมือ');

-- Departments
INSERT INTO departments (code, name_th, category_id, org_group_id)
SELECT 'IT','แผนกวิชาเทคโนโลยีสารสนเทศ', id, (SELECT id FROM org_groups WHERE code='ACD')
FROM vocational_categories WHERE code='CAT08';
INSERT INTO departments (code, name_th, category_id, org_group_id)
SELECT 'ME','แผนกวิชาเครื่องกล', id, (SELECT id FROM org_groups WHERE code='ACD')
FROM vocational_categories WHERE code='CAT01';
INSERT INTO departments (code, name_th, category_id, org_group_id)
SELECT 'EL','แผนกวิชาอิเล็กทรอนิกส์', id, (SELECT id FROM org_groups WHERE code='ACD')
FROM vocational_categories WHERE code='CAT01';
INSERT INTO departments (code, name_th, category_id, org_group_id)
SELECT 'ACC','แผนกวิชาการบัญชี', id, (SELECT id FROM org_groups WHERE code='ACD')
FROM vocational_categories WHERE code='CAT02';
INSERT INTO departments (code, name_th, category_id, org_group_id)
SELECT 'MKT','แผนกวิชาการตลาด', id, (SELECT id FROM org_groups WHERE code='ACD')
FROM vocational_categories WHERE code='CAT02';

-- Department <-> Field
INSERT INTO dept_fields (dept_id, field_code)
SELECT d.id, '21901' FROM departments d WHERE d.code='IT';
INSERT INTO dept_fields (dept_id, field_code)
SELECT d.id, '21903' FROM departments d WHERE d.code='IT';
INSERT INTO dept_fields (dept_id, field_code)
SELECT d.id, '20101' FROM departments d WHERE d.code='ME';
INSERT INTO dept_fields (dept_id, field_code)
SELECT d.id, '20105' FROM departments d WHERE d.code='EL';
INSERT INTO dept_fields (dept_id, field_code)
SELECT d.id, '20201' FROM departments d WHERE d.code='ACC';
INSERT INTO dept_fields (dept_id, field_code)
SELECT d.id, '20202' FROM departments d WHERE d.code='MKT';

-- Users (default password for seeded accounts: 12345678)
INSERT INTO users (email, password_hash, name_th, role, department_id, org_group_id, position, phone, must_change_password) VALUES
('admin@ccollege.ac.th', '$2b$10$f6g9QMzpdIjzUyckEbFLIeuSRKEGJdNSu.TZ3tmegQ5ioSop02og6', 'ผู้ดูแลระบบ (งานบุคลากร)', 'admin',
 (SELECT id FROM departments WHERE code='IT'), (SELECT id FROM org_groups WHERE code='ACD'), 'หัวหน้างานบุคลากร', '02-111-0001', 0),
('eva.me@ccollege.ac.th', '$2b$10$ycxCewoT/qjuiZiDb7hfP.aGEnWZu8rMF3UzRO6QgxgIO7lKLsRSm', 'กรรมการประเมินเครื่องกล', 'evaluator',
 (SELECT id FROM departments WHERE code='ME'), (SELECT id FROM org_groups WHERE code='ACD'), 'หัวหน้าแผนกวิชาเครื่องกล', '02-111-0002', 0),
('eva.it@ccollege.ac.th', '$2b$10$rCg8BVUQSVs51Hb/fwctneQcBfIE0RL5dVRm1bcX5CPyGKyRAxFoe', 'กรรมการประเมินไอที', 'evaluator',
 (SELECT id FROM departments WHERE code='IT'), (SELECT id FROM org_groups WHERE code='ACD'), 'หัวหน้าแผนกวิชาเทคโนโลยีสารสนเทศ', '02-111-0003', 0),
('t.it01@ccollege.ac.th', '$2b$10$V0GTPQ/2Ap5r0nzE49FjfOW7xmXuSPQ8m7P81jwKrFFltwCvBXTsy', 'ครูไอที 01', 'evaluatee',
 (SELECT id FROM departments WHERE code='IT'), (SELECT id FROM org_groups WHERE code='ACD'), 'ครู คศ.1', '081-234-5678', 0),
('t.me01@ccollege.ac.th', '$2b$10$gkmAZQmS5GjA3cgHAzZgN.HZzaH4gKeuTkeJnNoAEFT2OyczRibuC', 'ครูเครื่องกล 01', 'evaluatee',
 (SELECT id FROM departments WHERE code='ME'), (SELECT id FROM org_groups WHERE code='ACD'), 'ครูผู้ช่วย', '081-234-5679', 0),
('t.acc01@ccollege.ac.th', '$2b$10$5FALWHRfgaBZC0Az5BAVdeelVK4LgRGyKOmSC0hNI3yU6.PRbCxnW', 'ครูบัญชี 01', 'evaluatee',
 (SELECT id FROM departments WHERE code='ACC'), (SELECT id FROM org_groups WHERE code='ACD'), 'ครู คศ.2', '081-234-5680', 0),
('t.new01@ccollege.ac.th', '$2b$10$V0GTPQ/2Ap5r0nzE49FjfOW7xmXuSPQ8m7P81jwKrFFltwCvBXTsy', 'ครูบรรจุใหม่ 01 (เปลี่ยนรหัสผ่านครั้งแรก)', 'evaluatee',
 (SELECT id FROM departments WHERE code='EL'), (SELECT id FROM org_groups WHERE code='ACD'), 'ครูอัตราจ้าง', '081-234-5681', 1);

-- Periods
INSERT INTO evaluation_periods (code, name_th, buddhist_year, start_date, end_date, is_active)
VALUES ('Y2569','การประเมินครูประจำปีการศึกษา 2569', 2569, '2026-01-01','2027-03-31', 1);

-- Topics
INSERT INTO evaluation_topics (code, title_th, description, weight) VALUES
('TOP1','การจัดการเรียนการสอน','คุณภาพการวางแผนการสอน สื่อการสอน การวัดผล และผลสัมฤทธิ์ของผู้เรียน', 0.30),
('TOP2','การบริหารจัดการชั้นเรียน','การจัดบรรยากาศ กฎระเบียบ การดูแล/ให้คำปรึกษา และกิจกรรมส่งเสริม', 0.20),
('TOP3','การพัฒนาตนเองและพัฒนาวิชาชีพ','การอบรม/สัมมนา งานวิจัย แผนพัฒนาตนเอง และการประเมินตนเอง', 0.30),
('TOP4','ด้านอื่นๆ (PA/ผลงาน/จรรยาบรรณ)','ผลงานตามหน้าที่ จรรยาบรรณ และแบบประเมิน PA', 0.20);

-- Indicators
INSERT INTO indicators (topic_id, code, name_th, description, type, weight, evidence_requirement)
SELECT id,'T1-PLAN','แผนการจัดการเรียนรู้','แผนการสอนสอดคล้องมาตรฐานและตัวชี้วัด','score_1_4',1.00,'ไฟล์ PDF แผนการจัดการเรียนรู้ หรือ URL คลังแผนการสอน'
FROM evaluation_topics WHERE code='TOP1';
INSERT INTO indicators (topic_id, code, name_th, description, type, weight, evidence_requirement)
SELECT id,'T1-MEDIA','สื่อการเรียนรู้','ใบงาน/แบบฝึก/มัลติมีเดียเหมาะสมกับผู้เรียน','score_1_4',1.00,'ไฟล์สื่อการสอน รูปภาพ หรือลิงก์สื่อออนไลน์'
FROM evaluation_topics WHERE code='TOP1';
INSERT INTO indicators (topic_id, code, name_th, description, type, weight, evidence_requirement)
SELECT id,'T1-ASSESS','หลักฐานการวัดและประเมินผล','ข้อสอบ/รูบริก/ชิ้นงาน/บันทึกคะแนน','score_1_4',1.00,'ไฟล์ PDF ข้อสอบ รูบริก หรือบันทึกคะแนน'
FROM evaluation_topics WHERE code='TOP1';
INSERT INTO indicators (topic_id, code, name_th, description, type, weight, evidence_requirement)
SELECT id,'T1-REFLECT','บันทึกหลังการสอน','สะท้อนผลและการปรับปรุงแผนการสอน','yes_no',1.00,'ไฟล์บันทึกหลังการสอนรายสัปดาห์'
FROM evaluation_topics WHERE code='TOP1';
INSERT INTO indicators (topic_id, code, name_th, description, type, weight, evidence_requirement)
SELECT id,'T1-STUWORK','ผลงานนักเรียน','ชิ้นงานแสดงความรู้/ทักษะ/คุณลักษณะ','score_1_4',1.00,'ภาพถ่ายชิ้นงานหรือลิงก์แฟ้มผลงานนักเรียน'
FROM evaluation_topics WHERE code='TOP1';

INSERT INTO indicators (topic_id, code, name_th, description, type, weight, evidence_requirement)
SELECT id,'T2-CHART','แผนภูมิ/ตาราง','แผนผังที่นั่ง กฎห้องเรียน ตารางเวร','yes_no',1.00,'ภาพถ่ายหรือไฟล์ PDF แผนผังห้องเรียน'
FROM evaluation_topics WHERE code='TOP2';
INSERT INTO indicators (topic_id, code, name_th, description, type, weight, evidence_requirement)
SELECT id,'T2-HOMEVISIT','บันทึกการเยี่ยมบ้าน','ร่วมมือผู้ปกครอง/ประสานเครือข่าย','yes_no',1.00,'แบบบันทึกการเยี่ยมบ้านหรือภาพถ่าย'
FROM evaluation_topics WHERE code='TOP2';
INSERT INTO indicators (topic_id, code, name_th, description, type, weight, evidence_requirement)
SELECT id,'T2-COUNSEL','บันทึกการให้คำปรึกษา','ช่วยเหลือนักเรียนเป็นรายบุคคล/กลุ่ม','yes_no',1.00,'แบบบันทึกการให้คำปรึกษานักเรียน'
FROM evaluation_topics WHERE code='TOP2';
INSERT INTO indicators (topic_id, code, name_th, description, type, weight, evidence_requirement)
SELECT id,'T2-ACT','โครงการ/กิจกรรม','กิจกรรมส่งเสริมการเรียนรู้และคุณลักษณะ','score_1_4',1.00,'รายงานโครงการ ภาพกิจกรรม หรือ URL'
FROM evaluation_topics WHERE code='TOP2';

INSERT INTO indicators (topic_id, code, name_th, description, type, weight, evidence_requirement)
SELECT id,'T3-CERT','เกียรติบัตร/วุฒิบัตร','การอบรม/สัมมนา/ศึกษาดูงาน','yes_no',1.00,'ไฟล์สแกนเกียรติบัตร PDF หรือรูปภาพ'
FROM evaluation_topics WHERE code='TOP3';
INSERT INTO indicators (topic_id, code, name_th, description, type, weight, evidence_requirement)
SELECT id,'T3-RESEARCH','เอกสาร/งานวิจัย','วิจัยในชั้นเรียน/ตีพิมพ์/นำเสนอวิชาการ','score_1_4',1.00,'ไฟล์งานวิจัยในชั้นเรียน (PDF)'
FROM evaluation_topics WHERE code='TOP3';
INSERT INTO indicators (topic_id, code, name_th, description, type, weight, evidence_requirement)
SELECT id,'T3-IDP','แผนพัฒนาตนเอง','เป้าหมาย/แนวทางพัฒนาตามสายงาน','yes_no',1.00,'เอกสารแผนพัฒนาตนเอง (IDP)'
FROM evaluation_topics WHERE code='TOP3';
INSERT INTO indicators (topic_id, code, name_th, description, type, weight, evidence_requirement)
SELECT id,'T3-SELFASSESS','ผลการประเมินตนเอง','แบบประเมินตนเองตามแบบของสถานศึกษา','yes_no',1.00,'แบบประเมินตนเอง PDF'
FROM evaluation_topics WHERE code='TOP3';
INSERT INTO indicators (topic_id, code, name_th, description, type, weight, evidence_requirement)
SELECT id,'T3-SCHOOLPART','มีส่วนร่วมกิจกรรมโรงเรียน','เข้าร่วมประชุม/กิจกรรมวันสำคัญ/โครงการ','score_1_4',1.00,'ภาพถ่ายหรือคำสั่งปฏิบัติหน้าที่'
FROM evaluation_topics WHERE code='TOP3';

INSERT INTO indicators (topic_id, code, name_th, description, type, weight, evidence_requirement)
SELECT id,'T4-PA','แบบประเมิน PA','แบบข้อตกลงในการพัฒนางาน (PA)','yes_no',1.00,'ไฟล์ข้อตกลง PA (PDF)'
FROM evaluation_topics WHERE code='TOP4';
INSERT INTO indicators (topic_id, code, name_th, description, type, weight, evidence_requirement)
SELECT id,'T4-WORK','ผลงานที่เกิดจากหน้าที่','ผลงานตามภาระงานที่ได้รับมอบหมาย','score_1_4',1.00,'สรุปรายงานผลงานตามหน้าที่ PDF หรือ URL'
FROM evaluation_topics WHERE code='TOP4';
INSERT INTO indicators (topic_id, code, name_th, description, type, weight, evidence_requirement)
SELECT id,'T4-ETHICS','จรรยาบรรณวิชาชีพ','หลักฐานการปฏิบัติตามจรรยาบรรณครู','yes_no',1.00,'หลักฐานหรือหนังสือรับรองจรรยาบรรณ'
FROM evaluation_topics WHERE code='TOP4';

-- Evidence types
INSERT INTO evidence_types (code, name_th, description) VALUES
('E-PLAN','แผนการจัดการเรียนรู้','แผนการสอนตามมาตรฐาน/ตัวชี้วัด'),
('E-MEDIA','สื่อการเรียนรู้','ใบงาน/แบบฝึก/มัลติมีเดีย'),
('E-ASSESS','หลักฐานการวัดและประเมินผล','ข้อสอบ/รูบริก/บันทึกคะแนน'),
('E-REFLECT','บันทึกหลังการสอน','สรุปผล-ข้อเสนอแนะ-ปรับปรุง'),
('E-STUWORK','ผลงานนักเรียน','ชิ้นงาน/แฟ้มสะสมผลงาน'),
('E-CHART','แผนภูมิ/กฎ/ตารางเวร','เอกสารการจัดชั้นเรียน'),
('E-HOMEVISIT','บันทึกการเยี่ยมบ้าน','หลักฐานการเยี่ยมบ้าน/ประสานผู้ปกครอง'),
('E-COUNSEL','บันทึกการให้คำปรึกษา','แบบบันทึก/รายงานกรณี'),
('E-ACT','โครงการ/กิจกรรม','เอกสาร/ภาพกิจกรรม/รายงานผล'),
('E-CERT','เกียรติบัตร/วุฒิบัตร','เอกสารการอบรม/สัมมนา'),
('E-RESEARCH','งานวิจัย/บทความ','เอกสารวิชาการ/นำเสนอผลงาน'),
('E-IDP','แผนพัฒนาตนเอง','เอกสารเป้าหมาย/แผนพัฒนา'),
('E-SELFASSESS','ผลการประเมินตนเอง','แบบฟอร์มประเมินตนเอง'),
('E-PA','แบบประเมิน PA','เอกสารข้อตกลงฯ'),
('E-WORK','ผลงานตามหน้าที่','หลักฐานผลงาน/รายงาน'),
('E-ETHICS','จรรยาบรรณวิชาชีพ','หลักฐานการปฏิบัติตามจรรยาบรรณ');

-- Indicator <-> Evidence mapping
INSERT INTO indicator_evidence SELECT (SELECT id FROM indicators WHERE code='T1-PLAN'), (SELECT id FROM evidence_types WHERE code='E-PLAN');
INSERT INTO indicator_evidence SELECT (SELECT id FROM indicators WHERE code='T1-MEDIA'), (SELECT id FROM evidence_types WHERE code='E-MEDIA');
INSERT INTO indicator_evidence SELECT (SELECT id FROM indicators WHERE code='T1-ASSESS'), (SELECT id FROM evidence_types WHERE code='E-ASSESS');
INSERT INTO indicator_evidence SELECT (SELECT id FROM indicators WHERE code='T1-REFLECT'), (SELECT id FROM evidence_types WHERE code='E-REFLECT');
INSERT INTO indicator_evidence SELECT (SELECT id FROM indicators WHERE code='T1-STUWORK'), (SELECT id FROM evidence_types WHERE code='E-STUWORK');

INSERT INTO indicator_evidence SELECT (SELECT id FROM indicators WHERE code='T2-CHART'), (SELECT id FROM evidence_types WHERE code='E-CHART');
INSERT INTO indicator_evidence SELECT (SELECT id FROM indicators WHERE code='T2-HOMEVISIT'), (SELECT id FROM evidence_types WHERE code='E-HOMEVISIT');
INSERT INTO indicator_evidence SELECT (SELECT id FROM indicators WHERE code='T2-COUNSEL'), (SELECT id FROM evidence_types WHERE code='E-COUNSEL');
INSERT INTO indicator_evidence SELECT (SELECT id FROM indicators WHERE code='T2-ACT'), (SELECT id FROM evidence_types WHERE code='E-ACT');

INSERT INTO indicator_evidence SELECT (SELECT id FROM indicators WHERE code='T3-CERT'), (SELECT id FROM evidence_types WHERE code='E-CERT');
INSERT INTO indicator_evidence SELECT (SELECT id FROM indicators WHERE code='T3-RESEARCH'), (SELECT id FROM evidence_types WHERE code='E-RESEARCH');
INSERT INTO indicator_evidence SELECT (SELECT id FROM indicators WHERE code='T3-IDP'), (SELECT id FROM evidence_types WHERE code='E-IDP');
INSERT INTO indicator_evidence SELECT (SELECT id FROM indicators WHERE code='T3-SELFASSESS'), (SELECT id FROM evidence_types WHERE code='E-SELFASSESS');
INSERT INTO indicator_evidence SELECT (SELECT id FROM indicators WHERE code='T3-SCHOOLPART'), (SELECT id FROM evidence_types WHERE code='E-ACT');

INSERT INTO indicator_evidence SELECT (SELECT id FROM indicators WHERE code='T4-PA'), (SELECT id FROM evidence_types WHERE code='E-PA');
INSERT INTO indicator_evidence SELECT (SELECT id FROM indicators WHERE code='T4-WORK'), (SELECT id FROM evidence_types WHERE code='E-WORK');
INSERT INTO indicator_evidence SELECT (SELECT id FROM indicators WHERE code='T4-ETHICS'), (SELECT id FROM evidence_types WHERE code='E-ETHICS');

-- Assignments (with committee_role chair / member and tracking status)
INSERT INTO assignments (period_id, evaluator_id, evaluatee_id, dept_id, committee_role, status, overall_comment)
VALUES
((SELECT id FROM evaluation_periods WHERE code='Y2569'),
 (SELECT id FROM users WHERE email='eva.it@ccollege.ac.th'),
 (SELECT id FROM users WHERE email='t.it01@ccollege.ac.th'),
 (SELECT id FROM departments WHERE code='IT'),
 'chair', 'draft', 'อยู่ระหว่างตรวจสอบเอกสารประกอบการประเมิน'),
((SELECT id FROM evaluation_periods WHERE code='Y2569'),
 (SELECT id FROM users WHERE email='eva.me@ccollege.ac.th'),
 (SELECT id FROM users WHERE email='t.it01@ccollege.ac.th'),
 (SELECT id FROM departments WHERE code='IT'),
 'member', 'not_started', NULL),
((SELECT id FROM evaluation_periods WHERE code='Y2569'),
 (SELECT id FROM users WHERE email='eva.me@ccollege.ac.th'),
 (SELECT id FROM users WHERE email='t.me01@ccollege.ac.th'),
 (SELECT id FROM departments WHERE code='ME'),
 'chair', 'not_started', NULL),
((SELECT id FROM evaluation_periods WHERE code='Y2569'),
 (SELECT id FROM users WHERE email='eva.it@ccollege.ac.th'),
 (SELECT id FROM users WHERE email='t.acc01@ccollege.ac.th'),
 (SELECT id FROM departments WHERE code='ACC'),
 'chair', 'not_started', NULL);

-- Multiple detail items per indicator for t.it01 (5.2.3)
INSERT INTO evaluatee_details (period_id, evaluatee_id, indicator_id, title, description, work_date)
SELECT p.id, u.id, i.id,
  'แผนการจัดการเรียนรู้รายวิชา การเขียนโปรแกรมเว็บ',
  'จัดทำแผนการสอนครบ 18 สัปดาห์ สอดคล้องสมรรถนะรายวิชา ปวช.',
  '2026-05-15'
FROM evaluation_periods p
JOIN users u ON u.email='t.it01@ccollege.ac.th'
JOIN indicators i ON i.code='T1-PLAN'
WHERE p.code='Y2569';

INSERT INTO evaluatee_details (period_id, evaluatee_id, indicator_id, title, description, work_date)
SELECT p.id, u.id, i.id,
  'แผนการจัดการเรียนรู้รายวิชา ฐานข้อมูลเบื้องต้น',
  'ปรับปรุงแผนการสอนเชิงรุก (Active Learning) พร้อมแบบประเมินทักษะ',
  '2026-06-02'
FROM evaluation_periods p
JOIN users u ON u.email='t.it01@ccollege.ac.th'
JOIN indicators i ON i.code='T1-PLAN'
WHERE p.code='Y2569';

INSERT INTO evaluatee_details (period_id, evaluatee_id, indicator_id, title, description, work_date)
SELECT p.id, u.id, i.id,
  'ชุดสื่อการสอนมัลติมีเดียและแบบฝึกปฏิบัติ Node.js',
  'จัดทำวิดีโอสาธิตและใบงานปฏิบัติการจำนวน 10 ใบงาน',
  '2026-06-20'
FROM evaluation_periods p
JOIN users u ON u.email='t.it01@ccollege.ac.th'
JOIN indicators i ON i.code='T1-MEDIA'
WHERE p.code='Y2569';

-- Self evaluations for t.it01
INSERT INTO self_evaluations (period_id, evaluatee_id, topic_id, indicator_id, score, value_yes_no, note)
SELECT p.id, u.id, t.id, i.id, 4.00, NULL, 'จัดทำแผนครบทุกรายวิชาและปรับปรุงตามผลสะท้อน'
FROM evaluation_periods p
JOIN users u ON u.email='t.it01@ccollege.ac.th'
JOIN evaluation_topics t ON t.code='TOP1'
JOIN indicators i ON i.code='T1-PLAN'
WHERE p.code='Y2569';

INSERT INTO self_evaluations (period_id, evaluatee_id, topic_id, indicator_id, score, value_yes_no, note)
SELECT p.id, u.id, t.id, i.id, 3.00, NULL, 'มีสื่อใบงานและแบบฝึกหัดครบตามหน่วยการเรียนรู้'
FROM evaluation_periods p
JOIN users u ON u.email='t.it01@ccollege.ac.th'
JOIN evaluation_topics t ON t.code='TOP1'
JOIN indicators i ON i.code='T1-MEDIA'
WHERE p.code='Y2569';

INSERT INTO self_evaluations (period_id, evaluatee_id, topic_id, indicator_id, score, value_yes_no, note)
SELECT p.id, u.id, t.id, i.id, NULL, 1, 'บันทึกหลังสอนครบทุกสัปดาห์'
FROM evaluation_periods p
JOIN users u ON u.email='t.it01@ccollege.ac.th'
JOIN evaluation_topics t ON t.code='TOP1'
JOIN indicators i ON i.code='T1-REFLECT'
WHERE p.code='Y2569';

-- Bootstrap sample evaluator draft results
INSERT INTO evaluation_results (period_id, evaluatee_id, evaluator_id, topic_id, indicator_id, score, value_yes_no, notes, status)
SELECT p.id, u_evale.id, u_evalr.id, t.id, i.id, 4.00, NULL, 'แผนการสอนชัดเจน ครอบคลุมสมรรถนะ', 'draft'
FROM evaluation_periods p
JOIN users u_evale ON u_evale.email='t.it01@ccollege.ac.th'
JOIN users u_evalr ON u_evalr.email='eva.it@ccollege.ac.th'
JOIN evaluation_topics t ON t.code='TOP1'
JOIN indicators i ON i.code='T1-PLAN'
WHERE p.code='Y2569';

INSERT INTO evaluation_results (period_id, evaluatee_id, evaluator_id, topic_id, indicator_id, score, value_yes_no, notes, status)
SELECT p.id, u_evale.id, u_evalr.id, t.id, i.id, 3.00, NULL, 'สื่อการสอนครบถ้วน เหมาะกับผู้เรียน', 'draft'
FROM evaluation_periods p
JOIN users u_evale ON u_evale.email='t.it01@ccollege.ac.th'
JOIN users u_evalr ON u_evalr.email='eva.it@ccollege.ac.th'
JOIN evaluation_topics t ON t.code='TOP1'
JOIN indicators i ON i.code='T1-MEDIA'
WHERE p.code='Y2569';

-- Example URL attachment for t.it01
INSERT INTO attachments (period_id, evaluatee_id, indicator_id, evidence_type_id, source_type, file_name, external_url)
SELECT (SELECT id FROM evaluation_periods WHERE code='Y2569'),
       (SELECT id FROM users WHERE email='t.it01@ccollege.ac.th'),
       (SELECT id FROM indicators WHERE code='T1-PLAN'),
       (SELECT id FROM evidence_types WHERE code='E-PLAN'),
       'url',
       'คลังแผนการสอนออนไลน์ (Google Drive)',
       'https://drive.google.com/example-lesson-plan-it01';

-- View
CREATE OR REPLACE VIEW v_evidence_progress AS
SELECT
  u.name_th AS evaluatee_name,
  d.name_th AS dept_name,
  p.buddhist_year,
  t.title_th AS topic_title,
  i.code AS indicator_code,
  i.name_th AS indicator_name,
  COUNT(a.id) AS files_uploaded
FROM users u
JOIN departments d ON d.id = u.department_id
JOIN assignments s ON s.evaluatee_id = u.id
JOIN evaluation_periods p ON p.id = s.period_id AND p.is_active = 1
JOIN indicators i ON 1=1
JOIN evaluation_topics t ON t.id = i.topic_id
LEFT JOIN attachments a
  ON a.indicator_id = i.id
 AND a.evaluatee_id = u.id
 AND a.period_id = p.id
WHERE u.role = 'evaluatee'
GROUP BY u.name_th, d.name_th, p.buddhist_year, t.title_th, i.code, i.name_th
ORDER BY u.name_th, t.title_th, i.code;
