import { Link } from 'react-router-dom';
import { Globe, Lock, EyeOff, MessageSquare, Clock, GitBranch } from 'lucide-react';
import { LANGUAGE_ICONS, timeAgo } from '../lib/utils';

export default function SnippetCard({ snippet }) {
  const VisIcon = snippet.visibility === 'public' ? Globe : snippet.visibility === 'unlisted' ? EyeOff : Lock;
  const visColor = snippet.visibility === 'public' ? 'text-emerald-400' : snippet.visibility === 'unlisted' ? 'text-amber-400' : 'text-gray-500';

  return (
    <Link
      to={`/editor/${snippet._id}`}
      className="card p-4 hover:border-indigo-500/50 hover:bg-gray-900/80 transition-all group block"
    >
      <div className="flex items-start gap-3">
        <span className="text-xl mt-0.5">{LANGUAGE_ICONS[snippet.language] || '📄'}</span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h3 className="text-sm font-semibold text-white group-hover:text-indigo-400 truncate transition-colors">
              {snippet.title}
            </h3>
            <VisIcon size={12} className={`${visColor} shrink-0`} title={snippet.visibility} />
          </div>
          {snippet.description && (
            <p className="text-xs text-gray-400 line-clamp-2 mb-2">{snippet.description}</p>
          )}
          {snippet.tags?.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mb-2">
              {snippet.tags.slice(0, 4).map((t) => (
                <span key={t} className="text-[10px] px-2 py-0.5 rounded bg-gray-800 text-indigo-300">#{t}</span>
              ))}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500">
            <span className="badge bg-gray-800 text-gray-300">{snippet.language}</span>
            <span className="flex items-center gap-1"><MessageSquare size={11} /> {snippet.commentsCount ?? 0}</span>
            <span className="flex items-center gap-1"><GitBranch size={11} /> v{snippet.versionsCount ?? 1}</span>
            <span className="flex items-center gap-1"><Clock size={11} /> {timeAgo(snippet.updatedAt)}</span>
            {snippet.owner?.name && <span className="ml-auto">by {snippet.owner.name}</span>}
          </div>
        </div>
      </div>
    </Link>
  );
}
