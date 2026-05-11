import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts';
import { Cpu, MemoryStick, Wifi, HardDrive, Server } from 'lucide-react';

function MetricCard({ icon, label, value, color, unit, sub }) {
  return (
    <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5">
      <div className="flex items-center gap-2 mb-3">
        <span style={{ color }}>{icon}</span>
        <span className="text-xs text-gray-500 font-medium">{label}</span>
      </div>
      <p className="text-3xl font-bold" style={{ color }}>
        {value ?? '—'}<span className="text-base font-normal text-gray-500 ml-1">{unit}</span>
      </p>
      {sub && <p className="text-[11px] text-gray-600 mt-1">{sub}</p>}
    </div>
  );
}

function GaugeBar({ pct, color }) {
  return (
    <div className="w-full h-2 bg-gray-800 rounded-full overflow-hidden mt-3">
      <div className="h-full rounded-full transition-all duration-500" style={{ width: `${Math.min(pct || 0, 100)}%`, background: color }} />
    </div>
  );
}

export default function OnPremisePage() {
  const [latest, setLatest]   = useState(null);
  const [history, setHistory] = useState([]);

  const fetch = useCallback(async () => {
    try {
      const r = await axios.get('/api/onpremise/metrics?limit=40');
      setLatest(r.data?.latest || null);
      const pts = (r.data?.metrics || []).map((m, i) => ({
        t: i,
        cpu:    parseFloat((m.cpu_util  ?? 0).toFixed(1)),
        memory: parseFloat((m.memory_util ?? 0).toFixed(1)),
      }));
      setHistory(pts);
    } catch {}
  }, []);

  useEffect(() => {
    fetch();
    const iv = setInterval(fetch, 5000);
    return () => clearInterval(iv);
  }, [fetch]);

  const cpu    = latest?.cpu_util;
  const mem    = latest?.memory_util;
  const net    = latest?.network_in;
  const disk   = latest?.disk_percent;
  const rt     = latest?.response_time;

  const cpuColor  = cpu  >= 80 ? '#f87171' : cpu  >= 60 ? '#fbbf24' : '#60a5fa';
  const memColor  = mem  >= 80 ? '#f87171' : mem  >= 60 ? '#fbbf24' : '#a78bfa';
  const diskColor = disk >= 80 ? '#f87171' : disk >= 60 ? '#fbbf24' : '#34d399';

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 mb-8">
        <div className="w-10 h-10 rounded-xl bg-violet-700 flex items-center justify-center">
          <Server className="w-5 h-5 text-white" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-white">On-Premise Server</h1>
            <span className="text-[10px] bg-emerald-900/40 border border-emerald-800/50 text-emerald-400 px-2 py-0.5 rounded-full font-bold animate-pulse">LIVE</span>
          </div>
          <p className="text-xs text-gray-500">Real-time metrics from local machine · updates every 5s</p>
        </div>
      </div>

      {/* Metric cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-3">
            <Cpu className="w-4 h-4" style={{ color: cpuColor }} />
            <span className="text-xs text-gray-500 font-medium">CPU</span>
          </div>
          <p className="text-3xl font-bold" style={{ color: cpuColor }}>
            {cpu != null ? cpu.toFixed(1) : '—'}<span className="text-base font-normal text-gray-500 ml-1">%</span>
          </p>
          <GaugeBar pct={cpu} color={cpuColor} />
        </div>

        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-3">
            <MemoryStick className="w-4 h-4" style={{ color: memColor }} />
            <span className="text-xs text-gray-500 font-medium">Memory</span>
          </div>
          <p className="text-3xl font-bold" style={{ color: memColor }}>
            {mem != null ? mem.toFixed(1) : '—'}<span className="text-base font-normal text-gray-500 ml-1">%</span>
          </p>
          <GaugeBar pct={mem} color={memColor} />
        </div>

        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-3">
            <Wifi className="w-4 h-4 text-cyan-400" />
            <span className="text-xs text-gray-500 font-medium">Network</span>
          </div>
          <p className="text-3xl font-bold text-cyan-400">
            {net != null ? net.toFixed(0) : '—'}<span className="text-base font-normal text-gray-500 ml-1">KB/s</span>
          </p>
          {rt != null && <p className="text-[11px] text-gray-600 mt-3">Response: {rt.toFixed(0)} ms</p>}
        </div>

        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-3">
            <HardDrive className="w-4 h-4" style={{ color: diskColor }} />
            <span className="text-xs text-gray-500 font-medium">Disk</span>
          </div>
          <p className="text-3xl font-bold" style={{ color: diskColor }}>
            {disk != null ? disk.toFixed(1) : '—'}<span className="text-base font-normal text-gray-500 ml-1">%</span>
          </p>
          <GaugeBar pct={disk} color={diskColor} />
        </div>
      </div>

      {/* History chart */}
      <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5">
        <h2 className="font-semibold text-white text-sm mb-5">CPU & Memory History</h2>
        {history.length > 0 ? (
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={history}>
              <CartesianGrid stroke="#1f2937" strokeDasharray="3 3" />
              <XAxis dataKey="t" hide />
              <YAxis domain={[0, 100]} tick={{ fill: '#6b7280', fontSize: 11 }} tickFormatter={v => `${v}%`} />
              <Tooltip
                formatter={(v, name) => [`${v}%`, name === 'cpu' ? 'CPU' : 'Memory']}
                contentStyle={{ background: '#111827', border: '1px solid #374151', borderRadius: 8, fontSize: 12 }}
              />
              <Legend formatter={v => v === 'cpu' ? 'CPU' : 'Memory'} wrapperStyle={{ fontSize: 12, color: '#9ca3af' }} />
              <Line type="monotone" dataKey="cpu"    stroke="#60a5fa" strokeWidth={2} dot={false} isAnimationActive={false} />
              <Line type="monotone" dataKey="memory" stroke="#a78bfa" strokeWidth={2} dot={false} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-[240px] flex items-center justify-center text-gray-600 text-sm">Collecting data…</div>
        )}
      </div>
    </div>
  );
}
