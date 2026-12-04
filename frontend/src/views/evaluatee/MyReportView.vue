<template>
  <AppLayout>
    <div class="space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-3 no-print">
        <div>
          <h2 class="text-base font-bold text-slate-800">ผลการประเมินตนเอง ความคิดเห็นกรรมการ และส่งออก PDF</h2>
          <p class="text-xs text-slate-500">ตรวจสอบความเห็นของกรรมการที่ประเมินตนเอง และกดพิมพ์เป็น PDF</p>
        </div>
        <button
          @click="printPdf"
          class="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
        >
          <Printer class="w-4 h-4" />
          <span>Export เป็นไฟล์ PDF</span>
        </button>
      </div>

      <div v-if="loading" class="py-12 text-center text-slate-500 text-sm">กำลังโหลดข้อมูล...</div>

      <div v-else-if="report" class="print-area bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
        <div class="border-b border-slate-200 pb-4 text-center">
          <h2 class="text-xl font-bold text-slate-900">รายงานผลการประเมินบุคลากร</h2>
          <p class="text-sm text-slate-600 mt-1">{{ report.period?.name_th }}</p>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm bg-slate-50 rounded-xl p-4 border border-slate-200">
          <div><span class="text-slate-500">ผู้รับการประเมิน:</span> <strong>{{ report.evaluatee?.name_th }}</strong></div>
          <div><span class="text-slate-500">แผนกวิชา:</span> {{ report.evaluatee?.department_name || '-' }}</div>
          <div><span class="text-slate-500">คะแนนประเมินตนเอง:</span> <strong>{{ report.self_summary?.percent || 0 }}%</strong></div>
          <div>
            <span class="text-slate-500">ผลประเมินจากกรรมการ:</span>
            <strong class="text-indigo-700">
              {{ report.final_score !== null ? `${report.final_score}% (${report.final_grade})` : 'รอการยืนยันผลจากกรรมการ' }}
            </strong>
          </div>
        </div>

        <!-- Committee feedback (5.2.9) -->
        <div class="space-y-3">
          <h3 class="text-sm font-bold text-slate-800">ความคิดเห็นของกรรมการผู้ประเมิน</h3>
          <div v-if="report.committee_evaluations.length === 0" class="text-xs text-slate-500">
            ยังไม่มีกรรมการที่ได้รับมอบหมายในรอบนี้
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div v-for="c in report.committee_evaluations" :key="c.id" class="rounded-xl border border-slate-200 p-4 bg-slate-50/50 space-y-2">
              <div class="flex items-center justify-between">
                <div class="text-sm font-bold text-slate-800">{{ c.evaluator_name }}</div>
                <span class="text-xs font-semibold px-2 py-0.5 rounded bg-indigo-100 text-indigo-800">
                  {{ c.committee_role === 'chair' ? 'ประธาน' : 'กรรมการร่วม' }}
                </span>
              </div>
              <div class="text-xs text-slate-600">
                สถานะ: {{ c.status === 'submitted' ? 'ยืนยันผลแล้ว' : c.status === 'draft' ? 'อยู่ระหว่างประเมิน' : 'ยังไม่ประเมิน' }} |
                คะแนน: <strong>{{ c.summary?.percent || 0 }}%</strong>
              </div>
              <div class="text-xs text-slate-700 bg-white p-3 rounded-lg border border-slate-200">
                {{ c.overall_comment || 'ยังไม่มีความคิดเห็นสรุป' }}
              </div>
              <img v-if="c.signature_url" :src="c.signature_url" alt="ลายเซ็น" class="h-14 bg-white border border-slate-200 rounded p-1" />
            </div>
          </div>
        </div>

        <!-- Score breakdown table -->
        <div class="overflow-x-auto">
          <table class="w-full text-xs border-collapse border border-slate-200">
            <thead>
              <tr class="bg-slate-100">
                <th class="border border-slate-200 px-3 py-2 text-left">ตัวชี้วัด</th>
                <th class="border border-slate-200 px-2 py-2 text-center">ประเมินตนเอง</th>
                <th v-for="c in report.committee_evaluations" :key="c.id" class="border border-slate-200 px-2 py-2 text-center">
                  {{ c.evaluator_name }}
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="ind in report.indicators" :key="ind.id">
                <td class="border border-slate-200 px-3 py-2">{{ ind.code }} - {{ ind.name_th }}</td>
                <td class="border border-slate-200 px-2 py-2 text-center">{{ formatSelf(ind) }}</td>
                <td v-for="c in report.committee_evaluations" :key="`${ind.id}-${c.id}`" class="border border-slate-200 px-2 py-2 text-center">
                  {{ formatCommittee(c, ind) }}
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
import { Printer } from 'lucide-vue-next';
import AppLayout from '../../components/AppLayout.vue';
import api, { getApiError } from '../../services/api';
import { useAuthStore } from '../../stores/auth';
import { useToast } from '../../composables/useToast';

const auth = useAuthStore();
const toast = useToast();
const loading = ref(true);
const report = ref(null);

onMounted(async () => {
  try {
    const { data } = await api.get(`/api/reports/individual/${auth.user.id}`);
    report.value = data.data;
  } catch (err) {
    toast.error(getApiError(err));
  } finally {
    loading.value = false;
  }
});

function formatSelf(ind) {
  const row = (report.value?.self_evaluations || []).find((s) => Number(s.indicator_id) === Number(ind.id));
  if (!row) return '-';
  return ind.type === 'score_1_4' ? (row.score != null ? `${Number(row.score)} / 4` : '-') : (row.value_yes_no === 1 ? 'มี' : 'ไม่มี');
}

function formatCommittee(c, ind) {
  if (c.status !== 'submitted') return 'รอผล';
  const row = (c.results || []).find((r) => Number(r.indicator_id) === Number(ind.id));
  if (!row) return '-';
  return ind.type === 'score_1_4' ? (row.score != null ? `${Number(row.score)} / 4` : '-') : (row.value_yes_no === 1 ? 'มี' : 'ไม่มี');
}

function printPdf() {
  window.print();
}
</script>
