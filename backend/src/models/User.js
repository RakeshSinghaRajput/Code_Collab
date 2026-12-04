import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    username: { type: String, required: true, unique: true, lowercase: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // passwordHash is optional for OAuth-only users
    passwordHash: { type: String, default: null },
    bio: { type: String, default: '' },
    avatarUrl: { type: String, default: '' },
    role: { type: String, enum: ['ADMIN', 'EDITOR', 'VIEWER'], default: 'EDITOR' },
    // OAuth fields
    provider: {
      type: String,
      enum: ['credentials', 'github', 'google'],
      default: 'credentials',
    },
    providerId: { type: String, default: null },
  },
  { timestamps: true }
);

export const User = mongoose.model('User', userSchema);
