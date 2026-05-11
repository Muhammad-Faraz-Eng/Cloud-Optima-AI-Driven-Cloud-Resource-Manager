import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { Eye, EyeOff, Loader2, Power, PlayCircle, StopCircle, RefreshCw } from 'lucide-react';

const AZ_BLUE = '#0078D4';

function Badge({ state }) {
  const map = {
    running:      'bg-emerald-900/50 text-emerald-400 border-emerald-800/60',
    stopped:      'bg-rose-900/50    text-rose-400    border-rose-800/60',
    deallocated:  'bg-rose-900/50    text-rose-400    border-rose-800/60',
    starting:     'bg-amber-900/50   text-amber-400   border-amber-800/60',
    stopping:     'bg-orange-900/50  text-orange-400  border-orange-800/60',
    deallocating: 'bg-orange-900/50  text-orange-400  border-orange-800/60',
    pending:      'bg-amber-900/50   text-amber-400   border-amber-800/60',
  };
  return (
    <span className={`text-[10px] px-1.5 py-0.5 rounded border font-semibold uppercase ${map[state] || 'bg-gray-800 text-gray-400 border-gray-700'}`}>
      {state}
    </span>
  );
}

function CpuBar({ pct }) {
  const color = pct >= 80 ? '#f87171' : pct >= 60 ? '#fbbf24' : '#34d399';
  return (
    <div className="flex items-center gap-2">
      <div className="w-20 h-1.5 bg-gray-700 rounded-full overflow-hidden">
        <div className="h-full rounded-full transition-all" style={{ width: `${Math.min(pct, 100)}%`, background: color }} />
      </div>
      <span className="text-xs font-mono" style={{ color }}>{pct.toFixed(1)}%</span>
    </div>
  );
}

