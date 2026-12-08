<template>
  <div class="exercise-diagram" :class="{ paired }">
    <template v-if="exercise?.diagramKey && !failed">
      <img
        :src="`/exercises/${exercise.diagramKey}-1.png`"
        :alt="`${exercise.name}: starting position`"
        loading="lazy"
        @error="failed = true"
      />
      <img
        v-if="paired"
        :src="`/exercises/${exercise.diagramKey}-2.png`"
        :alt="`${exercise.name}: finishing position`"
        loading="lazy"
        @error="failed = true"
      />
    </template>
    <div v-else class="no-diagram">
      <span>↗</span>
      <p>{{ failed ? "Illustration unavailable" : "Custom exercise" }}</p>
      <small>{{ exercise?.equipment || "No diagram selected" }}</small>
    </div>
  </div>
</template>
<script setup>
import { ref, watch } from "vue";
const props = defineProps({ exercise: Object, paired: Boolean });
const failed = ref(false);
watch(
  () => props.exercise?.diagramKey,
  () => {
    failed.value = false;
  },
);
</script>
