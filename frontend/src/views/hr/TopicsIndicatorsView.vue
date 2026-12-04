<template>
  <AppLayout>
    <div class="space-y-6">
      <ScaleGuide />

      <!-- Topic Form -->
      <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
        <h2 class="text-sm font-bold text-slate-800 mb-3">
          {{ editingTopicId ? 'แก้ไขหัวข้อการประเมิน' : 'เพิ่มหัวข้อการประเมิน' }}
        </h2>
        <form @submit.prevent="saveTopic" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
          <div>
            <label class="block text-xs font-medium text-slate-600 mb-1">รหัสหัวข้อ *</label>
            <input v-model.trim="topicForm.code" required placeholder="TOP5" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div class="lg:col-span-2">
            <label class="block text-xs font-medium text-slate-600 mb-1">ชื่อหัวข้อการประเมิน *</label>
            <input v-model.trim="topicForm.title_th" required placeholder="ด้านการบริหาร..." class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div class="lg:col-span-2">
            <label class="block text-xs font-medium text-slate-600 mb-1">คำอธิบาย</label>
            <input v-model.trim="topicForm.description" placeholder="รายละเอียดหัวข้อ" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div>
            <label class="block text-xs font-medium text-slate-600 mb-1">น้ำหนัก (0.00-1.00)</label>
            <input v-model.number="topicForm.weight" type="number" step="0.05" min="0" max="100" required class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div class="lg:col-span-6 flex justify-end gap-2">
            <button v-if="editingTopicId" type="button" @click="resetTopicForm" class="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold">ยกเลิก</button>
            <button type="submit" class="px-5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700">
              {{ editingTopicId ? 'อัปเดตหัวข้อ' : '+ เพิ่มหัวข้อการประเมิน' }}
            </button>
          </div>
        </form>
      </div>

      <!-- Indicator Form -->
      <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
        <h2 class="text-sm font-bold text-slate-800 mb-3">
          {{ editingIndId ? 'แก้ไขตัวชี้วัด' : 'เพิ่มตัวชี้วัดในแต่ละหัวข้อ' }}
        </h2>
        <form @submit.prevent="saveIndicator" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
          <div class="lg:col-span-2">
            <label class="block text-xs font-medium text-slate-600 mb-1">หัวข้อการประเมิน *</label>
            <select v-model="indForm.topic_id" required class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
              <option :value="null" disabled>-- เลือกหัวข้อ --</option>
              <option v-for="t in topics" :key="t.id" :value="t.id">{{ t.code }} - {{ t.title_th }}</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-medium text-slate-600 mb-1">รหัสตัวชี้วัด *</label>
            <input v-model.trim="indForm.code" required placeholder="T1-NEW" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div class="lg:col-span-2">
            <label class="block text-xs font-medium text-slate-600 mb-1">ชื่อตัวชี้วัด *</label>
            <input v-model.trim="indForm.name_th" required placeholder="ชื่อตัวชี้วัด" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div>
            <label class="block text-xs font-medium text-slate-600 mb-1">น้ำหนักคะแนน *</label>
            <input v-model.number="indForm.weight" type="number" step="0.5" min="0.1" required class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div class="lg:col-span-2">
            <label class="block text-xs font-medium text-slate-600 mb-1">รูปแบบการประเมิน *</label>
            <select v-model="indForm.type" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
              <option value="score_1_4">สเกลคะแนน 1 – 4</option>
              <option value="yes_no">ตัวเลือก "มี / ไม่มี"</option>
              <option value="file_url">แนบหลักฐาน (PDF / URL)</option>
            </select>
          </div>
          <div class="lg:col-span-2">
            <label class="block text-xs font-medium text-slate-600 mb-1">หลักฐานที่ใช้แนบ</label>
            <input v-model.trim="indForm.evidence_requirement" placeholder="เช่น ไฟล์ PDF แผนการสอน หรือ URL" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div class="lg:col-span-2">
            <label class="block text-xs font-medium text-slate-600 mb-1">รายละเอียด</label>
            <input v-model.trim="indForm.description" placeholder="รายละเอียดเกณฑ์ตัวชี้วัด" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div class="lg:col-span-6 flex justify-end gap-2">
            <button v-if="editingIndId" type="button" @click="resetIndForm" class="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold">ยกเลิก</button>
            <button type="submit" class="px-5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700">
              {{ editingIndId ? 'อัปเดตตัวชี้วัด' : '+ เพิ่มตัวชี้วัด' }}
            </button>
          </div>
        </form>
      </div>

      <!-- Topics & Nested Indicators List -->
      <div class="space-y-4">
        <div v-for="topic in topics" :key="topic.id" class="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div class="bg-slate-50 px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div>
              <span class="text-xs font-bold px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 mr-2">{{ topic.code }}</span>
              <span class="font-bold text-slate-800">{{ topic.title_th }}</span>
              <span class="text-xs text-slate-500 ml-2">(น้ำหนัก {{ (Number(topic.weight) * 100).toFixed(0) }}%)</span>
              <p v-if="topic.description" class="text-xs text-slate-500 mt-1">{{ topic.description }}</p>
            </div>
            <div class="flex items-center gap-3 text-xs">
              <button @click="editTopic(topic)" class="font-semibold text-indigo-600 hover:underline">แก้ไขหัวข้อ</button>
              <button @click="deleteTopic(topic)" class="font-semibold text-rose-600 hover:underline">ลบหัวข้อ</button>
            </div>
          </div>

          <div class="overflow-x-auto">
            <table class="w-full text-xs">
              <thead class="bg-white border-b border-slate-100 text-slate-500">
                <tr>
                  <th class="px-4 py-2.5 text-left">รหัส</th>
                  <th class="px-4 py-2.5 text-left">ตัวชี้วัด / รายละเอียด</th>
                  <th class="px-4 py-2.5 text-center">รูปแบบประเมิน</th>
                  <th class="px-4 py-2.5 text-center">น้ำหนัก</th>
                  <th class="px-4 py-2.5 text-left">หลักฐานที่ใช้แนบ</th>
                  <th class="px-4 py-2.5 text-right">จัดการ</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                <tr v-for="ind in topic.indicators || []" :key="ind.id" class="hover:bg-slate-50">
                  <td class="px-4 py-2.5 font-semibold text-slate-800 whitespace-nowrap">{{ ind.code }}</td>
                  <td class="px-4 py-2.5">
                    <div class="font-medium text-slate-800">{{ ind.name_th }}</div>
                    <div class="text-slate-500">{{ ind.description }}</div>
                  </td>
                  <td class="px-4 py-2.5 text-center whitespace-nowrap">
                    <span class="px-2 py-0.5 rounded-full font-semibold" :class="typeBadge(ind.type)">
                      {{ typeLabel(ind.type) }}
                    </span>
                  </td>
                  <td class="px-4 py-2.5 text-center font-medium">{{ ind.weight }}</td>
                  <td class="px-4 py-2.5 text-slate-600">{{ ind.evidence_requirement || '-' }}</td>
                  <td class="px-4 py-2.5 text-right whitespace-nowrap space-x-2">
                    <button @click="editIndicator(ind)" class="font-semibold text-indigo-600 hover:underline">แก้ไข</button>
                    <button @click="deleteIndicator(ind)" class="font-semibold text-rose-600 hover:underline">ลบ</button>
                  </td>
                </tr>
                <tr v-if="!topic.indicators || topic.indicators.length === 0">
                  <td colspan="6" class="px-4 py-4 text-center text-slate-400">ยังไม่มีตัวชี้วัดในหัวข้อนี้</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  </AppLayout>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import AppLayout from '../../components/AppLayout.vue';
