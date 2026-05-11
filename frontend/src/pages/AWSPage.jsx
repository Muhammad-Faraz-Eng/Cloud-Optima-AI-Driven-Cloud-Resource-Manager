import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Eye, EyeOff, ArrowUp, ArrowDown, RefreshCw, Unplug } from 'lucide-react';

const REGIONS = [
  ['us-east-1', 'US East (N. Virginia)'], ['us-east-2', 'US East (Ohio)'],
  ['us-west-1', 'US West (N. California)'], ['us-west-2', 'US West (Oregon)'],
  ['eu-west-1', 'Europe (Ireland)'], ['eu-west-2', 'Europe (London)'],
  ['eu-central-1', 'Europe (Frankfurt)'], ['ap-southeast-1', 'Asia Pacific (Singapore)'],
  ['ap-northeast-1', 'Asia Pacific (Tokyo)'], ['ap-south-1', 'Asia Pacific (Mumbai)'],
];

function CpuBar({ value }) {
  const v = value ?? 0;
  const color = v >= 80 ? '#f87171' : v >= 60 ? '#fbbf24' : '#34d399';
  return (
    <div className="flex items-center gap-2 min-w-[110px]">
      <div className="flex-1 bg-gray-800 rounded-full h-1.5 overflow-hidden">
        <div className="h-full rounded-full transition-all duration-500" style={{ width: `${v}%`, background: color }} />
      </div>
      <span className="text-xs font-mono w-10 text-right tabular-nums" style={{ color: value != null ? color : '#6b7280' }}>{value != null ? `${v.toFixed(1)}%` : '—'}</span>
    </div>
  );
}

function Badge({ state }) {
  const map = { running: 'bg-emerald-900/40 text-emerald-400 border-emerald-800/50', stopped: 'bg-rose-900/40 text-rose-400 border-rose-800/50', pending: 'bg-amber-900/40 text-amber-400 border-amber-800/50', stopping: 'bg-orange-900/40 text-orange-400 border-orange-800/50', terminated: 'bg-gray-800 text-gray-500 border-gray-700' };
  return <span className={`text-[10px] px-2 py-0.5 rounded border font-bold uppercase tracking-wide ${map[state] || map.terminated}`}>{state}</span>;
}

