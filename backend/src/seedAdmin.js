import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import User from './models/User.js';

try {
  await connectDB();
  const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) throw new Error('Set ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD in .env');
  const existing = await User.findOne({ email: ADMIN_EMAIL.toLowerCase() });
  if (existing) console.log(`Admin account already exists: ${ADMIN_EMAIL}`);
  else {
    await User.create({ name: ADMIN_NAME, email: ADMIN_EMAIL, password: ADMIN_PASSWORD, role: 'ADMIN' });
    console.log(`Admin account created: ${ADMIN_EMAIL}`);
  }
} catch (err) { console.error(err.message); process.exitCode = 1; }
finally { await mongoose.disconnect(); }
