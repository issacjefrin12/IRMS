
import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import User from './models/User.js';

try {
  await connectDB();

  const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

  if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
    throw new Error('Set ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD');
  }

  let admin = await User.findOne({
    email: ADMIN_EMAIL.toLowerCase().trim()
  });

  if (!admin) {
    admin = new User({
      name: ADMIN_NAME,
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
      role: 'ADMIN'
    });
  } else {
    admin.name = ADMIN_NAME;
    admin.password = ADMIN_PASSWORD;
    admin.role = 'ADMIN';
  }

  await admin.save();

  console.log('Admin account created/updated successfully');

} catch (err) {
  console.error(err.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
