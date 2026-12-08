<template>
  <article class="exercise-card">
    <button
      class="card-picture"
      :aria-label="`View ${exercise.name} instructions`"
      @click="$emit('details', exercise)"
    >
      <span class="muscle-tag">{{ exercise.muscleGroup }}</span
      ><ExerciseDiagram :exercise="exercise" /><span class="picture-action"
        >View movement ↗</span
      >
    </button>
    <div class="card-content">
      <p class="eyebrow">{{ exercise.equipment }}</p>
      <h3>{{ exercise.name }}</h3>
      <div v-if="entry" class="prescription">
        <span
          ><b>{{ entry.sets }}</b> sets</span
        ><span
          ><b>{{ entry.reps }}</b> reps</span
        ><span
          ><b>{{ entry.weight || "BW" }}</b
          >{{ entry.weight ? " lbs" : "" }}</span
        >
      </div>
      <p v-else class="library-sub">
        {{ exercise.difficulty }}<span v-if="exercise.isCustom"> · Custom</span>
      </p>
      <div class="card-footer">
        <button class="text-button" @click="$emit('details', exercise)">
          How to do it <span>↗</span></button
        ><button class="button small" @click="$emit('action', exercise, entry)">
          {{ entry ? "+ Log exercise" : "+ Add to day" }}
        </button>
      </div>
      <div v-if="entry" class="entry-tools">
        <button @click="$emit('edit', entry)">Edit targets</button
        ><button class="danger-text" @click="$emit('remove', entry)">
          Remove
        </button>
      </div>
    </div>
  </article>
</template>
<script setup>
import ExerciseDiagram from "./ExerciseDiagram.vue";
defineProps({ exercise: Object, entry: Object });
defineEmits(["details", "action", "edit", "remove"]);
</script>
