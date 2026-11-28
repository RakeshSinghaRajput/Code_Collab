import { useState } from 'react';
import { X, Plus } from 'lucide-react';
import { snippetsApi } from '../lib/api';
import { LANGUAGES, LANGUAGE_ICONS } from '../lib/utils';

export default function CreateSnippetModal({ onClose, onCreated }) {
  const [form, setForm] = useState({
    title: '',
    description: '',
    language: 'typescript',
    code: '',
    visibility: 'public',
    tags: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const created = await snippetsApi.create({
        ...form,
        tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean),
      });
      onCreated(created);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create snippet (Editor/Admin role required)');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="card w-full max-w-lg max-h-[90vh] flex flex-col">
        <div className="p-4 border-b border-gray-800 flex items-center gap-2">
          <Plus size={16} className="text-indigo-400" />
          <h2 className="font-semibold text-white">Create Code Snippet</h2>
          <button onClick={onClose} className="ml-auto btn-ghost p-1"><X size={15} /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-4 space-y-3 overflow-y-auto flex-1">
          <div>
            <label className="text-xs text-gray-400 mb-1 block">Title *</label>
            <input className="input w-full" placeholder="e.g. JWT Middleware" value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          </div>
          <div>
            <label className="text-xs text-gray-400 mb-1 block">Description</label>
            <input className="input w-full" placeholder="Short description..." value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-gray-400 mb-1 block">Language</label>
              <select className="input w-full" value={form.language}
                onChange={(e) => setForm({ ...form, language: e.target.value })}>
                {LANGUAGES.map((l) => <option key={l} value={l}>{LANGUAGE_ICONS[l]} {l}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs text-gray-400 mb-1 block">Visibility</label>
              <select className="input w-full" value={form.visibility}
                onChange={(e) => setForm({ ...form, visibility: e.target.value })}>
                <option value="public">Public</option>
                <option value="unlisted">Unlisted (URL only)</option>
                <option value="private">Private</option>
              </select>
            </div>
          </div>
          <div>
            <label className="text-xs text-gray-400 mb-1 block">Tags (comma-separated)</label>
            <input className="input w-full" placeholder="auth, express, jwt" value={form.tags}
              onChange={(e) => setForm({ ...form, tags: e.target.value })} />
          </div>
          <div>
            <label className="text-xs text-gray-400 mb-1 block">Code *</label>
            <textarea className="input w-full font-mono text-xs h-36 resize-none" placeholder="// Paste code..."
              value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} required />
          </div>
          {error && <p className="text-red-400 text-xs bg-red-900/20 px-3 py-2 rounded-lg">{error}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="btn-ghost text-sm">Cancel</button>
            <button type="submit" disabled={loading} className="btn-primary text-sm">
              {loading ? 'Creating...' : 'Create Snippet'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
