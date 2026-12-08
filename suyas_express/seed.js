require("dotenv").config();
const mongoose = require("mongoose");
const { Exercise, Routine, Workout } = require("./models");
const catalog = require("./data/exercises.json");
const { connectDatabase } = require("./db");
// Seeding is a CLI operation, not a public endpoint. Re-running preserves user data.
async function seed() {
  const exercises = [];
  for (const data of catalog)
    exercises.push(
      await Exercise.findOneAndUpdate(
        { diagramKey: data.diagramKey, isCustom: false },
        { $setOnInsert: data },
        { upsert: true, returnDocument: "after", runValidators: true },
      ),
    );
  const byKey = Object.fromEntries(exercises.map((e) => [e.diagramKey, e]));
  const entry = (key, sets = 3, reps = 10, weight = 0) => ({
    exercise: byKey[key]._id,
    sets,
    reps,
    weight,
  });
  const push = () => [
    entry("bench-press", 4, 8, 95),
    entry("dumbbell-incline-bench-press", 3, 10, 40),
    entry("dumbbell-shoulder-press", 3, 10, 30),
    entry("lateral-dumbbell-raises", 3, 12, 15),
    entry("tricep-dips-using-body-weight", 3, 10),
  ];
  const pull = () => [
    entry("pull-ups", 3, 8),
    entry("seated-cable-rows", 4, 8, 65),
    entry("wide-grip-lat-pull-down", 3, 10, 70),
    entry("biceps-curl-with-dumbbell", 3, 12, 30),
  ];
  const legs = () => [
    entry("barbell-squat", 4, 8, 95),
    entry("romanian-dead-lift", 3, 10, 65),
    entry("leg-press", 3, 12, 140),
    entry("crunches", 3, 15),
  ];
  const day = (name, focus, entries) => ({ name, focus, entries });
  const configs = [
    {
      name: "Push / Pull / Legs",
      description:
        "A focused session for every movement. Push, pull, then build your lower body.",
      schedule: "3 training days",
      days: [
        day("Push", "Chest, shoulders & triceps", push()),
        day("Pull", "Back & biceps", pull()),
        day("Legs", "Quads, glutes & hamstrings", legs()),
      ],
    },
    {
      name: "Bro Split",
      description:
        "Give each muscle group its own day, with room to make every session yours.",
      schedule: "5 training days",
      days: [
        day(
          "Chest",
          "Pressing strength",
          push()
            .slice(0, 2)
            .concat(entry("push-ups", 3, 12)),
        ),
        day("Back", "Lats & upper back", pull().slice(0, 3)),
        day("Legs", "Lower body", legs()),
        day("Shoulders", "Delts & stability", push().slice(2, 4)),
        day("Arms", "Biceps & triceps", [
          entry("biceps-curl-with-dumbbell", 3, 12, 30),
          entry("tricep-dips-using-body-weight", 3, 10),
        ]),
      ],
    },
    {
      name: "Upper / Lower",
      description:
        "Alternate upper and lower body sessions. Repeat the rotation to fit your week.",
      schedule: "2-day rotation",
      days: [
        day("Upper", "Chest, back, shoulders & arms", [
          push()[0],
          pull()[1],
          push()[2],
          pull()[3],
        ]),
        day("Lower", "Legs & core", legs()),
      ],
    },
    {
      name: "Full Body",
      description:
        "Train the major movement patterns in balanced, alternating sessions.",
      schedule: "2 alternating sessions",
      days: [
        day("Session A", "Squat, press & pull", [
          legs()[0],
          push()[0],
          pull()[0],
          entry("air-bike", 3, 20),
        ]),
        day("Session B", "Hinge, shoulders & back", [
          entry("barbell-dead-lifts", 3, 5, 95),
          push()[2],
          pull()[1],
          entry("crunches", 3, 15),
        ]),
      ],
    },
  ];
  for (const config of configs)
    await Routine.findOneAndUpdate(
      { name: config.name },
      { $setOnInsert: config },
      { upsert: true, returnDocument: "after", runValidators: true },
    );
  // Six clearly labeled sample records satisfy the initial dataset requirement.
  // A marker prevents deleting all history from unexpectedly restoring examples.
  const marker = mongoose.connection.collection("seed_markers");
  if (!(await marker.findOne({ _id: "sample-workouts-v2" }))) {
    if ((await Workout.countDocuments()) === 0) {
      const examples = [
        ["bench-press", "Push", 4, 8, 95],
        ["dumbbell-shoulder-press", "Push", 3, 10, 30],
        ["pull-ups", "Pull", 3, 8, 0],
        ["biceps-curl-with-dumbbell", "Pull", 3, 12, 30],
        ["barbell-squat", "Legs", 4, 8, 95],
        ["romanian-dead-lift", "Legs", 3, 10, 65],
      ];
      await Workout.insertMany(
        examples.map(([key, splitDay, sets, reps, weight], i) => ({
          exercise: byKey[key]._id,
          exerciseName: byKey[key].name,
          muscleGroup: byKey[key].muscleGroup,
          splitType: "Push / Pull / Legs",
          splitDay,
          sets,
          reps,
          weight,
          workoutDate: `2026-12-0${Math.floor(i / 2) + 1}`,
          isPersonalRecord: i === 0,
          isSample: true,
          notes: "Example record. Edit or delete it to start your own log.",
        })),
      );
    }
    await marker.updateOne(
      { _id: "sample-workouts-v2" },
      { $set: { completed: true } },
      { upsert: true },
    );
  }
  return {
    exercises: await Exercise.countDocuments(),
    routines: await Routine.countDocuments(),
    workouts: await Workout.countDocuments(),
  };
}
if (require.main === module)
  connectDatabase()
    .then(seed)
    .then((counts) => console.log("Seed complete:", counts))
    .catch((error) => {
      console.error("Seed failed:", error.name);
      process.exitCode = 1;
    })
    .finally(() => mongoose.disconnect());
module.exports = { seed };
