<template>
  <div class="min-h-screen bg-slate-100 flex items-center justify-center p-4">
    <div class="w-full max-w-lg bg-white rounded-2xl shadow-xl border border-slate-200 p-6 sm:p-8">
      <div class="mb-6">
        <h1 class="text-xl font-bold text-slate-800">ลงทะเบียนผู้รับการประเมิน</h1>
        <p class="text-sm text-slate-500 mt-1">กรอกข้อมูลเบื้องต้นเพื่อสร้างบัญชีเข้าใช้งานระบบประเมิน</p>
      </div>

      <form @submit.prevent="submit" class="space-y-4">
        <div>
          <label class="block text-sm font-medium text-slate-700 mb-1">ชื่อ - นามสกุล *</label>
          <input
            v-model.trim="form.name_th"
            type="text"
            required
            placeholder="เช่น นายสมชาย ใจดี"
            class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
          />
          <p v-if="errors.name_th" class="text-xs text-rose-600 mt-1">{{ errors.name_th }}</p>
        </div>

        <div>
          <label class="block text-sm font-medium text-slate-700 mb-1">อีเมล *</label>
          <input
            v-model.trim="form.email"
            type="email"
            required
            placeholder="teacher@ccollege.ac.th"
            class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
          />
          <p v-if="errors.email" class="text-xs text-rose-600 mt-1">{{ errors.email }}</p>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-sm font-medium text-slate-700 mb-1">แผนกวิชา</label>
            <select
              v-model="form.department_id"
              class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
            >
              <option :value="null">-- เลือกแผนกวิชา --</option>
              <option v-for="d in departments" :key="d.id" :value="d.id">{{ d.name_th }}</option>
            </select>
          </div>
          <div>
            <label class="block text-sm font-medium text-slate-700 mb-1">ฝ่ายงาน</label>
            <select
              v-model="form.org_group_id"
              class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
            >
              <option :value="null">-- เลือกฝ่ายงาน --</option>
              <option v-for="g in orgGroups" :key="g.id" :value="g.id">{{ g.name_th }}</option>
            </select>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-sm font-medium text-slate-700 mb-1">ตำแหน่ง</label>
            <input
              v-model.trim="form.position"
              type="text"
              placeholder="เช่น ครู คศ.1"
              class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
            />
          </div>
          <div>
            <label class="block text-sm font-medium text-slate-700 mb-1">เบอร์โทรศัพท์</label>
            <input
              v-model.trim="form.phone"
              type="text"
              placeholder="08x-xxx-xxxx"
              class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
            />
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-sm font-medium text-slate-700 mb-1">รหัสผ่าน * (อย่างน้อย 6 ตัวอักษร)</label>
            <input
              v-model="form.password"
              type="password"
              required
              class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
            />
            <p v-if="errors.password" class="text-xs text-rose-600 mt-1">{{ errors.password }}</p>
          </div>
          <div>
            <label class="block text-sm font-medium text-slate-700 mb-1">ยืนยันรหัสผ่าน *</label>
            <input
              v-model="form.confirmPassword"
              type="password"
              required
              class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
            />
            <p v-if="errors.confirmPassword" class="text-xs text-rose-600 mt-1">{{ errors.confirmPassword }}</p>
          </div>
        </div>

        <div v-if="serverError" class="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
          {{ serverError }}
        </div>

        <button
          type="submit"
          :disabled="auth.loading"
          class="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm transition disabled:opacity-60"
        >
          {{ auth.loading ? 'กำลังบันทึก...' : 'ลงทะเบียนและเข้าใช้งาน' }}
        </button>
      </form>

      <div class="mt-5 text-center text-sm text-slate-600">
        มีบัญชีอยู่แล้ว?
        <router-link to="/login" class="text-indigo-600 font-semibold hover:underline">กลับไปหน้าเข้าสู่ระบบ</router-link>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import api, { getApiError } from '../services/api';
import { useAuthStore } from '../stores/auth';
import { useToast } from '../composables/useToast';

const auth = useAuthStore();
const router = useRouter();
const toast = useToast();

const departments = ref([]);
const orgGroups = ref([]);
const serverError = ref('');
const errors = reactive({});

const form = reactive({
  name_th: '',
  email: '',
  department_id: null,
  org_group_id: null,
  position: '',
  phone: '',
  password: '',
  confirmPassword: '',
});

onMounted(async () => {
  try {
    const { data } = await api.get('/api/meta/departments');
    departments.value = data.data?.departments || [];
    orgGroups.value = data.data?.org_groups || [];
  } catch {
    // ignore
  }
});

function validateForm() {
  Object.keys(errors).forEach((k) => delete errors[k]);
  if (!form.name_th) errors.name_th = 'กรุณากรอกชื่อ-นามสกุล';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errors.email = 'รูปแบบอีเมลไม่ถูกต้อง';
  if (form.password.length < 6) errors.password = 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร';
  if (form.password !== form.confirmPassword) errors.confirmPassword = 'รหัสผ่านยืนยันไม่ตรงกัน';
  return Object.keys(errors).length === 0;
}

async function submit() {
  serverError.value = '';
  if (!validateForm()) return;
  try {
    await auth.register({
      name_th: form.name_th,
      email: form.email,
      password: form.password,
      department_id: form.department_id,
      org_group_id: form.org_group_id,
      position: form.position,
      phone: form.phone,
    });
    toast.success('ลงทะเบียนเรียบร้อยแล้ว');
    router.push('/dashboard');
  } catch (err) {
    serverError.value = getApiError(err, 'ลงทะเบียนไม่สำเร็จ');
  }
}
</script>
