import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Code2, LayoutDashboard, FolderCode, Users, Compass, Activity, Settings, LogOut, Bell, Wifi, WifiOff,
} from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { useSocketStore } from '../store/useSocketStore';
import { notificationsApi } from '../lib/api';

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/snippets', label: 'My Snippets', icon: FolderCode },
  { to: '/shared', label: 'Shared with Me', icon: Users },
  { to: '/explore', label: 'Explore', icon: Compass },
  { to: '/activity', label: 'Activity Feed', icon: Activity },
  { to: '/settings', label: 'Profile & Settings', icon: Settings },
];

export default function AppShell({ children }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, isAuthenticated, logout, fetchMe } = useAuthStore();
  const { isConnected, connect } = useSocketStore();
  const [notifications, setNotifications] = useState([]);
  const [showNotifs, setShowNotifs] = useState(false);

  useEffect(() => {
    fetchMe();
  }, []);

  useEffect(() => {
    connect();
    if (isAuthenticated) {
      notificationsApi.list().then(setNotifications).catch(() => {});
    }
  }, [isAuthenticated]);

  const unread = notifications.filter((n) => !n.isRead).length;

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="flex h-screen overflow-hidden bg-gray-950 text-gray-100">
      <aside className="w-60 bg-gray-900 border-r border-gray-800 flex flex-col shrink-0">
        <div className="h-14 px-4 border-b border-gray-800 flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center">
            <Code2 size={18} className="text-white" />
          </div>
          <span className="font-bold text-white tracking-tight">CodeCollab</span>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {NAV.map(({ to, label, icon: Icon }) => {
            const active = to === '/' ? pathname === '/' : pathname.startsWith(to);
            return (
              <Link
                key={to}
                to={to}
                className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? 'bg-indigo-600/20 text-indigo-400 border border-indigo-500/30'
                    : 'text-gray-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <Icon size={16} />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-gray-800 space-y-3">
          <div className="flex items-center justify-between px-2">
            <div className={`flex items-center gap-2 text-xs ${isConnected ? 'text-emerald-400' : 'text-gray-500'}`}>
              {isConnected ? <Wifi size={13} /> : <WifiOff size={13} />}
              <span>{isConnected ? 'Live' : 'Offline'}</span>
            </div>
            {isAuthenticated && (
              <div className="relative">
                <button onClick={() => setShowNotifs(!showNotifs)} className="text-gray-400 hover:text-white p-1 relative">
                  <Bell size={15} />
                  {unread > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-indigo-500 text-[9px] font-bold flex items-center justify-center text-white">
                      {unread}
                    </span>
                  )}
                </button>
                {showNotifs && (
                  <div className="absolute bottom-8 left-0 w-72 card p-3 shadow-xl z-50 space-y-2">
                    <div className="flex items-center justify-between text-xs font-semibold text-white">
                      <span>Notifications</span>
                      <button
                        onClick={() => {
                          notificationsApi.markAllRead().then(() =>
                            setNotifications((n) => n.map((x) => ({ ...x, isRead: true })))
                          );
                        }}
                        className="text-indigo-400 hover:underline font-normal"
                      >
                        Mark all read
                      </button>
                    </div>
                    <div className="max-h-48 overflow-y-auto space-y-1.5">
                      {notifications.length === 0 ? (
                        <p className="text-xs text-gray-500 py-3 text-center">No notifications</p>
                      ) : notifications.map((n) => (
                        <div key={n._id} className={`p-2 rounded text-xs ${n.isRead ? 'text-gray-400' : 'bg-indigo-950/40 text-gray-200'}`}>
                          {n.message}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {isAuthenticated && user ? (
            <div className="flex items-center gap-2.5 px-2 py-1.5 rounded-lg bg-gray-800/60">
              <img src={user.avatarUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.username}`} alt={user.name} className="w-8 h-8 rounded-full" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-white truncate">{user.name}</p>
                <p className="text-[11px] text-gray-400 truncate">@{user.username} · {user.role}</p>
              </div>
              <button onClick={handleLogout} title="Logout" className="text-gray-400 hover:text-red-400 p-1">
                <LogOut size={14} />
              </button>
            </div>
          ) : (
            <div className="flex gap-2">
              <Link to="/login" className="btn-primary text-xs py-1.5 flex-1">Sign In</Link>
              <Link to="/signup" className="btn-ghost text-xs py-1.5 border border-gray-700">Sign Up</Link>
            </div>
          )}
        </div>
      </aside>

      <main className="flex-1 flex flex-col overflow-hidden">{children}</main>
    </div>
  );
}
