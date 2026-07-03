import { useState } from 'react';
import { api } from '../api';

export default function ManagerLog() {
  const [fn, setFn] = useState('');
  const [fq, setFq] = useState('');
  const [fqual, setFqual] = useState('');
  const [fdl, setFdl] = useState('');
  const [fnotes, setFnotes] = useState('');
  const [photo, setPhoto] = useState('');
  const [toast, setToast] = useState(null); // {msg, cls}

  function showToast(msg, cls) {
    setToast({ msg, cls });
    setTimeout(() => setToast(null), 3500);
  }

  function previewPhoto(e) {
    const file = e.target.files[0];
    if (!file) { setPhoto(''); return; }
    const r = new FileReader();
    r.onload = ev => setPhoto(ev.target.result);
    r.readAsDataURL(file);
  }

  function clearForm() {
    setFn(''); setFq(''); setFqual(''); setFdl(''); setFnotes(''); setPhoto('');
  }

  async function submitLog() {
    const qty = parseFloat(fq);
    if (!fn.trim()) { showToast('Food name is required', 'terr'); return; }
    if (!qty || qty <= 0) { showToast('Quantity must be > 0', 'terr'); return; }
    if (!fqual) { showToast('Select quality status', 'terr'); return; }
    const res = await api('/api/requests', {
      method: 'POST',
      body: { food_name: fn.trim(), quantity: qty, quality: fqual, notes: fnotes.trim(), deadline: fdl, photo },
    });
    if (!res.ok) { showToast(res.message || 'Error', 'terr'); return; }
    showToast('✅ Logged & NGOs notified!', 'tok');
    clearForm();
  }

  return (
    <div>
      <div className="ptitle">Log Surplus Food</div>
      <div className="psub">Record surplus food — registered NGOs are notified instantly</div>
      <div className="card">
        <div className="ch"><h3>➕ New Entry</h3></div>
        <div className="cb">
          <div className="fg">
            <div className="field"><label>Food Name *</label>
              <input value={fn} onChange={e => setFn(e.target.value)} placeholder="e.g. Rice, Dal" />
            </div>
            <div className="field"><label>Quantity (kg) *</label>
              <input type="number" min="0.1" step="0.1" value={fq} onChange={e => setFq(e.target.value)} placeholder="5.0" />
            </div>
            <div className="field"><label>Quality *</label>
              <select value={fqual} onChange={e => setFqual(e.target.value)}>
                <option value="">-- Select --</option>
                <option>Good</option><option>Acceptable</option><option>Poor</option>
              </select>
            </div>
            <div className="field"><label>Pickup Deadline</label>
              <input type="time" value={fdl} onChange={e => setFdl(e.target.value)} />
            </div>
            <div className="field full"><label>Notes for NGO</label>
              <textarea value={fnotes} onChange={e => setFnotes(e.target.value)}
                placeholder="Condition, packaging, pickup location..." />
            </div>
            <div className="field full"><label>Photo Proof</label>
              <div className="pdrop" onClick={() => document.getElementById('fphoto').click()}>
                <input type="file" id="fphoto" accept="image/*" style={{ display: 'none' }} onChange={previewPhoto} />
                <div className="pi">📷</div><p>Click to upload a food photo</p>
              </div>
              <div className="pprev">
                {photo && <img className="pthumb" src={photo} alt="preview" />}
              </div>
            </div>
          </div>
          <div className="fa">
            <button className="btn btn-p" onClick={submitLog}>Submit &amp; Notify NGOs →</button>
            <button className="btn btn-o" onClick={clearForm}>Clear</button>
            {toast && <div className={`toast ${toast.cls}`} style={{ display: 'inline-block' }}>{toast.msg}</div>}
          </div>
        </div>
      </div>
    </div>
  );
}
