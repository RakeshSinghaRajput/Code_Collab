import { useEffect, useState } from 'react';
import { Plus, Trash2, FolderCode } from 'lucide-react';
import AppShell from '../components/AppShell';
import SnippetCard from '../components/SnippetCard';
import CreateSnippetModal from '../components/CreateSnippetModal';
import { snippetsApi } from '../lib/api';
import { useAuthStore } from '../store/useAuthStore';

export default function MySnippetsPage() {
  const { isAuthenticated } = useAuthStore();
  const [snippets, setSnippets] = useState([]);
  const [showCreate, setShowCreate] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await snippetsApi.list({ scope: 'mine' });
      setSnippets(res.data || []);
    } catch {}
    setLoading(false);
  };

  useEffect(() => {
    if (isAuthenticated) load();
    else setLoading(false);
  }, [isAuthenticated]);

  const handleDelete = async (id) => {
    await snippetsApi.delete(id);
    load();
  };

  return (
    <AppShell>
      <div className="flex-1 overflow-y-auto p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-white flex items-center gap-2">
              <FolderCode size={20} className="text-indigo-400" /> My Snippets
            </h1>
            <p className="text-xs text-gray-400 mt-0.5">Snippets you own and manage</p>
          </div>
          <button onClick={() => setShowCreate(true)} className="btn-primary text-sm">
            <Plus size={15} /> New Snippet
          </button>
        </div>

        {!isAuthenticated ? (
          <div className="card p-8 text-center text-sm text-gray-400">Please sign in to view your snippets.</div>
        ) : loading ? (
          <div className="space-y-3">{[1, 2].map((i) => <div key={i} className="card h-24 animate-pulse" />)}</div>
        ) : snippets.length === 0 ? (
          <div className="card p-10 text-center text-sm text-gray-500">You haven't created any snippets yet.</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {snippets.map((s) => (
              <div key={s._id} className="relative group">
                <SnippetCard snippet={s} />
                <button
                  onClick={() => handleDelete(s._id)}
                  title="Delete snippet"
                  className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 p-1.5 rounded-lg bg-gray-800 text-gray-400 hover:text-red-400 transition-all"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
      {showCreate && <CreateSnippetModal onClose={() => setShowCreate(false)} onCreated={load} />}
    </AppShell>
  );
}
