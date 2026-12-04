<template>
  <AppLayout>
    <div v-if="loading" class="py-16 text-center text-slate-500 text-sm">กำลังโหลดข้อมูล Dashboard...</div>

    <div v-else class="space-y-6">
      <!-- Period Banner -->
      <div class="rounded-2xl bg-gradient-to-r from-indigo-600 to-sky-600 text-white p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div class="text-xs uppercase tracking-wider text-indigo-100 font-semibold">รอบการประเมินปัจจุบัน</div>
          <h2 class="text-xl font-bold mt-1">{{ dashboard?.period?.name_th || 'ยังไม่มีรอบการประเมิน' }}</h2>
          <p v-if="dashboard?.period" class="text-xs text-indigo-100 mt-1">
            รหัส {{ dashboard.period.code }} | พ.ศ. {{ dashboard.period.buddhist_year }} |
            {{ dashboard.period.start_date?.slice(0, 10) }} ถึง {{ dashboard.period.end_date?.slice(0, 10) }}
          </p>
        </div>
        <div class="flex items-center gap-2">
          <span
            class="px-3 py-1 rounded-full text-xs font-semibold"
            :class="dashboard?.period?.is_active ? 'bg-emerald-400/20 text-emerald-50 border border-emerald-200/40' : 'bg-rose-400/20 text-rose-50'"
          >
            {{ dashboard?.period?.is_active ? 'เปิดระบบรับการประเมิน' : 'ปิดระบบแล้ว' }}
          </span>
        </div>
      </div>

      <!-- KPI Cards -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs">
          <div class="flex items-center justify-between">
            <span class="text-xs font-medium text-slate-500">ผู้รับการประเมินทั้งหมด</span>
            <Users class="w-4 h-4 text-indigo-600" />
          </div>
          <div class="text-2xl font-bold text-slate-800 mt-2">{{ dashboard?.kpis?.total_evaluatees || 0 }} คน</div>
          <div class="text-xs text-slate-500 mt-1">ความคืบหน้าเฉลี่ย {{ dashboard?.kpis?.average_self_progress || 0 }}%</div>
        </div>

        <div class="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs">
          <div class="flex items-center justify-between">
            <span class="text-xs font-medium text-slate-500">กรรมการผู้ประเมิน</span>
            <UserCheck class="w-4 h-4 text-sky-600" />
          </div>
          <div class="text-2xl font-bold text-slate-800 mt-2">{{ dashboard?.kpis?.total_evaluators || 0 }} คน</div>
          <div class="text-xs text-slate-500 mt-1">มอบหมายทั้งหมด {{ dashboard?.kpis?.total_assignments || 0 }} รายการ</div>
        </div>

        <div class="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs">
          <div class="flex items-center justify-between">
            <span class="text-xs font-medium text-slate-500">ค่าเฉลี่ยคะแนนประเมิน</span>
            <Award class="w-4 h-4 text-emerald-600" />
          </div>
          <div class="text-2xl font-bold text-emerald-600 mt-2">{{ dashboard?.kpis?.average_score || 0 }}%</div>
          <div class="text-xs text-slate-500 mt-1">ยืนยันผลแล้ว {{ dashboard?.kpis?.submitted_evaluations || 0 }} รายการ</div>
        </div>

        <div class="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs">
          <div class="flex items-center justify-between">
            <span class="text-xs font-medium text-slate-500">หลักฐานที่แนบในระบบ</span>
            <FileCheck2 class="w-4 h-4 text-amber-600" />
          </div>
          <div class="text-2xl font-bold text-slate-800 mt-2">{{ dashboard?.kpis?.total_attachments || 0 }} รายการ</div>
          <div class="text-xs text-slate-500 mt-1">ไฟล์เอกสารและลิงก์ URL</div>
        </div>
      </div>

      <!-- Charts & Status Grid -->
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <!-- Department breakdown bar chart -->
        <div class="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <h3 class="text-sm font-bold text-slate-800 mb-4">สถิติความคืบหน้าและคะแนนเฉลี่ยแยกตามแผนกวิชา</h3>
          <div class="space-y-4">
            <div v-for="dept in dashboard?.department_breakdown || []" :key="dept.id" class="space-y-1.5">
              <div class="flex items-center justify-between text-xs">
                <span class="font-semibold text-slate-700">{{ dept.name_th }}</span>
                <span class="text-slate-500">
                  ประเมินแล้ว {{ dept.submitted_count }}/{{ dept.assignment_count }} |
                  เฉลี่ย <strong class="text-indigo-600">{{ dept.average_score }}%</strong>
                </span>
              </div>
              <div class="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  class="h-full bg-indigo-600 rounded-full transition-all duration-500"
                  :style="{ width: `${Math.min(100, dept.completion_percent)}%` }"
                ></div>
              </div>
            </div>
          </div>
        </div>

        <!-- Evaluator status summary -->
        <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between">
          <div>
            <h3 class="text-sm font-bold text-slate-800 mb-4">สถานะการประเมินของกรรมการ</h3>
            <div class="space-y-3">
              <div class="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200">
                <span class="text-xs font-medium text-slate-700">ยังไม่ประเมิน</span>
                <span class="px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-200 text-slate-700">
                  {{ dashboard?.status_counts?.not_started || 0 }}
                </span>
              </div>
              <div class="flex items-center justify-between p-3 rounded-xl bg-amber-50 border border-amber-200">
                <span class="text-xs font-medium text-amber-800">ประเมินและบันทึกร่างคะแนน</span>
                <span class="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-200 text-amber-900">
                  {{ dashboard?.status_counts?.draft || 0 }}
                </span>
              </div>
              <div class="flex items-center justify-between p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                <span class="text-xs font-medium text-emerald-800">ยืนยันผลการประเมินแล้ว</span>
                <span class="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-200 text-emerald-900">
                  {{ dashboard?.status_counts?.submitted || 0 }}
                </span>
              </div>
            </div>
          </div>

          <!-- Quick Action by Role -->
          <div class="mt-6 pt-4 border-t border-slate-100">
            <router-link
              v-if="auth.role === 'admin'"
              to="/hr/reports"
              class="block w-full text-center py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
            >
              ดูรายงานและติดตามผลทั้งหมด
            </router-link>
            <router-link
              v-else-if="auth.role === 'evaluatee'"
              to="/evaluatee/workspace"
              class="block w-full text-center py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
            >
              ไปยังหน้าบันทึกข้อมูลและหลักฐาน
            </router-link>
            <router-link
              v-else
              to="/evaluator/assignments"
              class="block w-full text-center py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
            >
              ไปยังรายชื่อผู้รับการประเมิน
            </router-link>
          </div>
        </div>
      </div>
    </div>
  </AppLayout>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { Users, UserCheck, Award, FileCheck2 } from 'lucide-vue-next';
import AppLayout from '../components/AppLayout.vue';
import api, { getApiError } from '../services/api';
import { useAuthStore } from '../stores/auth';
import { useToast } from '../composables/useToast';

const auth = useAuthStore();
const toast = useToast();
const loading = ref(true);
const dashboard = ref(null);

onMounted(async () => {
  try {
    const { data } = await api.get('/api/reports/dashboard');
    dashboard.value = data.data;
  } catch (err) {
    toast.error(getApiError(err, 'โหลดข้อมูล Dashboard ไม่สำเร็จ'));
  } finally {
    loading.value = false;
  }
});
</script>