import ScaleGuide from '../../components/ScaleGuide.vue';
import api, { getApiError } from '../../services/api';
import { useToast } from '../../composables/useToast';

const toast = useToast();
const topics = ref([]);
const editingTopicId = ref(null);
const editingIndId = ref(null);

const topicForm = reactive({ code: '', title_th: '', description: '', weight: 0.25 });
const indForm = reactive({
  topic_id: null,
  code: '',
  name_th: '',
  description: '',
  type: 'score_1_4',
  weight: 1,
  evidence_requirement: '',
});

async function load() {
  try {
    const { data } = await api.get('/api/topics?includeIndicators=true');
    topics.value = data.items || [];
    if (!indForm.topic_id && topics.value.length > 0) {
      indForm.topic_id = topics.value[0].id;
    }
  } catch (err) {
    toast.error(getApiError(err));
  }
}

onMounted(load);

function typeLabel(t) {
  if (t === 'score_1_4') return 'สเกล 1–4';
  if (t === 'yes_no') return 'มี / ไม่มี';
  return 'แนบ PDF / URL';
}

function typeBadge(t) {
  if (t === 'score_1_4') return 'bg-indigo-100 text-indigo-800';
  if (t === 'yes_no') return 'bg-amber-100 text-amber-800';
  return 'bg-sky-100 text-sky-800';
}

