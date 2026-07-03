const ROLE_ICONS = { manager: '👨‍🍳', ngo: '🏢', admin: '🛡️' };
const ROLE_BG = { manager: '#d8f3dc', ngo: '#dbeafe', admin: '#f3e8ff' };

export default function Topbar({ user, onLogout }) {
  return (
    <div className="topbar">
      <div className="tb-l">
        <span style={{ fontSize: 22 }}>🌾</span>
        <span className="aname">Hostel<span>Feed</span></span>
      </div>
      <div className="tb-r">
        <div className="upill">
          <div className="av" style={{ background: ROLE_BG[user.role] || '#eee' }}>
            {ROLE_ICONS[user.role] || '👤'}
          </div>
          <span>{user.name}</span>
          <span className="rtag">· {user.role}</span>
        </div>
        <button className="btnlo" onClick={onLogout}>Sign out</button>
      </div>
    </div>
  );
}