function Field({ label, value, type = 'text', show, onToggle, onChange, placeholder }) {
  return (
    <div>
      <label className="block text-xs text-gray-400 mb-1">{label}</label>
      <div className="relative">
        <input
          type={type === 'password' ? (show ? 'text' : 'password') : type}
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-200 placeholder-gray-600 focus:outline-none focus:border-blue-500 transition-colors font-mono"
          autoComplete="off"
        />
        {type === 'password' && (
          <button type="button" onClick={onToggle} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300">
            {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        )}
      </div>
    </div>
  );
}

export default function AzurePage({ onStatusUpdate }) {
  const [status, setStatus]         = useState(null);
  const [instances, setInstances]   = useState([]);
  const [selected, setSelected]     = useState(null);
  const [chartData, setChartData]   = useState([]);
  const [loading, setLoading]       = useState(false);
  const [error, setError]           = useState('');
  const [tab, setTab]               = useState('demo');
  const [showSecret, setShowSecret] = useState(false);
  const [actionLoad, setActionLoad] = useState({});

  const [form, setForm] = useState({
    client_id: '', client_secret: '', tenant_id: '', subscription_id: '',
  });

  const patch = key => val => setForm(f => ({ ...f, [key]: val }));

  const fetchStatus = useCallback(async () => {
    try {
      const r = await axios.get('/api/overview');
      setStatus(r.data?.providers?.azure || null);
    } catch {}
  }, []);

  const fetchInstances = useCallback(async () => {
    try {
      const r = await axios.get('/api/azure/instances');
      if (r.data?.connected) setInstances(r.data.instances || []);
    } catch {}
  }, []);

  const fetchChart = useCallback(async (instanceId) => {
    if (!instanceId) return;
    try {
      const r = await axios.get(`/api/azure/metrics?instance_id=${instanceId}&limit=30`);
      const pts = (r.data?.metrics || []).map((m, i) => ({ t: i, cpu: parseFloat(m.cpu_util?.toFixed(1) || 0) }));
      setChartData(pts);
    } catch {}
  }, []);

  useEffect(() => {
    fetchStatus();
    const iv = setInterval(fetchStatus, 10000);
    return () => clearInterval(iv);
  }, [fetchStatus]);

  useEffect(() => {
    if (status?.connected) {
      fetchInstances();
      const iv = setInterval(fetchInstances, 15000);
      return () => clearInterval(iv);
    }
  }, [status?.connected, fetchInstances]);

  useEffect(() => {
    if (!selected) return;
    fetchChart(selected);
    const iv = setInterval(() => fetchChart(selected), 5000);
    return () => clearInterval(iv);
  }, [selected, fetchChart]);

  const connect = async (mode) => {
    setLoading(true); setError('');
    try {
      const body = mode === 'demo' ? { mode: 'demo' } : { ...form };
      const r = await axios.post('/api/azure/connect', body);
      if (r.data?.connected) { await fetchStatus(); await fetchInstances(); onStatusUpdate?.(); }
      else setError(r.data?.error || r.data?.last_error || 'Connection failed');
    } catch (e) {
      setError(e.response?.data?.error || 'Connection failed');
    } finally { setLoading(false); }
  };

  const disconnect = async () => {
    setLoading(true);
    try {
      await axios.delete('/api/azure/disconnect');
      setInstances([]); setSelected(null); setChartData([]);
      await fetchStatus(); onStatusUpdate?.();
    } catch {}
    finally { setLoading(false); }
  };

  const doAction = async (instanceId, action) => {
    setActionLoad(p => ({ ...p, [instanceId]: true }));
    try {
      await axios.post('/api/azure/scale', { instance_id: instanceId, action });
      await fetchInstances();
    } catch {}
    finally { setActionLoad(p => ({ ...p, [instanceId]: false })); }
  };

  const connected = status?.connected;

  if (!connected) {
    return (
      <div className="p-6 lg:p-8 max-w-2xl mx-auto">
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center text-sm font-black" style={{ background: AZ_BLUE, color: '#fff' }}>AZ</div>
            <h1 className="text-2xl font-bold text-white">Microsoft Azure</h1>
          </div>
          <p className="text-sm text-gray-400">Connect your Azure subscription to monitor and manage virtual machines.</p>
        </div>

        {/* Tab switcher */}
        <div className="flex gap-1 bg-gray-900 border border-gray-800 rounded-xl p-1 mb-6 w-fit">
          {['demo', 'real'].map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={`px-5 py-1.5 rounded-lg text-sm font-medium transition-all ${tab === t ? 'text-white' : 'text-gray-500 hover:text-gray-300'}`}
              style={tab === t ? { background: AZ_BLUE } : {}}>
              {t === 'demo' ? 'Demo Mode' : 'Real Credentials'}
            </button>
          ))}
        </div>

        {tab === 'demo' ? (
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
            <h2 className="font-semibold text-white mb-2">Try with Demo Data</h2>
            <p className="text-sm text-gray-400 mb-5">
              Explore with 4 simulated Azure VMs across different resource groups. Metrics update every 10 seconds with realistic CPU patterns.
            </p>
            <div className="grid grid-cols-2 gap-3 mb-6">
              {[
                { name: 'frontend-vm',   rg: 'rg-web',   size: 'Standard_D2s_v3', state: 'running' },
                { name: 'backend-vm',    rg: 'rg-api',   size: 'Standard_D4s_v3', state: 'running' },
                { name: 'cache-vm',      rg: 'rg-data',  size: 'Standard_B2s',    state: 'running' },
                { name: 'analytics-vm',  rg: 'rg-bi',    size: 'Standard_D2s_v3', state: 'stopped' },
              ].map(vm => (
                <div key={vm.name} className="bg-gray-800/60 border border-gray-700/50 rounded-xl p-3">
                  <p className="text-sm font-medium text-white truncate">{vm.name}</p>
                  <p className="text-[11px] text-gray-500 mt-0.5">{vm.rg} · {vm.size}</p>
                  <span className={`text-[10px] font-semibold ${vm.state === 'running' ? 'text-emerald-400' : 'text-rose-400'}`}>{vm.state.toUpperCase()}</span>
                </div>
              ))}
            </div>
            {error && <p className="text-sm text-rose-400 mb-3">{error}</p>}
            <button onClick={() => connect('demo')} disabled={loading}
              className="w-full py-2.5 rounded-xl font-semibold text-white flex items-center justify-center gap-2 transition-opacity hover:opacity-90 disabled:opacity-50"
              style={{ background: AZ_BLUE }}>
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Power className="w-4 h-4" />}
              {loading ? 'Connecting…' : 'Launch Azure Demo'}
            </button>
          </div>
        ) : (
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
            <h2 className="font-semibold text-white mb-1">Azure Service Principal</h2>
            <p className="text-sm text-gray-400 mb-5">
              Create a service principal with <span className="text-gray-300 font-mono text-xs">Reader</span> role on your subscription, then paste the credentials below.
            </p>
            <div className="space-y-4 mb-5">
              <Field label="Client ID (Application ID)" value={form.client_id} onChange={patch('client_id')} placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx" />
              <Field label="Client Secret" value={form.client_secret} type="password" show={showSecret} onToggle={() => setShowSecret(s => !s)} onChange={patch('client_secret')} placeholder="Your client secret value" />
              <Field label="Tenant ID (Directory ID)" value={form.tenant_id} onChange={patch('tenant_id')} placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx" />
              <Field label="Subscription ID" value={form.subscription_id} onChange={patch('subscription_id')} placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx" />
            </div>
            <div className="bg-blue-950/40 border border-blue-900/40 rounded-xl p-3 mb-5">
              <p className="text-xs text-blue-300 font-semibold mb-1">Required Azure Permissions</p>
              <ul className="text-[11px] text-blue-400/80 space-y-0.5 list-disc list-inside">
                <li><span className="font-mono">Microsoft.Compute/virtualMachines/read</span></li>
                <li><span className="font-mono">Microsoft.Compute/virtualMachines/start/action</span></li>
                <li><span className="font-mono">Microsoft.Compute/virtualMachines/deallocate/action</span></li>
              </ul>
            </div>
            {error && <p className="text-sm text-rose-400 mb-3">{error}</p>}
            <button onClick={() => connect('real')} disabled={loading || !form.client_id || !form.client_secret || !form.tenant_id || !form.subscription_id}
              className="w-full py-2.5 rounded-xl font-semibold text-white flex items-center justify-center gap-2 transition-opacity hover:opacity-90 disabled:opacity-50"
              style={{ background: AZ_BLUE }}>
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              {loading ? 'Connecting…' : 'Connect to Azure'}
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center text-sm font-black" style={{ background: AZ_BLUE, color: '#fff' }}>AZ</div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-white">Microsoft Azure</h1>
              {status?.mode === 'demo' && <span className="text-[10px] bg-amber-900/40 border border-amber-800/50 text-amber-400 px-2 py-0.5 rounded-full font-bold">DEMO</span>}
            </div>
            <p className="text-xs text-gray-500">{status?.subscription_id || 'Subscription not shown'} · {status?.instance_count ?? 0} VMs</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => { fetchInstances(); }} className="p-2 rounded-lg border border-gray-700 text-gray-400 hover:text-gray-200 hover:border-gray-500 transition-all">
            <RefreshCw className="w-4 h-4" />
          </button>
          <button onClick={disconnect} disabled={loading}
            className="px-4 py-2 rounded-lg border border-gray-700 text-gray-400 text-sm hover:border-rose-800 hover:text-rose-400 transition-all disabled:opacity-50">
            {loading ? 'Disconnecting…' : 'Disconnect'}
          </button>
        </div>
      </div>

      {/* Instances table */}
      <div className="bg-gray-900 border border-gray-800 rounded-2xl overflow-hidden mb-6">
        <div className="px-5 py-3 border-b border-gray-800">
          <h2 className="font-semibold text-white text-sm">Virtual Machines</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-800">
                {['Name', 'Resource Group', 'Size', 'Location', 'State', 'CPU', 'Actions'].map(h => (
                  <th key={h} className="text-left text-[11px] text-gray-500 font-semibold uppercase px-4 py-3">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {instances.map(vm => {
                const isSelected = selected === vm.id;
                const latest = vm.latest_metrics;
                const cpu = latest?.cpu_util ?? 0;
                const isRunning = vm.state === 'running';
                return (
                  <React.Fragment key={vm.id}>
                    <tr
                      onClick={() => setSelected(isSelected ? null : vm.id)}
                      className={`border-b border-gray-800/50 cursor-pointer transition-colors ${isSelected ? 'bg-blue-950/20' : 'hover:bg-gray-800/40'}`}
                    >
                      <td className="px-4 py-3 font-medium text-white">{vm.name}</td>
                      <td className="px-4 py-3 text-gray-400 font-mono text-xs">{vm.resource_group || '—'}</td>
                      <td className="px-4 py-3 text-gray-400 font-mono text-xs">{vm.size || vm.instance_type || '—'}</td>
                      <td className="px-4 py-3 text-gray-400 text-xs">{vm.location || vm.az || '—'}</td>
                      <td className="px-4 py-3"><Badge state={vm.state} /></td>
                      <td className="px-4 py-3">{isRunning ? <CpuBar pct={cpu} /> : <span className="text-gray-600 text-xs">—</span>}</td>
                      <td className="px-4 py-3">
                        <div className="flex gap-1.5" onClick={e => e.stopPropagation()}>
                          {isRunning ? (
                            <button onClick={() => doAction(vm.id, 'STOP')} disabled={actionLoad[vm.id]}
                              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-900/40 border border-rose-800/50 text-rose-400 text-xs hover:bg-rose-900/60 transition-colors disabled:opacity-50">
                              {actionLoad[vm.id] ? <Loader2 className="w-3 h-3 animate-spin" /> : <StopCircle className="w-3 h-3" />} Stop
                            </button>
                          ) : (
                            <button onClick={() => doAction(vm.id, 'START')} disabled={actionLoad[vm.id]}
                              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-900/40 border border-emerald-800/50 text-emerald-400 text-xs hover:bg-emerald-900/60 transition-colors disabled:opacity-50">
                              {actionLoad[vm.id] ? <Loader2 className="w-3 h-3 animate-spin" /> : <PlayCircle className="w-3 h-3" />} Start
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                    {isSelected && (
                      <tr className="bg-blue-950/10 border-b border-gray-800/50">
                        <td colSpan={7} className="px-6 py-4">
                          <p className="text-xs text-gray-400 mb-3 font-semibold">CPU Utilization — {vm.name}</p>
                          {chartData.length > 0 ? (
                            <ResponsiveContainer width="100%" height={180}>
                              <LineChart data={chartData}>
                                <CartesianGrid stroke="#1f2937" strokeDasharray="3 3" />
                                <XAxis dataKey="t" hide />
                                <YAxis domain={[0, 100]} tick={{ fill: '#6b7280', fontSize: 11 }} tickFormatter={v => `${v}%`} />
                                <Tooltip formatter={v => [`${v}%`, 'CPU']} contentStyle={{ background: '#111827', border: '1px solid #374151', borderRadius: 8, fontSize: 12 }} />
                                <Line type="monotone" dataKey="cpu" stroke={AZ_BLUE} strokeWidth={2} dot={false} isAnimationActive={false} />
                              </LineChart>
                            </ResponsiveContainer>
                          ) : (
                            <div className="h-[180px] flex items-center justify-center text-gray-600 text-sm">Loading chart…</div>
                          )}
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
              {instances.length === 0 && (
                <tr><td colSpan={7} className="px-4 py-10 text-center text-gray-600 text-sm">No virtual machines found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
