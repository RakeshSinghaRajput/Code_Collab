import { Router } from 'express';
import { Notification } from '../models/Notification.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.get('/', authenticate, async (req, res) => {
  const notifications = await Notification.find({ recipient: req.user._id })
    .populate('snippet', 'title')
    .sort({ createdAt: -1 })
    .limit(30);
  res.json(notifications);
});

router.patch('/:id/read', authenticate, async (req, res) => {
  const updated = await Notification.findOneAndUpdate(
    { _id: req.params.id, recipient: req.user._id },
    { isRead: true },
    { new: true }
  );
  res.json(updated);
});

router.patch('/read-all', authenticate, async (req, res) => {
  await Notification.updateMany({ recipient: req.user._id, isRead: false }, { isRead: true });
  res.json({ message: 'All marked as read' });
});

export default router;
