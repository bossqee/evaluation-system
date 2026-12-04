<template>
  <AppLayout>
    <div class="space-y-4">
      <!-- Action bar -->
      <div class="flex flex-wrap items-center justify-between gap-3 no-print">
        <button
          @click="$router.back()"
          class="px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          ← ย้อนกลับ
        </button>
        <button
          @click="printPdf"
          class="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 shadow-xs"
        >
          <Printer class="w-4 h-4" />
          <span>Export / พิมพ์เป็น PDF</span>
        </button>
      </div>

      <div v-if="loading" class="py-16 text-center text-slate-500 text-sm">กำลังโหลดรายงานผลการประเมิน...</div>

      <div v-else-if="report" class="print-area bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
        <!-- Header -->
        <div class="border-b border-slate-200 pb-4 text-center">
          <h2 class="text-xl font-bold text-slate-900">รายงานผลการประเมินบุคลากรรายบุคคล</h2>
          <p class="text-sm text-slate-600 mt-1">{{ report.period?.name_th }} (พ.ศ. {{ report.period?.buddhist_year }})</p>
        </div>

        <!-- Evaluatee Info -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm bg-slate-50 rounded-xl p-4 border border-slate-200">
          <div><span class="text-slate-500">ชื่อ - สกุล:</span> <strong class="text-slate-800">{{ report.evaluatee?.name_th }}</strong></div>
          <div><span class="text-slate-500">อีเมล:</span> <span class="text-slate-800">{{ report.evaluatee?.email }}</span></div>
          <div><span class="text-slate-500">แผนกวิชา:</span> <span class="text-slate-800">{{ report.evaluatee?.department_name || '-' }}</span></div>
          <div><span class="text-slate-500">ตำแหน่ง:</span> <span class="text-slate-800">{{ report.evaluatee?.position || '-' }}</span></div>
        </div>

        <!-- Summary Score Cards -->
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div class="p-4 rounded-xl border border-slate-200 bg-slate-50">
            <div class="text-xs text-slate-500">คะแนนประเมินตนเอง</div>
            <div class="text-2xl font-bold text-slate-800 mt-1">{{ report.self_summary?.percent || 0 }}%</div>
            <div class="text-xs text-slate-500 mt-0.5">บันทึกข้อมูล {{ report.progress?.percent || 0 }}%</div>
          </div>
          <div class="p-4 rounded-xl border border-indigo-200 bg-indigo-50">
            <div class="text-xs text-indigo-700 font-medium">คะแนนเฉลี่ยจากคณะกรรมการ</div>
            <div class="text-2xl font-bold text-indigo-700 mt-1">
              {{ report.final_score !== null ? `${report.final_score}%` : 'รอผลประเมิน' }}
            </div>
            <div class="text-xs text-indigo-600 mt-0.5">ระดับผลการประเมิน: {{ report.final_grade }}</div>
          </div>
          <div class="p-4 rounded-xl border border-slate-200 bg-slate-50">
            <div class="text-xs text-slate-500">รายละเอียดและหลักฐาน</div>
            <div class="text-2xl font-bold text-slate-800 mt-1">{{ report.details_count }} / {{ report.attachments_count }}</div>
            <div class="text-xs text-slate-500 mt-0.5">รายการรายละเอียด / ไฟล์แนบและลิงก์</div>
          </div>
        </div>

        <!-- Indicator table comparing Self vs Committee -->
        <div>
          <h3 class="text-sm font-bold text-slate-800 mb-3">ตารางผลลัพธ์การประเมินรายตัวชี้วัด</h3>
          <div class="overflow-x-auto">
            <table class="w-full text-xs border-collapse border border-slate-200">
              <thead>
                <tr class="bg-slate-100 text-slate-700">
                  <th class="border border-slate-200 px-3 py-2 text-left">ตัวชี้วัด</th>
                  <th class="border border-slate-200 px-2 py-2 text-center w-20">น้ำหนัก</th>
                  <th class="border border-slate-200 px-2 py-2 text-center w-24">ประเมินตนเอง</th>
                  <th
                    v-for="c in report.committee_evaluations"
                    :key="c.id"
                    class="border border-slate-200 px-2 py-2 text-center"
                  >
                    {{ c.evaluator_name }}
                    <div class="text-[10px] font-normal text-slate-500">
                      ({{ c.committee_role === 'chair' ? 'ประธาน' : 'กรรมการร่วม' }})
                    </div>
                  </th>
                </tr>
              </thead>
              <tbody>
                <template v-for="topic in report.topics" :key="topic.id">
                  <tr class="bg-indigo-50/60 font-semibold text-indigo-900">
                    <td :colspan="3 + report.committee_evaluations.length" class="border border-slate-200 px-3 py-2">
                      {{ topic.code }}: {{ topic.title_th }} (น้ำหนักหัวข้อ {{ (Number(topic.weight) * 100).toFixed(0) }}%)
                    </td>
                  </tr>
                  <tr v-for="ind in indicatorsOfTopic(topic.id)" :key="ind.id" class="hover:bg-slate-50">
                    <td class="border border-slate-200 px-3 py-2">
                      <span class="font-medium text-slate-800">{{ ind.code }}</span> - {{ ind.name_th }}
                    </td>
                    <td class="border border-slate-200 px-2 py-2 text-center">{{ ind.weight }}</td>
                    <td class="border border-slate-200 px-2 py-2 text-center font-medium">
                      {{ formatSelfScore(ind) }}
                    </td>
                    <td
                      v-for="c in report.committee_evaluations"
                      :key="`${ind.id}-${c.id}`"
                      class="border border-slate-200 px-2 py-2 text-center font-medium"
                    >
                      {{ formatCommitteeScore(c, ind) }}
                    </td>
                  </tr>
                </template>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Committee Comments & Signatures -->
        <div class="space-y-3">
          <h3 class="text-sm font-bold text-slate-800">ความคิดเห็นและลายเซ็นคณะกรรมการผู้ประเมิน</h3>
          <div v-if="report.committee_evaluations.length === 0" class="text-xs text-slate-500">
            ยังไม่มีการมอบหมายกรรมการผู้ประเมิน
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div
              v-for="c in report.committee_evaluations"
              :key="c.id"
              class="rounded-xl border border-slate-200 p-4 space-y-2 bg-slate-50/50"
            >
              <div class="flex items-center justify-between">
                <div>
                  <div class="text-sm font-bold text-slate-800">{{ c.evaluator_name }}</div>
                  <div class="text-xs text-slate-500">
                    {{ c.committee_role === 'chair' ? 'ประธานกรรมการ' : 'กรรมการร่วม' }} |
                    คะแนนรวม {{ c.summary?.percent || 0 }}%
                  </div>
                </div>
                <span
                  class="px-2 py-0.5 rounded-full text-[11px] font-semibold"
                  :class="c.status === 'submitted' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'"
                >
                  {{ c.status === 'submitted' ? 'ยืนยันผลแล้ว' : c.status === 'draft' ? 'บันทึกร่าง' : 'ยังไม่ประเมิน' }}
                </span>
              </div>
              <div class="text-xs text-slate-700 bg-white rounded-lg p-2.5 border border-slate-200">
                <span class="font-semibold text-slate-500">ความเห็นสรุป:</span>
                {{ c.overall_comment || '-' }}
              </div>
              <div v-if="c.signature_url" class="pt-1">
                <div class="text-[11px] text-slate-500 mb-1">ลายมือชื่อผู้ประเมิน:</div>
                <img :src="c.signature_url" alt="ลายเซ็น" class="h-16 bg-white border border-slate-200 rounded px-2 py-1" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </AppLayout>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { Printer } from 'lucide-vue-next';
