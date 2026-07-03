import { useEffect, useState } from 'react';
import { api } from '../api';
import RequestCard from '../components/RequestCard';

export default function MyRequests() {
  const [requests, setRequests] = useState(null);

  useEffect(() => {
    api('/api/requests').then(res => setRequests(res.ok ? res.requests : []));
  }, []);

  if (requests === null) return <div className="loading">Loading…</div>;

  return (
    <div>
      <div className="ptitle">My Requests</div>
      <div className="psub">All surplus entries you have logged</div>
      <div className="rlist">
        {requests.length
          ? requests.map(r => <RequestCard key={r.id} r={r} ctx="view" />)
          : <div className="empty"><div className="empty-icon">📋</div><p>No requests yet.</p></div>}
      </div>
    </div>
  );
}
