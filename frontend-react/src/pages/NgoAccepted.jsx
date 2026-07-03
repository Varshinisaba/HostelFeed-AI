import { useEffect, useState } from 'react';
import { api } from '../api';
import RequestCard from '../components/RequestCard';

export default function NgoAccepted() {
  const [requests, setRequests] = useState(null);

  async function load() {
    const res = await api('/api/requests');
    setRequests(res.ok ? res.requests : []);
  }

  useEffect(() => { load(); }, []);

  async function collect(id) {
    const res = await api(`/api/requests/${id}/collect`, { method: 'POST' });
    if (res.ok) load();
  }

  if (requests === null) return <div className="loading">Loading…</div>;
  const acc = requests.filter(r => r.status === 'accepted');

  return (
    <div>
      <div className="ptitle">Accepted Pickups</div>
      <div className="psub">Mark food as collected once pickup is complete</div>
      <div className="rlist">
        {acc.length
          ? acc.map(r => <RequestCard key={r.id} r={r} ctx="ngo-acc" onCollect={collect} />)
          : <div className="empty"><div className="empty-icon">✅</div><p>No accepted pickups yet.</p></div>}
      </div>
    </div>
  );
}
