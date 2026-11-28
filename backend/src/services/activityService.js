import { Activity } from '../models/Activity.js';

let ioInstance = null;
export function setActivityIO(io) {
  ioInstance = io;
}

export async function recordActivity({ userId, snippetId = null, action, metadata = {} }) {
  try {
    const created = await Activity.create({
      user: userId,
      snippet: snippetId,
      action,
      metadata,
    });
    const populated = await Activity.findById(created._id)
      .populate('user', 'name username avatarUrl')
      .populate('snippet', 'title language');

    if (ioInstance && populated) {
      ioInstance.emit('activity-update', populated);
    }
    return populated;
  } catch (err) {
    console.error('Activity log error:', err.message);
  }
}
