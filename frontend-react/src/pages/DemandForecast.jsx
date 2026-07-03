import { useEffect, useState } from 'react';
import { api } from '../api';

const WEATHERS = [
  { id: 'clear', lbl: '☀️ Clear' },
  { id: 'cloudy', lbl: '⛅ Cloudy' },
  { id: 'rain', lbl: '🌧️ Rain' },
  { id: 'heatwave', lbl: '🔥 Heatwave' },
];

const MEAL_META = {
  breakfast: { icon: '🍳', label: 'Breakfast' },
  lunch: { icon: '🍛', label: 'Lunch' },
  dinner: { icon: '🍲', label: 'Dinner' },
};

export default function DemandForecast() {
  const [weather, setWeather] = useState('clear');
  const [isHoliday, setIsHoliday] = useState(false);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  async function load() {
    setLoading(true);
    const res = await api(`/api/demand-forecast?weather=${weather}&is_holiday=${isHoliday ? '1' : '0'}`);
    setLoading(false);
    if (res.ok) setData(res);
  }

  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div>
      <div className="ptitle">Demand Forecast</div>
      <div className="psub">Predict tomorrow's meal counts so you can prep the right quantity — and cut surplus at the source</div>

      <div className="card">
        <div className="ch"><h3>📈 Forecast Inputs</h3></div>
        <div className="cb">
          <div className="fcst-controls">
            <div className="field">
              <label>Expected Weather</label>
              <select value={weather} onChange={e => setWeather(e.target.value)}>
                {WEATHERS.map(w => <option key={w.id} value={w.id}>{w.lbl}</option>)}
              </select>
            </div>
            <div className="field">
              <label>Is Tomorrow a Holiday?</label>
              <select value={isHoliday ? '1' : '0'} onChange={e => setIsHoliday(e.target.value === '1')}>
                <option value="0">No</option>
                <option value="1">Yes</option>
              </select>
            </div>
            <button className="btn btn-p" onClick={load} disabled={loading}>
              {loading ? 'Predicting…' : 'Update Forecast →'}
            </button>
          </div>
        </div>
      </div>

      {data && (
        <>
          <div className="fcst-cards">
            {Object.entries(data.predictions).map(([meal, count]) => (
              <div className="fcst-card" key={meal}>
                <div className="fcst-icon">{MEAL_META[meal]?.icon}</div>
                <div className="fcst-lbl">{MEAL_META[meal]?.label} · {data.day_name}</div>
                <div className="fcst-val">{count}</div>
                <div className="fcst-unit">meals expected</div>
              </div>
            ))}
          </div>
          <div className="fcst-note">
            ℹ️ Forecast for <b>{data.date} ({data.day_name})</b>, weather: <b>{data.weather}</b>
            {data.is_holiday ? ', holiday' : ''}. {data.note}
          </div>
        </>
      )}
    </div>
  );
}
