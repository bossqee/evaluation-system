<template>
  <AppLayout>
    <div class="space-y-6">
      <!-- Create / Edit Form -->
      <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
        <h2 class="text-sm font-bold text-slate-800 mb-4">
          {{ editingId ? 'แก้ไขช่วงเวลาการประเมิน' : 'เพิ่มช่วงเวลาการประเมิน (กำหนดวันเริ่ม – สิ้นสุด เปิด-ปิดระบบ)' }}
        </h2>
        <form @submit.prevent="save" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
          <div>
            <label class="block text-xs font-medium text-slate-600 mb-1">รหัสรอบ *</label>
            <input v-model.trim="form.code" required placeholder="Y2569" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div class="lg:col-span-2">
            <label class="block text-xs font-medium text-slate-600 mb-1">ชื่อรอบการประเมิน *</label>
            <input v-model.trim="form.name_th" required placeholder="การประเมินครูประจำปี 2569" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div>
            <label class="block text-xs font-medium text-slate-600 mb-1">ปี พ.ศ. *</label>
            <input v-model.number="form.buddhist_year" type="number" required class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div>
            <label class="block text-xs font-medium text-slate-600 mb-1">วันเริ่มต้น *</label>
            <input v-model="form.start_date" type="date" required class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div>
            <label class="block text-xs font-medium text-slate-600 mb-1">วันสิ้นสุด *</label>
            <input v-model="form.end_date" type="date" required class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>

          <div class="sm:col-span-2 lg:col-span-6 flex flex-wrap items-center justify-between gap-3 pt-2">
            <label class="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input v-model="form.is_active" type="checkbox" :true-value="1" :false-value="0" class="rounded border-slate-300 text-indigo-600" />
              <span>เปิดใช้งานระบบประเมินในรอบนี้ (Active)</span>
            </label>
            <div class="flex items-center gap-2">
              <button
                v-if="editingId"
                type="button"
                @click="resetForm"
                class="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                :disabled="saving"
                class="px-5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-50"
              >
                {{ saving ? 'กำลังบันทึก...' : editingId ? 'อัปเดตรอบการประเมิน' : '+ เพิ่มรอบการประเมิน' }}
              </button>
            </div>
          </div>
        </form>
      </div>

      <!-- Table -->
      <div class="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div class="overflow-x-auto">
          <table class="w-full text-sm">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
              <tr>
                <th class="px-4 py-3 text-left">รหัส</th>
                <th class="px-4 py-3 text-left">ชื่อรอบการประเมิน</th>
                <th class="px-4 py-3 text-center">ปี พ.ศ.</th>
                <th class="px-4 py-3 text-center">วันเริ่ม – สิ้นสุด</th>
                <th class="px-4 py-3 text-center">สถานะระบบ</th>
                <th class="px-4 py-3 text-right">จัดการ</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr v-for="p in periods" :key="p.id" class="hover:bg-slate-50/70">
                <td class="px-4 py-3 font-semibold text-slate-800">{{ p.code }}</td>
                <td class="px-4 py-3 text-slate-700">{{ p.name_th }}</td>
                <td class="px-4 py-3 text-center">{{ p.buddhist_year }}</td>
                <td class="px-4 py-3 text-center text-xs text-slate-600">{{ p.start_date }} ถึง {{ p.end_date }}</td>
                <td class="px-4 py-3 text-center">
                  <button
                    @click="toggleActive(p)"
                    class="px-3 py-1 rounded-full text-xs font-semibold transition"
                    :class="p.is_active ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200' : 'bg-rose-100 text-rose-800 hover:bg-rose-200'"
                  >
                    {{ p.is_active ? 'เปิดระบบอยู่ (คลิกเพื่อปิด)' : 'ปิดระบบแล้ว (คลิกเพื่อเปิด)' }}
                  </button>
                </td>
                <td class="px-4 py-3 text-right space-x-2">
                  <button @click="edit(p)" class="text-xs font-semibold text-indigo-600 hover:underline">แก้ไข</button>
                  <button @click="remove(p)" class="text-xs font-semibold text-rose-600 hover:underline">ลบ</button>
                </td>
              </tr>
              <tr v-if="periods.length === 0">
                <td colspan="6" class="px-4 py-8 text-center text-slate-400 text-xs">ไม่พบข้อมูลรอบการประเมิน</td>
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
const saving = ref(false);
const editingId = ref(null);

const form = reactive({
  code: '',
  name_th: '',
  buddhist_year: 2569,
  start_date: '2026-01-01',
  end_date: '2026-12-31',
  is_active: 1,
});

async function load() {
  try {
    const { data } = await api.get('/api/periods');
    periods.value = data.items || [];
  } catch (err) {
    toast.error(getApiError(err));
  }
}

onMounted(load);

function resetForm() {
  editingId.value = null;
  form.code = '';
  form.name_th = '';
  form.buddhist_year = 2569;
  form.start_date = '2026-01-01';
  form.end_date = '2026-12-31';
  form.is_active = 1;
}

function edit(p) {
  editingId.value = p.id;
  form.code = p.code;
  form.name_th = p.name_th;
  form.buddhist_year = p.buddhist_year;
  form.start_date = p.start_date;
  form.end_date = p.end_date;
  form.is_active = Number(p.is_active);
}

async function save() {
  if (form.end_date < form.start_date) {
    toast.error('วันสิ้นสุดต้องมากกว่าหรือเท่ากับวันเริ่มต้น');
    return;
  }
  saving.value = true;
  try {
    if (editingId.value) {
      await api.put(`/api/periods/${editingId.value}`, form);
      toast.success('อัปเดตรอบการประเมินสำเร็จ');
    } else {
      await api.post('/api/periods', form);
      toast.success('เพิ่มรอบการประเมินสำเร็จ');
    }
    resetForm();
    await load();
  } catch (err) {
    toast.error(getApiError(err));
  } finally {
    saving.value = false;
  }
}

async function toggleActive(p) {
  try {
    await api.put(`/api/periods/${p.id}`, { is_active: p.is_active ? 0 : 1 });
    toast.success(p.is_active ? 'ปิดระบบการประเมินแล้ว' : 'เปิดระบบการประเมินแล้ว');
    await load();
  } catch (err) {
    toast.error(getApiError(err));
  }
}

async function remove(p) {
  if (!confirm(`ยืนยันลบรอบการประเมิน "${p.name_th}"?`)) return;
  try {
    await api.delete(`/api/periods/${p.id}`);
    toast.success('ลบรอบการประเมินสำเร็จ');
    await load();
  } catch (err) {
    toast.error(getApiError(err));
  }
}
</script>
