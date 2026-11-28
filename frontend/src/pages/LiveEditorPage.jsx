import { useEffect, useState, useRef, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import {
  Save, Sun, Moon, History, MessageSquare, Share2, Send, CheckCircle, Circle, X, RotateCcw, GitCompare,
} from 'lucide-react';
import AppShell from '../components/AppShell';
import ShareModal from '../components/ShareModal';
import { snippetsApi, commentsApi } from '../lib/api';
import { useSocketStore } from '../store/useSocketStore';
import { useAuthStore } from '../store/useAuthStore';
import { LANGUAGES, LANGUAGE_ICONS, timeAgo } from '../lib/utils';

export default function LiveEditorPage() {
  const { id } = useParams();
  const { user } = useAuthStore();
  const {
    presence, joinSnippet, leaveSnippet, emitCodeChange, emitCursorMove,
    emitNewComment, emitResolveComment, on,
  } = useSocketStore();

  const [snippet, setSnippet] = useState(null);
  const [code, setCode] = useState('');
  const [language, setLanguage] = useState('typescript');
  const [theme, setTheme] = useState('vs-dark');
  const [comments, setComments] = useState([]);
  const [versions, setVersions] = useState([]);
  const [activeLine, setActiveLine] = useState(null);
  const [replyTo, setReplyTo] = useState(null);
  const [commentText, setCommentText] = useState('');
  const [showComments, setShowComments] = useState(true);
  const [showVersions, setShowVersions] = useState(false);
  const [compareData, setCompareData] = useState(null);
  const [showShare, setShowShare] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const debounceRef = useRef(null);

  useEffect(() => {
    if (!id) return;
    setError('');
    snippetsApi.get(id)
      .then((s) => {
        setSnippet(s);
        setCode(s.code);
        setLanguage(s.language);
        commentsApi.list(s._id).then(setComments).catch(() => {});
        snippetsApi.getVersions(s._id).then(setVersions).catch(() => {});
        joinSnippet(s._id);
      })
      .catch((err) => setError(err.response?.data?.message || 'Unable to load snippet'));

    return () => {
      if (snippet?._id) leaveSnippet(snippet._id);
    };
  }, [id]);

  useEffect(() => {
    const offCode = on('code-update', ({ code: nextCode, fromUserId }) => {
      if (fromUserId !== user?._id) setCode(nextCode);
    });
    const offComment = on('comment-added', (newComment) => {
      setComments((prev) => (prev.some((c) => c._id === newComment._id) ? prev : [...prev, newComment]));
    });
    const offResolve = on('comment-resolved', ({ commentId, isResolved }) => {
      setComments((prev) => prev.map((c) => (c._id === commentId ? { ...c, isResolved } : c)));
    });
    return () => { offCode(); offComment(); offResolve(); };
  }, [user?._id]);

  const handleMount = (editor, monaco) => {
    editor.onMouseDown((e) => {
      if (e.target.type === monaco.editor.MouseTargetType.GUTTER_LINE_NUMBERS) {
        setActiveLine(e.target.position.lineNumber);
        setShowComments(true);
      }
    });
    editor.onDidChangeCursorPosition((e) => {
      if (snippet?._id) {
        emitCursorMove(snippet._id, { lineNumber: e.position.lineNumber, column: e.position.column });
      }
    });
  };

  const handleChange = useCallback((val) => {
    if (val === undefined) return;
    setCode(val);
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      if (snippet?._id) emitCodeChange(snippet._id, val);
    }, 300);
  }, [snippet?._id]);

  const handleSave = async () => {
    if (!snippet?._id || saving) return;
    setSaving(true);
    try {
      const updated = await snippetsApi.update(snippet._id, { code, language, saveVersion: true });
      setSnippet(updated);
      const v = await snippetsApi.getVersions(snippet._id);
      setVersions(v);
    } catch (err) {
      alert(err.response?.data?.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handlePostComment = async () => {
    if (!commentText.trim() || !snippet?._id) return;
    const created = await commentsApi.create(snippet._id, {
      lineNumber: activeLine || 1,
      content: commentText.trim(),
      parentComment: replyTo || null,
    });
    const refreshed = await commentsApi.list(snippet._id);
    setComments(refreshed);
    emitNewComment(snippet._id, created);
    setCommentText('');
    setReplyTo(null);
  };

  const handleToggleResolve = async (commentId, current) => {
    await commentsApi.resolve(commentId, !current);
    setComments((prev) => prev.map((c) => (c._id === commentId ? { ...c, isResolved: !current } : c)));
    emitResolveComment(snippet._id, commentId, !current);
  };

  const handleRestore = async (versionId) => {
    const res = await snippetsApi.restoreVersion(snippet._id, versionId);
    setCode(res.snippet.code);
    const v = await snippetsApi.getVersions(snippet._id);
    setVersions(v);
  };

  const handleCompare = async (vNum) => {
    if (versions.length < 2) return;
    const latestNum = versions[0].versionNumber;
    const res = await snippetsApi.compareVersions(snippet._id, vNum, latestNum);
    setCompareData(res);
  };

  if (error) {
    return (
      <AppShell>
        <div className="flex-1 flex items-center justify-center text-red-400 text-sm">{error}</div>
      </AppShell>
    );
  }

  const visibleComments = activeLine ? comments.filter((c) => c.lineNumber === activeLine) : comments;

  return (
    <AppShell>
      <div className="flex flex-col h-full overflow-hidden">
        <div className="h-12 bg-gray-900 border-b border-gray-800 px-4 flex items-center gap-2 shrink-0">
          <span className="text-sm font-semibold text-white truncate max-w-xs">
            {snippet?.title || 'Loading...'}
          </span>

          <div className="flex -space-x-1.5 ml-2">
            {presence.map((u) => (
              <div key={u.socketId} title={u.name}
                className="w-6 h-6 rounded-full border border-gray-900 flex items-center justify-center text-[10px] font-bold text-gray-950"
                style={{ backgroundColor: u.color }}>
                {u.name?.[0]?.toUpperCase()}
              </div>
            ))}
          </div>

          <div className="flex-1" />

          <select className="input text-xs py-1" value={language} onChange={(e) => setLanguage(e.target.value)}>
            {LANGUAGES.map((l) => <option key={l} value={l}>{LANGUAGE_ICONS[l]} {l}</option>)}
          </select>

          <button onClick={() => setTheme((t) => (t === 'vs-dark' ? 'light' : 'vs-dark'))} className="btn-ghost p-1.5">
            {theme === 'vs-dark' ? <Sun size={15} /> : <Moon size={15} />}
          </button>

          <button onClick={() => setShowVersions((v) => !v)} className="btn-ghost text-xs py-1">
            <History size={14} /> Versions ({versions.length})
          </button>

          <button onClick={() => setShowComments((c) => !c)} className="btn-ghost text-xs py-1">
            <MessageSquare size={14} /> Comments ({comments.length})
          </button>

          {snippet && (
            <button onClick={() => setShowShare(true)} className="btn-ghost text-xs py-1">
              <Share2 size={14} /> Share
            </button>
          )}

          <button onClick={handleSave} disabled={saving} className="btn-primary text-xs py-1.5 px-3">
            <Save size={13} /> {saving ? 'Saving...' : 'Save'}
          </button>
        </div>

        <div className="flex-1 flex overflow-hidden">
          <div className="flex-1 overflow-hidden">
            <Editor
              height="100%"
              language={language}
              value={code}
              theme={theme}
              onChange={handleChange}
              onMount={handleMount}
              options={{
                fontSize: 14,
                fontFamily: 'JetBrains Mono, Fira Code, monospace',
                minimap: { enabled: false },
                glyphMargin: true,
                automaticLayout: true,
                scrollBeyondLastLine: false,
                padding: { top: 12 },
              }}
            />
          </div>

          {showComments && (
            <div className="w-80 border-l border-gray-800 bg-gray-900 flex flex-col">
              <div className="p-3 border-b border-gray-800 flex items-center justify-between">
                <span className="text-xs font-semibold text-white">
                  {activeLine ? `Line ${activeLine} Discussion` : 'All Line Discussions'}
                </span>
                <div className="flex items-center gap-2">
                  {activeLine && (
                    <button onClick={() => setActiveLine(null)} className="text-[11px] text-indigo-400 hover:underline">
                      Show all
                    </button>
                  )}
                  <button onClick={() => setShowComments(false)} className="text-gray-400 hover:text-white"><X size={14} /></button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-3 space-y-3">
                {visibleComments.length === 0 ? (
                  <p className="text-xs text-gray-500 text-center py-8">
                    Click any line number in the editor gutter to start a thread.
                  </p>
                ) : visibleComments.map((c) => (
                  <div key={c._id} className={`p-3 rounded-lg border text-xs space-y-2 ${
                    c.isResolved ? 'border-emerald-800/50 bg-emerald-950/20' : 'border-gray-800 bg-gray-800/50'
                  }`}>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-white">{c.author?.name}</span>
                      <span className="badge bg-gray-700 text-gray-300 text-[10px]">L{c.lineNumber}</span>
                      <span className="text-gray-500 ml-auto text-[10px]">{timeAgo(c.createdAt)}</span>
                      <button onClick={() => handleToggleResolve(c._id, c.isResolved)} title={c.isResolved ? 'Reopen' : 'Resolve'}
                        className={c.isResolved ? 'text-emerald-400' : 'text-gray-500 hover:text-emerald-400'}>
                        {c.isResolved ? <CheckCircle size={13} /> : <Circle size={13} />}
                      </button>
                    </div>
                    <p className="text-gray-300">{c.content}</p>

                    {c.replies?.length > 0 && (
                      <div className="ml-3 pl-2.5 border-l border-gray-700 space-y-2">
                        {c.replies.map((r) => (
                          <div key={r._id}>
                            <span className="font-semibold text-gray-200">{r.author?.name}</span>{' '}
                            <span className="text-[10px] text-gray-500">{timeAgo(r.createdAt)}</span>
                            <p className="text-gray-400 mt-0.5">{r.content}</p>
                          </div>
                        ))}
                      </div>
                    )}

                    <button onClick={() => setReplyTo(c._id)} className="text-indigo-400 hover:underline text-[11px]">
                      Reply
                    </button>
                  </div>
                ))}
              </div>

              <div className="p-3 border-t border-gray-800 space-y-2">
                {replyTo && (
                  <div className="flex items-center justify-between text-[11px] text-indigo-400">
                    <span>Replying to thread</span>
                    <button onClick={() => setReplyTo(null)} className="text-red-400"><X size={12} /></button>
                  </div>
                )}
                <div className="flex gap-2">
                  <input className="input flex-1 text-xs" placeholder={`Comment on line ${activeLine || 1}...`}
                    value={commentText} onChange={(e) => setCommentText(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handlePostComment()} />
                  <button onClick={handlePostComment} className="btn-primary px-2.5 py-1.5"><Send size={13} /></button>
                </div>
              </div>
            </div>
          )}

          {showVersions && (
            <div className="w-80 border-l border-gray-800 bg-gray-900 flex flex-col">
              <div className="p-3 border-b border-gray-800 flex items-center justify-between">
                <span className="text-xs font-semibold text-white">Version History</span>
                <button onClick={() => setShowVersions(false)} className="text-gray-400 hover:text-white"><X size={14} /></button>
              </div>
              <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
                {versions.map((v, idx) => (
                  <div key={v._id} className="p-3 rounded-lg border border-gray-800 bg-gray-800/40 text-xs space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-white">v{v.versionNumber}</span>
                      {idx === 0 && <span className="badge bg-indigo-600/20 text-indigo-400">Latest</span>}
                    </div>
                    <p className="text-[11px] text-gray-500">{timeAgo(v.createdAt)} · {v.author?.name}</p>
                    {v.summary && <p className="text-gray-400">{v.summary}</p>}
                    {idx > 0 && (
                      <div className="flex gap-3 pt-1">
                        <button onClick={() => handleRestore(v._id)} className="text-indigo-400 hover:underline flex items-center gap-1">
                          <RotateCcw size={11} /> Restore
                        </button>
                        <button onClick={() => handleCompare(v.versionNumber)} className="text-amber-400 hover:underline flex items-center gap-1">
                          <GitCompare size={11} /> Compare with Latest
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {compareData && (
        <div className="fixed inset-0 bg-black/75 flex items-center justify-center z-50 p-4">
          <div className="card w-full max-w-4xl p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-gray-800 pb-2">
              <h3 className="text-sm font-semibold text-white">
                Compare v{compareData.from.versionNumber} vs v{compareData.to.versionNumber}
              </h3>
              <button onClick={() => setCompareData(null)} className="btn-ghost p-1"><X size={15} /></button>
            </div>
            <div className="grid grid-cols-2 gap-3 max-h-96 overflow-y-auto">
              <pre className="p-3 rounded bg-gray-950 text-xs font-mono text-red-300 overflow-x-auto">{compareData.from.code}</pre>
              <pre className="p-3 rounded bg-gray-950 text-xs font-mono text-emerald-300 overflow-x-auto">{compareData.to.code}</pre>
            </div>
          </div>
        </div>
      )}

      {showShare && snippet && (
        <ShareModal
          snippet={snippet}
          onClose={() => setShowShare(false)}
          onUpdated={(collabs) => setSnippet((s) => ({ ...s, collaborators: collabs }))}
        />
      )}
    </AppShell>
  );
}
