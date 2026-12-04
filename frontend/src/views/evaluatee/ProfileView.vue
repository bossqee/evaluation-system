<template>
  <AppLayout>
    <div class="max-w-xl mx-auto bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
      <h2 class="text-base font-bold text-slate-800">แก้ไขข้อมูลส่วนตัวเบื้องต้น</h2>

      <form @submit.prevent="save" class="space-y-4">
        <div>
          <label class="block text-xs font-medium text-slate-600 mb-1">อีเมล (ไม่สามารถแก้ไขได้)</label>
          <input :value="auth.user?.email" disabled class="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-100 text-sm text-slate-500" />
        </div>
        <div>
          <label class="block text-xs font-medium text-slate-600 mb-1">ชื่อ - นามสกุล *</label>
          <input v-model.trim="form.name_th" required class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-medium text-slate-600 mb-1">แผนกวิชา</label>
            <select v-model="form.department_id" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
              <option :value="null">-- ไม่ระบุ --</option>
              <option v-for="d in departments" :key="d.id" :value="d.id">{{ d.name_th }}</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-medium text-slate-600 mb-1">ฝ่ายงาน</label>
            <select v-model="form.org_group_id" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
              <option :value="null">-- ไม่ระบุ --</option>
              <option v-for="g in orgGroups" :key="g.id" :value="g.id">{{ g.name_th }}</option>
            </select>
          </div>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-medium text-slate-600 mb-1">ตำแหน่ง</label>
            <input v-model.trim="form.position" class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div>
            <label class="block text-xs font-medium text-slate-600 mb-1">เบอร์โทรศัพท์</label>
            <input v-model.trim="form.phone" class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
        </div>

        <div class="flex items-center justify-between pt-2">
          <router-link to="/change-password" class="text-xs font-semibold text-indigo-600 hover:underline">
            เปลี่ยนรหัสผ่าน →
          </router-link>
          <button
            type="submit"
            :disabled="saving"
            class="px-5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-50"
          >
            {{ saving ? 'กำลังบันทึก...' : 'บันทึกข้อมูลส่วนตัว' }}
          </button>
        </div>
      </form>
    </div>
  </AppLayout>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import AppLayout from '../../components/AppLayout.vue';
import api, { getApiError } from '../../services/api';
import { useAuthStore } from '../../stores/auth';
import { useToast } from '../../composables/useToast';

const auth = useAuthStore();
const toast = useToast();
const departments = ref([]);
const orgGroups = ref([]);
const saving = ref(false);

const form = reactive({
  name_th: auth.user?.name_th || '',
  department_id: auth.user?.department_id ?? null,
  org_group_id: auth.user?.org_group_id ?? null,
  position: auth.user?.position || '',
  phone: auth.user?.phone || '',
});

onMounted(async () => {
  try {
    const [metaRes, me] = await Promise.all([api.get('/api/meta/departments'), auth.fetchMe()]);
    departments.value = metaRes.data.data?.departments || [];
    orgGroups.value = metaRes.data.data?.org_groups || [];
    if (me) {
      form.name_th = me.name_th;
      form.department_id = me.department_id;
      form.org_group_id = me.org_group_id;
      form.position = me.position || '';
      form.phone = me.phone || '';
    }
  } catch {
    // ignore
  }
});

async function save() {
  saving.value = true;
  try {
    await auth.updateProfile(form);
    toast.success('บันทึกข้อมูลส่วนตัวสำเร็จ');
  } catch (err) {
    toast.error(getApiError(err));
  } finally {
    saving.value = false;
  }
}
</script>
