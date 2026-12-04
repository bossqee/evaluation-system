<template>
  <AppLayout>
    <div v-if="loading" class="py-16 text-center text-slate-500 text-sm">กำลังโหลดข้อมูลการประเมิน...</div>

    <div v-else-if="ws" class="space-y-6">
      <!-- Progress Summary Header (5.2.7) -->
      <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div class="text-xs font-semibold text-indigo-600">{{ ws.period?.name_th }}</div>
            <h2 class="text-lg font-bold text-slate-800">ความคืบหน้าในการดำเนินงานและการประเมินตนเอง</h2>
          </div>
          <div class="flex items-center gap-3">
            <span
              class="px-3 py-1 rounded-full text-xs font-semibold"
              :class="ws.period?.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'"
            >
              {{ ws.period?.is_active ? 'ระบบเปิดรับข้อมูล' : 'ระบบปิดรับข้อมูลแล้ว' }}
            </span>
            <router-link
              to="/evaluatee/report"
              class="px-4 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
            >
              ดูผล / Export PDF
            </router-link>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
          <div class="sm:col-span-2 space-y-1.5">
            <div class="flex justify-between text-xs">
              <span class="font-medium text-slate-700">
                ตัวชี้วัดที่บันทึกครบถ้วน (ประเมินตนเอง + มีรายละเอียด/หลักฐาน)
              </span>
              <span class="font-bold text-indigo-700">
                {{ ws.progress?.completedIndicators || 0 }} / {{ ws.progress?.totalIndicators || 0 }} ตัวชี้วัด ({{ ws.progress?.percent || 0 }}%)
              </span>
            </div>
            <div class="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
              <div
                class="h-full bg-indigo-600 rounded-full transition-all duration-300"
                :style="{ width: `${ws.progress?.percent || 0}%` }"
              ></div>
            </div>
          </div>
          <div class="p-3 rounded-xl bg-slate-50 border border-slate-200 text-center">
            <div class="text-[11px] text-slate-500">คะแนนประเมินตนเองรวม</div>
            <div class="text-xl font-bold text-emerald-700">{{ ws.self_summary?.percent || 0 }}%</div>
          </div>
        </div>
      </div>

      <ScaleGuide />

      <!-- Topics & Indicators -->
      <div v-for="topic in ws.topics" :key="topic.id" class="space-y-4">
        <div class="flex items-center gap-2 px-1">
          <span class="px-2.5 py-0.5 rounded-lg bg-indigo-600 text-white text-xs font-bold">{{ topic.code }}</span>
          <h3 class="text-base font-bold text-slate-800">{{ topic.title_th }}</h3>
          <span class="text-xs text-slate-500">(น้ำหนัก {{ (Number(topic.weight) * 100).toFixed(0) }}%)</span>
        </div>

        <div
          v-for="ind in indicatorsOf(topic.id)"
          :key="ind.id"
          class="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-5"
        >
          <!-- Indicator Header -->
          <div class="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <div class="flex items-center gap-2">
                <span class="text-xs font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded">{{ ind.code }}</span>
                <h4 class="text-sm font-bold text-slate-800">{{ ind.name_th }}</h4>
              </div>
              <p class="text-xs text-slate-500 mt-1">{{ ind.description }}</p>
              <p v-if="ind.evidence_requirement" class="text-xs text-sky-700 mt-1">
                หลักฐานที่แนะนำ: {{ ind.evidence_requirement }}
              </p>
            </div>
            <span
              class="px-3 py-1 rounded-full text-xs font-semibold shrink-0"
              :class="indicatorStatusClass(ind.id)"
            >
              {{ indicatorStatusText(ind.id) }}
            </span>
          </div>

          <!-- 1) Multiple Detail Items Section (5.2.3) -->
          <div class="space-y-3">
            <div class="flex items-center justify-between">
              <h5 class="text-xs font-bold text-slate-700 uppercase tracking-wide">
                1. รายละเอียดประกอบการประเมิน (เพิ่มได้มากกว่า 1 รายการ) — {{ detailsOf(ind.id).length }} รายการ
              </h5>
            </div>

            <!-- Existing detail items -->
            <div v-if="detailsOf(ind.id).length > 0" class="space-y-2">
              <div
                v-for="det in detailsOf(ind.id)"
                :key="det.id"
                class="p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-start justify-between gap-2"
              >
                <div v-if="editingDetailId === det.id" class="flex-1 space-y-2">
                  <input v-model.trim="editDetailForm.title" class="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs" />
                  <textarea v-model.trim="editDetailForm.description" rows="2" class="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs"></textarea>
                  <div class="flex gap-2">
                    <button @click="saveEditDetail(det.id)" class="px-3 py-1 rounded-lg bg-indigo-600 text-white text-xs font-semibold">บันทึก</button>
                    <button @click="editingDetailId = null" class="px-3 py-1 rounded-lg border border-slate-300 text-xs">ยกเลิก</button>
                  </div>
                </div>
                <div v-else class="flex-1">
                  <div class="text-xs font-bold text-slate-800">{{ det.title }}</div>
                  <div class="text-xs text-slate-600 mt-0.5">{{ det.description }}</div>
                  <div v-if="det.work_date" class="text-[11px] text-slate-400 mt-1">วันที่ดำเนินการ: {{ String(det.work_date).slice(0, 10) }}</div>
                </div>
                <div v-if="ws.period?.is_active && editingDetailId !== det.id" class="flex items-center gap-2 text-xs shrink-0">
                  <button @click="startEditDetail(det)" class="text-indigo-600 font-semibold hover:underline">แก้ไข</button>
                  <button @click="deleteDetail(det.id)" class="text-rose-600 font-semibold hover:underline">ลบ</button>
                </div>
              </div>
            </div>

            <!-- Add new detail item form -->
            <form
              v-if="ws.period?.is_active"
              @submit.prevent="addDetail(ind.id)"
              class="grid grid-cols-1 sm:grid-cols-6 gap-2 bg-slate-50/70 p-3 rounded-xl border border-dashed border-slate-300"
            >
              <input
                v-model.trim="detailForms[ind.id].title"
                required
                placeholder="หัวข้อรายละเอียดผลงาน / กิจกรรม *"
                class="sm:col-span-2 px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
              />
              <input
                v-model.trim="detailForms[ind.id].description"
                required
                placeholder="คำอธิบายรายละเอียด *"
                class="sm:col-span-2 px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
              />
              <input
                v-model="detailForms[ind.id].work_date"
                type="date"
                class="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
              />
              <button
                type="submit"
                class="px-3 py-1.5 rounded-lg bg-slate-800 text-white text-xs font-semibold hover:bg-slate-900"
              >
                + เพิ่มรายละเอียด
              </button>
            </form>
          </div>

          <!-- 2) Evidence Attachments (File PDF/Image/Doc or URL) (5.2.4) -->
          <div class="space-y-3 pt-2 border-t border-slate-100">
            <h5 class="text-xs font-bold text-slate-700 uppercase tracking-wide">
              2. หลักฐานประกอบการประเมิน (ไฟล์ PDF / รูปภาพ หรือ URL) — {{ attachmentsOf(ind.id).length }} รายการ
            </h5>

            <div v-if="attachmentsOf(ind.id).length > 0" class="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div
                v-for="att in attachmentsOf(ind.id)"
                :key="att.id"
                class="p-2.5 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-2 text-xs"
              >
                <div class="flex items-center gap-2 min-w-0">
                  <Link2 v-if="att.source_type === 'url'" class="w-4 h-4 text-sky-600 shrink-0" />
                  <FileText v-else class="w-4 h-4 text-indigo-600 shrink-0" />
                  <a
                    :href="att.url"
                    target="_blank"
                    rel="noopener"
                    class="font-medium text-indigo-700 hover:underline truncate"
                  >
                    {{ att.file_name || att.external_url }}
                  </a>
                </div>
                <div class="flex items-center gap-2 shrink-0">
                  <button
                    v-if="att.source_type === 'file'"
                    type="button"
                    @click="downloadFile(att)"
                    class="text-emerald-700 font-semibold hover:underline"
                  >
                    ดาวน์โหลด
                  </button>
                  <button
                    v-if="ws.period?.is_active"
                    type="button"
                    @click="deleteEvidence(att.id)"
                    class="text-rose-600 font-semibold hover:underline"
                  >
                    ลบ
                  </button>
                </div>
              </div>
            </div>

            <div v-if="ws.period?.is_active" class="grid grid-cols-1 lg:grid-cols-2 gap-3">
              <!-- File Upload -->
              <div class="p-3 rounded-xl border border-slate-200 bg-slate-50/50 flex flex-col gap-2">
                <span class="text-[11px] font-semibold text-slate-600">อัปโหลดไฟล์ (PDF, PNG, JPG, Office, ZIP)</span>
                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.zip"
                  @change="uploadFile(ind, $event)"
                  class="text-xs text-slate-600 file:mr-2 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-700"
                />
              </div>
              <!-- URL Attach -->
              <form @submit.prevent="attachUrl(ind)" class="p-3 rounded-xl border border-slate-200 bg-slate-50/50 flex flex-col gap-2">
                <span class="text-[11px] font-semibold text-slate-600">หรือแนบลิงก์ URL หลักฐานออนไลน์</span>
                <div class="flex gap-2">
                  <input
                    v-model.trim="urlForms[ind.id].title"
                    placeholder="ชื่อลิงก์"
                    class="w-1/3 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                  />
                  <input
                    v-model.trim="urlForms[ind.id].url"
                    type="url"
                    required
                    placeholder="https://..."
                    class="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                  />
                  <button type="submit" class="px-3 py-1.5 rounded-lg bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700">
                    แนบ URL
                  </button>
                </div>
              </form>
            </div>
          </div>

          <!-- 3) Self-evaluation Score (5.2.5, 5.2.6) -->
          <div class="space-y-3 pt-2 border-t border-slate-100">
            <h5 class="text-xs font-bold text-slate-700 uppercase tracking-wide">
              3. บันทึก / แก้ไขข้อมูลการประเมินตนเอง
            </h5>
            <form @submit.prevent="saveSelfEval(ind)" class="grid grid-cols-1 lg:grid-cols-12 gap-3 items-end">
              <div class="lg:col-span-5">
                <div v-if="ind.type === 'score_1_4'" class="grid grid-cols-4 gap-2">
                  <label
                    v-for="lvl in [1, 2, 3, 4]"
                    :key="lvl"
                    class="cursor-pointer rounded-xl border p-2 text-center text-xs font-semibold transition"
                    :class="Number(selfForms[ind.id].score) === lvl ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'"
                  >
                    <input type="radio" :value="lvl" v-model.number="selfForms[ind.id].score" class="sr-only" />
                    ระดับ {{ lvl }}
                  </label>
                </div>
                <div v-else class="grid grid-cols-2 gap-2">
                  <label
                    class="cursor-pointer rounded-xl border p-2 text-center text-xs font-semibold transition"
                    :class="selfForms[ind.id].value_yes_no === 1 ? 'bg-emerald-600 border-emerald-600 text-white' : 'bg-white border-slate-300 text-slate-700'"
                  >
                    <input type="radio" :value="1" v-model.number="selfForms[ind.id].value_yes_no" class="sr-only" />
                    มีหลักฐาน / ปฏิบัติ
                  </label>
                  <label
                    class="cursor-pointer rounded-xl border p-2 text-center text-xs font-semibold transition"
                    :class="selfForms[ind.id].value_yes_no === 0 ? 'bg-rose-600 border-rose-600 text-white' : 'bg-white border-slate-300 text-slate-700'"
                  >
                    <input type="radio" :value="0" v-model.number="selfForms[ind.id].value_yes_no" class="sr-only" />
                    ไม่มี
                  </label>
                </div>
              </div>

              <div class="lg:col-span-5">
                <input
                  v-model.trim="selfForms[ind.id].note"
                  placeholder="บันทึกหมายเหตุการประเมินตนเอง..."
                  class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>

              <div class="lg:col-span-2">
                <button
                  v-if="ws.period?.is_active"
                  type="submit"
                  class="w-full py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                >
                  บันทึกผลตนเอง
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  </AppLayout>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import { FileText, Link2 } from 'lucide-vue-next';
import AppLayout from '../../components/AppLayout.vue';
import ScaleGuide from '../../components/ScaleGuide.vue';
import api, { getApiError } from '../../services/api';
import { useToast } from '../../composables/useToast';

