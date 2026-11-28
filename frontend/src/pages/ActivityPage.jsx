import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, Code2, MessageSquare, CheckCircle, Share2, Edit } from 'lucide-react';
import AppShell from '../components/AppShell';
import { activitiesApi } from '../lib/api';
import { useSocketStore } from '../store/useSocketStore';
import { timeAgo } from '../lib/utils';

const ICONS = {
  SNIPPET_CREATED: { Icon: Code2, cls: 'text-indigo-400 bg-indigo-900/30' },
  SNIPPET_UPDATED: { Icon: Edit, cls: 'text-blue-400 bg-blue-900/30' },
  COMMENT_ADDED: { Icon: MessageSquare, cls: 'text-amber-400 bg-amber-900/30' },
  DISCUSSION_RESOLVED: { Icon: CheckCircle, cls: 'text-emerald-400 bg-emerald-900/30' },
  SNIPPET_SHARED: { Icon: Share2, cls: 'text-purple-400 bg-purple-900/30' },
};

export default function ActivityPage() {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const { on } = useSocketStore();

  useEffect(() => {
    activitiesApi.list({ limit: 30 })
      .then((res) => setActivities(res.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    return on('activity-update', (item) => {
      setActivities((prev) => [item, ...prev]);
    });
  }, []);

  return (
    <AppShell>
      <div className="flex-1 overflow-y-auto p-6 space-y-5 max-w-4xl">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Activity size={20} className="text-indigo-400" /> Activity Feed
          </h1>
          <p className="text-xs text-gray-400 mt-0.5">Real-time updates on snippets, comments, and resolved threads</p>
        </div>

        <div className="card divide-y divide-gray-800">
          {loading ? (
            <div className="p-6 text-sm text-gray-500">Loading activity...</div>
          ) : activities.length === 0 ? (
            <div className="p-8 text-center text-sm text-gray-500">No activity recorded yet.</div>
          ) : activities.map((a) => {
            const cfg = ICONS[a.action] || ICONS.SNIPPET_CREATED;
            return (
              <div key={a._id} className="p-4 flex items-center gap-3.5 hover:bg-gray-800/30 transition-colors">
                <div className={`p-2 rounded-lg shrink-0 ${cfg.cls}`}><cfg.Icon size={16} /></div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-gray-200">
                    <span className="font-semibold text-white">{a.user?.name}</span>{' '}
                    <span className="text-gray-400">{a.action.toLowerCase().replace(/_/g, ' ')}</span>{' '}
                    {a.snippet && (
                      <Link to={`/editor/${a.snippet._id}`} className="text-indigo-400 hover:underline font-medium">
                        {a.snippet.title}
                      </Link>
                    )}
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">{timeAgo(a.createdAt)}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}
