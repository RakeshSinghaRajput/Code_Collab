import { useEffect, useState } from 'react';
import { Users } from 'lucide-react';
import AppShell from '../components/AppShell';
import SnippetCard from '../components/SnippetCard';
import { snippetsApi } from '../lib/api';
import { useAuthStore } from '../store/useAuthStore';

export default function SharedPage() {
  const { isAuthenticated, user } = useAuthStore();
  const [snippets, setSnippets] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated) { setLoading(false); return; }
    snippetsApi.list({ scope: 'shared' })
      .then((res) => setSnippets(res.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [isAuthenticated]);

  return (
    <AppShell>
      <div className="flex-1 overflow-y-auto p-6 space-y-5">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Users size={20} className="text-indigo-400" /> Shared with Me
          </h1>
          <p className="text-xs text-gray-400 mt-0.5">Snippets collaborators shared with you</p>
        </div>

        {!isAuthenticated ? (
          <div className="card p-8 text-center text-sm text-gray-400">Sign in to view shared snippets.</div>
        ) : loading ? (
          <div className="space-y-3">{[1, 2].map((i) => <div key={i} className="card h-24 animate-pulse" />)}</div>
        ) : snippets.length === 0 ? (
          <div className="card p-10 text-center text-sm text-gray-500">No snippets shared with you yet.</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {snippets.map((s) => {
              const collab = s.collaborators?.find((c) => (c.user?._id || c.user) === user?._id);
              return (
                <div key={s._id} className="space-y-1">
                  <SnippetCard snippet={s} />
                  {collab && <span className="text-[11px] text-indigo-400 px-2">Permission: {collab.permission}</span>}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
