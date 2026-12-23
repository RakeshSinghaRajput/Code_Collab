import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { User } from '../models/User.js';
import { Snippet } from '../models/Snippet.js';
import { authenticate, generateTokens, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  username: z
    .string()
    .trim()
    .min(2, 'Username must be at least 2 characters')
    .max(40)
    .regex(/^[a-zA-Z0-9_]+$/, 'Username must contain only letters, numbers, or underscores'),
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

const updateProfileSchema = z.object({
  name: z.string().min(2).max(80).optional(),
  username: z.string().min(2).max(40).regex(/^[a-zA-Z0-9_]+$/).optional(),
  bio: z.string().max(300).optional(),
  avatarUrl: z.string().optional(),
});

function setRefreshCookie(res, token) {
  res.cookie('refreshToken', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

/**
 * @swagger
 * /auth/register:
 *   post:
 *     summary: Register a new user
 *     tags: [Auth]
 */
router.post('/register', validate(registerSchema), async (req, res) => {
  try {
    const { name, username, email, password } = req.body;
    const existing = await User.findOne({
      $or: [{ email: email.toLowerCase() }, { username: username.toLowerCase() }],
    });
    if (existing) {
      return res.status(409).json({ message: 'Email or username already in use' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name,
      username: username.toLowerCase(),
      email: email.toLowerCase(),
      passwordHash,
      avatarUrl: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(username)}`,
      role: 'EDITOR',
    });

    const { accessToken, refreshToken } = generateTokens(user);
    setRefreshCookie(res, refreshToken);
    const safeUser = user.toObject();
    delete safeUser.passwordHash;
    res.status(201).json({ user: safeUser, accessToken });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/**
 * @swagger
 * /auth/login:
 *   post:
 *     summary: Login with email & password
 *     tags: [Auth]
 */
router.post('/login', validate(loginSchema), async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(401).json({ message: 'Invalid email or password' });

    // OAuth users have no password hash — cannot login with email/password
    if (!user.passwordHash) {
      return res.status(401).json({
        message: `This account uses ${user.provider} sign-in. Please use the OAuth button to log in.`,
      });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) return res.status(401).json({ message: 'Invalid email or password' });

    const { accessToken, refreshToken } = generateTokens(user);
    setRefreshCookie(res, refreshToken);
    const safeUser = user.toObject();
    delete safeUser.passwordHash;
    res.json({ user: safeUser, accessToken });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/logout', (req, res) => {
  res.clearCookie('refreshToken');
  res.json({ message: 'Logged out successfully' });
});

router.post('/refresh', async (req, res) => {
  const token = req.cookies?.refreshToken;
  if (!token) return res.status(401).json({ message: 'Refresh token missing' });
  try {
    const decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
    const user = await User.findById(decoded.sub);
    if (!user) return res.status(401).json({ message: 'User not found' });
    const tokens = generateTokens(user);
    setRefreshCookie(res, tokens.refreshToken);
    res.json({ accessToken: tokens.accessToken });
  } catch {
    res.status(401).json({ message: 'Invalid or expired refresh token' });
  }
});

router.get('/me', authenticate, (req, res) => {
  res.json(req.user);
});

router.patch('/me', authenticate, validate(updateProfileSchema), async (req, res) => {
  try {
    if (req.body.username) {
      const taken = await User.findOne({
        username: req.body.username.toLowerCase(),
        _id: { $ne: req.user._id },
      });
      if (taken) return res.status(409).json({ message: 'Username already taken' });
    }
    const updated = await User.findByIdAndUpdate(
      req.user._id,
      { $set: req.body },
      { new: true }
    ).select('-passwordHash');
    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Admin: list users & update role
router.get('/users', authenticate, requireRole('ADMIN'), async (req, res) => {
  const users = await User.find().select('-passwordHash').sort({ createdAt: -1 });
  res.json(users);
});

router.patch('/users/:id/role', authenticate, requireRole('ADMIN'), async (req, res) => {
  const { role } = req.body;
  if (!['ADMIN', 'EDITOR', 'VIEWER'].includes(role)) {
    return res.status(400).json({ message: 'Invalid role' });
  }
  const updated = await User.findByIdAndUpdate(req.params.id, { role }, { new: true }).select('-passwordHash');
  if (!updated) return res.status(404).json({ message: 'User not found' });
  res.json(updated);
});

router.get('/users/:id/snippets', authenticate, async (req, res) => {
  const snippets = await Snippet.find({ owner: req.params.id })
    .populate('owner', 'name username avatarUrl')
    .sort({ updatedAt: -1 });
  res.json(snippets);
});

export default router;
