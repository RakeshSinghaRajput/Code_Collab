import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Code2 } from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';

export default function SignUpPage() {
  const navigate = useNavigate();
  const { register, isLoading } = useAuthStore();
  const [form, setForm] = useState({ name: '', username: '', email: '', password: '' });
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const res = await register(form);
    if (res.success) navigate('/');
    else setError(res.error);
  };

  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-12 h-12 bg-indigo-600 rounded-xl mb-3">
            <Code2 size={24} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold text-white">Create an Account</h1>
          <p className="text-sm text-gray-400 mt-1">Join CodeCollab and start collaborating</p>
        </div>

        <form onSubmit={handleSubmit} className="card p-6 space-y-4">
          <div>
            <label className="text-xs text-gray-400 mb-1 block">Full Name</label>
            <input className="input w-full" placeholder="Jane Doe" value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </div>
          <div>
            <label className="text-xs text-gray-400 mb-1 block">Username</label>
            <input className="input w-full" placeholder="janedoe" value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })} required />
          </div>
          <div>
            <label className="text-xs text-gray-400 mb-1 block">Email</label>
            <input type="email" className="input w-full" placeholder="jane@example.com" value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })} required />
          </div>
          <div>
            <label className="text-xs text-gray-400 mb-1 block">Password</label>
            <input type="password" className="input w-full" placeholder="Minimum 6 characters" value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })} required minLength={6} />
          </div>

          {error && <p className="text-xs text-red-400 bg-red-900/20 px-3 py-2 rounded-lg">{error}</p>}

          <button type="submit" disabled={isLoading} className="btn-primary w-full py-2.5 text-sm">
            {isLoading ? 'Creating account...' : 'Sign Up'}
          </button>

          <p className="text-xs text-gray-400 text-center">
            Already have an account? <Link to="/login" className="text-indigo-400 hover:underline">Sign In</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
