<template>
  <div class="min-h-screen bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 flex items-center justify-center p-4">
    <div class="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-5 bg-white rounded-2xl shadow-2xl overflow-hidden">
      <!-- Left branding -->
      <div class="lg:col-span-2 bg-indigo-700 text-white p-8 flex flex-col justify-between">
        <div>
          <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-xs font-medium mb-6">
            <ShieldCheck class="w-4 h-4" />
            <span>มาตรฐานวิชาชีพ ปวช. 2569–2572</span>
          </div>
          <h1 class="text-2xl font-bold leading-snug">ระบบประเมินบุคลากร</h1>
          <p class="text-indigo-100 text-sm mt-2 leading-relaxed">
            Personnel Evaluation System (PES) สำหรับงานบุคลากร ผู้รับการประเมิน และคณะกรรมการผู้ประเมิน
          </p>
        </div>

        <div class="mt-8 pt-6 border-t border-indigo-500/50 space-y-2 text-xs text-indigo-100">
          <div class="font-semibold text-white">เข้าใช้งานด่วน (บัญชีตัวอย่าง รหัส: 12345678)</div>
          <div class="grid grid-cols-1 gap-1.5">
            <button
              v-for="demo in demoUsers"
              :key="demo.email"
              type="button"
              @click="fillDemo(demo.email)"
              class="text-left px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 transition flex items-center justify-between"
            >
              <span>{{ demo.label }}</span>
              <span class="text-[10px] opacity-80">{{ demo.role }}</span>
            </button>
          </div>
        </div>
      </div>

      <!-- Right login form -->
      <div class="lg:col-span-3 p-6 sm:p-10 flex flex-col justify-center">
        <div class="mb-6">
          <h2 class="text-xl font-bold text-slate-800">เข้าสู่ระบบ</h2>
          <p class="text-sm text-slate-500 mt-1">กรอกอีเมลและรหัสผ่านเพื่อเข้าใช้งานระบบ</p>
        </div>

        <form @submit.prevent="submit" class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-slate-700 mb-1">อีเมล</label>
            <input
              v-model.trim="email"
              type="email"
              required
              placeholder="name@ccollege.ac.th"
              class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none text-sm"
            />
          </div>

          <div>
            <label class="block text-sm font-medium text-slate-700 mb-1">รหัสผ่าน</label>
            <div class="relative">
              <input
                v-model="password"
                :type="showPw ? 'text' : 'password'"
                required
                placeholder="••••••••"
                class="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-slate-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none text-sm"
              />
              <button
                type="button"
                @click="showPw = !showPw"
                class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <EyeOff v-if="showPw" class="w-4 h-4" />
                <Eye v-else class="w-4 h-4" />
              </button>
            </div>
          </div>

          <div v-if="errorMsg" class="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
            {{ errorMsg }}
          </div>

          <button
            type="submit"
            :disabled="auth.loading"
            class="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-sm transition disabled:opacity-60"
          >
            {{ auth.loading ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบ' }}
          </button>
        </form>

        <div class="mt-6 pt-5 border-t border-slate-100 text-center text-sm text-slate-600">
          ยังไม่มีบัญชีผู้รับการประเมิน?
          <router-link to="/register" class="text-indigo-600 font-semibold hover:underline">
            ลงทะเบียนผู้รับการประเมิน
          </router-link>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { ShieldCheck, Eye, EyeOff } from 'lucide-vue-next';
import { useAuthStore } from '../stores/auth';
import { getApiError } from '../services/api';
import { useToast } from '../composables/useToast';

const auth = useAuthStore();
const router = useRouter();
const toast = useToast();

const email = ref('');
const password = ref('');
const showPw = ref(false);
const errorMsg = ref('');

const demoUsers = [
  { label: 'งานบุคลากร (Admin)', email: 'admin@ccollege.ac.th', role: 'Admin' },
  { label: 'กรรมการประเมินไอที', email: 'eva.it@ccollege.ac.th', role: 'Evaluator' },
  { label: 'กรรมการประเมินเครื่องกล', email: 'eva.me@ccollege.ac.th', role: 'Evaluator' },
  { label: 'ครูไอที 01 (ผู้รับการประเมิน)', email: 't.it01@ccollege.ac.th', role: 'Evaluatee' },
  { label: 'ครูบรรจุใหม่ 01 (เปลี่ยนรหัสครั้งแรก)', email: 't.new01@ccollege.ac.th', role: 'First Login' },
];

function fillDemo(demoEmail) {
  email.value = demoEmail;
  password.value = '12345678';
  errorMsg.value = '';
}

async function submit() {
  errorMsg.value = '';
  if (!email.value || !password.value) {
    errorMsg.value = 'กรุณากรอกอีเมลและรหัสผ่าน';
    return;
  }
  try {
    const user = await auth.login(email.value, password.value);
    toast.success(`ยินดีต้อนรับ ${user.name_th || user.name}`);
    if (user.must_change_password) {
      router.push('/change-password');
    } else {
      router.push('/dashboard');
    }
  } catch (err) {
    errorMsg.value = getApiError(err, 'เข้าสู่ระบบไม่สำเร็จ');
  }
}
</script>
