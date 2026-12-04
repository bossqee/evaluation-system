<template>
  <AppLayout>
    <div class="space-y-6">
      <!-- Add / Edit User -->
      <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
        <h2 class="text-sm font-bold text-slate-800 mb-4">
          {{ editingId ? 'แก้ไขข้อมูลบุคลากร' : 'เพิ่มข้อมูลผู้รับการประเมิน / กรรมการผู้ประเมิน' }}
        </h2>
        <form @submit.prevent="save" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
          <div>
            <label class="block text-xs font-medium text-slate-600 mb-1">ชื่อ - นามสกุล *</label>
            <input v-model.trim="form.name_th" required class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div>
            <label class="block text-xs font-medium text-slate-600 mb-1">อีเมล *</label>
            <input v-model.trim="form.email" type="email" required class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div>
            <label class="block text-xs font-medium text-slate-600 mb-1">บทบาท *</label>
            <select v-model="form.role" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
              <option value="evaluatee">ผู้รับการประเมิน (Evaluatee)</option>
              <option value="evaluator">กรรมการผู้ประเมิน (Evaluator)</option>
              <option value="admin">งานบุคลากร (Admin)</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-medium text-slate-600 mb-1">
              {{ editingId ? 'รหัสผ่านใหม่ (เว้นว่างถ้าไม่เปลี่ยน)' : 'รหัสผ่านเริ่มต้น *' }}
            </label>
            <input
              v-model="form.password"
              type="password"
              :required="!editingId"
              placeholder="อย่างน้อย 6 ตัวอักษร"
              class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label class="block text-xs font-medium text-slate-600 mb-1">แผนกวิชา</label>
            <select v-model="form.department_id" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
              <option :value="null">-- ไม่ระบุ --</option>
              <option v-for="d in departments" :key="d.id" :value="d.id">{{ d.name_th }}</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-medium text-slate-600 mb-1">ตำแหน่ง</label>
            <input v-model.trim="form.position" placeholder="เช่น ครู คศ.1" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div>
            <label class="block text-xs font-medium text-slate-600 mb-1">เบอร์โทรศัพท์</label>
            <input v-model.trim="form.phone" placeholder="08x-xxx-xxxx" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div class="flex justify-end gap-2">
            <button v-if="editingId" type="button" @click="resetForm" class="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold">ยกเลิก</button>
            <button type="submit" class="px-5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700">
              {{ editingId ? 'บันทึกการแก้ไข' : '+ เพิ่มผู้ใช้งาน' }}
            </button>
          </div>
        </form>
      </div>

      <!-- Filter & List -->
      <div class="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div class="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div class="flex flex-wrap items-center gap-2">
            <button
              v-for="tab in roleTabs"
              :key="tab.value"
              @click="roleFilter = tab.value; loadUsers()"
              class="px-3 py-1.5 rounded-xl text-xs font-semibold transition"
              :class="roleFilter === tab.value ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'"
            >
              {{ tab.label }}
            </button>
          </div>
          <input
            v-model.trim="search"
            @input="loadUsers"
            placeholder="ค้นหาชื่อ หรืออีเมล..."
            class="px-3.5 py-1.5 rounded-xl border border-slate-300 text-sm w-full sm:w-64"
          />
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-xs">
            <thead class="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th class="px-4 py-3 text-left">ชื่อ - นามสกุล</th>
                <th class="px-4 py-3 text-left">อีเมล</th>
                <th class="px-4 py-3 text-center">บทบาท</th>
                <th class="px-4 py-3 text-left">แผนกวิชา / ตำแหน่ง</th>
                <th class="px-4 py-3 text-center">บังคับเปลี่ยนรหัส</th>
                <th class="px-4 py-3 text-right">จัดการ</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr v-for="u in users" :key="u.id" class="hover:bg-slate-50">
                <td class="px-4 py-3 font-semibold text-slate-800">{{ u.name_th }}</td>
                <td class="px-4 py-3 text-slate-600">{{ u.email }}</td>
                <td class="px-4 py-3 text-center">
                  <span class="px-2.5 py-0.5 rounded-full font-semibold" :class="roleBadge(u.role)">
                    {{ roleText(u.role) }}
                  </span>
                </td>
                <td class="px-4 py-3 text-slate-600">
                  <div>{{ u.department_name || '-' }}</div>
                  <div class="text-[11px] text-slate-400">{{ u.position || '' }}</div>
                </td>
                <td class="px-4 py-3 text-center">
                  <span v-if="u.must_change_password" class="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-medium">รอเปลี่ยนรหัส</span>
                  <span v-else class="text-slate-400">ปกติ</span>
                </td>
                <td class="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                  <button @click="resetPassword(u)" class="font-semibold text-amber-600 hover:underline">Reset Password</button>
                  <button @click="edit(u)" class="font-semibold text-indigo-600 hover:underline">แก้ไข</button>
                  <button @click="remove(u)" class="font-semibold text-rose-600 hover:underline">ลบ</button>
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
import { ref, reactive, onMounted } from 'vue';
import AppLayout from '../../components/AppLayout.vue';
import api, { getApiError } from '../../services/api';
import { useToast } from '../../composables/useToast';

