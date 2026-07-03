import { useState, useEffect } from 'react';

export default function RejectModal({ open, onClose, onConfirm }) {
  const [reason, setReason] = useState('');

  useEffect(() => { if (open) setReason(''); }, [open]);

  return (
    <div className={`mo${open ? ' open' : ''}`}>
      <div className="md">
        <h3>Reject Pickup Request</h3>
        <p>Give a reason so the mess manager can take alternative action.</p>
        <div className="field">
          <label>Reason *</label>
          <textarea rows={3} value={reason} onChange={e => setReason(e.target.value)}
            placeholder="e.g. Vehicle unavailable, capacity full..." />
        </div>
        <div className="mda">
          <button className="btn btn-o" onClick={onClose}>Cancel</button>
          <button className="btn btn-rej" onClick={() => {
            if (!reason.trim()) { alert('Please enter a reason.'); return; }
            onConfirm(reason.trim());
          }}>Confirm Reject</button>
        </div>
      </div>
    </div>
  );
}