const toast = useToast();
const loading = ref(true);
const ws = ref(null);

const detailForms = reactive({});
const urlForms = reactive({});
const selfForms = reactive({});

const editingDetailId = ref(null);
const editDetailForm = reactive({ title: '', description: '' });

async function loadWorkspace() {
  try {
    const { data } = await api.get('/api/evaluatee/workspace');
    ws.value = data.data;
    if (ws.value) {
      for (const ind of ws.value.indicators || []) {
        if (!detailForms[ind.id]) detailForms[ind.id] = { title: '', description: '', work_date: '' };
        if (!urlForms[ind.id]) urlForms[ind.id] = { title: '', url: '' };
        const existingSelf = (ws.value.self_evaluations || []).find((s) => Number(s.indicator_id) === Number(ind.id));
        selfForms[ind.id] = {
          score: existingSelf?.score != null ? Number(existingSelf.score) : null,
          value_yes_no: existingSelf?.value_yes_no != null ? Number(existingSelf.value_yes_no) : null,
          note: existingSelf?.note || '',
        };
      }
    }
  } catch (err) {
    toast.error(getApiError(err));
  } finally {
    loading.value = false;
  }
}

onMounted(loadWorkspace);

function indicatorsOf(topicId) {
  return (ws.value?.indicators || []).filter((i) => Number(i.topic_id) === Number(topicId));
}

