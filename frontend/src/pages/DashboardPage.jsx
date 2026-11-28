import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Code2, Users, Activity, ArrowRight } from 'lucide-react';
import AppShell from '../components/AppShell';
import SnippetCard from '../components/SnippetCard';
import CreateSnippetModal from '../components/CreateSnippetModal';
import { snippetsApi, activitiesApi } from '../lib/api';
import { useAuthStore } from '../store/useAuthStore';
import { timeAgo } from '../lib/utils';

export default function DashboardPage() {
  const { user } = useAuthStore();
  const [snippets, setSnippets] = useState([]);
  const [activities, setActivities] = useState([]);
  const [showCreate, setShowCreate] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const [sRes, aRes] = await Promise.all([
        snippetsApi.list({ limit: 6 }),
        activitiesApi.list({ limit: 8 }),
      ]);
      setSnippets(sRes.data || []);
      setActivities(aRes.data || []);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  return (
    <AppShell>
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">
              Welcome{user ? `, ${user.name}` : ' to CodeCollab'}
            </h1>
            <p className="text-sm text-gray-400 mt-0.5">
              Create, share, edit, and review code snippets in real time.
            </p>
          </div>
          <button onClick={() => setShowCreate(true)} className="btn-primary text-sm">
            <Plus size={16} /> New Snippet
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="card p-4 flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-indigo-600/20 text-indigo-400"><Code2 size={20} /></div>
            <div>
              <p className="text-2xl font-bold text-white">{snippets.length}</p>
              <p className="text-xs text-gray-400">Accessible Snippets</p>
            </div>
          </div>
          <div className="card p-4 flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-emerald-600/20 text-emerald-400"><Users size={20} /></div>
            <div>
              <p className="text-2xl font-bold text-white">
                {snippets.filter((s) => s.collaborators?.length > 0).length}
              </p>
              <p className="text-xs text-gray-400">Shared Snippets</p>
            </div>
          </div>
          <div className="card p-4 flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-amber-600/20 text-amber-400"><Activity size={20} /></div>
            <div>
              <p className="text-2xl font-bold text-white">{activities.length}</p>
              <p className="text-xs text-gray-400">Recent Activities</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-gray-200">Recent Snippets</h2>
              <Link to="/explore" className="text-xs text-indigo-400 hover:underline flex items-center gap-1">
                Explore all <ArrowRight size={12} />
              </Link>
            </div>
            {loading ? (
              <div className="space-y-3">{[1, 2, 3].map((i) => <div key={i} className="card h-24 animate-pulse" />)}</div>
            ) : snippets.length === 0 ? (
              <div className="card p-8 text-center text-sm text-gray-500">No snippets found.</div>
            ) : (
              <div className="space-y-3">{snippets.map((s) => <SnippetCard key={s._id} snippet={s} />)}</div>
            )}
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-gray-200">Recent Activity</h2>
              <Link to="/activity" className="text-xs text-indigo-400 hover:underline">View all</Link>
            </div>
            <div className="card p-4 space-y-3">
              {activities.length === 0 ? (
                <p className="text-xs text-gray-500 text-center py-4">No recent activity.</p>
              ) : activities.map((a) => (
                <div key={a._id} className="text-xs border-b border-gray-800/70 pb-2.5 last:border-0 last:pb-0">
                  <p className="text-gray-300">
                    <span className="font-semibold text-white">{a.user?.name}</span>{' '}
                    <span className="text-gray-400">{a.action.toLowerCase().replace(/_/g, ' ')}</span>{' '}
                    {a.snippet && (
                      <Link to={`/editor/${a.snippet._id}`} className="text-indigo-400 hover:underline">
                        "{a.snippet.title}"
                      </Link>
                    )}
                  </p>
                  <p className="text-[11px] text-gray-500 mt-0.5">{timeAgo(a.createdAt)}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {showCreate && <CreateSnippetModal onClose={() => setShowCreate(false)} onCreated={load} />}
    </AppShell>
  );
}
