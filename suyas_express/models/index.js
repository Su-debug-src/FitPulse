const mongoose = require("mongoose");
const { Schema } = mongoose;
const groups = ["Chest", "Back", "Legs", "Shoulders", "Arms", "Core", "Cardio"];
const integer = (min, max, defaultValue) => ({
  type: Number,
  min,
  max,
  required: true,
  default: defaultValue,
  validate: Number.isInteger,
});
const prescription = {
  sets: integer(1, 50, 3),
  reps: integer(1, 500, 10),
  weight: { type: Number, min: 0, max: 2000, required: true, default: 0 },
};
const exerciseSchema = new Schema(
  {
    name: { type: String, trim: true, required: true, maxlength: 100 },
    muscleGroup: { type: String, enum: groups, required: true },
    equipment: { type: String, trim: true, required: true, maxlength: 100 },
    difficulty: {
      type: String,
      enum: ["Beginner", "Intermediate", "Advanced"],
      default: "Beginner",
    },
    instructions: {
      type: [String],
      required: true,
      validate: (v) =>
        v.length > 0 &&
        v.length <= 10 &&
        v.every((s) => s.length > 0 && s.length <= 500),
    },
    diagramKey: {
      type: String,
      default: null,
      enum: [
        ...new Set(require("../data/exercises.json").map((e) => e.diagramKey)),
        null,
      ],
    },
    sourceUrl: { type: String, default: "" },
    isCustom: { type: Boolean, default: false },
  },
  { timestamps: true },
);
const routineEntry = new Schema({
  exercise: { type: Schema.Types.ObjectId, ref: "Exercise", required: true },
  ...prescription,
});
const routineSchema = new Schema(
  {
    name: { type: String, required: true },
    description: { type: String, required: true },
    schedule: { type: String, required: true },
    days: [
      {
        name: { type: String, required: true },
        focus: String,
        entries: [routineEntry],
      },
    ],
  },
  { timestamps: true },
);
const workoutSchema = new Schema(
  {
    exercise: { type: Schema.Types.ObjectId, ref: "Exercise", required: true },
    exerciseName: { type: String, required: true, maxlength: 100 },
    muscleGroup: { type: String, enum: groups, required: true },
    splitType: { type: String, required: true, maxlength: 100 },
    splitDay: { type: String, required: true, maxlength: 100 },
    ...prescription,
    workoutDate: {
      type: String,
      required: true,
      validate: (v) =>
        /^\d{4}-\d{2}-\d{2}$/.test(v) &&
        !Number.isNaN(Date.parse(v)) &&
        new Date(v).toISOString().slice(0, 10) === v,
    },
    isPersonalRecord: { type: Boolean, required: true, default: false },
    notes: { type: String, trim: true, maxlength: 500, default: "" },
    isSample: { type: Boolean, default: false },
  },
  { timestamps: true },
);
module.exports = {
  Exercise: mongoose.model("Exercise", exerciseSchema),
  Routine: mongoose.model("Routine", routineSchema),
  Workout: mongoose.model("Workout", workoutSchema),
  groups,
};
