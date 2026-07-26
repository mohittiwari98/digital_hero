/**
 * Creates (or updates the password for) the first admin login.
 * Run once after deploying: node scripts/seedAdmin.js
 * Reads SEED_ADMIN_USERNAME / SEED_ADMIN_PASSWORD from .env
 */
require('dotenv').config();
const mongoose = require('mongoose');
const Admin = require('../models/Admin');

async function run() {
  const username = (process.env.SEED_ADMIN_USERNAME || '').toLowerCase().trim();
  const password = process.env.SEED_ADMIN_PASSWORD;

  if (!username || !password) {
    console.error('Set SEED_ADMIN_USERNAME and SEED_ADMIN_PASSWORD in .env first.');
    process.exit(1);
  }
  if (password.length < 8) {
    console.error('SEED_ADMIN_PASSWORD should be at least 8 characters.');
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGO_URI);

  const passwordHash = await Admin.hashPassword(password);
  const admin = await Admin.findOneAndUpdate(
    { username },
    { username, passwordHash },
    { upsert: true, new: true }
  );

  console.log(`Admin ready: ${admin.username}`);
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
