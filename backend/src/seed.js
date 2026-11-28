import dotenv from 'dotenv';
dotenv.config();
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { connectDB } from './config/db.js';
import { User } from './models/User.js';
import { Snippet } from './models/Snippet.js';
import { SnippetVersion } from './models/SnippetVersion.js';
import { Comment } from './models/Comment.js';
import { Activity } from './models/Activity.js';
import { Notification } from './models/Notification.js';

async function seed() {
  await connectDB();

  await Promise.all([
    Notification.deleteMany(),
    Activity.deleteMany(),
    Comment.deleteMany(),
    SnippetVersion.deleteMany(),
    Snippet.deleteMany(),
    User.deleteMany(),
  ]);

  const passwordHash = await bcrypt.hash('password123', 10);

  const [sarah, alex, elena] = await User.create([
    {
      name: 'Sarah Chen',
      username: 'sarahchen',
      email: 'sarah.chen@codecollab.io',
      passwordHash,
      bio: 'Principal Systems Architect · Building distributed developer tools.',
      avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=sarah',
      role: 'ADMIN',
    },
    {
      name: 'Alex Rivera',
      username: 'alexrivera',
      email: 'alex.rivera@codecollab.io',
      passwordHash,
      bio: 'Senior Frontend Engineer · React, TypeScript & real-time editors.',
      avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=alex',
      role: 'EDITOR',
    },
    {
      name: 'Elena Rostova',
      username: 'elenarostova',
      email: 'elena.rostova@codecollab.io',
      passwordHash,
      bio: 'Security Reviewer & Staff Engineer.',
      avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=elena',
      role: 'VIEWER',
    },
  ]);

  const s1Code = `import jwt from 'jsonwebtoken';

export function verifyAccessToken(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Unauthorized' });
  }
  const token = authHeader.split(' ')[1];
  try {
    req.user = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
}`;

  const s2Code = `import { useState, useEffect } from 'react';

export function useDebounce(value, delayMs = 300) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}`;

  const s3Code = `import asyncio
import time

class TokenBucket:
    def __init__(self, rate: float, capacity: int):
        self.rate = rate
        self.capacity = capacity
        self.tokens = capacity
        self.last = time.monotonic()

    async def allow(self) -> bool:
        now = time.monotonic()
        self.tokens = min(self.capacity, self.tokens + (now - self.last) * self.rate)
        self.last = now
        if self.tokens >= 1:
            self.tokens -= 1
            return True
        return False`;

  const [s1, s2, s3] = await Snippet.create([
    {
      title: 'JWT Authentication Middleware',
      description: 'Express middleware for verifying Bearer JWT access tokens.',
      code: s1Code,
      language: 'javascript',
      tags: ['auth', 'jwt', 'express'],
      owner: sarah._id,
      visibility: 'public',
      shareSlug: crypto.randomBytes(5).toString('hex'),
      collaborators: [
        { user: alex._id, permission: 'EDITOR' },
        { user: elena._id, permission: 'VIEWER' },
      ],
    },
    {
      title: 'React useDebounce Hook',
      description: 'Lightweight debounce hook for search inputs and live editor sync.',
      code: s2Code,
      language: 'typescript',
      tags: ['react', 'hooks', 'debounce'],
      owner: alex._id,
      visibility: 'public',
      shareSlug: crypto.randomBytes(5).toString('hex'),
      collaborators: [{ user: sarah._id, permission: 'EDITOR' }],
    },
    {
      title: 'Python Async Token Bucket',
      description: 'Thread-safe token bucket rate limiter for Python asyncio services.',
      code: s3Code,
      language: 'python',
      tags: ['python', 'asyncio', 'rate-limit'],
      owner: sarah._id,
      visibility: 'private',
      shareSlug: crypto.randomBytes(5).toString('hex'),
      collaborators: [{ user: alex._id, permission: 'EDITOR' }],
    },
  ]);

  const [v1] = await SnippetVersion.create([
    { snippet: s1._id, versionNumber: 1, code: s1Code, author: sarah._id, summary: 'Initial version' },
    { snippet: s2._id, versionNumber: 1, code: s2Code, author: alex._id, summary: 'Initial version' },
    { snippet: s3._id, versionNumber: 1, code: s3Code, author: sarah._id, summary: 'Initial version' },
  ]);

  const rootComment = await Comment.create({
    snippet: s1._id,
    version: v1._id,
    lineNumber: 5,
    author: alex._id,
    content: 'Should we also return a specific error code when the token is expired vs malformed?',
  });

  await Comment.create({
    snippet: s1._id,
    version: v1._id,
    lineNumber: 5,
    author: sarah._id,
    parentComment: rootComment._id,
    content: 'Good idea! We can inspect err.name === "TokenExpiredError" in v2.',
  });

  await Activity.create([
    { user: sarah._id, snippet: s1._id, action: 'SNIPPET_CREATED', metadata: { title: s1.title } },
    { user: alex._id, snippet: s2._id, action: 'SNIPPET_CREATED', metadata: { title: s2.title } },
    { user: alex._id, snippet: s1._id, action: 'COMMENT_ADDED', metadata: { lineNumber: 5 } },
  ]);

  await Notification.create({
    recipient: sarah._id,
    snippet: s1._id,
    message: 'Alex Rivera commented on line 5 of "JWT Authentication Middleware"',
  });

  console.log('✅ Seeded 3 users, 3 snippets, versions, threaded comments, activities & notifications.');
  process.exit(0);
}

seed().catch((err) => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});
