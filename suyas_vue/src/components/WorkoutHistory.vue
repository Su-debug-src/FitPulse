<template>
  <div class="history-list">
    <p v-if="!workouts.length" class="empty">
      No workouts match. Log an exercise or adjust your filters.
    </p>
    <article v-for="w in workouts" :key="w._id" class="history-row">
      <div class="history-picture">
        <ExerciseDiagram :exercise="w.exercise" />
      </div>
      <div class="history-name">
        <p class="eyebrow">
          {{ w.workoutDate }}
          <span v-if="w.isSample" class="sample-tag">SAMPLE</span>
        </p>
        <h3>{{ w.exerciseName }}</h3>
        <p>{{ w.splitType }} / {{ w.splitDay }}</p>
        <small v-if="w.notes">{{ w.notes }}</small>
      </div>
      <div class="history-numbers">
        <strong>{{ w.sets }} × {{ w.reps }}</strong
        ><small
          >{{ w.weight }} lbs ·
          {{ (w.sets * w.reps * w.weight).toLocaleString() }} lbs volume</small
        >
      </div>
      <div class="history-actions">
        <button
          :disabled="busy"
          :aria-pressed="w.isPersonalRecord"
          :aria-label="`Toggle PR for ${w.exerciseName}`"
          class="pr-button"
          :class="{ marked: w.isPersonalRecord }"
          @click="$emit('pr', w)"
        >
          ✧ PR</button
        ><button class="text-button" :disabled="busy" @click="$emit('edit', w)">
          Edit</button
        ><button
          class="text-button danger-text"
          :disabled="busy"
          @click="$emit('delete', w)"
        >
          Delete
        </button>
      </div>
    </article>
  </div>
</template>
<script setup>
import ExerciseDiagram from "./ExerciseDiagram.vue";
defineProps({ workouts: Array, busy: Boolean });
defineEmits(["pr", "edit", "delete"]);
</script>
