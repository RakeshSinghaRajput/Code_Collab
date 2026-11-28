import mongoose from 'mongoose';

const snippetVersionSchema = new mongoose.Schema(
  {
    snippet: { type: mongoose.Schema.Types.ObjectId, ref: 'Snippet', required: true },
    versionNumber: { type: Number, required: true },
    code: { type: String, required: true },
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    summary: { type: String, default: '' },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

snippetVersionSchema.index({ snippet: 1, versionNumber: -1 });

export const SnippetVersion = mongoose.model('SnippetVersion', snippetVersionSchema);
