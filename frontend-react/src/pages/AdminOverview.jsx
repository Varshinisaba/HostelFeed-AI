import { useEffect, useState } from 'react';
import { api } from '../api';
import { statusBadge } from '../components/RequestCard';

export default function AdminOverview() {
  const [stats, setStats] = useState(null);
  const [requests, setRequests] = useState([]);

  useEffect(() => {
    Promise.all([api('/api/stats'), api('/api/requests')]).then(([st, req]) => {
      setStats(st);
      setRequests(req.requests || []);
    });
  }, []);

  if (!stats) return <div className="loading">Loading…</div>;

  return (
    <div>
      <div className="ptitle">System Overview</div>
      <div className="psub">Live snapshot of all redistribution activity</div>
      <div className="stats">
        <div className="sc"><div className="slbl">Total Requests</div><div className="sval g">{stats.total || 0}</div></div>
        <div className="sc"><div className="slbl">Pending</div><div className="sval a">{stats.pending || 0}</div></div>
        <div className="sc"><div className="slbl">Collected</div><div className="sval b">{stats.collected || 0}</div></div>
        <div className="sc"><div className="slbl">Total kg Saved</div><div className="sval g">{stats.kg || 0}</div></div>
      </div>
      <div className="card">
        <div className="ch"><h3>Recent Requests</h3></div>
        <table>
          <thead><tr><th>#</th><th>Food</th><th>Qty</th><th>Quality</th><th>Status</th><th>Logged</th></tr></thead>
          <tbody>
            {requests.slice(0, 10).map(r => (
              <tr key={r.id}>
                <td>{r.id}</td>
                <td><b>{r.food_name}</b></td>
                <td>{r.quantity}kg</td>
                <td><span className={`badge b${r.quality.toLowerCase()}`}>{r.quality}</span></td>
                <td><span className={`badge ${statusBadge(r.status)}`}>{r.status.toUpperCase()}</span></td>
                <td style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, color: 'var(--muted)' }}>{r.created_at}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
