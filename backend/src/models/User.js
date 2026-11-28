import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    username: { type: String, required: true, unique: true, lowercase: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    bio: { type: String, default: '' },
    avatarUrl: { type: String, default: '' },
    role: { type: String, enum: ['ADMIN', 'EDITOR', 'VIEWER'], default: 'EDITOR' },
  },
  { timestamps: true }
);

export const User = mongoose.model('User', userSchema);
