<template>
  <AppHeader
    :view="view"
    :status="loading ? 'loading' : error ? 'error' : 'connected'"
    @navigate="
      view = $event;
      resetFilters();
    "
  />
  <main class="page">
    <section class="hero">
      <div>
        <p class="eyebrow accent">A LITTLE STRONGER, EVERY DAY</p>
        <h1>
          {{
            view === "plan"
              ? "Make every rep count."
              : view === "library"
                ? "Find your next movement."
                : "Your work. Your progress."
          }}
        </h1>
        <p class="hero-description">
          {{
            view === "plan"
              ? "Your split. Your exercises. A clear plan for showing up."
              : view === "library"
                ? "Explore the movements, learn the form, build your training day."
                : "A record of the effort you put in, one exercise at a time."
          }}
        </p>
      </div>
      <button
        class="button primary"
        :disabled="loading || !!error"
        @click="view === 'library' ? openCustom() : openLog()"
      >
        {{ view === "library" ? "+ Create exercise" : "+ Log a workout" }}
        <span>↗</span>
      </button>
    </section>
    <div v-if="loading" class="loading-state" role="status">
      <span class="spinner"></span> Loading your training from the API…
    </div>
    <section v-else-if="error" class="error-panel" role="alert">
      <h2>Let’s reconnect your training.</h2>
      <p>{{ error }}</p>
      <p class="muted">
        Your exercises and workout history load from the Express API.
      </p>
      <button class="button primary" @click="load">Try again</button>
    </section>
    <template v-else>
      <StatsSummary :workouts="workouts" />
      <p v-if="workouts.some((w) => w.isSample)" class="sample-notice">
        A starting point: summary includes labeled sample workouts. You can edit
        or delete them in your workout log.
      </p>
      <section v-if="view === 'plan'" class="training-layout">
        <aside class="plan-sidebar">
          <p class="eyebrow">01 / CHOOSE YOUR SPLIT</p>
          <h2>Train your way.</h2>
          <p class="muted">A little structure. A lot of possibility.</p>
          <div class="split-options">
            <button
              v-for="(r, index) in routines"
              :key="r._id"
              :class="{ selected: r._id === routineId }"
              @click="selectRoutine(r)"
            >
              <span class="split-number">0{{ index + 1 }}</span
              ><span
                ><strong>{{ r.name }}</strong
                ><small>{{ r.schedule }}</small></span
              ><span class="split-arrow">↗</span>
            </button>
          </div>
          <div class="sidebar-note">
            <span>✳</span><strong>Built around you.</strong>
            <p>
              Add movements to any training day and adjust your sets, reps, and
              weight.
            </p>
          </div>
        </aside>
        <div class="training-main">
          <div class="section-heading">
            <div>
              <p class="eyebrow">02 / YOUR TRAINING PLAN</p>
              <h2>{{ routine?.name }}</h2>
              <p class="muted">{{ routine?.description }}</p>
            </div>
            <span class="outline-badge"
              >{{ routine?.days.length || 0 }} DAYS</span
            >
          </div>
          <div class="day-tabs" role="tablist" aria-label="Training days">
            <button
              v-for="(d, index) in routine?.days || []"
              :key="d._id"
              role="tab"
              :aria-selected="d._id === dayId"
              :class="{ active: d._id === dayId }"
              @click="dayId = d._id"
            >
              <small>DAY {{ String(index + 1).padStart(2, "0") }}</small
              >{{ d.name }}<span>{{ d.entries.length }}</span>
            </button>
          </div>
          <div class="day-heading">
            <div>
              <h2>{{ day?.name }} day<span class="accent">.</span></h2>
              <p>
                {{ day?.focus }}
                <span>
                  ·
                  {{
                    day?.entries.reduce((n, e) => n + e.sets, 0) || 0
                  }}
                  working sets</span
                >
              </p>
            </div>
            <button
              class="button secondary"
              :disabled="!day"
              @click="openAdd()"
            >
              + Add exercise
            </button>
          </div>
          <div class="exercise-grid">
            <ExerciseCard
              v-for="entry in day?.entries || []"
              :key="entry._id"
              :exercise="entry.exercise"
              :entry="entry"
              @details="details = $event"
              @action="openLog"
              @edit="openTargets"
              @remove="confirmRemove"
            /><button class="add-card" :disabled="!day" @click="openAdd()">
              <span>+</span>
              <h3>Make room for more.</h3>
              <p>Add an exercise to this day</p>
            </button>
          </div>
        </div>
      </section>
      <section v-else-if="view === 'library'">
        <div class="section-heading">
          <div>
            <p class="eyebrow">THE MOVEMENT COLLECTION</p>
            <h2>Good form starts here.</h2>
          </div>
          <span class="outline-badge">{{ exercises.length }} EXERCISES</span>
        </div>
        <div class="filter-bar">
          <label class="search-field"
            ><span>⌕</span
            ><input
              v-model="search"
              placeholder="Search exercises…"
              aria-label="Search exercises" /></label
          ><select v-model="muscle" aria-label="Filter muscle group">
            <option value="">All muscle groups</option>
            <option v-for="group in groups" :key="group">
              {{ group }}
            </option></select
          ><button class="text-button" @click="resetFilters">
            Clear filters
          </button>
        </div>
        <p class="result-count">
          {{ filteredExercises.length }} movements to explore
        </p>
        <div class="exercise-grid library-grid">
          <ExerciseCard
            v-for="ex in filteredExercises"
            :key="ex._id"
            :exercise="ex"
            @details="details = $event"
            @action="(ex) => openAdd(ex)"
          />
        </div>
        <p v-if="!filteredExercises.length" class="empty">
          No movements found. Try another search or create your own exercise.
        </p>
      </section>
      <section v-else>
        <div class="section-heading">
          <div>
            <p class="eyebrow">THE EFFORT ADDS UP</p>
            <h2>Your workout history.</h2>
          </div>
          <span class="outline-badge"
            >{{ filteredWorkouts.length }} ENTRIES</span
          >
        </div>
        <div class="filter-bar">
          <label class="search-field"
            ><span>⌕</span
            ><input
              v-model="search"
              placeholder="Search your workout log…"
              aria-label="Search workout log" /></label
          ><select v-model="muscle" aria-label="Filter muscle group">
            <option value="">All muscle groups</option>
            <option v-for="group in groups" :key="group">
              {{ group }}
            </option></select
          ><label class="checkbox"
            ><input type="checkbox" v-model="prOnly" /> Personal records
            only</label
          ><button class="text-button" @click="resetFilters">
            Clear filters
          </button>
        </div>
        <p class="result-count">
          {{ filteredWorkouts.length }} entries ·
          {{
            filteredWorkouts
              .reduce((s, w) => s + w.sets * w.reps * w.weight, 0)
              .toLocaleString()
          }}
          lbs filtered volume
        </p>
        <WorkoutHistory
          :workouts="filteredWorkouts"
          :busy="busy"
          @pr="setPR"
          @edit="editLog"
          @delete="confirmDelete"
        />
      </section>
    </template>
    <footer class="site-footer">
      <a class="brand footer-brand" href="#" @click.prevent="view = 'plan'"
        >FitPulse<span class="brand-dot">.</span></a
      >
      <p>Built for the way you move.</p>
      <p>
        Illustrations & instructions:
        <a
          href="https://github.com/everkinetic/data"
          target="_blank"
          rel="noreferrer"
          >Everkinetic / Greg Priday</a
        >
        ·
        <a
          href="https://creativecommons.org/licenses/by-sa/4.0/"
          target="_blank"
          rel="noreferrer"
          >CC BY-SA 4.0</a
        >
      </p>
    </footer>
  </main>
  <div v-if="notice" class="toast" role="status">{{ notice }}</div>
  <WorkoutForm
    v-if="modal === 'log'"
    :initial="initial"
    :editing="!!editingId"
    :exercises="exercises"
    :routines="routines"
    :busy="busy"
    :error="modalError"
    @close="close"
    @save="saveLog"
  />
  <ModalShell v-if="details" :title="details.name" @close="details = null"
    ><div class="modal-body">
      <ExerciseDiagram :exercise="details" paired />
      <div class="detail-tags">
        <span class="outline-badge">{{ details.muscleGroup }}</span
        ><span class="outline-badge">{{ details.equipment }}</span>
      </div>
      <h3>Movement guide</h3>
      <ol class="instructions">
        <li v-for="(step, index) in details.instructions" :key="index">
          {{ step }}
        </li>
      </ol>
      <p v-if="details.sourceUrl" class="credit">
        Illustration & instructions by Everkinetic / Greg Priday, CC BY-SA 4.0.
        <a :href="details.sourceUrl" target="_blank" rel="noreferrer"
          >View original source ↗</a
        >
      </p>
    </div></ModalShell
  >
  <ModalShell
    v-if="modal === 'add'"
    title="Add an exercise to your day"
    :busy="busy"
    @close="close"
    ><form class="modal-body" @submit.prevent="saveEntry">
      <label
        >Training split<select
          v-model="addRoutineId"
          @change="addDayId = addRoutine.days[0]._id"
        >
          <option v-for="r in routines" :key="r._id" :value="r._id">
            {{ r.name }}
          </option>
        </select></label
      ><label
        >Training day<select v-model="addDayId">
          <option
            v-for="d in addRoutine?.days || []"
            :key="d._id"
            :value="d._id"
          >
            {{ d.name }}
          </option>
        </select></label
      ><label
        >Exercise<select v-model="entryForm.exercise" required>
          <option value="" disabled>Choose a movement</option>
          <option v-for="ex in exercises" :key="ex._id" :value="ex._id">
            {{ ex.name }}
          </option>
        </select></label
      ><PrescriptionFields v-model="entryForm" />
      <p v-if="modalError" class="error" role="alert">{{ modalError }}</p>
      <div class="modal-actions">
        <button
          type="button"
          class="button secondary"
          @click="close"
          :disabled="busy"
        >
          Cancel</button
        ><button class="button primary" :disabled="busy">
          {{ busy ? "Adding…" : "Add to training day" }}
        </button>
      </div>
    </form></ModalShell
  >
  <ModalShell
    v-if="modal === 'targets'"
    title="Edit exercise targets"
    :busy="busy"
    @close="close"
    ><form class="modal-body" @submit.prevent="saveTargets">
      <p class="muted">{{ targetEntry.exercise.name }} · {{ day.name }}</p>
      <PrescriptionFields v-model="entryForm" />
      <p v-if="modalError" class="error" role="alert">{{ modalError }}</p>
      <div class="modal-actions">
        <button
          type="button"
          class="button secondary"
          :disabled="busy"
          @click="close"
        >
          Cancel</button
        ><button class="button primary" :disabled="busy">
          {{ busy ? "Saving…" : "Save targets" }}
        </button>
      </div>
    </form></ModalShell
  >
  <ModalShell
    v-if="modal === 'custom'"
    title="Create your own exercise"
    :busy="busy"
    @close="close"
    ><form class="modal-body" @submit.prevent="saveCustom">
      <label
        >Exercise name<input
          v-model.trim="custom.name"
          maxlength="100"
          required
          placeholder="e.g. Resistance band chest press"
      /></label>
      <div class="form-grid">
        <label
          >Muscle group<select v-model="custom.muscleGroup">
            <option v-for="group in groups" :key="group">{{ group }}</option>
          </select></label
        ><label
          >Equipment<input
            v-model.trim="custom.equipment"
            maxlength="100"
            required
            placeholder="e.g. Resistance band"
        /></label>
      </div>
      <label
        >Difficulty<select v-model="custom.difficulty">
          <option>Beginner</option>
          <option>Intermediate</option>
          <option>Advanced</option>
        </select></label
      ><label
        >Matching illustration (optional)<select v-model="custom.diagramKey">
          <option value="">No illustration</option>
          <option
            v-for="ex in exercises.filter((e) => !e.isCustom && e.diagramKey)"
            :key="ex._id"
            :value="ex.diagramKey"
          >
            {{ ex.name }}
          </option>
        </select></label
      >
      <p class="field-note">
        Choose a diagram only if it matches your movement. Custom exercises can
        be saved without an illustration.
      </p>
      <label
        >Instructions (one step per line)<textarea
          v-model.trim="custom.steps"
          rows="4"
          maxlength="3000"
          required
          placeholder="Describe how to perform the movement."
        />
      </label>
      <p v-if="modalError" class="error" role="alert">{{ modalError }}</p>
      <div class="modal-actions">
        <button
          type="button"
          class="button secondary"
          :disabled="busy"
          @click="close"
        >
          Cancel</button
        ><button class="button primary" :disabled="busy">
          {{ busy ? "Saving…" : "Create exercise" }}
        </button>
      </div>
    </form></ModalShell
  >
  <ModalShell
    v-if="modal === 'delete' || modal === 'remove'"
    :title="
      modal === 'delete'
        ? 'Delete workout entry?'
        : 'Remove exercise from this day?'
    "
    :busy="busy"
    @close="close"
    ><div class="modal-body">
      <p>
        {{
          modal === "delete"
            ? `Delete ${pending.exerciseName} from your workout log?`
            : `Remove ${pending.exercise.name} from ${day.name} day? Your past workout logs will remain.`
        }}
      </p>
      <p v-if="modalError" class="error" role="alert">{{ modalError }}</p>
      <div class="modal-actions">
        <button class="button secondary" :disabled="busy" @click="close">
          Keep it</button
        ><button class="button danger" :disabled="busy" @click="performDelete">
          {{ busy ? "Removing…" : "Yes, remove" }}
        </button>
      </div>
    </div></ModalShell
  >
