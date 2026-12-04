<template>
  <AppLayout>
    <div class="space-y-4">
      <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="text-base font-bold text-slate-800">รายชื่อผู้รับการประเมินที่ได้รับมอบหมาย</h2>
          <p class="text-xs text-slate-500">เลือกผู้รับการประเมินเพื่อตรวจสอบรายละเอียด หลักฐาน และดำเนินการประเมิน</p>
        </div>
      </div>

      <div v-if="loading" class="py-12 text-center text-slate-500 text-sm">กำลังโหลดข้อมูล...</div>

      <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <div
          v-for="asg in assignments"
          :key="asg.id"
          class="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between space-y-4"
        >
          <div class="space-y-2">
            <div class="flex items-start justify-between gap-2">
              <div>
                <h3 class="text-sm font-bold text-slate-800">{{ asg.evaluatee_name }}</h3>
                <p class="text-xs text-slate-500">{{ asg.department_name || '-' }} | {{ asg.evaluatee_position || 'ครูผู้สอน' }}</p>
              </div>
              <span class="px-2.5 py-0.5 rounded-full text-[11px] font-semibold" :class="statusClass(asg.status)">
                {{ statusText(asg.status) }}
              </span>
            </div>

            <div class="text-xs text-slate-600 space-y-1 pt-2 border-t border-slate-100">
              <div>บทบาท: <strong>{{ asg.committee_role === 'chair' ? 'ประธานกรรมการ' : 'กรรมการร่วม' }}</strong></div>
              <div>ความคืบหน้าผู้รับการประเมิน: <strong>{{ asg.self_progress_percent }}%</strong></div>
              <div>ให้คะแนนแล้ว: <strong>{{ asg.scored_indicators }} / {{ asg.total_indicators }}</strong> ตัวชี้วัด</div>
              <div>คะแนนรวมปัจจุบัน: <strong class="text-indigo-700">{{ asg.total_score_percent }}% ({{ asg.grade_label }})</strong></div>
            </div>
          </div>

          <div class="flex items-center gap-2 pt-2">
            <router-link
              :to="`/evaluator/assess/${asg.id}`"
              class="flex-1 text-center py-2 rounded-xl text-xs font-semibold transition"
              :class="asg.status === 'submitted' ? 'bg-slate-800 text-white hover:bg-slate-900' : 'bg-indigo-600 text-white hover:bg-indigo-700'"
            >
              {{ asg.status === 'submitted' ? 'ดูผลการประเมินที่ส่งแล้ว' : 'เข้าประเมิน / แก้ไขร่าง' }}
            </router-link>
            <router-link
              :to="`/reports/individual/${asg.evaluatee_id}`"
              class="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              รายงาน
            </router-link>
          </div>
        </div>

        <div v-if="assignments.length === 0" class="col-span-full py-12 text-center text-slate-400 text-sm bg-white rounded-2xl border border-slate-200">
          ยังไม่มีรายชื่อผู้รับการประเมินที่ได้รับมอบหมายในรอบปัจจุบัน
        </div>
      </div>
    </div>
  </AppLayout>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import AppLayout from '../../components/AppLayout.vue';
import api, { getApiError } from '../../services/api';
import { useToast } from '../../composables/useToast';

const toast = useToast();
const loading = ref(true);
const assignments = ref([]);

onMounted(async () => {
  try {
    const { data } = await api.get('/api/evaluator/assignments');
    assignments.value = data.items || [];
  } catch (err) {
    toast.error(getApiError(err));
  } finally {
    loading.value = false;
  }
});

function statusText(s) {
  if (s === 'submitted') return 'ยืนยันผลแล้ว';
  if (s === 'draft') return 'บันทึกร่างคะแนน';
  return 'ยังไม่ได้ประเมิน';
}

function statusClass(s) {
  if (s === 'submitted') return 'bg-emerald-100 text-emerald-800';
  if (s === 'draft') return 'bg-amber-100 text-amber-800';
  return 'bg-slate-100 text-slate-700';
}
</script>
