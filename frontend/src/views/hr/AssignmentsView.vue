<template>
  <AppLayout>
    <div class="space-y-6">
      <!-- Assign Form -->
      <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
        <h2 class="text-sm font-bold text-slate-800 mb-4">มอบหมายกรรมการและกำหนดบทบาท (ประธาน / กรรมการร่วม)</h2>
        <form @submit.prevent="createAssignment" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          <div>
            <label class="block text-xs font-medium text-slate-600 mb-1">รอบการประเมิน *</label>
            <select v-model="form.period_id" required class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
              <option v-for="p in periods" :key="p.id" :value="p.id">{{ p.code }} - {{ p.name_th }}</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-medium text-slate-600 mb-1">กรรมการผู้ประเมิน *</label>
            <select v-model="form.evaluator_id" required class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
              <option :value="null" disabled>-- เลือกกรรมการ --</option>
              <option v-for="e in evaluators" :key="e.id" :value="e.id">{{ e.name_th }} ({{ e.department_name || '-' }})</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-medium text-slate-600 mb-1">ผู้รับการประเมิน *</label>
            <select v-model="form.evaluatee_id" required class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
              <option :value="null" disabled>-- เลือกผู้รับการประเมิน --</option>
              <option v-for="t in evaluatees" :key="t.id" :value="t.id">{{ t.name_th }} ({{ t.department_name || '-' }})</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-medium text-slate-600 mb-1">บทบาทกรรมการ *</label>
            <select v-model="form.committee_role" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
              <option value="chair">ประธานกรรมการ</option>
              <option value="member">กรรมการร่วม</option>
            </select>
          </div>
          <div>
            <button type="submit" class="w-full py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700">
              + มอบหมายกรรมการ
            </button>
          </div>
        </form>
      </div>

      <!-- Assignments Table -->
      <div class="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div class="overflow-x-auto">
          <table class="w-full text-xs">
            <thead class="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th class="px-4 py-3 text-left">รอบการประเมิน</th>
                <th class="px-4 py-3 text-left">ผู้รับการประเมิน</th>
                <th class="px-4 py-3 text-left">แผนกวิชา</th>
                <th class="px-4 py-3 text-left">กรรมการผู้ประเมิน</th>
                <th class="px-4 py-3 text-center">บทบาท</th>
                <th class="px-4 py-3 text-center">สถานะ</th>
                <th class="px-4 py-3 text-right">จัดการ</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr v-for="a in assignments" :key="a.id" class="hover:bg-slate-50">
                <td class="px-4 py-3 font-medium">{{ a.period_code }}</td>
                <td class="px-4 py-3 font-semibold text-slate-800">{{ a.evaluatee_name }}</td>
                <td class="px-4 py-3 text-slate-600">{{ a.department_name || '-' }}</td>
                <td class="px-4 py-3 text-slate-700">{{ a.evaluator_name }}</td>
                <td class="px-4 py-3 text-center">
                  <select
                    :value="a.committee_role"
                    @change="updateRole(a, $event.target.value)"
                    class="px-2 py-1 rounded-lg border border-slate-300 bg-white text-xs font-semibold"
                  >
                    <option value="chair">ประธานกรรมการ</option>
                    <option value="member">กรรมการร่วม</option>
                  </select>
                </td>
                <td class="px-4 py-3 text-center">
                  <span class="px-2.5 py-0.5 rounded-full font-semibold" :class="statusClass(a.status)">
                    {{ statusText(a.status) }}
                  </span>
                </td>
                <td class="px-4 py-3 text-right space-x-2">
                  <router-link :to="`/reports/individual/${a.evaluatee_id}`" class="font-semibold text-indigo-600 hover:underline">
                    ดูรายงาน
                  </router-link>
                  <button @click="remove(a)" class="font-semibold text-rose-600 hover:underline">ลบ</button>
                </td>
              </tr>
              <tr v-if="assignments.length === 0">
                <td colspan="7" class="px-4 py-8 text-center text-slate-400">ยังไม่มีข้อมูลการมอบหมาย</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </AppLayout>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import AppLayout from '../../components/AppLayout.vue';
import api, { getApiError } from '../../services/api';
import { useToast } from '../../composables/useToast';

const toast = useToast();
const periods = ref([]);
const evaluators = ref([]);
const evaluatees = ref([]);
const assignments = ref([]);

const form = reactive({
  period_id: null,
  evaluator_id: null,
  evaluatee_id: null,
  committee_role: 'member',
});

async function loadAll() {
  try {
    const [pRes, evrRes, eveRes, asgRes] = await Promise.all([
      api.get('/api/periods'),
      api.get('/api/users', { params: { role: 'evaluator' } }),
      api.get('/api/users', { params: { role: 'evaluatee' } }),
      api.get('/api/assignments'),
    ]);
    periods.value = pRes.data.items || [];
    evaluators.value = evrRes.data.items || [];
    evaluatees.value = eveRes.data.items || [];
    assignments.value = asgRes.data.items || [];
    if (!form.period_id && periods.value.length > 0) {
      form.period_id = periods.value[0].id;
    }
  } catch (err) {
    toast.error(getApiError(err));
  }
}

onMounted(loadAll);

function statusText(s) {
  if (s === 'submitted') return 'ยืนยันผลแล้ว';
  if (s === 'draft') return 'บันทึกร่าง';
  return 'ยังไม่ประเมิน';
}

function statusClass(s) {
  if (s === 'submitted') return 'bg-emerald-100 text-emerald-800';
  if (s === 'draft') return 'bg-amber-100 text-amber-800';
  return 'bg-slate-100 text-slate-700';
}

async function createAssignment() {
  try {
    await api.post('/api/assignments', form);
    toast.success('มอบหมายกรรมการเรียบร้อยแล้ว');
    await loadAll();
  } catch (err) {
    toast.error(getApiError(err));
  }
}

async function updateRole(a, newRole) {
  try {
    await api.put(`/api/assignments/${a.id}`, { committee_role: newRole });
    toast.success('เปลี่ยนบทบาทกรรมการสำเร็จ');
    await loadAll();
  } catch (err) {
    toast.error(getApiError(err));
  }
}

async function remove(a) {
  if (!confirm(`ยกเลิกการมอบหมาย ${a.evaluator_name} -> ${a.evaluatee_name}?`)) return;
  try {
    await api.delete(`/api/assignments/${a.id}`);
    toast.success('ยกเลิกการมอบหมายสำเร็จ');
    await loadAll();
  } catch (err) {
    toast.error(getApiError(err));
  }
}
</script>
