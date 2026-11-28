import { useState, useEffect } from 'react';
import { Settings, Save, CheckCircle, Shield } from 'lucide-react';
import AppShell from '../components/AppShell';
import { useAuthStore } from '../store/useAuthStore';
import { authApi } from '../lib/api';

export default function SettingsPage() {
  const { user, setUser, isAuthenticated } = useAuthStore();
  const [name, setName] = useState(user?.name || '');
  const [username, setUsername] = useState(user?.username || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [users, setUsers] = useState([]);

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setUsername(user.username || '');
      setBio(user.bio || '');
      if (user.role === 'ADMIN') {
        authApi.listUsers().then(setUsers).catch(() => {});
      }
    }
  }, [user]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaved(false);
    setError('');
    try {
      const updated = await authApi.updateMe({ name, username, bio });
      setUser(updated);
      setSaved(true);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update profile');
    }
  };

  const handleRoleChange = async (userId, role) => {
    const updated = await authApi.updateUserRole(userId, role);
    setUsers((prev) => prev.map((u) => (u._id === userId ? updated : u)));
  };

  return (
    <AppShell>
      <div className="flex-1 overflow-y-auto p-6 max-w-3xl space-y-6">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Settings size={20} className="text-indigo-400" /> Profile & Account Settings
          </h1>
          <p className="text-xs text-gray-400 mt-0.5">Update your profile details and manage permissions</p>
        </div>

        {!isAuthenticated ? (
          <div className="card p-8 text-center text-sm text-gray-400">Sign in to manage your profile.</div>
        ) : (
          <>
            <form onSubmit={handleSave} className="card p-6 space-y-4">
              <div className="flex items-center gap-4 pb-4 border-b border-gray-800">
                <img src={user?.avatarUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.username}`} alt={name} className="w-14 h-14 rounded-full bg-gray-800" />
                <div>
                  <p className="text-base font-semibold text-white">{user?.name}</p>
                  <p className="text-xs text-gray-400">{user?.email} · @{user?.username}</p>
                  <span className="badge bg-indigo-600/20 text-indigo-400 mt-1">{user?.role}</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-gray-400 mb-1 block">Full Name</label>
                  <input className="input w-full" value={name} onChange={(e) => setName(e.target.value)} required />
                </div>
                <div>
                  <label className="text-xs text-gray-400 mb-1 block">Username</label>
                  <input className="input w-full" value={username} onChange={(e) => setUsername(e.target.value)} required />
                </div>
              </div>

              <div>
                <label className="text-xs text-gray-400 mb-1 block">Bio</label>
                <textarea className="input w-full h-20 resize-none" value={bio} onChange={(e) => setBio(e.target.value)} />
              </div>

              {error && <p className="text-xs text-red-400">{error}</p>}

              <div className="flex items-center gap-3">
                <button type="submit" className="btn-primary text-sm"><Save size={14} /> Save Profile</button>
                {saved && <span className="text-xs text-emerald-400 flex items-center gap-1"><CheckCircle size={14} /> Saved!</span>}
              </div>
            </form>

            {user?.role === 'ADMIN' && users.length > 0 && (
              <div className="card p-6 space-y-4">
                <div className="flex items-center gap-2 border-b border-gray-800 pb-3">
                  <Shield size={16} className="text-indigo-400" />
                  <h2 className="text-sm font-semibold text-white">Admin: User Role Management</h2>
                </div>
                <div className="space-y-2">
                  {users.map((u) => (
                    <div key={u._id} className="flex items-center justify-between p-2.5 rounded-lg bg-gray-800/50 text-xs">
                      <div>
                        <p className="font-medium text-white">{u.name} <span className="text-gray-400">(@{u.username})</span></p>
                        <p className="text-gray-500">{u.email}</p>
                      </div>
                      <select
                        className="input text-xs py-1"
                        value={u.role}
                        onChange={(e) => handleRoleChange(u._id, e.target.value)}
                      >
                        <option value="ADMIN">ADMIN</option>
                        <option value="EDITOR">EDITOR</option>
                        <option value="VIEWER">VIEWER</option>
                      </select>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </AppShell>
  );
}
