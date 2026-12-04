import { createRouter, createWebHistory } from 'vue-router';
import { useAuthStore } from '../stores/auth';

import LoginView from '../views/LoginView.vue';
import RegisterView from '../views/RegisterView.vue';
import ChangePasswordView from '../views/ChangePasswordView.vue';
import DashboardView from '../views/DashboardView.vue';
import IndividualReportView from '../views/IndividualReportView.vue';

import PeriodsView from '../views/hr/PeriodsView.vue';
import TopicsIndicatorsView from '../views/hr/TopicsIndicatorsView.vue';
import UsersView from '../views/hr/UsersView.vue';
import AssignmentsView from '../views/hr/AssignmentsView.vue';
import TrackingReportsView from '../views/hr/TrackingReportsView.vue';
import BackupRestoreView from '../views/hr/BackupRestoreView.vue';

import ProfileView from '../views/evaluatee/ProfileView.vue';
import EvaluationWorkspaceView from '../views/evaluatee/EvaluationWorkspaceView.vue';
import MyReportView from '../views/evaluatee/MyReportView.vue';

import AssignedListView from '../views/evaluator/AssignedListView.vue';
import AssessEvaluateeView from '../views/evaluator/AssessEvaluateeView.vue';

const routes = [
  { path: '/', redirect: '/dashboard' },
  { path: '/login', component: LoginView, meta: { public: true, title: 'เข้าสู่ระบบ' } },
  { path: '/register', component: RegisterView, meta: { public: true, title: 'ลงทะเบียนผู้รับการประเมิน' } },
  { path: '/change-password', component: ChangePasswordView, meta: { title: 'เปลี่ยนรหัสผ่าน' } },
  { path: '/dashboard', component: DashboardView, meta: { title: 'ภาพรวมระบบ (Dashboard)' } },
  { path: '/reports/individual/:id', component: IndividualReportView, meta: { title: 'รายงานผลการประเมินรายบุคคล' } },

  // HR / Admin
  { path: '/hr/periods', component: PeriodsView, meta: { roles: ['admin'], title: 'กำหนดช่วงเวลาเปิด-ปิดระบบประเมิน' } },
  { path: '/hr/topics', component: TopicsIndicatorsView, meta: { roles: ['admin'], title: 'จัดการหัวข้อและตัวชี้วัด' } },
  { path: '/hr/users', component: UsersView, meta: { roles: ['admin'], title: 'จัดการผู้รับการประเมินและกรรมการ' } },
  { path: '/hr/assignments', component: AssignmentsView, meta: { roles: ['admin'], title: 'มอบหมายกรรมการผู้ประเมิน' } },
  { path: '/hr/reports', component: TrackingReportsView, meta: { roles: ['admin'], title: 'ติดตามสถานะและรายงานผลการประเมิน' } },
  { path: '/hr/backup', component: BackupRestoreView, meta: { roles: ['admin'], title: 'สำรองและกู้คืนข้อมูลระบบ' } },

  // Evaluatee
  { path: '/evaluatee/profile', component: ProfileView, meta: { roles: ['evaluatee'], title: 'ข้อมูลส่วนตัว' } },
  { path: '/evaluatee/workspace', component: EvaluationWorkspaceView, meta: { roles: ['evaluatee'], title: 'บันทึกข้อมูล หลักฐาน และประเมินตนเอง' } },
  { path: '/evaluatee/report', component: MyReportView, meta: { roles: ['evaluatee'], title: 'ผลการประเมินและส่งออก PDF' } },

  // Evaluator
  { path: '/evaluator/assignments', component: AssignedListView, meta: { roles: ['evaluator', 'admin'], title: 'รายชื่อผู้รับการประเมินที่ต้องประเมิน' } },
  { path: '/evaluator/assess/:assignmentId', component: AssessEvaluateeView, meta: { roles: ['evaluator', 'admin'], title: 'แบบประเมินบุคลากรสำหรับกรรมการ' } },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

router.beforeEach((to) => {
  const auth = useAuthStore();

  if (to.meta?.public) {
    if (auth.isAuthenticated && (to.path === '/login' || to.path === '/register')) {
      return auth.mustChangePassword ? '/change-password' : '/dashboard';
    }
    return true;
  }

  if (!auth.isAuthenticated) {
    return '/login';
  }

  // Requirement 5.2.1: Force password change on first login
  if (auth.mustChangePassword && to.path !== '/change-password') {
    return '/change-password';
  }

  if (to.meta?.roles && !to.meta.roles.includes(auth.role)) {
    return '/dashboard';
  }

  return true;
});

export default router;
