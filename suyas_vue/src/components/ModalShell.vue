<template>
  <dialog
    ref="dialog"
    class="modal"
    @cancel.prevent="!busy && $emit('close')"
    @click="backdropClick"
  >
    <header class="modal-header">
      <div>
        <p class="eyebrow">FITPULSE / YOUR TRAINING</p>
        <h2>{{ title }}</h2>
      </div>
      <button
        class="icon-button"
        aria-label="Close dialog"
        :disabled="busy"
        @click="$emit('close')"
      >
        ×
      </button>
    </header>
    <slot />
  </dialog>
</template>
<script setup>
import { ref, onMounted, onBeforeUnmount } from "vue";
const props = defineProps({ title: String, busy: Boolean });
const emit = defineEmits(["close"]);
const dialog = ref(null);
let previous;
function backdropClick(event) {
  if (event.target === dialog.value && !props.busy) {
    const r = dialog.value.getBoundingClientRect();
    if (
      event.clientX < r.left ||
      event.clientX > r.right ||
      event.clientY < r.top ||
      event.clientY > r.bottom
    )
      emit("close");
  }
}
onMounted(() => {
  previous = document.activeElement;
  dialog.value.showModal();
});
onBeforeUnmount(() => {
  dialog.value?.close();
  previous?.focus();
});
</script>
