import { useEffect, useState } from 'react';
import { api } from '../api';

export default function NgoRegistry() {
  const [ngos, setNgos] = useState(null);
  const [nn, setNn] = useState('');
  const [ne, setNe] = useState('');
  const [nc, setNc] = useState('');
  const [toast, setToast] = useState(null);

  async function load() {
    const res = await api('/api/ngos');
    setNgos(res.ngos || []);
  }

  useEffect(() => { load(); }, []);

  function showToast(msg, cls) {
    setToast({ msg, cls });
    setTimeout(() => setToast(null), 3500);
  }

  async function addNGO() {
    if (!nn.trim() || !ne.trim()) { showToast('Name and email required', 'terr'); return; }
    const res = await api('/api/ngos', { method: 'POST', body: { name: nn.trim(), email: ne.trim(), city: nc.trim() } });
    if (!res.ok) { showToast(res.message || 'Error', 'terr'); return; }
    showToast('✅ NGO registered!', 'tok');
    setNn(''); setNe(''); setNc('');
    load();
  }

  if (ngos === null) return <div className="loading">Loading…</div>;

  return (
    <div>
      <div className="ptitle">NGO Registry</div>
      <div className="psub">Registered NGOs receiving redistribution alerts</div>
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="ch"><h3>Register New NGO</h3></div>
        <div className="cb">
          <div className="fg">
            <div className="field"><label>NGO Name *</label>
              <input value={nn} onChange={e => setNn(e.target.value)} placeholder="FeedIndia Foundation" />
            </div>
            <div className="field"><label>Contact Email *</label>
              <input type="email" value={ne} onChange={e => setNe(e.target.value)} placeholder="contact@ngo.org" />
            </div>
            <div className="field full"><label>City</label>
              <input value={nc} onChange={e => setNc(e.target.value)} placeholder="Chennai" />
            </div>
          </div>
          <div className="fa">
            <button className="btn btn-p" onClick={addNGO}>Add NGO</button>
            {toast && <div className={`toast ${toast.cls}`} style={{ display: 'inline-block' }}>{toast.msg}</div>}
          </div>
        </div>
      </div>
      <div className="card">
        <div className="ch"><h3>Registered NGOs</h3></div>
        <table>
          <thead><tr><th>Name</th><th>Email</th><th>City</th><th>Status</th></tr></thead>
          <tbody>
            {ngos.map(n => (
              <tr key={n.id}>
                <td><b>{n.name}</b></td>
                <td style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 12 }}>{n.email}</td>
                <td>{n.city}</td>
                <td><span className="badge bacc">ACTIVE</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
