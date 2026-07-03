import { useState } from 'react';
import { api } from '../api';

const ROLES = [
  { id: 'manager', icon: '👨‍🍳', label: 'Mess Manager' },
  { id: 'ngo', icon: '🏢', label: 'NGO' },
  { id: 'admin', icon: '🛡️', label: 'Admin/Warden' },
];

export default function Login({ onLogin }) {
  const [role, setRole] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');

  function selRole(r) {
    setRole(r);
    setUsername(r);
  }

  async function doLogin() {
    const res = await api('/api/login', {
      method: 'POST',
      body: { username: username.trim().toLowerCase(), password },
    });
    if (!res.ok) {
      setErr(res.message || 'Invalid credentials');
      return;
    }
    setErr('');
    onLogin(res.user);
  }

  return (
    <div id="login-screen">
      <div className="lbox">
        <div style={{ fontSize: 40, marginBottom: 6 }}>🌾</div>
        <h1>HostelFeed</h1>
        <p>Smart Food Waste Tracking &amp; Redistribution System</p>
        <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '.5px', marginBottom: 10 }}>
          Sign in as
        </div>
        <div className="role-grid">
          {ROLES.map(r => (
            <button
              key={r.id}
              className={`rbtn${role === r.id ? ' sel' : ''}`}
              onClick={() => selRole(r.id)}
            >
              <span className="ri">{r.icon}</span>{r.label}
            </button>
          ))}
        </div>
        <div className="field">
          <label>Username</label>
          <input value={username} onChange={e => setUsername(e.target.value)} placeholder="manager / ngo / admin" />
        </div>
        <div className="field">
          <label>Password</label>
          <input type="password" value={password} onChange={e => setPassword(e.target.value)}
            placeholder="Password" onKeyDown={e => e.key === 'Enter' && doLogin()} />
        </div>
        {err && <div className="lerr" style={{ display: 'block' }}>{err}</div>}
        <button className="btn-login" onClick={doLogin}>Sign In →</button>
        <div className="hint">Demo · password: 1234 for all roles</div>
      </div>
    </div>
  );
}
