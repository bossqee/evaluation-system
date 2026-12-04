<template>
  <AppLayout>
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <!-- Backup -->
      <div class="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Download class="w-5 h-5" />
          </div>
          <div>
            <h2 class="text-base font-bold text-slate-800">สำรองข้อมูลระบบ (Backup)</h2>
            <p class="text-xs text-slate-500">ส่งออกข้อมูลทั้งหมดในฐานข้อมูลเป็นไฟล์ JSON</p>
          </div>
        </div>
        <p class="text-xs text-slate-600 leading-relaxed">
          ไฟล์สำรองจะรวบรวมข้อมูลผู้ใช้งาน รอบการประเมิน หัวข้อ ตัวชี้วัด การมอบหมาย ผลการประเมินตนเอง ผลประเมินกรรมการ และหลักฐานทั้งหมด
        </p>
        <button
          @click="downloadBackup"
          :disabled="exporting"
          class="px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-50"
        >
          {{ exporting ? 'กำลังสร้างไฟล์สำรอง...' : 'ดาวน์โหลดไฟล์สำรองข้อมูล (.json)' }}
        </button>
      </div>

      <!-- Restore -->
      <div class="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Upload class="w-5 h-5" />
          </div>
          <div>
            <h2 class="text-base font-bold text-slate-800">กู้คืนข้อมูลระบบ (Restore)</h2>
            <p class="text-xs text-slate-500">นำเข้าไฟล์สำรอง (.json) เพื่อกู้คืนข้อมูลกลับสู่ระบบ</p>
          </div>
        </div>
        <div class="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
          คำเตือน: การกู้คืนข้อมูลจะแทนที่ข้อมูลปัจจุบันในตารางที่อยู่ในไฟล์สำรอง โปรดสำรองข้อมูลปัจจุบันก่อนดำเนินการ
        </div>
        <input
          ref="fileRef"
          type="file"
          accept=".json,application/json"
          @change="onFileChange"
          class="block w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-amber-50 file:text-amber-800 hover:file:bg-amber-100"
        />
        <button
          @click="restoreBackup"
          :disabled="restoring || !selectedFile"
          class="px-5 py-2.5 rounded-xl bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700 disabled:opacity-50"
        >
          {{ restoring ? 'กำลังกู้คืนข้อมูล...' : 'ยืนยันกู้คืนข้อมูลจากไฟล์' }}
        </button>

        <div v-if="restoreSummary" class="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
          <div class="font-bold mb-1">กู้คืนข้อมูลสำเร็จ:</div>
          <div class="grid grid-cols-2 gap-1">
            <div v-for="(cnt, tbl) in restoreSummary" :key="tbl">{{ tbl }}: {{ cnt }} แถว</div>
          </div>
        </div>
      </div>
    </div>
  </AppLayout>
</template>

<script setup>
import { ref } from 'vue';
import { Download, Upload } from 'lucide-vue-next';
import AppLayout from '../../components/AppLayout.vue';
import api, { getApiError } from '../../services/api';
import { useToast } from '../../composables/useToast';

const toast = useToast();
const exporting = ref(false);
const restoring = ref(false);
const selectedFile = ref(null);
const fileRef = ref(null);
const restoreSummary = ref(null);

async function downloadBackup() {
  exporting.value = true;
  try {
    const res = await api.get('/api/backup/export', { responseType: 'blob' });
    const url = URL.createObjectURL(res.data);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pes-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('ดาวน์โหลดไฟล์สำรองข้อมูลเรียบร้อยแล้ว');
  } catch (err) {
    toast.error(getApiError(err));
  } finally {
    exporting.value = false;
  }
}

function onFileChange(e) {
  selectedFile.value = e.target.files?.[0] || null;
}

async function restoreBackup() {
  if (!selectedFile.value) return;
  if (!confirm('ยืนยันการกู้คืนข้อมูลจากไฟล์นี้? ข้อมูลปัจจุบันจะถูกแทนที่')) return;

  restoring.value = true;
  restoreSummary.value = null;
  try {
    const fd = new FormData();
    fd.append('file', selectedFile.value);
    const { data } = await api.post('/api/backup/restore', fd);
    restoreSummary.value = data.data?.restored_tables || {};
    toast.success('กู้คืนข้อมูลสำเร็จ');
    selectedFile.value = null;
    if (fileRef.value) fileRef.value.value = '';
  } catch (err) {
    toast.error(getApiError(err));
  } finally {
    restoring.value = false;
  }
}
</script>