export default function AWSPage({ onStatusUpdate }) {
  const [connected, setConnected] = useState(false);
  const [info, setInfo] = useState(null);
  const [instances, setInstances] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [chartData, setChartData] = useState([]);
  const [tab, setTab] = useState('demo');
  const [form, setForm] = useState({ access_key_id: '', secret_access_key: '', region: 'us-east-1' });
  const [showSec, setShowSec] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [err, setErr] = useState(null);
  const [scaling, setScaling] = useState(null);
  const chartIv = useRef(null);

  const fetchInstances = async () => {
    try {
      const r = await axios.get('/api/aws/instances');
      setConnected(r.data.connected);
      if (r.data.instances) setInstances(r.data.instances);
    } catch {}
  };

  const fetchChart = async (id) => {
    try {
      const r = await axios.get('/api/aws/metrics', { params: { instance_id: id, limit: 30 } });
      setChartData(r.data.metrics || []);
    } catch {}
  };

  useEffect(() => { fetchInstances(); const iv = setInterval(fetchInstances, 10000); return () => clearInterval(iv); }, []);

  useEffect(() => {
    if (chartIv.current) clearInterval(chartIv.current);
    if (selectedId) { fetchChart(selectedId); chartIv.current = setInterval(() => fetchChart(selectedId), 5000); }
    return () => { if (chartIv.current) clearInterval(chartIv.current); };
  }, [selectedId]);

  const connect = async () => {
    setConnecting(true); setErr(null);
    try {
      const body = tab === 'demo' ? { mode: 'demo' } : { mode: 'real', ...form };
      const r = await axios.post('/api/aws/connect', body);
      if (r.data.connected) { setConnected(true); setInfo(r.data); await fetchInstances(); onStatusUpdate?.(); }
      else setErr(r.data.error || 'Connection failed');
    } catch (e) { setErr(e.response?.data?.error || 'Connection failed. Please try again.'); }
    finally { setConnecting(false); }
  };

  const disconnect = async () => {
    await axios.delete('/api/aws/disconnect');
    setConnected(false); setInfo(null); setInstances([]); setSelectedId(null); setChartData([]); onStatusUpdate?.();
  };

  const scale = async (id, action) => {
    setScaling(id);
    try { await axios.post('/api/aws/scale', { instance_id: id, action }); await fetchInstances(); } catch {}
    setScaling(null);
  };

  if (!connected) return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto">
      <div className="mb-8 flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg flex items-center justify-center text-[11px] font-black shrink-0" style={{ background: '#FF9900', color: '#000' }}>AWS</div>
        <div>
          <h1 className="text-2xl font-bold text-white">Amazon Web Services</h1>
          <p className="text-sm text-gray-400">Monitor EC2 instances with AI-powered auto-scaling</p>
        </div>
      </div>

      <div className="max-w-md">
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
          {/* Tab toggle */}
          <div className="flex gap-1 p-1 bg-gray-800 rounded-xl mb-6">
            {[['demo', 'Demo Mode'], ['real', 'Real Credentials']].map(([v, l]) => (
              <button key={v} onClick={() => setTab(v)} className={`flex-1 py-2 rounded-lg text-xs font-medium transition-all ${tab === v ? 'bg-gray-700 text-white' : 'text-gray-400 hover:text-white'}`}>{l}</button>
            ))}
          </div>

          {tab === 'demo' ? (
            <div className="mb-6 p-4 rounded-xl border" style={{ background: 'rgba(255,153,0,0.06)', borderColor: 'rgba(255,153,0,0.2)' }}>
              <p className="text-sm font-semibold mb-1" style={{ color: '#FF9900' }}>Demo Mode</p>
              <p className="text-xs text-gray-400">Loads 4 pre-configured EC2 instances with live simulated metrics. No AWS account needed.</p>
              <ul className="mt-2 space-y-0.5 text-xs text-gray-500">
                <li>• web-server-prod (t3.medium) — running</li>
                <li>• api-gateway (c5.large) — running</li>
                <li>• db-replica (r5.large) — running</li>
                <li>• batch-worker (t3.small) — stopped</li>
              </ul>
            </div>
          ) : (
            <div className="space-y-4 mb-6">
              <div>
                <label className="text-xs text-gray-400 block mb-1.5">Access Key ID</label>
                <input type="text" placeholder="AKIAIOSFODNN7EXAMPLE" value={form.access_key_id}
                  onChange={e => setForm(f => ({ ...f, access_key_id: e.target.value }))}
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-amber-500 transition-colors font-mono" />
              </div>
              <div>
                <label className="text-xs text-gray-400 block mb-1.5">Secret Access Key</label>
                <div className="relative">
                  <input type={showSec ? 'text' : 'password'} placeholder="wJalrXUtnFEMI/K7MDENG…" value={form.secret_access_key}
                    onChange={e => setForm(f => ({ ...f, secret_access_key: e.target.value }))}
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2.5 pr-10 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-amber-500 transition-colors font-mono" />
                  <button onClick={() => setShowSec(s => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300">
                    {showSec ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <div>
                <label className="text-xs text-gray-400 block mb-1.5">Region</label>
                <select value={form.region} onChange={e => setForm(f => ({ ...f, region: e.target.value }))}
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500 transition-colors">
                  {REGIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </div>
              <div className="p-3 bg-gray-800/60 rounded-lg border border-gray-700/40">
                <p className="text-[11px] text-gray-400 font-medium mb-1">Required IAM Permissions</p>
                <p className="text-[11px] text-gray-500 font-mono leading-5">sts:GetCallerIdentity<br />ec2:DescribeInstances<br />ec2:StartInstances, ec2:StopInstances</p>
              </div>
            </div>
          )}

          {err && <div className="mb-4 p-3 bg-rose-900/30 border border-rose-800/40 rounded-lg"><p className="text-xs text-rose-400">{err}</p></div>}

          <button onClick={connect} disabled={connecting}
            className="w-full py-2.5 rounded-xl font-semibold text-sm transition-all disabled:opacity-60 flex items-center justify-center gap-2"
            style={{ background: '#FF9900', color: '#000' }}>
            {connecting ? <><RefreshCw className="w-4 h-4 animate-spin" />Connecting…</> : tab === 'demo' ? 'Launch Demo' : 'Connect AWS Account'}
          </button>
        </div>
      </div>
    </div>
  );

  const sel = instances.find(i => i.id === selectedId);

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg flex items-center justify-center text-[11px] font-black shrink-0" style={{ background: '#FF9900', color: '#000' }}>AWS</div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-white">Amazon Web Services</h1>
              {info?.mode === 'demo' && <span className="text-[10px] px-2 py-0.5 rounded-full font-bold uppercase" style={{ background: 'rgba(255,153,0,0.15)', color: '#FF9900', border: '1px solid rgba(255,153,0,0.3)' }}>DEMO</span>}
            </div>
            <p className="text-xs text-gray-400">{info?.account_id && `Account: ${info.account_id}`}{info?.region && ` · ${info.region}`}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5 text-xs text-emerald-400"><span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />Connected</span>
          <button onClick={disconnect} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-700 text-gray-400 text-xs hover:border-rose-700 hover:text-rose-400 transition-all">
            <Unplug className="w-3.5 h-3.5" />Disconnect
          </button>
        </div>
      </div>

      {/* Instances table */}
      <div className="bg-gray-900 border border-gray-800 rounded-2xl overflow-hidden mb-6">
        <div className="px-5 py-4 border-b border-gray-800 flex items-center justify-between">
          <h2 className="font-semibold text-white text-sm">EC2 Instances <span className="text-gray-500 font-normal">({instances.length})</span></h2>
          <span className="text-xs text-gray-500">{instances.filter(i => i.state === 'running').length} running</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-gray-800">
              {['Name', 'Instance ID', 'Type', 'AZ', 'State', 'CPU', 'Actions'].map(h => (
                <th key={h} className="text-left px-4 py-3 text-xs text-gray-500 font-medium whitespace-nowrap">{h}</th>
              ))}
            </tr></thead>
            <tbody>
              {instances.map(inst => (
                <tr key={inst.id} onClick={() => setSelectedId(p => p === inst.id ? null : inst.id)}
                  className={`border-b border-gray-800/40 cursor-pointer transition-all ${selectedId === inst.id ? 'bg-amber-900/10' : 'hover:bg-gray-800/30'}`}
                  style={selectedId === inst.id ? { borderLeft: '2px solid #FF9900' } : {}}>
                  <td className="px-4 py-3 font-medium text-white whitespace-nowrap">{inst.name}</td>
                  <td className="px-4 py-3 font-mono text-gray-400 text-xs whitespace-nowrap">{inst.id}</td>
                  <td className="px-4 py-3 text-gray-300 whitespace-nowrap">{inst.type}</td>
                  <td className="px-4 py-3 text-gray-400 text-xs whitespace-nowrap">{inst.az}</td>
                  <td className="px-4 py-3 whitespace-nowrap"><Badge state={inst.state} /></td>
                  <td className="px-4 py-3"><CpuBar value={inst.latest_cpu} /></td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    {inst.state === 'running' && (
                      <button onClick={e => { e.stopPropagation(); scale(inst.id, 'SCALE_DOWN'); }} disabled={scaling === inst.id}
                        className="px-2.5 py-1 rounded text-[11px] font-medium bg-rose-900/30 text-rose-400 border border-rose-800/50 hover:bg-rose-900/50 transition-all disabled:opacity-50 flex items-center gap-1">
                        <ArrowDown className="w-3 h-3" />{scaling === inst.id ? '…' : 'Stop'}
                      </button>
                    )}
                    {inst.state === 'stopped' && (
                      <button onClick={e => { e.stopPropagation(); scale(inst.id, 'SCALE_UP'); }} disabled={scaling === inst.id}
                        className="px-2.5 py-1 rounded text-[11px] font-medium bg-emerald-900/30 text-emerald-400 border border-emerald-800/50 hover:bg-emerald-900/50 transition-all disabled:opacity-50 flex items-center gap-1">
                        <ArrowUp className="w-3 h-3" />{scaling === inst.id ? '…' : 'Start'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Chart */}
      {selectedId && (
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5">
          <h2 className="font-semibold text-white mb-1 text-sm">CPU Metrics — <span style={{ color: '#FF9900' }}>{sel?.name || selectedId}</span></h2>
          <p className="text-xs text-gray-500 mb-4">Click another row to switch · Updates every 5s</p>
          {chartData.length === 0 ? (
            <div className="flex items-center justify-center h-48 text-gray-500 text-sm">Collecting metrics…</div>
          ) : (
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                  <XAxis dataKey="timestamp" hide />
                  <YAxis stroke="#4b5563" domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip contentStyle={{ backgroundColor: '#111827', border: '1px solid #374151', borderRadius: 8 }} itemStyle={{ color: '#FF9900' }} />
                  <Line type="monotone" dataKey="cpu_util" stroke="#FF9900" strokeWidth={2} dot={false} name="CPU %" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      )}
      {!selectedId && instances.length > 0 && (
        <p className="text-center text-sm text-gray-500 mt-4">Click any row to view its CPU metrics chart</p>
      )}
    </div>
  );
}
