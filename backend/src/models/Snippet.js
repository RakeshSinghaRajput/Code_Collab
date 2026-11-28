import mongoose from 'mongoose';

const collaboratorSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    permission: { type: String, enum: ['EDITOR', 'VIEWER'], default: 'VIEWER' },
  },
  { _id: false }
);

const snippetSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    code: { type: String, required: true },
    language: { type: String, default: 'typescript', lowercase: true },
    tags: [{ type: String, lowercase: true, trim: true }],
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    visibility: { type: String, enum: ['public', 'private', 'unlisted'], default: 'public' },
    shareSlug: { type: String, unique: true, sparse: true },
    collaborators: [collaboratorSchema],
  },
  { timestamps: true }
);

snippetSchema.index({ owner: 1, createdAt: -1 });
snippetSchema.index({ visibility: 1, language: 1 });
snippetSchema.index({ title: 'text', tags: 'text', code: 'text', description: 'text' });

export const Snippet = mongoose.model('Snippet', snippetSchema);
