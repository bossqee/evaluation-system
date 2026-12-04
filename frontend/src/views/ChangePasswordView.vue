<template>
  <AppLayout>
    <div class="max-w-lg mx-auto bg-white rounded-2xl border border-slate-200 shadow-xs p-6">
      <div
        v-if="auth.mustChangePassword"
        class="mb-5 p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-sm flex items-start gap-3"
      >
        <ShieldAlert class="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <div>
          <div class="font-bold">บังคับเปลี่ยนรหัสผ่านเมื่อเข้าใช้งานครั้งแรก</div>
          <p class="text-xs mt-1 text-amber-800">
            เพื่อความปลอดภัยของบัญชี กรุณาเปลี่ยนรหัสผ่านใหม่ก่อนเข้าใช้งานส่วนอื่นของระบบ
          </p>
        </div>
      </div>

      <h2 class="text-lg font-bold text-slate-800 mb-4">เปลี่ยนรหัสผ่าน</h2>

      <form @submit.prevent="submit" class="space-y-4">
        <div>
          <label class="block text-sm font-medium text-slate-700 mb-1">รหัสผ่านเดิม *</label>
          <input
            v-model="currentPassword"
            type="password"
            required
            class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
          />
        </div>

        <div>
          <label class="block text-sm font-medium text-slate-700 mb-1">รหัสผ่านใหม่ * (อย่างน้อย 6 ตัวอักษร)</label>
          <input
            v-model="newPassword"
            type="password"
            required
            class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
          />
        </div>

        <div>
          <label class="block text-sm font-medium text-slate-700 mb-1">ยืนยันรหัสผ่านใหม่ *</label>
          <input
            v-model="confirmPassword"
            type="password"
            required
            class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
          />
        </div>

        <div v-if="errorMsg" class="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
          {{ errorMsg }}
        </div>

        <button
          type="submit"
          :disabled="saving"
          class="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm transition disabled:opacity-60"
        >
          {{ saving ? 'กำลังบันทึก...' : 'บันทึกรหัสผ่านใหม่' }}
        </button>
      </form>
    </div>
  </AppLayout>
</template>

<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { ShieldAlert } from 'lucide-vue-next';
import AppLayout from '../components/AppLayout.vue';
import { useAuthStore } from '../stores/auth';
import { getApiError } from '../services/api';
import { useToast } from '../composables/useToast';

const auth = useAuthStore();
const router = useRouter();
const toast = useToast();

const currentPassword = ref('');
const newPassword = ref('');
const confirmPassword = ref('');
const errorMsg = ref('');
const saving = ref(false);

async function submit() {
  errorMsg.value = '';
  if (newPassword.value.length < 6) {
    errorMsg.value = 'รหัสผ่านใหม่ต้องมีอย่างน้อย 6 ตัวอักษร';
    return;
  }
  if (newPassword.value !== confirmPassword.value) {
    errorMsg.value = 'รหัสผ่านใหม่และยืนยันรหัสผ่านไม่ตรงกัน';
    return;
  }
  if (currentPassword.value === newPassword.value) {
    errorMsg.value = 'รหัสผ่านใหม่ต้องไม่เหมือนรหัสผ่านเดิม';
    return;
  }

  saving.value = true;
  try {
    await auth.changePassword(currentPassword.value, newPassword.value);
    toast.success('เปลี่ยนรหัสผ่านเรียบร้อยแล้ว');
    router.push('/dashboard');
  } catch (err) {
    errorMsg.value = getApiError(err, 'เปลี่ยนรหัสผ่านไม่สำเร็จ');
  } finally {
    saving.value = false;
  }
}
</script>
