import { Router } from 'express';
import crypto from 'crypto';
import { z } from 'zod';
import { Snippet } from '../models/Snippet.js';
import { SnippetVersion } from '../models/SnippetVersion.js';
import { Comment } from '../models/Comment.js';
import { User } from '../models/User.js';
import { authenticate, optionalAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { canViewSnippet, canEditSnippet, isOwnerOrAdmin } from '../utils/snippetAccess.js';
import { recordActivity } from '../services/activityService.js';

const router = Router();

const createSnippetSchema = z.object({
  title: z.string().min(2).max(140),
  description: z.string().max(500).optional(),
  code: z.string().min(1),
  language: z.string().min(1).default('typescript'),
  tags: z.array(z.string()).optional(),
  visibility: z.enum(['public', 'private', 'unlisted']).default('public'),
});

const updateSnippetSchema = createSnippetSchema.partial().extend({
  saveVersion: z.boolean().optional(),
  summary: z.string().max(200).optional(),
});

/**
 * @swagger
 * /snippets:
 *   get:
 *     summary: List & search snippets with pagination and filters
 *     tags: [Snippets]
 */
router.get('/', optionalAuth, async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(parseInt(req.query.limit) || 12, 50);
    const { scope, language, author, q, fromDate, toDate } = req.query;
    const userId = req.user?._id;

    let filter = {};
    if (scope === 'mine' && userId) {
      filter.owner = userId;
    } else if (scope === 'shared' && userId) {
      filter['collaborators.user'] = userId;
    } else if (scope === 'explore') {
      filter.visibility = 'public';
    } else if (req.user?.role === 'ADMIN') {
      // Admin can see all
    } else if (userId) {
      filter.$or = [
        { visibility: 'public' },
        { owner: userId },
        { 'collaborators.user': userId },
      ];
    } else {
      filter.visibility = 'public';
    }

    if (language) filter.language = language.toLowerCase();
    if (author) filter.owner = author;
    if (fromDate || toDate) {
      filter.createdAt = {};
      if (fromDate) filter.createdAt.$gte = new Date(fromDate);
      if (toDate) filter.createdAt.$lte = new Date(toDate);
    }
    if (q?.trim()) {
      const regex = new RegExp(q.trim(), 'i');
      filter.$and = [
        {
          $or: [
            { title: regex },
            { description: regex },
            { code: regex },
            { tags: regex },
          ],
        },
      ];
    }

    const [total, items] = await Promise.all([
      Snippet.countDocuments(filter),
      Snippet.find(filter)
        .populate('owner', 'name username avatarUrl role')
        .populate('collaborators.user', 'name username email avatarUrl')
        .sort({ updatedAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
    ]);

    const ids = items.map((s) => s._id);
    const [commentCounts, versionCounts] = await Promise.all([
      Comment.aggregate([{ $match: { snippet: { $in: ids } } }, { $group: { _id: '$snippet', count: { $sum: 1 } } }]),
      SnippetVersion.aggregate([{ $match: { snippet: { $in: ids } } }, { $group: { _id: '$snippet', count: { $sum: 1 } } }]),
    ]);

    const cMap = Object.fromEntries(commentCounts.map((x) => [x._id.toString(), x.count]));
    const vMap = Object.fromEntries(versionCounts.map((x) => [x._id.toString(), x.count]));

    const data = items.map((s) => ({
      ...s,
      commentsCount: cMap[s._id.toString()] || 0,
      versionsCount: vMap[s._id.toString()] || 1,
    }));

    res.json({ data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get by shareSlug or ID
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const param = req.params.id;
    const query = param.match(/^[0-9a-fA-F]{24}$/) ? { _id: param } : { shareSlug: param };
    const snippet = await Snippet.findOne(query)
      .populate('owner', 'name username email avatarUrl role')
      .populate('collaborators.user', 'name username email avatarUrl');

    if (!snippet) return res.status(404).json({ message: 'Snippet not found' });
    if (!canViewSnippet(snippet, req.user)) {
      return res.status(403).json({ message: 'Access denied to this private snippet' });
    }
    res.json(snippet);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/', authenticate, requireRole('ADMIN', 'EDITOR'), validate(createSnippetSchema), async (req, res) => {
  try {
    const snippet = await Snippet.create({
      ...req.body,
      owner: req.user._id,
      shareSlug: crypto.randomBytes(5).toString('hex'),
    });

    await SnippetVersion.create({
      snippet: snippet._id,
      versionNumber: 1,
      code: snippet.code,
      author: req.user._id,
      summary: 'Initial version',
    });

    await recordActivity({
      userId: req.user._id,
      snippetId: snippet._id,
      action: 'SNIPPET_CREATED',
      metadata: { title: snippet.title, language: snippet.language },
    });

    const populated = await Snippet.findById(snippet._id).populate('owner', 'name username avatarUrl');
    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.patch('/:id', authenticate, validate(updateSnippetSchema), async (req, res) => {
  try {
    const snippet = await Snippet.findById(req.params.id);
    if (!snippet) return res.status(404).json({ message: 'Snippet not found' });
    if (!canEditSnippet(snippet, req.user)) {
      return res.status(403).json({ message: 'You do not have edit permission' });
    }

    const { saveVersion = true, summary, ...updates } = req.body;
    const codeChanged = updates.code !== undefined && updates.code !== snippet.code;

    Object.assign(snippet, updates);
    await snippet.save();

    if (codeChanged && saveVersion) {
      const latest = await SnippetVersion.findOne({ snippet: snippet._id }).sort({ versionNumber: -1 });
      const nextNum = (latest?.versionNumber || 0) + 1;
      await SnippetVersion.create({
        snippet: snippet._id,
        versionNumber: nextNum,
        code: snippet.code,
        author: req.user._id,
        summary: summary || `Update v${nextNum}`,
      });
    }

    await recordActivity({
      userId: req.user._id,
      snippetId: snippet._id,
      action: 'SNIPPET_UPDATED',
      metadata: { title: snippet.title },
    });

    const populated = await Snippet.findById(snippet._id)
      .populate('owner', 'name username avatarUrl')
      .populate('collaborators.user', 'name username email avatarUrl');
    res.json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.delete('/:id', authenticate, async (req, res) => {
  try {
    const snippet = await Snippet.findById(req.params.id);
    if (!snippet) return res.status(404).json({ message: 'Snippet not found' });
    if (!isOwnerOrAdmin(snippet, req.user)) {
      return res.status(403).json({ message: 'Only the owner or admin can delete this snippet' });
    }

    await Promise.all([
      Comment.deleteMany({ snippet: snippet._id }),
      SnippetVersion.deleteMany({ snippet: snippet._id }),
      Snippet.findByIdAndDelete(snippet._id),
    ]);

    res.json({ message: 'Snippet deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Share snippet with collaborator by email/username
router.post('/:id/share', authenticate, async (req, res) => {
  try {
    const { identifier, permission = 'VIEWER' } = req.body;
    const snippet = await Snippet.findById(req.params.id);
    if (!snippet) return res.status(404).json({ message: 'Snippet not found' });
    if (!isOwnerOrAdmin(snippet, req.user)) {
      return res.status(403).json({ message: 'Only owner or admin can share' });
    }

    const target = await User.findOne({
      $or: [{ email: identifier.toLowerCase() }, { username: identifier.toLowerCase() }],
    });
    if (!target) return res.status(404).json({ message: 'User not found' });

    const existingIdx = snippet.collaborators.findIndex(
      (c) => c.user.toString() === target._id.toString()
    );
    if (existingIdx >= 0) {
      snippet.collaborators[existingIdx].permission = permission;
    } else {
      snippet.collaborators.push({ user: target._id, permission });
    }
    await snippet.save();

    await recordActivity({
      userId: req.user._id,
      snippetId: snippet._id,
      action: 'SNIPPET_SHARED',
      metadata: { targetUser: target.username, permission },
    });

    const populated = await Snippet.findById(snippet._id).populate('collaborators.user', 'name username email avatarUrl');
    res.json(populated.collaborators);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.delete('/:id/share/:userId', authenticate, async (req, res) => {
  try {
    const snippet = await Snippet.findById(req.params.id);
    if (!snippet) return res.status(404).json({ message: 'Snippet not found' });
    if (!isOwnerOrAdmin(snippet, req.user)) {
      return res.status(403).json({ message: 'Forbidden' });
    }
    snippet.collaborators = snippet.collaborators.filter(
      (c) => c.user.toString() !== req.params.userId
    );
    await snippet.save();
    res.json(snippet.collaborators);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Version history
router.get('/:id/versions', optionalAuth, async (req, res) => {
  const snippet = await Snippet.findById(req.params.id);
  if (!snippet) return res.status(404).json({ message: 'Snippet not found' });
  if (!canViewSnippet(snippet, req.user)) return res.status(403).json({ message: 'Forbidden' });

  const versions = await SnippetVersion.find({ snippet: snippet._id })
    .populate('author', 'name username avatarUrl')
    .sort({ versionNumber: -1 });
  res.json(versions);
});

router.get('/:id/versions/compare', optionalAuth, async (req, res) => {
  const { v1, v2 } = req.query;
  const [ver1, ver2] = await Promise.all([
    SnippetVersion.findOne({ snippet: req.params.id, versionNumber: Number(v1) }),
    SnippetVersion.findOne({ snippet: req.params.id, versionNumber: Number(v2) }),
  ]);
  if (!ver1 || !ver2) return res.status(404).json({ message: 'Versions not found' });
  res.json({ from: ver1, to: ver2 });
});

router.post('/:id/versions/:versionId/restore', authenticate, async (req, res) => {
  try {
    const snippet = await Snippet.findById(req.params.id);
    if (!snippet) return res.status(404).json({ message: 'Snippet not found' });
    if (!canEditSnippet(snippet, req.user)) return res.status(403).json({ message: 'Forbidden' });

    const targetVer = await SnippetVersion.findById(req.params.versionId);
    if (!targetVer) return res.status(404).json({ message: 'Version not found' });

    const latest = await SnippetVersion.findOne({ snippet: snippet._id }).sort({ versionNumber: -1 });
    const nextNum = (latest?.versionNumber || 0) + 1;

    snippet.code = targetVer.code;
    await snippet.save();

    const newVer = await SnippetVersion.create({
      snippet: snippet._id,
      versionNumber: nextNum,
      code: targetVer.code,
      author: req.user._id,
      summary: `Restored from v${targetVer.versionNumber}`,
    });

    await recordActivity({
      userId: req.user._id,
      snippetId: snippet._id,
      action: 'SNIPPET_UPDATED',
      metadata: { restoredFrom: targetVer.versionNumber, newVersion: nextNum },
    });

    res.json({ snippet, version: newVer });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
