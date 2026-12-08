const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const request = require("supertest");
const { MongoMemoryServer } = require("mongodb-memory-server");
const app = require("../app");
const { Exercise, Routine, Workout } = require("../models");
let mongo, exercises, routines;
before(async () => {
  mongo = await MongoMemoryServer.create({
    instance: { args: ["--nounixsocket"] },
  });
  process.env.MONGODB_URI = mongo.getUri("fitpulse-test");
  await require("../db").connectDatabase();
  await require("../seed").seed();
  exercises = await Exercise.find();
  routines = await Routine.find();
});
after(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
});
test("required /api returns six MongoDB documents with meaningful fields; seed is idempotent", async () => {
  const res = await request(app).get("/api").expect(200);
  assert.equal(res.body.length, 6);
  for (const doc of res.body) {
    for (const key of [
      "exerciseName",
      "muscleGroup",
      "sets",
      "reps",
      "weight",
      "workoutDate",
      "isPersonalRecord",
    ])
      assert.ok(Object.hasOwn(doc, key));
    assert.ok(doc.exercise.diagramKey);
  }
  await require("../seed").seed();
  assert.equal(await Workout.countDocuments(), 6);
  assert.equal(await Routine.countDocuments(), 4);
  assert.equal(await Exercise.countDocuments(), 16);
});
test("create, update, PR and delete persist in MongoDB; IDs and validation errors are handled", async () => {
  const payload = {
    exercise: String(exercises[0]._id),
    splitType: routines[0].name,
    splitDay: routines[0].days[0].name,
    sets: 3,
    reps: 10,
    weight: 45,
    workoutDate: "2026-12-07",
    isPersonalRecord: false,
    notes: "Integration test",
  };
  const create = await request(app).post("/api").send(payload).expect(201);
  const id = create.body._id;
  assert.equal((await Workout.findById(id)).weight, 45);
  await request(app)
    .put(`/api/${id}`)
    .send({ ...payload, weight: 50 })
    .expect(200);
  assert.equal((await Workout.findById(id)).weight, 50);
  await request(app)
    .patch(`/api/${id}/pr`)
    .send({ isPersonalRecord: true })
    .expect(200);
  await request(app)
    .patch(`/api/${id}/pr`)
    .send({ isPersonalRecord: true })
    .expect(200);
  assert.equal((await Workout.findById(id)).isPersonalRecord, true);
  await request(app)
    .post("/api")
    .send({ ...payload, sets: 1.5 })
    .expect(400);
  await request(app)
    .post("/api")
    .send({ ...payload, weight: -1 })
    .expect(400);
  await request(app)
    .post("/api")
    .send({ ...payload, workoutDate: "2026-02-30" })
    .expect(400);
  await request(app)
    .post("/api")
    .send({ ...payload, splitDay: "Imaginary day" })
    .expect(400);
  await request(app).get("/api/invalid-id").expect(400);
  await request(app).get("/api/000000000000000000000000").expect(404);
  await request(app).delete(`/api/${id}`).expect(204);
  assert.equal(await Workout.findById(id), null);
  await request(app).delete(`/api/${id}`).expect(404);
});
test("custom exercise can be added to, edited within, and removed from a split day", async () => {
  const custom = await request(app)
    .post("/api/exercises")
    .send({
      name: "Band chest press",
      muscleGroup: "Chest",
      equipment: "Band",
      difficulty: "Beginner",
      instructions: ["Hold handles and press forward."],
      diagramKey: null,
    })
    .expect(201);
  assert.equal(custom.body.isCustom, true);
  const r = routines[0],
    d = r.days[0],
    path = `/api/routines/${r._id}/days/${d._id}/entries`;
  const added = await request(app)
    .post(path)
    .send({ exercise: custom.body._id, sets: 3, reps: 12, weight: 0 })
    .expect(201);
  const entry = added.body.days[0].entries.find(
    (x) => x.exercise._id === custom.body._id,
  );
  assert.ok(entry);
  await request(app)
    .post(path)
    .send({ exercise: custom.body._id, sets: 3, reps: 12, weight: 0 })
    .expect(409);
  await request(app).put(`${path}/${entry._id}`).send({ sets: 4 }).expect(200);
  assert.equal(
    (await Routine.findById(r._id)).days[0].entries.id(entry._id).sets,
    4,
  );
  await request(app).delete(`${path}/${entry._id}`).expect(200);
  assert.equal(
    (await Routine.findById(r._id)).days[0].entries.id(entry._id),
    null,
  );
  await request(app)
    .post("/api/exercises")
    .send({
      name: "Bad",
      muscleGroup: "Chest",
      equipment: "None",
      instructions: [],
      diagramKey: "unknown",
    })
    .expect(400);
});
test("CORS allows configured frontend; search treats regex characters literally", async () => {
  const allowed = await request(app)
    .get("/api")
    .set("Origin", "http://localhost:8080")
    .expect(200);
  assert.equal(
    allowed.headers["access-control-allow-origin"],
    "http://localhost:8080",
  );
  const denied = await request(app)
    .get("/api")
    .set("Origin", "https://unlisted.example")
    .expect(200);
  assert.equal(denied.headers["access-control-allow-origin"], undefined);
  const searched = await request(app)
    .get("/api")
    .query({ search: ".*" })
    .expect(200);
  assert.deepEqual(searched.body, []);
});

test("Netlify adapter returns the same /api JSON", async () => {
  const { handler } = require("../netlify/functions/api");
  const response = await handler({
    httpMethod: "GET", path: "/api", headers: {},
    requestContext: { identity: {} }, body: null, isBase64Encoded: false,
  }, {});
  assert.equal(response.statusCode, 200);
  assert.equal(JSON.parse(response.body).length, 6);
});

test("workout data survives stopping and restarting MongoDB", async () => {
  const original = await Workout.findOne();
  const dbPath = mongo.instanceInfo.dbPath;
  await mongoose.disconnect();
  await mongo.stop({ doCleanup: false });
  mongo = await MongoMemoryServer.create({ instance: { dbPath, args: ["--nounixsocket"] } });
  process.env.MONGODB_URI = mongo.getUri("fitpulse-test");
  await require("../db").connectDatabase();
  const restored = await Workout.findById(original._id);
  assert.equal(restored.exerciseName, original.exerciseName);
  assert.equal(await Workout.countDocuments(), 6);
});