</template>
<script setup>
import { ref, computed, onMounted } from "vue";
import AppHeader from "./components/AppHeader.vue";
import StatsSummary from "./components/StatsSummary.vue";
import ExerciseCard from "./components/ExerciseCard.vue";
import ExerciseDiagram from "./components/ExerciseDiagram.vue";
import ModalShell from "./components/ModalShell.vue";
import WorkoutForm from "./components/WorkoutForm.vue";
import WorkoutHistory from "./components/WorkoutHistory.vue";
import PrescriptionFields from "./components/PrescriptionFields.vue";
import { request } from "./services/api";
const groups = ["Chest", "Back", "Legs", "Shoulders", "Arms", "Core", "Cardio"];
const view = ref("plan"),
  exercises = ref([]),
  routines = ref([]),
  workouts = ref([]),
  routineId = ref(""),
  dayId = ref(""),
  loading = ref(true),
  error = ref(""),
  busy = ref(false),
  notice = ref("");
const routine = computed(() =>
  routines.value.find((r) => r._id === routineId.value),
);
const day = computed(() =>
  routine.value?.days.find((d) => d._id === dayId.value),
);
const search = ref(""),
  muscle = ref(""),
  prOnly = ref(false);
const matches = (name, group) =>
  name.toLowerCase().includes(search.value.trim().toLowerCase()) &&
  (!muscle.value || group === muscle.value);
