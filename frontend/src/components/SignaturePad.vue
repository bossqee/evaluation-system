<template>
  <div class="rounded-xl border border-slate-200 bg-white p-4">
    <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
      <h4 class="text-sm font-semibold text-slate-800 flex items-center gap-2">
        <PenTool class="w-4 h-4 text-indigo-600" />
        ลงนามการประเมิน (แนบลายเซ็น)
      </h4>
      <div v-if="!disabled" class="inline-flex rounded-lg bg-slate-100 p-0.5 text-xs">
        <button
          type="button"
          @click="mode = 'draw'"
          class="px-3 py-1 rounded-md font-medium transition"
          :class="mode === 'draw' ? 'bg-white shadow-xs text-indigo-700' : 'text-slate-600'"
        >
          วาดลายเซ็น
        </button>
        <button
          type="button"
          @click="mode = 'upload'"
          class="px-3 py-1 rounded-md font-medium transition"
          :class="mode === 'upload' ? 'bg-white shadow-xs text-indigo-700' : 'text-slate-600'"
        >
          อัปโหลดรูปภาพ
        </button>
      </div>
    </div>

    <div v-if="signatureUrl" class="mb-3 p-3 rounded-lg bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center gap-3">
      <img :src="signatureUrl" alt="ลายเซ็นกรรมการ" class="h-20 bg-white border border-slate-200 rounded p-1 object-contain" />
      <div class="text-xs text-emerald-800">
        <div class="font-semibold">แนบลายเซ็นแล้ว</div>
        <div v-if="!disabled" class="text-emerald-700 mt-0.5">สามารถวาดใหม่หรืออัปโหลดไฟล์ใหม่เพื่อเปลี่ยนลายเซ็นได้ก่อนยืนยันส่งผล</div>
      </div>
    </div>

    <div v-if="!disabled && mode === 'draw'" class="space-y-2">
      <div class="border-2 border-dashed border-slate-300 rounded-lg bg-slate-50 overflow-hidden touch-none">
        <canvas
          ref="canvasRef"
          width="520"
          height="160"
          class="w-full h-40 cursor-crosshair block bg-white"
          @mousedown="startDraw"
          @mousemove="draw"
          @mouseup="endDraw"
          @mouseleave="endDraw"
          @touchstart.prevent="startTouch"
          @touchmove.prevent="moveTouch"
          @touchend="endDraw"
        ></canvas>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <button
          type="button"
          @click="clearCanvas"
          class="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-100"
        >
          ล้างลายเซ็น
        </button>
        <button
          type="button"
          @click="submitDrawn"
          :disabled="saving || !hasDrawn"
          class="px-4 py-1.5 text-xs font-semibold rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          {{ saving ? 'กำลังบันทึก...' : 'บันทึกลายเซ็นที่วาด' }}
        </button>
      </div>
    </div>

    <div v-if="!disabled && mode === 'upload'" class="space-y-2">
      <input
        ref="fileInputRef"
        type="file"
        accept="image/png,image/jpeg,image/webp"
        @change="handleFileSelect"
        class="block w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
      />
      <p class="text-[11px] text-slate-500">รองรับไฟล์ PNG, JPG, WEBP ขนาดไม่เกิน 5 MB</p>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { PenTool } from 'lucide-vue-next';

const props = defineProps({
  signatureUrl: { type: String, default: null },
  disabled: { type: Boolean, default: false },
  saving: { type: Boolean, default: false },
});

const emit = defineEmits(['save-data-url', 'save-file']);

const mode = ref('draw');
const canvasRef = ref(null);
const fileInputRef = ref(null);
const isDrawing = ref(false);
const hasDrawn = ref(false);

onMounted(() => {
  initCanvas();
});

function initCanvas() {
  const canvas = canvasRef.value;
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
}

function getPos(e) {
  const canvas = canvasRef.value;
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  return {
    x: (e.clientX - rect.left) * scaleX,
    y: (e.clientY - rect.top) * scaleY,
  };
}

function startDraw(e) {
  isDrawing.value = true;
  hasDrawn.value = true;
  const ctx = canvasRef.value.getContext('2d');
  const pos = getPos(e);
  ctx.beginPath();
  ctx.moveTo(pos.x, pos.y);
}

function draw(e) {
  if (!isDrawing.value) return;
  const ctx = canvasRef.value.getContext('2d');
  const pos = getPos(e);
  ctx.lineTo(pos.x, pos.y);
  ctx.stroke();
}

function startTouch(e) {
  const touch = e.touches[0];
  if (!touch) return;
  startDraw(touch);
}

function moveTouch(e) {
  const touch = e.touches[0];
  if (!touch) return;
  draw(touch);
}

function endDraw() {
  isDrawing.value = false;
}

function clearCanvas() {
  hasDrawn.value = false;
  initCanvas();
}

function submitDrawn() {
  if (!canvasRef.value || !hasDrawn.value) return;
  const dataUrl = canvasRef.value.toDataURL('image/png');
  emit('save-data-url', dataUrl);
}

function handleFileSelect(e) {
  const file = e.target.files?.[0];
  if (!file) return;
  emit('save-file', file);
  if (fileInputRef.value) fileInputRef.value.value = '';
}
</script>
