import { useEffect, useState } from 'react';
import { api } from '../api';
import RequestCard from '../components/RequestCard';

export default function AdminAll() {
  const [requests, setRequests] = useState(null);

  useEffect(() => {
    api('/api/requests').then(res => setRequests(res.requests || []));
  }, []);

  if (requests === null) return <div className="loading">Loading…</div>;

  return (
    <div>
      <div className="ptitle">All Requests</div>
      <div className="psub">Complete system log</div>
      <div className="rlist">
        {requests.length
          ? requests.map(r => <RequestCard key={r.id} r={r} ctx="view" />)
          : <div className="empty"><div className="empty-icon">📋</div><p>No requests.</p></div>}
      </div>
    </div>
  );
}
