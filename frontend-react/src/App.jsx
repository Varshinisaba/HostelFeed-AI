import { useEffect, useState } from 'react';
import { api } from './api';
import Login from './components/Login';
import Topbar from './components/Topbar';
import Sidebar, { DEFAULT_NAV } from './components/Sidebar';
import ManagerLog from './pages/ManagerLog';
import MyRequests from './pages/MyRequests';
import TrackPickups from './pages/TrackPickups';
import NgoIncoming from './pages/NgoIncoming';
import NgoAccepted from './pages/NgoAccepted';
import AdminOverview from './pages/AdminOverview';
import AdminAll from './pages/AdminAll';
import NgoRegistry from './pages/NgoRegistry';
import Chatbot from './pages/Chatbot';
import DemandForecast from './pages/DemandForecast';

const PAGES = {
  log: ManagerLog,
  my: MyRequests,
  track: TrackPickups,
  incoming: NgoIncoming,
  accepted: NgoAccepted,
  overview: AdminOverview,
  all: AdminAll,
  ngos: NgoRegistry,
  chat: Chatbot,
  forecast: DemandForecast,
};

export default function App() {
  const [user, setUser] = useState(null);
  const [checkedSession, setCheckedSession] = useState(false);
  const [active, setActive] = useState(null);

  useEffect(() => {
    api('/api/me').then(res => {
      if (res.ok) {
        setUser(res.user);
        setActive(DEFAULT_NAV[res.user.role]);
      }
      setCheckedSession(true);
    });
  }, []);

  function handleLogin(u) {
    setUser(u);
    setActive(DEFAULT_NAV[u.role]);
  }

  async function handleLogout() {
    await api('/api/logout', { method: 'POST' });
    setUser(null);
    setActive(null);
  }

  if (!checkedSession) return null;
  if (!user) return <Login onLogin={handleLogin} />;

  const Page = PAGES[active];

  return (
    <div id="app" style={{ display: 'block' }}>
      <Topbar user={user} onLogout={handleLogout} />
      <div className="layout">
        <Sidebar role={user.role} active={active} onNav={setActive} />
        <div className="main">
          {Page ? <Page /> : null}
        </div>
      </div>
    </div>
  );
}