const toast = useToast();
const users = ref([]);
const departments = ref([]);
const roleFilter = ref('');
const search = ref('');
const editingId = ref(null);

const roleTabs = [
  { label: 'ทั้งหมด', value: '' },
  { label: 'ผู้รับการประเมิน', value: 'evaluatee' },
  { label: 'กรรมการผู้ประเมิน', value: 'evaluator' },
  { label: 'งานบุคลากร', value: 'admin' },
];

const form = reactive({
  name_th: '',
  email: '',
  role: 'evaluatee',
  password: '',
  department_id: null,
  position: '',
  phone: '',
});

async function loadUsers() {
  try {
    const params = {};
    if (roleFilter.value) params.role = roleFilter.value;
    if (search.value) params.search = search.value;
    const { data } = await api.get('/api/users', { params });
    users.value = data.items || [];
  } catch (err) {
    toast.error(getApiError(err));
  }
}

onMounted(async () => {
  await loadUsers();
  try {
    const { data } = await api.get('/api/meta/departments');
    departments.value = data.data?.departments || [];
  } catch {
    // ignore
  }
});

function roleText(r) {
  if (r === 'admin') return 'งานบุคลากร';
  if (r === 'evaluator') return 'กรรมการ';
  return 'ผู้รับการประเมิน';
}

function roleBadge(r) {
  if (r === 'admin') return 'bg-indigo-100 text-indigo-800';
  if (r === 'evaluator') return 'bg-amber-100 text-amber-800';
  return 'bg-emerald-100 text-emerald-800';
}

function resetForm() {
  editingId.value = null;
  form.name_th = '';
  form.email = '';
  form.role = 'evaluatee';
  form.password = '';
  form.department_id = null;
  form.position = '';
  form.phone = '';
}

function edit(u) {
  editingId.value = u.id;
  form.name_th = u.name_th;
  form.email = u.email;
  form.role = u.role;
  form.password = '';
  form.department_id = u.department_id;
  form.position = u.position || '';
  form.phone = u.phone || '';
}

async function save() {
  try {
    const payload = { ...form };
    if (editingId.value && !payload.password) delete payload.password;
    if (editingId.value) {
      await api.put(`/api/users/${editingId.value}`, payload);
      toast.success('แก้ไขข้อมูลบุคลากรสำเร็จ');
    } else {
      await api.post('/api/users', payload);
      toast.success('เพิ่มบุคลากรสำเร็จ');
    }
    resetForm();
    await loadUsers();
  } catch (err) {
    toast.error(getApiError(err));
  }
}

async function resetPassword(u) {
  const newPw = prompt(`คืนค่ารหัสผ่านสำหรับ ${u.name_th}\nกรอกรหัสผ่านชั่วคราวใหม่ (ค่าเริ่มต้น 12345678):`, '12345678');
  if (newPw === null) return;
  try {
    const { data } = await api.post(`/api/users/${u.id}/reset-password`, { new_password: newPw || '12345678' });
    toast.success(`คืนค่ารหัสผ่านเป็น "${data.data.temp_password}" แล้ว (บังคับเปลี่ยนรหัสเมื่อเข้าใช้งานครั้งถัดไป)`);
    await loadUsers();
  } catch (err) {
    toast.error(getApiError(err));
  }
}

async function remove(u) {
  if (!confirm(`ยืนยันลบผู้ใช้งาน "${u.name_th}"?`)) return;
  try {
    await api.delete(`/api/users/${u.id}`);
    toast.success('ลบผู้ใช้งานสำเร็จ');
    await loadUsers();
  } catch (err) {
    toast.error(getApiError(err));
  }
}
</script>