function detailsOf(indId) {
  return (ws.value?.details || []).filter((d) => Number(d.indicator_id) === Number(indId));
}

function attachmentsOf(indId) {
  return (ws.value?.attachments || []).filter((a) => Number(a.indicator_id) === Number(indId));
}

function progressItem(indId) {
  return (ws.value?.progress?.byIndicator || []).find((b) => Number(b.indicator_id) === Number(indId));
}

function indicatorStatusText(indId) {
  const p = progressItem(indId);
  if (p?.completed) return 'บันทึกสมบูรณ์';
  if (p?.partial) return 'อยู่ระหว่างดำเนินการ';
  return 'ยังไม่บันทึกข้อมูล';
}

function indicatorStatusClass(indId) {
  const p = progressItem(indId);
  if (p?.completed) return 'bg-emerald-100 text-emerald-800';
  if (p?.partial) return 'bg-amber-100 text-amber-800';
  return 'bg-slate-100 text-slate-600';
}

async function addDetail(indicatorId) {
  const f = detailForms[indicatorId];
  try {
    await api.post('/api/evaluatee/details', {
      period_id: ws.value.period.id,
      indicator_id: indicatorId,
      title: f.title,
      description: f.description,
      work_date: f.work_date || null,
    });
    f.title = '';
    f.description = '';
    f.work_date = '';
    toast.success('เพิ่มรายละเอียดประกอบการประเมินสำเร็จ');
    await loadWorkspace();
  } catch (err) {
    toast.error(getApiError(err));
  }
}