import AppLayout from '../components/AppLayout.vue';
import api, { getApiError } from '../services/api';
import { useToast } from '../composables/useToast';

const route = useRoute();
const toast = useToast();
const loading = ref(true);
const report = ref(null);

onMounted(async () => {
  try {
    const id = route.params.id;
    const { data } = await api.get(`/api/reports/individual/${id}`);
    report.value = data.data;
  } catch (err) {
    toast.error(getApiError(err, 'โหลดรายงานไม่สำเร็จ'));
  } finally {
    loading.value = false;
  }
});

function indicatorsOfTopic(topicId) {
  return (report.value?.indicators || []).filter((i) => Number(i.topic_id) === Number(topicId));
}

function formatSelfScore(ind) {
  const row = (report.value?.self_evaluations || []).find((s) => Number(s.indicator_id) === Number(ind.id));
  if (!row) return '-';
  if (ind.type === 'score_1_4') return row.score != null ? `${Number(row.score)} / 4` : '-';
  return row.value_yes_no === 1 ? 'มี' : row.value_yes_no === 0 ? 'ไม่มี' : '-';
}

function formatCommitteeScore(committee, ind) {
  const row = (committee.results || []).find((r) => Number(r.indicator_id) === Number(ind.id));
  if (!row) return '-';
  if (ind.type === 'score_1_4') return row.score != null ? `${Number(row.score)} / 4` : '-';
  return row.value_yes_no === 1 ? 'มี' : row.value_yes_no === 0 ? 'ไม่มี' : '-';
}

function printPdf() {
  window.print();
}
</script>
