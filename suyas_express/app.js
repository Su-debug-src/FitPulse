const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const { connectDatabase } = require("./db");
const { Exercise, Routine, Workout } = require("./models");
const catalog = require("./data/exercises.json");
const app = express();
app.disable("x-powered-by");
const origins = (
  process.env.CORS_ORIGIN || "http://localhost:8080,http://127.0.0.1:8080"
)
  .split(",")
  .map((v) => v.trim())
  .filter(Boolean);
app.use(
  cors({
    origin(origin, cb) {
      cb(null, !origin || origins.includes(origin));
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type"],
  }),
);
app.use(express.json({ limit: "32kb" }));
app.use((req, res, next) => {
  if (
    ["POST", "PUT", "PATCH"].includes(req.method) &&
    (!req.body || typeof req.body !== "object" || Array.isArray(req.body))
  )
    return res
      .status(400)
      .json({ error: "Send a JSON object as the request body." });
  next();
});
const bad = (message, status = 400) =>
  Object.assign(new Error(message), { status });
const objectId = (value) => {
  if (!mongoose.isValidObjectId(value)) throw bad("Invalid record ID.");
  return value;
};
const pick = (obj, fields) =>
  Object.fromEntries(
    fields.filter((k) => Object.hasOwn(obj, k)).map((k) => [k, obj[k]]),
  );
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
app.get("/", (req, res) =>
  res.json({ name: "FitPulse", api: "/api", health: "/health" }),
);
app.get("/health", async (req, res) => {
  await connectDatabase();
  res.json({ status: "ok", database: "MongoDB" });
});
app.use("/api", async (req, res, next) => {
  try {
    await connectDatabase();
    next();
  } catch {
    next(
      bad(
        "Database unavailable. Check the backend MongoDB configuration.",
        503,
      ),
    );
  }
});
app.get("/api/exercises", async (req, res) =>
  res.json(await Exercise.find().sort({ name: 1 })),
);
app.post("/api/exercises", async (req, res) => {
  const data = pick(req.body, [
    "name",
    "muscleGroup",
    "equipment",
    "difficulty",
    "instructions",
    "diagramKey",
  ]);
  if (data.diagramKey && !catalog.some((e) => e.diagramKey === data.diagramKey))
    throw bad("Choose an existing diagram or leave it blank.");
  const source = catalog.find((e) => e.diagramKey === data.diagramKey);
  res
    .status(201)
    .json(
      await Exercise.create({
        ...data,
        sourceUrl: source?.sourceUrl || "",
        isCustom: true,
      }),
    );
});
app.get("/api/routines", async (req, res) =>
  res.json(await Routine.find().populate("days.entries.exercise")),
);
async function dayFor(req) {
  const routine = await Routine.findById(objectId(req.params.id));
  if (!routine) throw bad("Routine not found.", 404);
  const day = routine.days.id(objectId(req.params.dayId));
  if (!day) throw bad("Training day not found.", 404);
  return { routine, day };
}
app.post("/api/routines/:id/days/:dayId/entries", async (req, res) => {
  const { routine, day } = await dayFor(req);
  const exercise = await Exercise.findById(objectId(req.body.exercise));
  if (!exercise) throw bad("Exercise not found.", 404);
  if (day.entries.some((e) => e.exercise.equals(exercise._id)))
    throw bad("This exercise is already in this day.", 409);
  day.entries.push({
    exercise: exercise._id,
    ...pick(req.body, ["sets", "reps", "weight"]),
  });
  await routine.save();
  await routine.populate("days.entries.exercise");
  res.status(201).json(routine);
});
app.put("/api/routines/:id/days/:dayId/entries/:entryId", async (req, res) => {
  const { routine, day } = await dayFor(req);
  const entry = day.entries.id(objectId(req.params.entryId));
  if (!entry) throw bad("Routine entry not found.", 404);
  Object.assign(entry, pick(req.body, ["sets", "reps", "weight"]));
  await routine.save();
  await routine.populate("days.entries.exercise");
  res.json(routine);
});
app.delete(
  "/api/routines/:id/days/:dayId/entries/:entryId",
  async (req, res) => {
    const { routine, day } = await dayFor(req);
    const entry = day.entries.id(objectId(req.params.entryId));
    if (!entry) throw bad("Routine entry not found.", 404);
    entry.deleteOne();
    await routine.save();
    await routine.populate("days.entries.exercise");
    res.json(routine);
  },
);
app.get("/api", async (req, res) => {
  const filter = {};
  for (const key of ["muscleGroup", "splitType", "splitDay"])
    if (typeof req.query[key] === "string") filter[key] = req.query[key];
  if (typeof req.query.search === "string")
    filter.exerciseName = {
      $regex: escapeRegex(req.query.search.slice(0, 100)),
      $options: "i",
    };
  if (req.query.prOnly === "true") filter.isPersonalRecord = true;
  res.json(
    await Workout.find(filter)
      .sort({ workoutDate: -1, createdAt: -1 })
      .populate("exercise"),
  );
});
app.get("/api/:id", async (req, res) => {
  const doc = await Workout.findById(objectId(req.params.id)).populate(
    "exercise",
  );
  if (!doc) throw bad("Workout not found.", 404);
  res.json(doc);
});
async function workoutData(body) {
  const data = pick(body, [
    "exercise",
    "splitType",
    "splitDay",
    "sets",
    "reps",
    "weight",
    "workoutDate",
    "isPersonalRecord",
    "notes",
  ]);
  const exercise = await Exercise.findById(objectId(data.exercise));
  if (!exercise) throw bad("Exercise not found.", 404);
  const routine = await Routine.findOne({ name: data.splitType });
  if (!routine?.days.some((d) => d.name === data.splitDay))
    throw bad("Choose a valid split and training day.");
  if (typeof data.isPersonalRecord !== "boolean")
    throw bad("Personal record must be true or false.");
  return {
    ...data,
    exerciseName: exercise.name,
    muscleGroup: exercise.muscleGroup,
  };
}
app.post("/api", async (req, res) => {
  const doc = await Workout.create(await workoutData(req.body));
  await doc.populate("exercise");
  res.status(201).json(doc);
});
app.put("/api/:id", async (req, res) => {
  const doc = await Workout.findById(objectId(req.params.id));
  if (!doc) throw bad("Workout not found.", 404);
  Object.assign(doc, await workoutData(req.body));
  await doc.save();
  await doc.populate("exercise");
  res.json(doc);
});
app.patch("/api/:id/pr", async (req, res) => {
  if (typeof req.body.isPersonalRecord !== "boolean")
    throw bad("Send the desired personal record status as a boolean.");
  const doc = await Workout.findByIdAndUpdate(
    objectId(req.params.id),
    { $set: { isPersonalRecord: req.body.isPersonalRecord } },
    { returnDocument: "after", runValidators: true },
  ).populate("exercise");
  if (!doc) throw bad("Workout not found.", 404);
  res.json(doc);
});
app.delete("/api/:id", async (req, res) => {
  const doc = await Workout.findByIdAndDelete(objectId(req.params.id));
  if (!doc) throw bad("Workout not found.", 404);
  res.status(204).end();
});
app.use((req, res) => res.status(404).json({ error: "Route not found." }));
app.use((error, req, res, next) => {
  const validation =
    error.name === "ValidationError" || error.name === "CastError";
  const status =
    error.status ||
    (validation || error.type === "entity.parse.failed" ? 400 : 500);
  res
    .status(status)
    .json({
      error:
        status >= 500
          ? "The API could not complete this request. Check the database connection."
          : error.message,
    });
});
module.exports = app;
