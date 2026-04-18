/**
 * Promote an existing user to admin (MongoDB role field).
 * Usage (from api/): node scripts/promote-admin.js you@email.com
 * Requires a working MONGODB_URI in api/.env
 */
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "../.env") });
const mongoose = require("mongoose");

const emailArg = process.argv[2] || process.env.ADMIN_EMAIL;
if (!emailArg) {
  console.error("Usage: node scripts/promote-admin.js <email>");
  process.exit(1);
}
const email = String(emailArg).toLowerCase().trim();

(async () => {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error("Missing MONGODB_URI in api/.env");
    process.exit(1);
  }
  try {
    await mongoose.connect(uri);
    const col = mongoose.connection.collection("users");
    const r = await col.updateOne({ email }, { $set: { role: "admin" } });
    if (r.matchedCount === 0) {
      console.error("No user found with email:", email, "— register first, then run this again.");
      process.exit(1);
    }
    console.log("OK — role set to admin for:", email);
  } catch (e) {
    console.error(e.message || e);
    process.exit(1);
  } finally {
    await mongoose.disconnect().catch(() => {});
  }
})();
