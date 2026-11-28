import { Router } from 'express';
import { z } from 'zod';
import { Comment } from '../models/Comment.js';
import { Snippet } from '../models/Snippet.js';
import { authenticate, optionalAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { canViewSnippet } from '../utils/snippetAccess.js';
import { recordActivity } from '../services/activityService.js';
import { createNotification } from '../services/notificationService.js';

const router = Router();

const commentSchema = z.object({
  lineNumber: z.number().int().min(1),
  content: z.string().min(1).max(2000),
  parentComment: z.string().optional().nullable(),
});

router.get('/:snippetId/comments', optionalAuth, async (req, res) => {
  try {
    const snippet = await Snippet.findById(req.params.snippetId);
    if (!snippet) return res.status(404).json({ message: 'Snippet not found' });
    if (!canViewSnippet(snippet, req.user)) return res.status(403).json({ message: 'Forbidden' });

    const comments = await Comment.find({ snippet: req.params.snippetId })
      .populate('author', 'name username avatarUrl')
      .sort({ createdAt: 1 })
      .lean();

    // Build nested thread structure
    const map = new Map();
    const roots = [];
    comments.forEach((c) => map.set(c._id.toString(), { ...c, replies: [] }));
    comments.forEach((c) => {
      const node = map.get(c._id.toString());
      if (c.parentComment && map.has(c.parentComment.toString())) {
        map.get(c.parentComment.toString()).replies.push(node);
      } else {
        roots.push(node);
      }
    });

    res.json(roots);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/:snippetId/comments', authenticate, validate(commentSchema), async (req, res) => {
  try {
    const snippet = await Snippet.findById(req.params.snippetId).populate('owner', 'email name');
    if (!snippet) return res.status(404).json({ message: 'Snippet not found' });
    if (!canViewSnippet(snippet, req.user)) return res.status(403).json({ message: 'Forbidden' });

    const created = await Comment.create({
      snippet: snippet._id,
      lineNumber: req.body.lineNumber,
      content: req.body.content,
      parentComment: req.body.parentComment || null,
      author: req.user._id,
    });

    const populated = await Comment.findById(created._id).populate('author', 'name username avatarUrl');

    await recordActivity({
      userId: req.user._id,
      snippetId: snippet._id,
      action: 'COMMENT_ADDED',
      metadata: { lineNumber: req.body.lineNumber },
    });

    if (snippet.owner._id.toString() !== req.user._id.toString()) {
      await createNotification({
        recipientId: snippet.owner._id,
        recipientEmail: snippet.owner.email,
        snippetId: snippet._id,
        message: `${req.user.name} commented on line ${req.body.lineNumber} of "${snippet.title}"`,
      });
    }

    res.status(201).json({ ...populated.toObject(), replies: [] });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.patch('/comments/:commentId', authenticate, async (req, res) => {
  const comment = await Comment.findById(req.params.commentId);
  if (!comment) return res.status(404).json({ message: 'Comment not found' });
  if (comment.author.toString() !== req.user._id.toString() && req.user.role !== 'ADMIN') {
    return res.status(403).json({ message: 'Forbidden' });
  }
  comment.content = req.body.content || comment.content;
  await comment.save();
  res.json(comment);
});

router.patch('/comments/:commentId/resolve', authenticate, async (req, res) => {
  const comment = await Comment.findById(req.params.commentId);
  if (!comment) return res.status(404).json({ message: 'Comment not found' });
  comment.isResolved = req.body.isResolved !== undefined ? Boolean(req.body.isResolved) : !comment.isResolved;
  await comment.save();

  if (comment.isResolved) {
    await recordActivity({
      userId: req.user._id,
      snippetId: comment.snippet,
      action: 'DISCUSSION_RESOLVED',
      metadata: { commentId: comment._id, lineNumber: comment.lineNumber },
    });
  }

  res.json(comment);
});

router.delete('/comments/:commentId', authenticate, async (req, res) => {
  const comment = await Comment.findById(req.params.commentId);
  if (!comment) return res.status(404).json({ message: 'Comment not found' });
  if (comment.author.toString() !== req.user._id.toString() && req.user.role !== 'ADMIN') {
    return res.status(403).json({ message: 'Forbidden' });
  }
  await Comment.deleteMany({ parentComment: comment._id });
  await Comment.findByIdAndDelete(comment._id);
  res.json({ message: 'Comment deleted' });
});

export default router;
