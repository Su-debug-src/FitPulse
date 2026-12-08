<template>
  <div class="form-grid three">
    <label
      >Sets<input
        :value="modelValue.sets"
        @input="update('sets', $event)"
        type="number"
        min="1"
        max="50"
        required /></label
    ><label
      >Reps<input
        :value="modelValue.reps"
        @input="update('reps', $event)"
        type="number"
        min="1"
        max="500"
        required /></label
    ><label
      >Weight (lbs)<input
        :value="modelValue.weight"
        @input="update('weight', $event)"
        type="number"
        min="0"
        max="2000"
        step="0.5"
        required
    /></label>
  </div>
  <p class="field-note">
    0 lbs = bodyweight. Record combined weight for dumbbells.
  </p>
</template>
<script setup>
const props = defineProps({ modelValue: Object });
const emit = defineEmits(["update:modelValue"]);
function update(key, event) {
  emit("update:modelValue", {
    ...props.modelValue,
    [key]: event.target.value === "" ? "" : Number(event.target.value),
  });
}
</script>
