<template>
  <AppLayout>
    <div class="space-y-6">
      <!-- Top Controls -->
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap gap-2">
          <button
            @click="activeTab = 'committee'"
            class="px-4 py-2 rounded-xl text-xs font-semibold transition"
            :class="activeTab === 'committee' ? 'bg-indigo-600 text-white' : 'bg-white border border-slate-200 text-slate-700'"
          >
            ติดตามสถานะและสรุปผลรายกรรมการ
          </button>
          <button
            @click="activeTab = 'progress'"
            class="px-4 py-2 rounded-xl text-xs font-semibold transition"
            :class="activeTab === 'progress' ? 'bg-indigo-600 text-white' : 'bg-white border border-slate-200 text-slate-700'"
          >
            ค่าร้อยละการบันทึกข้อมูลผู้รับการประเมิน
          </button>
        </div>

        <button
          @click="downloadCsv"
          class="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
        >
          <Download class="w-4 h-4" />
          <span>ส่งออกรายงาน CSV</span>
        </button>
      </div>

      <!-- Tab 1: Committee Summary & Tracking -->
      <div v-if="activeTab === 'committee'" class="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div class="overflow-x-auto">
          <table class="w-full text-xs">
            <thead class="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th class="px-4 py-3 text-left">กรรมการผู้ประเมิน</th>
                <th class="px-4 py-3 text-center">บทบาท</th>
                <th class="px-4 py-3 text-left">ผู้รับการประเมิน</th>
                <th class="px-4 py-3 text-left">แผนกวิชา</th>
                <th class="px-4 py-3 text-center">สถานะการประเมิน</th>
                <th class="px-4 py-3 text-center">ตัวชี้วัดที่ให้คะแนน</th>
                <th class="px-4 py-3 text-center">คะแนนรวม</th>
                <th class="px-4 py-3 text-right">รายงานรายบุคคล</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr v-for="row in committeeItems" :key="row.assignment_id" class="hover:bg-slate-50">
                <td class="px-4 py-3 font-semibold text-slate-800">{{ row.evaluator_name }}</td>
                <td class="px-4 py-3 text-center">
                  <span class="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">
                    {{ row.committee_role === 'chair' ? 'ประธาน' : 'กรรมการร่วม' }}
                  </span>
                </td>
                <td class="px-4 py-3 font-medium text-slate-800">{{ row.evaluatee_name }}</td>
                <td class="px-4 py-3 text-slate-600">{{ row.department_name || '-' }}</td>
                <td class="px-4 py-3 text-center">
                  <span class="px-2.5 py-0.5 rounded-full font-semibold" :class="statusClass(row.status)">
                    {{ statusText(row.status) }}
                  </span>
                </td>
                <td class="px-4 py-3 text-center">{{ row.scored_indicators }} / {{ row.total_indicators }}</td>
                <td class="px-4 py-3 text-center font-bold text-indigo-700">
                  {{ row.percent }}%
                  <span class="block text-[10px] font-normal text-slate-500">({{ row.grade_label }})</span>
                </td>
                <td class="px-4 py-3 text-right">
                  <router-link :to="`/reports/individual/${row.evaluatee_id}`" class="font-semibold text-indigo-600 hover:underline">
                    เปิดรายงาน →
                  </router-link>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Tab 2: Evaluatee Completion % -->
      <div v-if="activeTab === 'progress'" class="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div class="overflow-x-auto">
          <table class="w-full text-xs">
            <thead class="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th class="px-4 py-3 text-left">ผู้รับการประเมิน</th>
                <th class="px-4 py-3 text-left">แผนกวิชา</th>
                <th class="px-4 py-3 text-center">ตัวชี้วัดที่สมบูรณ์</th>
                <th class="px-4 py-3 text-left w-56">ร้อยละความคืบหน้า</th>
                <th class="px-4 py-3 text-center">รายละเอียด / หลักฐาน</th>
                <th class="px-4 py-3 text-center">กรรมการส่งผลแล้ว</th>
                <th class="px-4 py-3 text-right">รายงานรายบุคคล</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr v-for="ev in progressItems" :key="ev.evaluatee_id" class="hover:bg-slate-50">
                <td class="px-4 py-3 font-semibold text-slate-800">
                  <div>{{ ev.name_th }}</div>
                  <div class="text-[11px] font-normal text-slate-400">{{ ev.email }}</div>
                </td>
                <td class="px-4 py-3 text-slate-600">{{ ev.department_name || '-' }}</td>
                <td class="px-4 py-3 text-center">{{ ev.completed_indicators }} / {{ ev.total_indicators }}</td>
                <td class="px-4 py-3">
                  <div class="flex items-center gap-2">
                    <div class="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div class="h-full bg-emerald-600 rounded-full" :style="{ width: `${ev.progress_percent}%` }"></div>
                    </div>
                    <span class="font-bold text-slate-700 w-12 text-right">{{ ev.progress_percent }}%</span>
                  </div>
                </td>
                <td class="px-4 py-3 text-center">{{ ev.details_count }} / {{ ev.attachments_count }}</td>
                <td class="px-4 py-3 text-center">{{ ev.submitted_evaluators }} / {{ ev.assigned_evaluators }}</td>
                <td class="px-4 py-3 text-right">
                  <router-link :to="`/reports/individual/${ev.evaluatee_id}`" class="font-semibold text-indigo-600 hover:underline">
                    เปิดรายงาน →
                  </router-link>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </AppLayout>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { Download } from 'lucide-vue-next';
import AppLayout from '../../components/AppLayout.vue';
import api, { getApiError } from '../../services/api';
import { useToast } from '../../composables/useToast';

const toast = useToast();
const activeTab = ref('committee');
const committeeItems = ref([]);
const progressItems = ref([]);

onMounted(async () => {
  try {
    const [cRes, pRes] = await Promise.all([
      api.get('/api/reports/committee-summary'),
      api.get('/api/reports/evaluatee-progress'),
    ]);
    committeeItems.value = cRes.data.items || [];
    progressItems.value = pRes.data.items || [];
  } catch (err) {
    toast.error(getApiError(err));
  }
});

function statusText(s) {
  if (s === 'submitted') return 'ยืนยันผลการประเมินแล้ว';
  if (s === 'draft') return 'ประเมินและบันทึกร่างคะแนน';
  return 'ยังไม่ได้ประเมิน';
}

function statusClass(s) {
  if (s === 'submitted') return 'bg-emerald-100 text-emerald-800';
  if (s === 'draft') return 'bg-amber-100 text-amber-800';
  return 'bg-slate-100 text-slate-700';
}

async function downloadCsv() {
  try {
    const res = await api.get('/api/reports/export/csv', { responseType: 'blob' });
    const url = URL.createObjectURL(res.data);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'pes-evaluation-report.csv';
    a.click();
    URL.revokeObjectURL(url);
    toast.success('ส่งออกไฟล์ CSV เรียบร้อยแล้ว');
  } catch (err) {
    toast.error(getApiError(err));
  }
}
</script>
