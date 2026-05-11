import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { ArrowUp, ArrowDown, Minus, Zap, Clock } from 'lucide-react';

function ProviderCard({ name, data, label, icon, iconBg, iconColor, onNavigate }) {
  const isConnected = data?.connected;
  return (
    <div className={`bg-gray-900 border rounded-2xl p-5 transition-colors ${isConnected ? 'border-gray-800' : 'border-gray-800/50'}`}>
      <div className="flex items-center gap-3 mb-4">
        <div className="w-9 h-9 rounded-lg flex items-center justify-center text-[11px] font-black shrink-0" style={{ background: iconBg, color: iconColor }}>{icon}</div>
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-white text-sm truncate">{label}</h3>
        </div>
        {isConnected ? (
          <span className="flex items-center gap-1.5 text-[11px] font-medium" style={{ color: data?.mode === 'demo' ? '#f59e0b' : '#34d399' }}>
            <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: data?.mode === 'demo' ? '#f59e0b' : '#34d399' }} />
            {data?.mode === 'demo' ? 'DEMO' : 'LIVE'}
          </span>
        ) : (
          <span className="text-[11px] text-gray-600">Not Connected</span>
        )}
      </div>

      {isConnected ? (
        <div className="space-y-2">
          {name === 'aws' && <>
            <Row label="Account"   value={data.account_id} mono />
            <Row label="Region"    value={data.region} />
            <Row label="Instances" value={`${data.running}/${data.instance_count} running`} valueColor="#34d399" />
          </>}
          {name === 'azure' && <>
            <Row label="Subscription" value={data.subscription_id?.slice(0, 20) + '…'} mono />
            <Row label="VMs"          value={`${data.running}/${data.instance_count} running`} valueColor="#34d399" />
          </>}
          {name === 'onpremise' && <>
            <Row label="CPU"     value={data.cpu_util != null ? `${data.cpu_util.toFixed(1)}%` : '—'} valueColor="#60a5fa" />
            <Row label="Memory"  value={data.memory_util != null ? `${data.memory_util.toFixed(1)}%` : '—'} valueColor="#a78bfa" />
            <Row label="Network" value={data.network_in != null ? `${data.network_in.toFixed(0)} KB/s` : '—'} />
          </>}
        </div>
      ) : (
        <div>
          {data?.last_error && <p className="text-[11px] text-rose-400 mb-3 line-clamp-2">{data.last_error}</p>}
          <button
            onClick={() => onNavigate(name === 'onpremise' ? 'onpremise' : name)}
            className="w-full py-2 rounded-lg border border-gray-700 text-gray-400 text-xs hover:border-gray-500 hover:text-gray-200 transition-all"
          >
            Connect {label} →
          </button>
        </div>
      )}
    </div>
  );
}

function Row({ label, value, mono, valueColor }) {
  return (
    <div className="flex justify-between items-center text-xs">
      <span className="text-gray-500">{label}</span>
      <span className={`${mono ? 'font-mono' : 'font-medium'} truncate max-w-[140px]`} style={{ color: valueColor || '#d1d5db' }}>{value}</span>
    </div>
  );
}

function DecisionRow({ d }) {
  const isUp = d.action === 'SCALE_UP';
  const isDown = d.action === 'SCALE_DOWN';
  const provStyle = { aws: ['bg-amber-900/30 border-amber-800/50', 'text-amber-400'], azure: ['bg-blue-900/30 border-blue-800/50', 'text-blue-400'], onpremise: ['bg-purple-900/30 border-purple-800/50', 'text-purple-400'] }[d.provider] || ['bg-gray-800', 'text-gray-400'];
  return (
    <div className="flex items-start gap-3 py-3 border-b border-gray-800/50 last:border-0">
      <span className={`mt-0.5 shrink-0 ${isUp ? 'text-emerald-400' : isDown ? 'text-rose-400' : 'text-gray-600'}`}>
        {isUp ? <ArrowUp className="w-3.5 h-3.5" /> : isDown ? <ArrowDown className="w-3.5 h-3.5" /> : <Minus className="w-3.5 h-3.5" />}
      </span>
      <div className="flex-1 min-w-0">
        <p className="text-xs text-gray-300 truncate">{d.reason}</p>
        <div className="flex items-center gap-2 mt-1">
          <span className={`text-[10px] px-1.5 py-0.5 rounded border font-bold uppercase ${provStyle[0]} ${provStyle[1]}`}>{d.provider}</span>
          <span className="text-[10px] text-gray-600 flex items-center gap-1"><Clock className="w-2.5 h-2.5" />{d.timestamp}</span>
        </div>
      </div>
    </div>
  );
}

export default function Overview({ onNavigate }) {
  const [data, setData] = useState(null);
  const [decisions, setDecisions] = useState([]);

  const fetch = async () => {
    try {
      const [ov, dec] = await Promise.all([axios.get('/api/overview'), axios.get('/api/decisions?limit=8')]);
      setData(ov.data);
      setDecisions(Array.isArray(dec.data) ? dec.data : []);
    } catch {}
  };

  useEffect(() => { fetch(); const iv = setInterval(fetch, 10000); return () => clearInterval(iv); }, []);

  const ps = data?.providers || {};
  const totalInst = (ps.aws?.instance_count || 0) + (ps.azure?.instance_count || 0);
  const totalRun  = (ps.aws?.running || 0) + (ps.azure?.running || 0);
  const connCount = [ps.aws?.connected, ps.azure?.connected, ps.onpremise?.connected].filter(Boolean).length;

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Overview</h1>
        <p className="text-sm text-gray-400 mt-1">All connected infrastructure at a glance</p>
      </div>

      {/* Provider cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <ProviderCard name="aws"       data={ps.aws}       label="Amazon Web Services" icon="AWS" iconBg="#FF9900" iconColor="#000" onNavigate={onNavigate} />
        <ProviderCard name="azure"     data={ps.azure}     label="Microsoft Azure"     icon="AZ"  iconBg="#0078D4" iconColor="#fff" onNavigate={onNavigate} />
        <ProviderCard name="onpremise" data={ps.onpremise} label="On-Premise Server"   icon="SRV" iconBg="#7c3aed" iconColor="#fff" onNavigate={onNavigate} />
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Providers Connected', value: `${connCount} / 3`,         color: '#60a5fa' },
          { label: 'Total Instances',     value: totalInst,                   color: '#f3f4f6' },
          { label: 'Running',             value: totalRun,                    color: '#34d399' },
          { label: 'Stopped',             value: totalInst - totalRun,        color: '#f87171' },
        ].map(s => (
          <div key={s.label} className="bg-gray-900 border border-gray-800 rounded-xl p-4">
            <p className="text-[11px] text-gray-500 mb-1.5">{s.label}</p>
            <p className="text-2xl font-bold" style={{ color: s.color }}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Recent decisions */}
      <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5">
        <h2 className="font-semibold text-white mb-4 flex items-center gap-2 text-sm">
          <Zap className="w-4 h-4 text-amber-400" /> Recent AI Decisions
        </h2>
        {decisions.length === 0
          ? <p className="text-sm text-gray-500 italic text-center py-8">No decisions yet. Connect a provider to start monitoring.</p>
          : <div>{[...decisions].reverse().map((d, i) => <DecisionRow key={i} d={d} />)}</div>
        }
      </div>
    </div>
  );
}
