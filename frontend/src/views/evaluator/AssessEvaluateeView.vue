<template>
  <AppLayout>
    <div v-if="loading" class="py-16 text-center text-slate-500 text-sm">กำลังโหลดแบบประเมิน...</div>

    <div v-else-if="detail" class="space-y-6">
      <!-- Top Evaluatee Info Card (5.3.1) -->
      <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div class="flex items-center gap-2">
            <span class="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-100 text-indigo-800">
              {{ detail.assignment.committee_role === 'chair' ? 'ประธานกรรมการ' : 'กรรมการร่วม' }}
            </span>
            <span
              class="px-2.5 py-0.5 rounded-full text-[11px] font-semibold"
              :class="isSubmitted ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'"
            >
              {{ isSubmitted ? 'ยืนยันผลแล้ว (ล็อกการแก้ไข)' : detail.assignment.status === 'draft' ? 'สถานะ: ร่างคะแนน' : 'สถานะ: ยังไม่ได้ประเมิน' }}
            </span>
          </div>
          <h2 class="text-lg font-bold text-slate-800 mt-1">{{ detail.assignment.evaluatee_name }}</h2>
          <p class="text-xs text-slate-500">
            {{ detail.assignment.department_name || '-' }} | {{ detail.assignment.evaluatee_position || '-' }} | {{ detail.assignment.period_name }}
          </p>
        </div>
        <div class="text-right">
          <div class="text-xs text-slate-500">คะแนนประเมินตนเอง: <strong>{{ detail.self_summary?.percent || 0 }}%</strong></div>
          <div class="text-2xl font-bold text-indigo-700">{{ liveSummary.percent }}%</div>
          <div class="text-xs text-slate-600">
            ให้คะแนนแล้ว {{ liveSummary.scored }} / {{ detail.indicators.length }} ตัวชี้วัด
          </div>
        </div>
      </div>

      <ScaleGuide />

      <!-- Indicators grouped by Topic (5.3.2, 5.3.3, 5.3.4) -->
      <div v-for="topic in detail.topics" :key="topic.id" class="space-y-4">
        <div class="flex items-center gap-2 px-1">
          <span class="px-2.5 py-0.5 rounded-lg bg-slate-800 text-white text-xs font-bold">{{ topic.code }}</span>
          <h3 class="text-base font-bold text-slate-800">{{ topic.title_th }}</h3>
          <span class="text-xs text-slate-500">(น้ำหนัก {{ (Number(topic.weight) * 100).toFixed(0) }}%)</span>
        </div>

        <div
          v-for="ind in indicatorsOf(topic.id)"
          :key="ind.id"
          class="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4"
        >
          <div class="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <div class="flex items-center gap-2">
                <span class="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 text-xs font-bold">{{ ind.code }}</span>
                <h4 class="text-sm font-bold text-slate-800">{{ ind.name_th }}</h4>
              </div>
              <p class="text-xs text-slate-500 mt-1">{{ ind.description }}</p>
            </div>
            <!-- Self Score Badge (5.3.3) -->
            <div class="px-3 py-1.5 rounded-xl bg-sky-50 border border-sky-200 text-xs text-sky-900">
              คะแนนประเมินตนเอง: <strong>{{ formatSelfScore(ind) }}</strong>
            </div>
          </div>

          <!-- Evaluatee Details & Evidence (5.3.2) -->
          <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div class="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-2">
              <div class="text-xs font-bold text-slate-700">รายละเอียดของผู้รับการประเมิน ({{ detailsOf(ind.id).length }})</div>
              <div v-if="detailsOf(ind.id).length === 0" class="text-xs text-slate-400">ไม่มีรายละเอียด</div>
              <div v-for="d in detailsOf(ind.id)" :key="d.id" class="bg-white p-2.5 rounded-lg border border-slate-200 text-xs">
                <div class="font-semibold text-slate-800">{{ d.title }}</div>
                <div class="text-slate-600 mt-0.5">{{ d.description }}</div>
              </div>
            </div>

            <div class="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-2">
              <div class="text-xs font-bold text-slate-700">หลักฐานที่แนบ ({{ attachmentsOf(ind.id).length }})</div>
              <div v-if="attachmentsOf(ind.id).length === 0" class="text-xs text-slate-400">ไม่มีไฟล์หรือลิงก์หลักฐาน</div>
              <div v-for="att in attachmentsOf(ind.id)" :key="att.id" class="bg-white p-2.5 rounded-lg border border-slate-200 flex items-center justify-between gap-2 text-xs">
                <a :href="att.url" target="_blank" rel="noopener" class="text-indigo-700 font-medium hover:underline truncate">
                  {{ att.file_name || att.external_url }}
                </a>
                <button
                  v-if="att.source_type === 'file'"
                  type="button"
                  @click="downloadEvidence(att)"
                  class="text-emerald-700 font-semibold hover:underline shrink-0"
                >
                  ดาวน์โหลด
                </button>
              </div>
            </div>
          </div>

          <!-- Evaluator Score Control (5.3.4, 5.3.8) -->
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-3 pt-2 border-t border-slate-100 items-center">
            <div class="lg:col-span-5">
              <label class="block text-xs font-semibold text-slate-700 mb-1.5">ให้คะแนนกรรมการ *</label>
              <div v-if="ind.type === 'score_1_4'" class="grid grid-cols-4 gap-2">
                <label
                  v-for="lvl in [1, 2, 3, 4]"
                  :key="lvl"
                  class="rounded-xl border p-2 text-center text-xs font-semibold transition"
                  :class="[
                    isSubmitted ? 'cursor-not-allowed opacity-80' : 'cursor-pointer',
                    Number(scoreForms[ind.id].score) === lvl ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-white border-slate-300 text-slate-700',
                  ]"
                >
                  <input type="radio" :disabled="isSubmitted" :value="lvl" v-model.number="scoreForms[ind.id].score" class="sr-only" />
                  ระดับ {{ lvl }}
                </label>
              </div>
              <div v-else class="grid grid-cols-2 gap-2">
                <label
                  class="rounded-xl border p-2 text-center text-xs font-semibold transition"
                  :class="[
                    isSubmitted ? 'cursor-not-allowed opacity-80' : 'cursor-pointer',
                    scoreForms[ind.id].value_yes_no === 1 ? 'bg-emerald-600 border-emerald-600 text-white' : 'bg-white border-slate-300 text-slate-700',
                  ]"
                >
                  <input type="radio" :disabled="isSubmitted" :value="1" v-model.number="scoreForms[ind.id].value_yes_no" class="sr-only" />
                  มี
                </label>
                <label
                  class="rounded-xl border p-2 text-center text-xs font-semibold transition"
                  :class="[
                    isSubmitted ? 'cursor-not-allowed opacity-80' : 'cursor-pointer',
                    scoreForms[ind.id].value_yes_no === 0 ? 'bg-rose-600 border-rose-600 text-white' : 'bg-white border-slate-300 text-slate-700',
                  ]"
                >
                  <input type="radio" :disabled="isSubmitted" :value="0" v-model.number="scoreForms[ind.id].value_yes_no" class="sr-only" />
                  ไม่มี
                </label>
              </div>
            </div>

            <div class="lg:col-span-7">
              <label class="block text-xs font-semibold text-slate-700 mb-1.5">ความเห็นประกอบตัวชี้วัด</label>
              <input
                v-model.trim="scoreForms[ind.id].notes"
                :disabled="isSubmitted"
                placeholder="บันทึกข้อสังเกตหรือคำแนะนำสำหรับตัวชี้วัดนี้..."
                class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs disabled:bg-slate-100"
              />
            </div>
          </div>
        </div>
      </div>

      <!-- Summary Table (5.3.6) -->
      <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <h3 class="text-sm font-bold text-slate-800">สรุปผลลัพธ์การประเมินแต่ละตัวชี้วัดและภาพรวมรายบุคคล</h3>
        <div class="overflow-x-auto">
          <table class="w-full text-xs border-collapse border border-slate-200">
            <thead>
              <tr class="bg-slate-100">
                <th class="border border-slate-200 px-3 py-2 text-left">ตัวชี้วัด</th>
                <th class="border border-slate-200 px-2 py-2 text-center">รูปแบบ</th>
                <th class="border border-slate-200 px-2 py-2 text-center">ประเมินตนเอง</th>
                <th class="border border-slate-200 px-2 py-2 text-center">คะแนนกรรมการ</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="ind in detail.indicators" :key="ind.id">
                <td class="border border-slate-200 px-3 py-2">{{ ind.code }} - {{ ind.name_th }}</td>
                <td class="border border-slate-200 px-2 py-2 text-center">{{ ind.type === 'score_1_4' ? '1–4' : 'มี/ไม่มี' }}</td>
                <td class="border border-slate-200 px-2 py-2 text-center">{{ formatSelfScore(ind) }}</td>
                <td class="border border-slate-200 px-2 py-2 text-center font-bold text-indigo-700">
                  {{ formatMyScore(ind) }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Overall Comment (5.3.5) -->
        <div>
          <label class="block text-xs font-bold text-slate-700 mb-1.5">ความคิดเห็นสรุปโดยภาพรวมของการประเมิน *</label>
          <textarea
            v-model.trim="overallComment"
            :disabled="isSubmitted"
            rows="3"
            placeholder="ระบุจุดเด่น ข้อเสนอแนะ และแนวทางการพัฒนาเพิ่มเติม..."
            class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm disabled:bg-slate-100"
          ></textarea>
        </div>

        <!-- Signature Pad (5.3.7, 5.3.9) -->
        <SignaturePad
          :signature-url="detail.assignment.signature_url"
          :disabled="isSubmitted"
          :saving="savingSig"
          @save-data-url="saveSignatureDataUrl"
          @save-file="saveSignatureFile"
        />

        <!-- Actions (5.3.8, 5.3.10) -->
        <div v-if="!isSubmitted" class="flex flex-wrap items-center justify-end gap-3 pt-2">
          <button
            type="button"
            @click="saveDraft"
            :disabled="saving"
            class="px-5 py-2.5 rounded-xl border border-indigo-600 text-indigo-700 text-xs font-semibold hover:bg-indigo-50 disabled:opacity-50"
          >
            {{ saving ? 'กำลังบันทึก...' : 'บันทึกร่างคะแนน (Draft)' }}
          </button>
          <button
            type="button"
            @click="submitFinal"
            :disabled="submitting"
            class="px-6 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 disabled:opacity-50 shadow-xs"
          >
            {{ submitting ? 'กำลังส่งผลการประเมิน...' : 'ยืนยันและส่งผลการประเมิน (Submit)' }}
          </button>
        </div>
      </div>
    </div>
  </AppLayout>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import AppLayout from '../../components/AppLayout.vue';
import ScaleGuide from '../../components/ScaleGuide.vue';
import SignaturePad from '../../components/SignaturePad.vue';
import api, { getApiError } from '../../services/api';
import { useToast } from '../../composables/useToast';

const route = useRoute();
const router = useRouter();
const toast = useToast();

const loading = ref(true);
const detail = ref(null);
const scoreForms = reactive({});
const overallComment = ref('');
const saving = ref(false);
const savingSig = ref(false);
const submitting = ref(false);

const isSubmitted = computed(() => detail.value?.assignment?.status === 'submitted');

const liveSummary = computed(() => {
  if (!detail.value) return { scored: 0, percent: 0 };
  const indicators = detail.value.indicators || [];
  let scored = 0;
  let sumRatio = 0;
  for (const ind of indicators) {
    const f = scoreForms[ind.id];
    if (!f) continue;
    if (ind.type === 'score_1_4' && f.score != null) {
      scored += 1;
      sumRatio += Number(f.score) / 4;
    } else if (ind.type !== 'score_1_4' && f.value_yes_no != null) {
      scored += 1;
      sumRatio += f.value_yes_no === 1 ? 1 : 0;
    }
  }
  const pct = indicators.length > 0 ? Number(((sumRatio / indicators.length) * 100).toFixed(2)) : 0;
  return { scored, percent: pct };
});

async function load() {
  try {
    const { data } = await api.get(`/api/evaluator/assignments/${route.params.assignmentId}`);
    detail.value = data.data;
    overallComment.value = detail.value.assignment.overall_comment || '';
    for (const ind of detail.value.indicators || []) {
      const existing = (detail.value.results || []).find((r) => Number(r.indicator_id) === Number(ind.id));
      scoreForms[ind.id] = {
        indicator_id: ind.id,
        score: existing?.score != null ? Number(existing.score) : null,
        value_yes_no: existing?.value_yes_no != null ? Number(existing.value_yes_no) : null,
        notes: existing?.notes || '',
      };
    }
  } catch (err) {
    toast.error(getApiError(err));
  } finally {
    loading.value = false;
  }
}

onMounted(load);

function indicatorsOf(topicId) {
  return (detail.value?.indicators || []).filter((i) => Number(i.topic_id) === Number(topicId));
}

function detailsOf(indId) {
  return (detail.value?.details || []).filter((d) => Number(d.indicator_id) === Number(indId));
}

function attachmentsOf(indId) {
  return (detail.value?.attachments || []).filter((a) => Number(a.indicator_id) === Number(indId));
}

function formatSelfScore(ind) {
  const row = (detail.value?.self_evaluations || []).find((s) => Number(s.indicator_id) === Number(ind.id));
  if (!row) return 'ยังไม่ประเมิน';
  return ind.type === 'score_1_4' ? (row.score != null ? `${Number(row.score)} / 4` : '-') : (row.value_yes_no === 1 ? 'มี' : 'ไม่มี');
}

function formatMyScore(ind) {
  const f = scoreForms[ind.id];
  if (!f) return '-';
  if (ind.type === 'score_1_4') return f.score != null ? `${f.score} / 4` : '-';
  return f.value_yes_no === 1 ? 'มี' : f.value_yes_no === 0 ? 'ไม่มี' : '-';
}

function buildResultsPayload() {
  return Object.values(scoreForms);
}

async function downloadEvidence(att) {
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

async function saveDraft() {
  saving.value = true;
  try {
    await api.put(`/api/evaluator/assignments/${route.params.assignmentId}/draft`, {
      results: buildResultsPayload(),
      overall_comment: overallComment.value,
    });
    toast.success('บันทึกร่างคะแนนและความคิดเห็นเรียบร้อยแล้ว');
    await load();
  } catch (err) {
    toast.error(getApiError(err));
  } finally {
    saving.value = false;
  }
}

async function saveSignatureDataUrl(dataUrl) {
  savingSig.value = true;
  try {
    await api.post(`/api/evaluator/assignments/${route.params.assignmentId}/signature`, {
      signatureDataUrl: dataUrl,
    });
    toast.success('บันทึกลายเซ็นสำเร็จ');
    await load();
  } catch (err) {
    toast.error(getApiError(err));
  } finally {
    savingSig.value = false;
  }
}

async function saveSignatureFile(file) {
  savingSig.value = true;
  try {
    const fd = new FormData();
    fd.append('signature', file);
    await api.post(`/api/evaluator/assignments/${route.params.assignmentId}/signature`, fd);
    toast.success('อัปโหลดลายเซ็นสำเร็จ');
    await load();
  } catch (err) {
    toast.error(getApiError(err));
  } finally {
    savingSig.value = false;
  }
}

async function submitFinal() {
  if (!confirm('ยืนยันส่งผลการประเมิน? เมื่อส่งแล้วจะไม่สามารถแก้ไขคะแนนหรือลายเซ็นได้')) return;
  submitting.value = true;
  try {
    await api.post(`/api/evaluator/assignments/${route.params.assignmentId}/submit`, {
      results: buildResultsPayload(),
      overall_comment: overallComment.value,
    });
    toast.success('ยืนยันและส่งผลการประเมินเรียบร้อยแล้ว');
    router.push('/evaluator/assignments');
  } catch (err) {
    toast.error(getApiError(err));
  } finally {
    submitting.value = false;
  }
}
</script>
