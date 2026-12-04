<template>
  <div class="rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs text-slate-700">
    <div class="font-semibold text-slate-800 mb-1.5">คำอธิบายเกณฑ์ระดับคะแนน 1 – 4</div>
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
      <div v-for="s in levels" :key="s.level" class="flex items-start gap-2">
        <span
          class="inline-flex items-center justify-center w-5 h-5 rounded-full text-[11px] font-bold shrink-0"
          :class="badgeClass(s.level)"
        >
          {{ s.level }}
        </span>
        <span class="leading-relaxed">{{ s.description }}</span>
      </div>
    </div>
  </div>
</template>

<script setup>
const levels = [
  { level: 1, description: 'ปฏิบัติได้ต่ำกว่าระดับการปฏิบัติที่คาดหวังมาก' },
  { level: 2, description: 'ปฏิบัติได้ต่ำกว่าระดับการปฏิบัติที่คาดหวัง' },
  { level: 3, description: 'ปฏิบัติได้ตามระดับการปฏิบัติที่คาดหวัง' },
  { level: 4, description: 'ปฏิบัติได้สูงกว่าระดับการปฏิบัติที่คาดหวัง' },
];

function badgeClass(lvl) {
  if (lvl === 4) return 'bg-emerald-600 text-white';
  if (lvl === 3) return 'bg-sky-600 text-white';
  if (lvl === 2) return 'bg-amber-500 text-white';
  return 'bg-rose-600 text-white';
}
</script>