function resetTopicForm() {
  editingTopicId.value = null;
  topicForm.code = '';
  topicForm.title_th = '';
  topicForm.description = '';
  topicForm.weight = 0.25;
}

function editTopic(t) {
  editingTopicId.value = t.id;
  topicForm.code = t.code;
  topicForm.title_th = t.title_th;
  topicForm.description = t.description || '';
  topicForm.weight = Number(t.weight);
}

async function saveTopic() {
  try {
    if (editingTopicId.value) {
      await api.put(`/api/topics/${editingTopicId.value}`, topicForm);
      toast.success('แก้ไขหัวข้อสำเร็จ');
    } else {
      await api.post('/api/topics', topicForm);
      toast.success('เพิ่มหัวข้อสำเร็จ');
    }
    resetTopicForm();
    await load();
  } catch (err) {
    toast.error(getApiError(err));
  }
}

async function deleteTopic(t) {
  if (!confirm(`ยืนยันลบหัวข้อ "${t.title_th}" และตัวชี้วัดทั้งหมดภายใต้หัวข้อนี้?`)) return;
  try {
    await api.delete(`/api/topics/${t.id}`);
    toast.success('ลบหัวข้อสำเร็จ');
    await load();
  } catch (err) {
    toast.error(getApiError(err));
  }
}

function resetIndForm() {
  editingIndId.value = null;
  indForm.code = '';
  indForm.name_th = '';
  indForm.description = '';
  indForm.type = 'score_1_4';
  indForm.weight = 1;
  indForm.evidence_requirement = '';
}

function editIndicator(ind) {
  editingIndId.value = ind.id;
  indForm.topic_id = ind.topic_id;
  indForm.code = ind.code;
  indForm.name_th = ind.name_th;
  indForm.description = ind.description || '';
  indForm.type = ind.type;
  indForm.weight = Number(ind.weight);
  indForm.evidence_requirement = ind.evidence_requirement || '';
}

async function saveIndicator() {
  try {
    if (editingIndId.value) {
      await api.put(`/api/indicators/${editingIndId.value}`, indForm);
      toast.success('แก้ไขตัวชี้วัดสำเร็จ');
    } else {
      await api.post('/api/indicators', indForm);
      toast.success('เพิ่มตัวชี้วัดสำเร็จ');
    }
    resetIndForm();
    await load();
  } catch (err) {
    toast.error(getApiError(err));
  }
}

async function deleteIndicator(ind) {
  if (!confirm(`ยืนยันลบตัวชี้วัด "${ind.name_th}"?`)) return;
  try {
    await api.delete(`/api/indicators/${ind.id}`);
    toast.success('ลบตัวชี้วัดสำเร็จ');
    await load();
  } catch (err) {
    toast.error(getApiError(err));
  }
}
</script>