const filteredExercises = computed(() =>
  exercises.value.filter((e) => matches(e.name, e.muscleGroup)),
);
const filteredWorkouts = computed(() =>
  workouts.value.filter(
    (w) =>
      matches(w.exerciseName, w.muscleGroup) &&
      (!prOnly.value || w.isPersonalRecord),
  ),
);
function resetFilters() {
  search.value = "";
  muscle.value = "";
  prOnly.value = false;
}
function selectRoutine(r) {
  routineId.value = r._id;
  dayId.value = r.days[0]?._id;
}
async function load() {
  loading.value = true;
  error.value = "";
  try {
    const [e, r, w] = await Promise.all([
      request("/exercises"),
      request("/routines"),
      request(),
    ]);
    if (!e.length || !r.length)
      throw new Error(
        "The training library has not been initialized. Follow the database setup instructions, then try again.",
      );
    exercises.value = e;
    routines.value = r;
    workouts.value = w;
    if (r.length && !routineId.value) selectRoutine(r[0]);
  } catch (e) {
    error.value = e.message;
  } finally {
    loading.value = false;
  }
}
const modal = ref(""),
  modalError = ref(""),
  initial = ref({}),
  editingId = ref(""),
  details = ref(null),
  pending = ref(null),
  targetEntry = ref(null);
