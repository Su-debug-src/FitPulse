const mongoose = require("mongoose");
mongoose.set("bufferCommands", false);
let connecting;
async function connectDatabase() {
  if (mongoose.connection.readyState === 1) return;
  if (!process.env.MONGODB_URI)
    throw new Error("Set MONGODB_URI in the backend environment.");
  if (!connecting)
    connecting = mongoose
      .connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 })
      .finally(() => {
        connecting = null;
      });
  await connecting;
}
module.exports = { connectDatabase };
