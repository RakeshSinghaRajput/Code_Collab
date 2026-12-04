import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Code2 } from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { authApi } from '../lib/api';

const ERROR_MESSAGES = {
  account_exists: 'An account already exists with this email using a different sign-in method. Please sign in with your original method.',
  oauth_failed: 'OAuth authentication failed. Please try again.',
  cancelled: 'Sign-in was cancelled.',
  token_failed: 'Failed to complete authentication. Please try again.',
};

export default function AuthCallbackPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { setAccessToken, setUser } = useAuthStore();
  const [error, setError] = useState('');

  useEffect(() => {
    const errorKey = searchParams.get('error');
    if (errorKey) {
      setError(ERROR_MESSAGES[errorKey] || 'Authentication failed. Please try again.');
      return;
    }

    const token = searchParams.get('token');
    if (!token) {
      setError('No authentication token received. Please try again.');
      return;
    }

    // Store access token and fetch user profile
    setAccessToken(token);

    authApi
      .getMe()
      .then((user) => {
        setUser(user);
        // Mark authenticated in Zustand persist store
        useAuthStore.setState({ isAuthenticated: true });
        navigate('/', { replace: true });
      })
      .catch(() => {
        setError('Failed to retrieve your profile. Please try signing in again.');
        setAccessToken(null);
      });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (error) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center p-4">
        <div className="w-full max-w-sm text-center space-y-4">
          <div className="inline-flex items-center justify-center w-12 h-12 bg-red-600/20 rounded-xl border border-red-600/30">
            <Code2 size={24} className="text-red-400" />
          </div>
          <h2 className="text-lg font-semibold text-white">Authentication Failed</h2>
          <p className="text-sm text-red-400 bg-red-900/20 px-4 py-3 rounded-lg">{error}</p>
          <div className="flex gap-3 justify-center">
            <button
              onClick={() => navigate('/login', { replace: true })}
              className="btn-primary px-6 py-2 text-sm"
            >
              Back to Login
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center p-4">
      <div className="text-center space-y-4">
        <div className="inline-flex items-center justify-center w-12 h-12 bg-indigo-600 rounded-xl animate-pulse">
          <Code2 size={24} className="text-white" />
        </div>
        <p className="text-gray-400 text-sm">Completing sign-in, please wait…</p>
      </div>
    </div>
  );
}
