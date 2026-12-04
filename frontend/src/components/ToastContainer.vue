<template>
  <div class="fixed top-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0 no-print">
    <div
      v-for="t in toasts"
      :key="t.id"
      class="pointer-events-auto flex items-start gap-3 rounded-xl px-4 py-3 shadow-lg border text-sm transition-all"
      :class="{
        'bg-emerald-50 border-emerald-200 text-emerald-900': t.type === 'success',
        'bg-rose-50 border-rose-200 text-rose-900': t.type === 'error',
        'bg-sky-50 border-sky-200 text-sky-900': t.type === 'info',
      }"
    >
      <CheckCircle2 v-if="t.type === 'success'" class="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
      <AlertCircle v-else-if="t.type === 'error'" class="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
      <Info v-else class="w-5 h-5 text-sky-600 shrink-0 mt-0.5" />
      <div class="flex-1 font-medium leading-snug">{{ t.message }}</div>
      <button @click="remove(t.id)" class="text-slate-400 hover:text-slate-600">
        <X class="w-4 h-4" />
      </button>
    </div>
  </div>
</template>

<script setup>
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-vue-next';
import { useToast } from '../composables/useToast';

const { toasts, remove } = useToast();
</script>
