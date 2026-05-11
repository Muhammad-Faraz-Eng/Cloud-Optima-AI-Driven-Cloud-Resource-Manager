import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Activity, LayoutDashboard, Server, ClipboardList, ChevronLeft, ChevronRight, LogOut, User } from 'lucide-react';
import Overview from './pages/Overview';
import AWSPage from './pages/AWSPage';
import AzurePage from './pages/AzurePage';
import OnPremisePage from './pages/OnPremisePage';
import DecisionsPage from './pages/DecisionsPage';
import { useAuth } from './AuthContext';

const AwsIcon = () => (
  <div className="w-5 h-5 rounded text-[9px] font-black flex items-center justify-center shrink-0" style={{ background: '#FF9900', color: '#000' }}>AWS</div>
);
const AzureIcon = () => (
  <div className="w-5 h-5 rounded text-[9px] font-black flex items-center justify-center shrink-0" style={{ background: '#0078D4', color: '#fff' }}>AZ</div>
);

function Dot({ connected, error }) {
  if (connected) return <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0 animate-pulse" />;
  if (error) return <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />;
  return <span className="w-2 h-2 rounded-full bg-gray-700 shrink-0" />;
}

function NavBtn({ id, label, icon, active, badge, collapsed, onClick }) {
  return (
    <button
      title={collapsed ? label : undefined}
      onClick={() => onClick(id)}
      className={`w-full flex items-center gap-3 rounded-xl transition-all text-left ${
        collapsed ? 'justify-center p-2.5' : 'px-3 py-2.5'
      } ${active ? 'bg-blue-600/20 text-blue-400 font-medium' : 'text-gray-400 hover:bg-gray-800/60 hover:text-gray-200'}`}
    >
      <span className="shrink-0">{icon}</span>
      {!collapsed && <><span className="flex-1 text-sm truncate">{label}</span>{badge}</>}
    </button>
  );
}

const PAGES = { overview: Overview, aws: AWSPage, azure: AzurePage, onpremise: OnPremisePage, decisions: DecisionsPage };

function getInitials(name) {
  if (!name) return '?';
  return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
}

export default function Dashboard() {
  const [page, setPage] = useState('overview');
  const [collapsed, setCollapsed] = useState(false);
  const [ps, setPs] = useState({
    aws:      { connected: false, last_error: null },
    azure:    { connected: false, last_error: null },
    onpremise:{ connected: true  },
  });
  const { user, logout } = useAuth();

  const fetchStatus = async () => {
    try {
      const r = await axios.get('/api/overview');
      if (r.data?.providers) setPs(r.data.providers);
    } catch {}
  };

  useEffect(() => { fetchStatus(); const iv = setInterval(fetchStatus, 10000); return () => clearInterval(iv); }, []);

  const Page = PAGES[page] || Overview;

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 flex">
      {/* Sidebar */}
      <aside className={`${collapsed ? 'w-16' : 'w-60'} shrink-0 bg-gray-900 border-r border-gray-800 flex flex-col min-h-screen transition-all duration-200`}>
        {/* Logo */}
        <div className={`p-4 border-b border-gray-800 flex items-center gap-3 ${collapsed ? 'justify-center' : ''}`}>
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-emerald-500 flex items-center justify-center shrink-0">
            <Activity className="w-4 h-4 text-white" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <p className="font-bold text-sm text-white leading-none">Cloud-Optima</p>
              <p className="text-[10px] text-gray-500 mt-0.5">AIOps Platform</p>
            </div>
          )}
        </div>

        {/* Nav */}
        <nav className="flex-1 p-2 space-y-0.5 overflow-y-auto">
          <NavBtn id="overview" label="Overview" icon={<LayoutDashboard className="w-4 h-4" />} active={page === 'overview'} collapsed={collapsed} onClick={setPage} />

          {!collapsed && <p className="text-[10px] text-gray-600 uppercase font-semibold px-3 pt-4 pb-1">Cloud Providers</p>}
          <NavBtn id="aws"   label="Amazon AWS"      icon={<AwsIcon />}  active={page === 'aws'}   collapsed={collapsed} onClick={setPage} badge={<Dot connected={ps.aws?.connected}   error={ps.aws?.last_error} />} />
          <NavBtn id="azure" label="Microsoft Azure"  icon={<AzureIcon />} active={page === 'azure'} collapsed={collapsed} onClick={setPage} badge={<Dot connected={ps.azure?.connected} error={ps.azure?.last_error} />} />

          {!collapsed && <p className="text-[10px] text-gray-600 uppercase font-semibold px-3 pt-4 pb-1">Infrastructure</p>}
          <NavBtn id="onpremise" label="On-Premise" icon={<Server className="w-4 h-4" />} active={page === 'onpremise'} collapsed={collapsed} onClick={setPage} badge={<span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />} />

          {!collapsed && <p className="text-[10px] text-gray-600 uppercase font-semibold px-3 pt-4 pb-1">Analytics</p>}
          <NavBtn id="decisions" label="AI Decisions" icon={<ClipboardList className="w-4 h-4" />} active={page === 'decisions'} collapsed={collapsed} onClick={setPage} />
        </nav>

        {/* User + Logout */}
        <div className="p-3 border-t border-gray-800 space-y-1">
          {!collapsed && user && (
            <div className="flex items-center gap-2 px-2 py-2 rounded-xl bg-gray-800/40">
              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-500 to-emerald-500 flex items-center justify-center text-[11px] font-bold text-white shrink-0">
                {getInitials(user.name)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs text-gray-200 font-medium truncate">{user.name}</p>
                <p className="text-[10px] text-gray-500 truncate">{user.email}</p>
              </div>
            </div>
          )}
          <button
            title={collapsed ? 'Logout' : undefined}
            onClick={logout}
            className={`w-full flex items-center gap-3 rounded-xl text-gray-500 hover:text-rose-400 hover:bg-rose-500/10 transition-all ${collapsed ? 'justify-center p-2.5' : 'px-3 py-2.5'}`}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!collapsed && <span className="text-sm">Logout</span>}
          </button>
          <button
            onClick={() => setCollapsed(c => !c)}
            className="w-full flex items-center justify-center p-2 rounded-lg text-gray-600 hover:text-gray-300 hover:bg-gray-800 transition-all"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 min-h-screen overflow-auto">
        <Page onNavigate={setPage} onStatusUpdate={fetchStatus} />
      </main>
    </div>
  );
}
