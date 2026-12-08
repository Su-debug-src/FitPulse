// @vitest-environment jsdom
import { beforeAll, afterAll, test, expect, vi } from "vitest";
import { mount, flushPromises } from "@vue/test-utils";
import App from "../src/App.vue";
const responses = { exercises: [], routines: [], workouts: [] };
const exercise = {
  _id: "ex-1",
  name: "Bench press",
  muscleGroup: "Chest",
  equipment: "Barbell",
  difficulty: "Beginner",
  instructions: ["Press upward."],
  diagramKey: "bench-press",
};
let wrapper;
beforeAll(() => {
  // Native dialog focus trapping belongs to the browser; jsdom needs these shims.
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
});
afterAll(() => {
  wrapper?.unmount();
  vi.restoreAllMocks();
});
const json = (data) => ({
  ok: true,
  status: 200,
  json: async () => structuredClone(data),
});
function setupFetch() {
  responses.exercises = [exercise];
  responses.routines = [
    {
      _id: "r-1",
      name: "Push / Pull / Legs",
      description: "Plan",
      schedule: "3 days",
      days: [
        {
          _id: "d-1",
          name: "Push",
          focus: "Chest",
          entries: [
            { _id: "entry-1", exercise, sets: 3, reps: 10, weight: 45 },
          ],
        },
      ],
    },
  ];
  responses.workouts = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url, opts = {}) => {
      const path = url.split("/api")[1],
        body = opts.body ? JSON.parse(opts.body) : {};
      if (path === "/exercises" && opts.method === "POST") {
        const ex = { ...body, _id: "custom-1", isCustom: true };
        responses.exercises.push(ex);
        return json(ex);
      }
      if (path === "/exercises") return json(responses.exercises);
      if (path === "/routines") return json(responses.routines);
      if (path.includes("/entries") && opts.method === "POST") {
        const entry = {
          ...body,
          _id: "entry-2",
          exercise: responses.exercises.find((e) => e._id === body.exercise),
        };
        responses.routines[0].days[0].entries.push(entry);
        return json(responses.routines[0]);
      }
      if (path === "" && opts.method === "POST") {
        const w = {
          ...body,
          _id: "w-1",
          exercise,
          exerciseName: exercise.name,
          muscleGroup: exercise.muscleGroup,
        };
        responses.workouts.unshift(w);
        return json(w);
      }
      if (path === "/w-1/pr") {
        responses.workouts[0].isPersonalRecord = body.isPersonalRecord;
        return json(responses.workouts[0]);
      }
      if (path === "/w-1" && opts.method === "DELETE") {
        responses.workouts = [];
        return { ok: true, status: 204 };
      }
      return json(responses.workouts);
    }),
  );
}
test("logs a routine exercise and updates volume; PR and deletion update history", async () => {
  setupFetch();
  wrapper = mount(App, { attachTo: document.body });
  await flushPromises();
  expect(wrapper.text()).toContain("Train your way.");
  await wrapper.find(".exercise-card .button").trigger("click");
  await flushPromises();
  expect(wrapper.find("dialog").text()).toContain("Log your exercise");
  await wrapper.find("dialog form").trigger("submit");
  await flushPromises();
  expect(wrapper.find(".stats").text()).toContain("1,350");
  await wrapper.findAll("nav button")[2].trigger("click");
  await flushPromises();
  expect(wrapper.findAll(".history-row")).toHaveLength(1);
  await wrapper.find(".pr-button").trigger("click");
  await flushPromises();
  expect(wrapper.find(".pr-button").attributes("aria-pressed")).toBe("true");
  await wrapper.findAll(".history-actions .text-button")[1].trigger("click");
  await flushPromises();
  await wrapper.find("dialog .danger").trigger("click");
  await flushPromises();
  expect(wrapper.findAll(".history-row")).toHaveLength(0);
  wrapper.unmount();
});
test("creates a custom movement, adds it to a split day, and restores API data after remount", async () => {
  setupFetch();
  wrapper = mount(App, { attachTo: document.body });
  await flushPromises();
  await wrapper.findAll("nav button")[1].trigger("click");
  await wrapper.find(".hero .button").trigger("click");
  await flushPromises();
  const inputs = wrapper.findAll("dialog input");
  await inputs[0].setValue("Band press");
  await inputs[1].setValue("Resistance band");
  await wrapper
    .find("dialog textarea")
    .setValue("Hold handles.\nPress forward.");
  await wrapper.find("dialog form").trigger("submit");
  await flushPromises();
  expect(wrapper.findAll(".exercise-card")).toHaveLength(2);
  const card = wrapper
    .findAll(".exercise-card")
    .find((c) => c.text().includes("Band press"));
  await card.find(".button").trigger("click");
  await flushPromises();
  await wrapper.find("dialog form").trigger("submit");
  await flushPromises();
  expect(wrapper.findAll(".exercise-card")).toHaveLength(2);
  expect(wrapper.find(".day-heading").text()).toContain("6 working sets");
  wrapper.unmount();
  wrapper = mount(App, { attachTo: document.body });
  await flushPromises();
  expect(wrapper.text()).toContain("Band press");
  wrapper.unmount();
});
test("failed initial API request shows retry; failed save preserves modal and inputs", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => {
      throw new TypeError("Failed to fetch");
    }),
  );
  wrapper = mount(App, { attachTo: document.body });
  await flushPromises();
  expect(wrapper.find("[role=alert]").text()).toContain(
    "Could not reach the API",
  );
  setupFetch();
  await wrapper.find(".error-panel button").trigger("click");
  await flushPromises();
  await wrapper.find(".exercise-card .button").trigger("click");
  await flushPromises();
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => ({
      ok: false,
      status: 503,
      json: async () => ({ error: "Database unavailable." }),
    })),
  );
  await wrapper.find("dialog form").trigger("submit");
  await flushPromises();
  expect(wrapper.find("dialog").exists()).toBe(true);
  expect(wrapper.find("dialog [role=alert]").text()).toContain(
    "Database unavailable.",
  );
  expect(wrapper.find("dialog input[type=number]").element.value).toBe("3");
  wrapper.unmount();
});
