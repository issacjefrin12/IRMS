import jwt from 'jsonwebtoken';
export const createToken = user => jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '1d' });
export const publicUser = user => ({ id: user._id, name: user.name, email: user.email, role: user.role });
