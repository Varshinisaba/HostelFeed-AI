export const NAV = {
  manager: [
    { id: 'log', icon: '➕', lbl: 'Log Surplus Food' },
    { id: 'my', icon: '📋', lbl: 'My Requests' },
    { id: 'track', icon: '🗺️', lbl: 'Track Pickups' },
    { id: 'forecast', icon: '📈', lbl: 'Demand Forecast' },
  ],
  ngo: [
    { id: 'incoming', icon: '🔔', lbl: 'Incoming Requests' },
    { id: 'accepted', icon: '✅', lbl: 'Accepted Pickups' },
    { id: 'chat', icon: '🤖', lbl: 'Ask AI Assistant' },
  ],
  admin: [
    { id: 'overview', icon: '📊', lbl: 'Overview' },
    { id: 'all', icon: '📋', lbl: 'All Requests' },
    { id: 'ngos', icon: '🏢', lbl: 'NGO Registry' },
    { id: 'forecast', icon: '📈', lbl: 'Demand Forecast' },
    { id: 'chat', icon: '🤖', lbl: 'Ask AI Assistant' },
  ],
};

export const DEFAULT_NAV = { manager: 'log', ngo: 'incoming', admin: 'overview' };

export default function Sidebar({ role, active, onNav }) {
  return (
    <div className="sidebar">
      <div className="nlbl">{role.toUpperCase()}</div>
      {NAV[role].map(n => (
        <button
          key={n.id}
          className={`nitem${active === n.id ? ' active' : ''}`}
          onClick={() => onNav(n.id)}
        >
          {n.icon} {n.lbl}
        </button>
      ))}
    </div>
  );
}
