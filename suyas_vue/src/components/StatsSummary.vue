<template>
  <section class="stats" aria-label="Workout statistics">
    <div>
      <span class="stat-icon coral">↗</span>
      <p>
        <small>Logged exercises</small
        ><strong>{{ workouts.length }}<span>entries</span></strong>
      </p>
    </div>
    <div>
      <span class="stat-icon lavender">▥</span>
      <p>
        <small>Total volume lifted</small
        ><strong>{{ volume.toLocaleString() }}<span>lbs</span></strong>
      </p>
    </div>
    <div>
      <span class="stat-icon green">✧</span>
      <p>
        <small>Personal records</small
        ><strong
          >{{ workouts.filter((w) => w.isPersonalRecord).length
          }}<span>marked PRs</span></strong
        >
      </p>
    </div>
    <div>
      <span class="stat-icon sand">◷</span>
      <p>
        <small>Training days logged</small
        ><strong
          >{{ new Set(workouts.map((w) => w.workoutDate)).size
          }}<span>days</span></strong
        >
      </p>
    </div>
  </section>
</template>
<script setup>
import { computed } from "vue";
const props = defineProps({ workouts: { type: Array, default: () => [] } });
const volume = computed(() =>
  props.workouts.reduce((sum, w) => sum + w.sets * w.reps * w.weight, 0),
);
</script>
