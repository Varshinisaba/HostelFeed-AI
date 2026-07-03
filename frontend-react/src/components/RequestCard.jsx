export function statusBadge(s) {
  return { pending: 'bp', accepted: 'bacc', rejected: 'brej', collected: 'bcol' }[s] || 'bp';
}

export default function RequestCard({ r, ctx, onAccept, onReject, onCollect }) {
  const photo = r.photo ? (
    <div className="rphotos"><img className="rphoto" src={r.photo} alt={r.food_name} /></div>
  ) : null;

  let acts = null;
  if (ctx === 'ngo' && r.status === 'pending') {
    acts = (
      <div className="ract">
        <button className="btn btn-sm btn-acc" onClick={() => onAccept(r.id)}>✅ Accept Pickup</button>
        <button className="btn btn-sm btn-rej" onClick={() => onReject(r.id)}>✗ Reject</button>
      </div>
    );
  } else if (ctx === 'ngo-acc' && r.status === 'accepted') {
    acts = (
      <div className="ract">
        <button className="btn btn-sm btn-col" onClick={() => onCollect(r.id)}>📦 Mark as Collected</button>
      </div>
    );
  }

  return (
    <div className="rcard">
      <div className="rtop">
        <div>
          <div className="rtitle">{r.food_name} &nbsp;·&nbsp; {r.quantity} kg</div>
          <div className="rmeta">{r.created_at}{r.deadline ? ` · Pickup by ${r.deadline}` : ''}</div>
        </div>
        <div className="badges">
          <span className={`badge b${r.quality.toLowerCase()}`}>{r.quality}</span>
          <span className={`badge ${statusBadge(r.status)}`}>{r.status.toUpperCase()}</span>
        </div>
      </div>
      {r.notes && <div className="rbody">📝 {r.notes}</div>}
      {photo}
      {r.ngo_note && r.status === 'rejected' && <div className="ernote">❌ Rejected: {r.ngo_note}</div>}
      {acts}
    </div>
  );
}