const entryForm = ref({}),
  addRoutineId = ref(""),
  addDayId = ref(""),
  custom = ref({});
const addRoutine = computed(() =>
  routines.value.find((r) => r._id === addRoutineId.value),
);
function close() {
  if (busy.value) return;
  modal.value = "";
  modalError.value = "";
}
function openLog(ex, entry) {
  editingId.value = "";
  initial.value = {
    splitType: routine.value?.name,
    splitDay: day.value?.name,
    ...(ex ? { exercise: ex._id } : {}),
    ...(entry
      ? { sets: entry.sets, reps: entry.reps, weight: entry.weight }
      : {}),
  };
  modalError.value = "";
  modal.value = "log";
}
function editLog(w) {
  editingId.value = w._id;
  initial.value = {
    exercise: w.exercise._id,
    splitType: w.splitType,
    splitDay: w.splitDay,
    sets: w.sets,
    reps: w.reps,
    weight: w.weight,
    workoutDate: w.workoutDate,
    isPersonalRecord: w.isPersonalRecord,
    notes: w.notes,
  };
  modalError.value = "";
  modal.value = "log";
}
function openAdd(ex) {
  addRoutineId.value = routineId.value || routines.value[0]?._id;
  addDayId.value = dayId.value || addRoutine.value?.days[0]?._id;
  entryForm.value = { exercise: ex?._id || "", sets: 3, reps: 10, weight: 0 };
  modalError.value = "";
  modal.value = "add";
}
function openTargets(entry) {
  targetEntry.value = entry;
  entryForm.value = {
    sets: entry.sets,
    reps: entry.reps,
    weight: entry.weight,
  };
  modalError.value = "";
  modal.value = "targets";
}
function openCustom() {
  custom.value = {
    name: "",
    muscleGroup: "Chest",
    equipment: "",
    difficulty: "Beginner",
    diagramKey: "",
    steps: "",
  };
  modalError.value = "";
  modal.value = "custom";
}
let toastTimer;
function toast(message) {
  notice.value = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (notice.value = ""), 4000);
}
async function mutate(action, message) {
  if (busy.value) return;
  busy.value = true;
  modalError.value = "";
  try {
    await action();
    modal.value = "";
    toast(message);
  } catch (e) {
    if (modal.value) modalError.value = e.message;
    else toast(e.message);
  } finally {
    busy.value = false;
  }
}
function replaceRoutine(r) {
  const i = routines.value.findIndex((x) => x._id === r._id);
  routines.value[i] = r;
}
function saveLog(data) {
  return mutate(async () => {
    const w = await request(
      editingId.value ? `/${editingId.value}` : "",
      editingId.value ? "PUT" : "POST",
      data,
    );
    if (editingId.value)
      workouts.value = workouts.value.map((x) => (x._id === w._id ? w : x));
    else workouts.value.unshift(w);
    workouts.value.sort((a, b) => b.workoutDate.localeCompare(a.workoutDate));
  }, "Workout saved to your log.");
}
function saveEntry() {
  return mutate(async () => {
    const r = await request(
      `/routines/${addRoutineId.value}/days/${addDayId.value}/entries`,
      "POST",
      entryForm.value,
    );
    replaceRoutine(r);
    routineId.value = r._id;
    dayId.value = addDayId.value;
    view.value = "plan";
  }, "Exercise added to your training day.");
}
function saveTargets() {
  return mutate(
    async () =>
      replaceRoutine(
        await request(
          `/routines/${routineId.value}/days/${dayId.value}/entries/${targetEntry.value._id}`,
          "PUT",
          entryForm.value,
        ),
      ),
    "Exercise targets updated.",
  );
}
function saveCustom() {
  return mutate(async () => {
    const e = await request("/exercises", "POST", {
      name: custom.value.name,
      muscleGroup: custom.value.muscleGroup,
      equipment: custom.value.equipment,
      difficulty: custom.value.difficulty,
      diagramKey: custom.value.diagramKey || null,
      instructions: custom.value.steps
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
    });
    exercises.value.push(e);
    exercises.value.sort((a, b) => a.name.localeCompare(b.name));
  }, "Custom exercise added to your library.");
}
function confirmDelete(w) {
  pending.value = w;
  modalError.value = "";
  modal.value = "delete";
}
function confirmRemove(e) {
  pending.value = e;
  modalError.value = "";
  modal.value = "remove";
}
function performDelete() {
  const mode = modal.value;
  return mutate(
    async () => {
      if (mode === "delete") {
        await request(`/${pending.value._id}`, "DELETE");
        workouts.value = workouts.value.filter(
          (w) => w._id !== pending.value._id,
        );
      } else
        replaceRoutine(
          await request(
            `/routines/${routineId.value}/days/${dayId.value}/entries/${pending.value._id}`,
            "DELETE",
          ),
        );
    },
    mode === "delete" ? "Workout deleted." : "Exercise removed from this day.",
  );
}
function setPR(w) {
  return mutate(async () => {
    const updated = await request(`/${w._id}/pr`, "PATCH", {
      isPersonalRecord: !w.isPersonalRecord,
    });
    workouts.value = workouts.value.map((x) => (x._id === w._id ? updated : x));
  }, "Personal record updated.");
}
onMounted(load);
</script>
