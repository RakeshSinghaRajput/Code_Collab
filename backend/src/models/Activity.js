import mongoose from 'mongoose';

const activitySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    snippet: { type: mongoose.Schema.Types.ObjectId, ref: 'Snippet', default: null },
    action: {
      type: String,
      enum: ['SNIPPET_CREATED', 'SNIPPET_UPDATED', 'COMMENT_ADDED', 'DISCUSSION_RESOLVED', 'SNIPPET_SHARED'],
      required: true,
    },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

activitySchema.index({ createdAt: -1 });
activitySchema.index({ user: 1, createdAt: -1 });

export const Activity = mongoose.model('Activity', activitySchema);
