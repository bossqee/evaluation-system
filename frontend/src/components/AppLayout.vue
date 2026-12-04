<template>
  <div class="min-h-screen flex bg-slate-50">
    <!-- Mobile backdrop -->
    <div
      v-if="mobileOpen"
      class="fixed inset-0 bg-slate-900/50 z-30 lg:hidden no-print"
      @click="mobileOpen = false"
    ></div>

    <!-- Sidebar -->
    <aside
      class="fixed lg:static inset-y-0 left-0 z-40 w-68 bg-slate-900 text-slate-100 flex flex-col transition-transform duration-200 lg:translate-x-0 no-print"
      :class="mobileOpen ? 'translate-x-0' : '-translate-x-full'"
    >
      <div class="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
        <div class="flex items-center gap-3">
          <div class="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center font-bold text-white shadow-sm">
            PES
          </div>
          <div>
            <div class="text-sm font-bold leading-tight">ระบบประเมินบุคลากร</div>
            <div class="text-[11px] text-slate-400">Vocational Skills Standard</div>
          </div>
        </div>
        <button @click="mobileOpen = false" class="lg:hidden text-slate-400 hover:text-white">
          <X class="w-5 h-5" />
        </button>
      </div>

      <div class="px-4 py-3 border-b border-slate-800 bg-slate-800/40">
        <div class="text-xs font-semibold text-white truncate">{{ auth.user?.name_th || auth.user?.name }}</div>
        <div class="flex items-center gap-2 mt-1">
          <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium" :class="roleBadgeClass">
            {{ roleLabel }}
          </span>
          <span v-if="auth.user?.department_name" class="text-[11px] text-slate-400 truncate">
            {{ auth.user.department_name }}
          </span>
        </div>
      </div>

      <nav class="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        <router-link
          v-for="item in navItems"
          :key="item.to"
          :to="item.to"
          @click="mobileOpen = false"
          class="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors"
          :class="isActive(item.to) ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-300 hover:bg-slate-800 hover:text-white'"
        >
          <component :is="item.icon" class="w-4 h-4 shrink-0" />
          <span>{{ item.label }}</span>
        </router-link>
      </nav>

      <div class="p-3 border-t border-slate-800 space-y-1">
        <router-link
          to="/change-password"
          @click="mobileOpen = false"
          class="flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white"
        >
          <KeyRound class="w-4 h-4" />
          <span>เปลี่ยนรหัสผ่าน</span>
        </router-link>
        <button
          @click="handleLogout"
          class="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium text-rose-300 hover:bg-rose-950/50 hover:text-rose-200"
        >
          <LogOut class="w-4 h-4" />
          <span>ออกจากระบบ</span>
        </button>
      </div>
    </aside>

    <!-- Main content -->
    <div class="flex-1 flex flex-col min-w-0">
      <header class="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-slate-200 px-4 sm:px-6 h-14 flex items-center justify-between no-print">
        <div class="flex items-center gap-3">
          <button
            @click="mobileOpen = true"
            class="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100"
            aria-label="เปิดเมนู"
          >
            <Menu class="w-5 h-5" />
          </button>
          <h1 class="text-base sm:text-lg font-bold text-slate-800 truncate">{{ pageTitle }}</h1>
        </div>
        <div class="flex items-center gap-2 text-xs text-slate-500">
          <span class="hidden sm:inline">{{ auth.user?.email }}</span>
        </div>
      </header>

      <main class="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
        <slot />
      </main>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
  LayoutDashboard,
  CalendarClock,
  ListChecks,
  Users,
  UserCheck,
  BarChart3,
  DatabaseBackup,
  ClipboardEdit,
  FileText,
  UserCog,
  ClipboardCheck,
  KeyRound,
  LogOut,
  Menu,
  X,
} from 'lucide-vue-next';
import { useAuthStore } from '../stores/auth';

const auth = useAuthStore();
const route = useRoute();
const router = useRouter();
const mobileOpen = ref(false);

const pageTitle = computed(() => route.meta?.title || 'ระบบประเมินบุคลากร');

const roleLabel = computed(() => {
  if (auth.role === 'admin') return 'งานบุคลากร (Admin)';
  if (auth.role === 'evaluator') return 'กรรมการผู้ประเมิน';
  return 'ผู้รับการประเมิน';
});

const roleBadgeClass = computed(() => {
  if (auth.role === 'admin') return 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30';
  if (auth.role === 'evaluator') return 'bg-amber-500/20 text-amber-300 border border-amber-500/30';
  return 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30';
});

const navItems = computed(() => {
  const items = [{ to: '/dashboard', label: 'ภาพรวมระบบ (Dashboard)', icon: LayoutDashboard }];

  if (auth.role === 'admin') {
    items.push(
      { to: '/hr/periods', label: 'ช่วงเวลาเปิด-ปิดระบบ', icon: CalendarClock },
      { to: '/hr/topics', label: 'หัวข้อและตัวชี้วัด', icon: ListChecks },
      { to: '/hr/users', label: 'บุคลากรและกรรมการ', icon: Users },
      { to: '/hr/assignments', label: 'มอบหมายกรรมการ', icon: UserCheck },
      { to: '/hr/reports', label: 'ติดตามและรายงานผล', icon: BarChart3 },
      { to: '/hr/backup', label: 'สำรองและกู้คืนข้อมูล', icon: DatabaseBackup }
    );
  } else if (auth.role === 'evaluatee') {
    items.push(
      { to: '/evaluatee/workspace', label: 'บันทึกข้อมูลและหลักฐาน', icon: ClipboardEdit },
      { to: '/evaluatee/report', label: 'ผลประเมินและส่งออก PDF', icon: FileText },
      { to: '/evaluatee/profile', label: 'ข้อมูลส่วนตัว', icon: UserCog }
    );
  } else if (auth.role === 'evaluator') {
    items.push({ to: '/evaluator/assignments', label: 'รายชื่อผู้รับการประเมิน', icon: ClipboardCheck });
  }

  return items;
});

function isActive(path) {
  return route.path === path || route.path.startsWith(`${path}/`);
}

function handleLogout() {
  auth.logout();
  router.push('/login');
}
</script>