function startEditDetail(det) {
  editingDetailId.value = det.id;
  editDetailForm.title = det.title;
  editDetailForm.description = det.description;
}

async function saveEditDetail(id) {
  try {
    await api.put(`/api/evaluatee/details/${id}`, editDetailForm);
    editingDetailId.value = null;
    toast.success('แก้ไขรายละเอียดสำเร็จ');
    await loadWorkspace();
  } catch (err) {
    toast.error(getApiError(err));
  }
}

async function deleteDetail(id) {
  if (!confirm('ยืนยันลบรายละเอียดรายการนี้?')) return;
  try {
    await api.delete(`/api/evaluatee/details/${id}`);
    toast.success('ลบรายละเอียดสำเร็จ');
    await loadWorkspace();
  } catch (err) {
    toast.error(getApiError(err));
  }
}

async function uploadFile(ind, event) {
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    const fd = new FormData();
    fd.append('period_id', ws.value.period.id);
    fd.append('indicator_id', ind.id);
    if (ind.evidence_types?.[0]?.id) {
      fd.append('evidence_type_id', ind.evidence_types[0].id);
    }
    fd.append('file', file);
    await api.post('/api/evaluatee/evidences/file', fd);
    toast.success('อัปโหลดหลักฐานสำเร็จ');
    event.target.value = '';
    await loadWorkspace();
  } catch (err) {
    toast.error(getApiError(err));
  }
}

async function attachUrl(ind) {
  const f = urlForms[ind.id];
  try {
    await api.post('/api/evaluatee/evidences/url', {
      period_id: ws.value.period.id,
      indicator_id: ind.id,
      evidence_type_id: ind.evidence_types?.[0]?.id || null,
      title: f.title || f.url,
      url: f.url,
    });
    f.title = '';
    f.url = '';
    toast.success('แนบลิงก์ URL สำเร็จ');
    await loadWorkspace();
  } catch (err) {
    toast.error(getApiError(err));
  }
}

async function deleteEvidence(id) {
  if (!confirm('ยืนยันลบหลักฐานนี้?')) return;
  try {
    await api.delete(`/api/evaluatee/evidences/${id}`);
    toast.success('ลบหลักฐานสำเร็จ');
    await loadWorkspace();
  } catch (err) {
    toast.error(getApiError(err));
  }
}

async function downloadFile(att) {
  try {
    const res = await api.get(`/api/evidences/${att.id}/download`, { responseType: 'blob' });
    const url = URL.createObjectURL(res.data);
    const a = document.createElement('a');
    a.href = url;
    a.download = att.file_name || 'evidence';
    a.click();
    URL.revokeObjectURL(url);
  } catch (err) {
    toast.error(getApiError(err));
  }
}

async function saveSelfEval(ind) {
  const f = selfForms[ind.id];
  try {
    await api.put(`/api/evaluatee/self-evaluations/${ind.id}`, {
      period_id: ws.value.period.id,
      score: ind.type === 'score_1_4' ? f.score : null,
      value_yes_no: ind.type !== 'score_1_4' ? f.value_yes_no : null,
      note: f.note,
    });
    toast.success(`บันทึกผลประเมินตนเอง (${ind.code}) สำเร็จ`);
    await loadWorkspace();
  } catch (err) {
    toast.error(getApiError(err));
  }
}
</script>
