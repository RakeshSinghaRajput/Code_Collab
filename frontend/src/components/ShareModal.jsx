import { useState } from 'react';
import { X, UserPlus, Trash2, Shield, Copy, Check } from 'lucide-react';
import { snippetsApi } from '../lib/api';

export default function ShareModal({ snippet, onClose, onUpdated }) {
  const [identifier, setIdentifier] = useState('');
  const [permission, setPermission] = useState('EDITOR');
  const [collaborators, setCollaborators] = useState(snippet.collaborators || []);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const shareUrl = `${window.location.origin}/editor/${snippet.shareSlug || snippet._id}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShare = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const updated = await snippetsApi.share(snippet._id, { identifier, permission });
      setCollaborators(updated);
      setIdentifier('');
      onUpdated?.(updated);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add collaborator');
    }
  };

  const handleRemove = async (userId) => {
    const updated = await snippetsApi.unshare(snippet._id, userId);
    setCollaborators(updated);
    onUpdated?.(updated);
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="card w-full max-w-md p-5 space-y-4">
        <div className="flex items-center gap-2 border-b border-gray-800 pb-3">
          <Shield size={16} className="text-indigo-400" />
          <h2 className="font-semibold text-white">Share Snippet</h2>
          <button onClick={onClose} className="ml-auto btn-ghost p-1"><X size={15} /></button>
        </div>

        <div className="space-y-1">
          <label className="text-xs text-gray-400">Unique Share URL</label>
          <div className="flex gap-2">
            <input className="input flex-1 text-xs" value={shareUrl} readOnly />
            <button onClick={handleCopy} className="btn-ghost border border-gray-700 text-xs">
              {copied ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
            </button>
          </div>
        </div>

        <form onSubmit={handleShare} className="flex gap-2">
          <input className="input flex-1 text-xs" placeholder="Email or username..."
            value={identifier} onChange={(e) => setIdentifier(e.target.value)} required />
          <select className="input text-xs" value={permission} onChange={(e) => setPermission(e.target.value)}>
            <option value="VIEWER">Viewer</option>
            <option value="EDITOR">Editor</option>
          </select>
          <button type="submit" className="btn-primary text-xs px-3"><UserPlus size={14} /></button>
        </form>

        {error && <p className="text-xs text-red-400">{error}</p>}

        <div className="space-y-2 max-h-48 overflow-y-auto">
          {collaborators.length === 0 ? (
            <p className="text-xs text-gray-500 text-center py-3">No collaborators yet.</p>
          ) : collaborators.map((c) => {
            const u = c.user;
            const uid = u?._id || c.user;
            return (
              <div key={uid} className="flex items-center gap-2.5 p-2 rounded-lg bg-gray-800/60">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-white truncate">{u?.name || uid}</p>
                  <p className="text-[11px] text-gray-400 truncate">{u?.email}</p>
                </div>
                <span className="badge bg-gray-700 text-gray-300">{c.permission}</span>
                <button onClick={() => handleRemove(uid)} className="text-gray-500 hover:text-red-400 p-1">
                  <Trash2 size={13} />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
