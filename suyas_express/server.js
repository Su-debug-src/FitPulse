require("dotenv").config();
const app = require("./app");
async function start() {
  await require("./db").connectDatabase();
  return app.listen(process.env.PORT || 5000, "0.0.0.0", () =>
    console.log(
      "FitPulse API ready. GET /api returns MongoDB workout records.",
    ),
  );
}
if (require.main === module)
  start().catch(() => {
    console.error(
      "Could not connect to MongoDB. Check MONGODB_URI and Atlas network access.",
    );
    process.exitCode = 1;
  });
module.exports = { start };
