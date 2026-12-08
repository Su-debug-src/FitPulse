<template>
  <header class="topbar">
    <a class="brand" href="#" @click.prevent="$emit('navigate', 'plan')"
      ><span class="brand-mark">f<span>p</span></span
      >FitPulse<span class="brand-dot">.</span></a
    >
    <nav aria-label="Main navigation">
      <button
        v-for="item in tabs"
        :key="item.key"
        :class="{ active: view === item.key }"
        :aria-current="view === item.key ? 'page' : undefined"
        @click="$emit('navigate', item.key)"
      >
        {{ item.label }}
      </button>
    </nav>
    <div class="header-right">
      <span class="connection"
        ><i :class="status"></i
        >{{
          status === "connected"
            ? "API connected"
            : status === "loading"
              ? "Connecting"
              : "API offline"
        }}</span
      ><span class="avatar" title="Personal fitness workspace">S</span>
    </div>
  </header>
</template>
<script setup>
defineProps({ view: String, status: String });
defineEmits(["navigate"]);
const tabs = [
  { key: "plan", label: "My training" },
  { key: "library", label: "Exercise library" },
  { key: "history", label: "Workout log" },
];
</script>
