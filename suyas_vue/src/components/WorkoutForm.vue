<template>
  <ModalShell
    :title="editing ? 'Edit workout entry' : 'Log your exercise'"
    :busy="busy"
    @close="$emit('close')"
  >
    <form class="modal-body" @submit.prevent="$emit('save', { ...form })">
      <label
        >Exercise<select v-model="form.exercise" required>
          <option v-for="ex in exercises" :key="ex._id" :value="ex._id">
            {{ ex.name }}
          </option>
        </select></label
      >
      <div class="form-grid">
        <label
          >Training split<select
            v-model="form.splitType"
            @change="form.splitDay = activeRoutine.days[0].name"
          >
            <option v-for="r in routines" :key="r._id">{{ r.name }}</option>
          </select></label
        ><label
          >Training day<select v-model="form.splitDay">
            <option v-for="d in activeRoutine?.days || []" :key="d._id">
              {{ d.name }}
            </option>
          </select></label
        >
      </div>
      <div class="form-grid three">
        <label
          >Sets<input
            v-model.number="form.sets"
            type="number"
            min="1"
            max="50"
            required /></label
        ><label
          >Reps per set<input
            v-model.number="form.reps"
            type="number"
            min="1"
            max="500"
            required /></label
        ><label
          >Weight (lbs)<input
            v-model.number="form.weight"
            type="number"
            min="0"
            max="2000"
            step="0.5"
            required
        /></label>
      </div>
      <p class="field-note">
        For bodyweight movements, use 0 lbs or enter added weight. For
        dumbbells, enter combined weight. Volume = sets × reps × recorded
        weight.
      </p>
      <label
        >Workout date<input v-model="form.workoutDate" type="date" required
      /></label>
      <label
        >Notes <span class="optional">(optional)</span
        ><textarea
          v-model.trim="form.notes"
          maxlength="500"
          rows="2"
          placeholder="How did that set feel?"
        />
      </label>
      <label class="checkbox"
        ><input type="checkbox" v-model="form.isPersonalRecord" /> Mark as a
        personal record</label
      >
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <div class="modal-actions">
        <button
          type="button"
          class="button secondary"
          :disabled="busy"
          @click="$emit('close')"
        >
          Cancel</button
        ><button class="button primary" :disabled="busy">
          {{ busy ? "Saving…" : "Save workout" }}
        </button>
      </div>
    </form>
  </ModalShell>
</template>
<script setup>
import { reactive, computed } from "vue";
import ModalShell from "./ModalShell.vue";
const props = defineProps({
  initial: Object,
  editing: Boolean,
  exercises: Array,
  routines: Array,
  busy: Boolean,
  error: String,
});
defineEmits(["save", "close"]);
const now = new Date();
const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
const form = reactive({
  exercise: props.exercises[0]?._id,
  splitType: props.routines[0]?.name,
  splitDay: props.routines[0]?.days[0]?.name,
  sets: 3,
  reps: 10,
  weight: 0,
  workoutDate: today,
  notes: "",
  isPersonalRecord: false,
  ...props.initial,
});
const activeRoutine = computed(() =>
  props.routines.find((r) => r.name === form.splitType),
);
</script>
