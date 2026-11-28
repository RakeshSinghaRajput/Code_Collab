import mongoose from 'mongoose';

const commentSchema = new mongoose.Schema(
  {
    snippet: { type: mongoose.Schema.Types.ObjectId, ref: 'Snippet', required: true },
    version: { type: mongoose.Schema.Types.ObjectId, ref: 'SnippetVersion', default: null },
    lineNumber: { type: Number, required: true, min: 1 },
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    parentComment: { type: mongoose.Schema.Types.ObjectId, ref: 'Comment', default: null },
    content: { type: String, required: true, trim: true },
    isResolved: { type: Boolean, default: false },
  },
  { timestamps: true }
);

commentSchema.index({ snippet: 1, lineNumber: 1 });
commentSchema.index({ parentComment: 1 });

export const Comment = mongoose.model('Comment', commentSchema);
