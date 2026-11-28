import { useEffect, useState } from 'react';
import { Compass, Search, ChevronLeft, ChevronRight } from 'lucide-react';
import AppShell from '../components/AppShell';
import SnippetCard from '../components/SnippetCard';
import { snippetsApi } from '../lib/api';
import { LANGUAGES } from '../lib/utils';

export default function ExplorePage() {
  const [snippets, setSnippets] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, totalPages: 1 });
  const [q, setQ] = useState('');
  const [language, setLanguage] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    snippetsApi.list({
      scope: 'explore',
      q: q || undefined,
      language: language || undefined,
      fromDate: fromDate || undefined,
      page,
      limit: 10,
    })
      .then((res) => {
        setSnippets(res.data || []);
        setMeta(res.meta || { total: 0, page: 1, totalPages: 1 });
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [q, language, fromDate, page]);

  return (
    <AppShell>
      <div className="flex-1 overflow-y-auto p-6 space-y-5">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Compass size={20} className="text-indigo-400" /> Explore Snippets
          </h1>
          <p className="text-xs text-gray-400 mt-0.5">Search public snippets by title, tags, code content, language, or date</p>
        </div>

        <div className="flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-56">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
            <input className="input w-full pl-9" placeholder="Search title, tags, or code..."
              value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
          </div>
          <select className="input" value={language} onChange={(e) => { setLanguage(e.target.value); setPage(1); }}>
            <option value="">All Languages</option>
            {LANGUAGES.map((l) => <option key={l} value={l}>{l}</option>)}
          </select>
          <input type="date" className="input" value={fromDate}
            onChange={(e) => { setFromDate(e.target.value); setPage(1); }} title="Created after" />
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2, 3, 4].map((i) => <div key={i} className="card h-28 animate-pulse" />)}
          </div>
        ) : snippets.length === 0 ? (
          <div className="card p-10 text-center text-sm text-gray-500">No matching snippets found.</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {snippets.map((s) => <SnippetCard key={s._id} snippet={s} />)}
          </div>
        )}

        {meta.totalPages > 1 && (
          <div className="flex items-center justify-center gap-3 pt-2">
            <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="btn-ghost text-xs border border-gray-800 disabled:opacity-40">
              <ChevronLeft size={14} /> Prev
            </button>
            <span className="text-xs text-gray-400">Page {meta.page} of {meta.totalPages}</span>
            <button disabled={page >= meta.totalPages} onClick={() => setPage((p) => p + 1)} className="btn-ghost text-xs border border-gray-800 disabled:opacity-40">
              Next <ChevronRight size={14} />
            </button>
          </div>
        )}
      </div>
    </AppShell>
  );
}
