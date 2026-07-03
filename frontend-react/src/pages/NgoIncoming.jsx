import { useEffect, useState } from 'react';
import { api } from '../api';
import RequestCard from '../components/RequestCard';
import RejectModal from '../components/RejectModal';

export default function NgoIncoming() {
  const [requests, setRequests] = useState(null);
  const [rejectingId, setRejectingId] = useState(null);

  async function load() {
    const res = await api('/api/requests');
    setRequests(res.ok ? res.requests : []);
  }

  useEffect(() => { load(); }, []);

  async function accept(id) {
    const res = await api(`/api/requests/${id}/accept`, { method: 'POST' });
    if (res.ok) load();
  }

  async function confirmReject(reason) {
    const res = await api(`/api/requests/${rejectingId}/reject`, { method: 'POST', body: { reason } });
    if (res.ok) { setRejectingId(null); load(); }
  }

  if (requests === null) return <div className="loading">Loading…</div>;
  const pending = requests.filter(r => r.status === 'pending');

  return (
    <div>
      <div className="ptitle">Incoming Requests</div>
      <div className="psub">Review surplus food — accept or reject each request</div>
      <div className="rlist">
        {pending.length
          ? pending.map(r => (
              <RequestCard key={r.id} r={r} ctx="ngo" onAccept={accept} onReject={setRejectingId} />
            ))
          : <div className="empty"><div className="empty-icon">🔔</div><p>No pending requests right now.</p></div>}
      </div>
      <RejectModal open={rejectingId !== null} onClose={() => setRejectingId(null)} onConfirm={confirmReject} />
    </div>
  );
}
