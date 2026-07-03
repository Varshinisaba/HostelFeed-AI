import { useEffect, useState } from 'react';
import { api } from '../api';
import { statusBadge } from '../components/RequestCard';

export default function TrackPickups() {
  const [requests, setRequests] = useState(null);

  useEffect(() => {
    api('/api/requests').then(res => setRequests(res.ok ? res.requests : []));
  }, []);

  if (requests === null) return <div className="loading">Loading…</div>;

  return (
    <div>
      <div className="ptitle">Pickup Tracker</div>
      <div className="psub">Live status of all redistribution requests</div>
      <div className="rlist">
        {requests.length ? requests.map(r => (
          <div className="rcard" key={r.id}>
            <div className="rtop">
              <div>
                <div className="rtitle">{r.food_name} · {r.quantity}kg</div>
                <div className="rmeta">{r.created_at}{r.deadline ? ` · Pickup by ${r.deadline}` : ''}</div>
              </div>
              <div className="badges">
                <span className={`badge b${r.quality.toLowerCase()}`}>{r.quality}</span>
                <span className={`badge ${statusBadge(r.status)}`}>{r.status.toUpperCase()}</span>
              </div>
            </div>
            {r.ngo_note && r.status === 'rejected' && <div className="ernote">❌ Rejected: {r.ngo_note}</div>}
            {r.ngo_note && r.status === 'accepted' && <div className="nnote">💬 {r.ngo_note}</div>}
            <div className="tl">
              {(r.timeline || []).map(t => (
                <div className="tli" key={t.id}>
                  <div className={`tld${t.done ? ' done' : ''}`}>{t.done ? t.icon : '○'}</div>
                  <div className="tlc">
                    <div className="tlt" style={{ color: t.done ? 'var(--text)' : 'var(--muted)' }}>{t.label}</div>
                    <div className="tltime">{t.event_time}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )) : <div className="empty"><div className="empty-icon">🗺️</div><p>Nothing to track yet.</p></div>}
      </div>
    </div>
  );
}
