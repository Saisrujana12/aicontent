import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { buildApiUrl, getRequestErrorMessage } from '../lib/api';
import './Auth.css';

export default function Auth() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const { login, user, logout } = useAuth();
  const [error, setError] = useState('');

  if (user) {
    return (
      <div className="auth-profile">
        <span>Welcome, {user.name}</span>
        <button onClick={logout} className="logout-btn">Logout</button>
      </div>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const endpoint = isLogin ? '/auth/login' : '/auth/register';
    const payload = isLogin ? { email, password } : { email, password, name };

    try {
      const res = await fetch(buildApiUrl(endpoint), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      login(data.user, data.token);
    } catch (err) {
      setError(getRequestErrorMessage(err, 'Authentication failed'));
    }
  };

  return (
    <div className="auth-container glass-panel">
      <h2>{isLogin ? 'Sign In' : 'Create Account'}</h2>
      {error && <div className="error">{error}</div>}
      <form onSubmit={handleSubmit}>
        {!isLogin && (
          <input type="text" placeholder="Name" value={name} onChange={e => setName(e.target.value)} required />
        )}
        <input type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} required />
        <input type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} required />
        <button type="submit" className="primary-btn">{isLogin ? 'Login' : 'Sign Up'}</button>
      </form>
      <button className="text-btn" onClick={() => setIsLogin(!isLogin)}>
        {isLogin ? 'Need an account? Sign up' : 'Already have an account? Login'}
      </button>
    </div>
  );
}
