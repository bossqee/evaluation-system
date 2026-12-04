import { ref } from 'vue';

const toasts = ref([]);
let nextId = 1;

export function useToast() {
  function show(message, type = 'success', duration = 3500) {
    const id = nextId++;
    toasts.value.push({ id, message, type });
    setTimeout(() => {
      remove(id);
    }, duration);
  }

  function remove(id) {
    toasts.value = toasts.value.filter((t) => t.id !== id);
  }

  return {
    toasts,
    show,
    success: (msg) => show(msg, 'success'),
    error: (msg) => show(msg, 'error', 4500),
    info: (msg) => show(msg, 'info'),
    remove,
  };
}
