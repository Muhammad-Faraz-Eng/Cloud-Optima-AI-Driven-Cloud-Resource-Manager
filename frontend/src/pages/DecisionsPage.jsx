import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { ArrowUp, ArrowDown, Minus, Filter, RefreshCw } from 'lucide-react';

const PROVIDERS = ['all', 'aws', 'azure', 'onpremise'];
const ACTIONS   = ['all', 'SCALE_UP', 'SCALE_DOWN', 'HOLD'];

const provStyle = {
  aws:       { bg: 'bg-amber-900/30 border-amber-800/50',  text: 'text-amber-400'  },
  azure:     { bg: 'bg-blue-900/30  border-blue-800/50',   text: 'text-blue-400'   },
  onpremise: { bg: 'bg-purple-900/30 border-purple-800/50', text: 'text-purple-400' },
};

const actionStyle = {
  SCALE_UP:   { icon: <ArrowUp className="w-3.5 h-3.5" />,   color: 'text-emerald-400', bg: 'bg-emerald-900/30 border-emerald-800/50' },
  SCALE_DOWN: { icon: <ArrowDown className="w-3.5 h-3.5" />, color: 'text-rose-400',    bg: 'bg-rose-900/30    border-rose-800/50'    },
  HOLD:       { icon: <Minus className="w-3.5 h-3.5" />,     color: 'text-gray-500',    bg: 'bg-gray-800/60    border-gray-700/50'    },
};

function Chip({ active, onClick, children }) {
  return (
    <button onClick={onClick}
      className={`px-3 py-1 rounded-lg text-xs font-medium border transition-all ${active ? 'bg-blue-600/20 border-blue-600/40 text-blue-400' : 'border-gray-700 text-gray-500 hover:text-gray-300 hover:border-gray-600'}`}>
      {children}
    </button>
  );
}

export default function DecisionsPage() {
  const [decisions, setDecisions] = useState([]);
  const [provider, setProvider]   = useState('all');
  const [action, setAction]       = useState('all');
  const [loading, setLoading]     = useState(false);
  const [lastFetch, setLastFetch] = useState(null);

  const fetch = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ limit: 200 });
      if (provider !== 'all') params.set('provider', provider);
      const r = await axios.get(`/api/decisions?${params}`);
      setDecisions(Array.isArray(r.data) ? r.data : []);
      setLastFetch(new Date());
    } catch {}
    finally { setLoading(false); }
  }, [provider]);

  useEffect(() => {
    fetch();
    const iv = setInterval(fetch, 15000);
    return () => clearInterval(iv);
  }, [fetch]);

  const filtered = action === 'all' ? decisions : decisions.filter(d => d.action === action);
  const reversed = [...filtered].reverse();

  const counts = { total: decisions.length, scale_up: decisions.filter(d => d.action === 'SCALE_UP').length, scale_down: decisions.filter(d => d.action === 'SCALE_DOWN').length, hold: decisions.filter(d => d.action === 'HOLD').length };

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-white">AI Decisions</h1>
          <p className="text-sm text-gray-400 mt-1">Full audit log of autonomous scaling decisions</p>
        </div>
        <button onClick={fetch} disabled={loading}
          className="flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-700 text-gray-400 text-xs hover:text-gray-200 hover:border-gray-500 transition-all disabled:opacity-50">
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total Decisions',  value: counts.total,      color: '#f3f4f6' },
          { label: 'Scale Up',         value: counts.scale_up,   color: '#34d399' },
          { label: 'Scale Down',       value: counts.scale_down, color: '#f87171' },
          { label: 'Hold',             value: counts.hold,       color: '#9ca3af' },
        ].map(s => (
          <div key={s.label} className="bg-gray-900 border border-gray-800 rounded-xl p-4">
            <p className="text-[11px] text-gray-500 mb-1.5">{s.label}</p>
            <p className="text-2xl font-bold" style={{ color: s.color }}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 mb-4">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <Filter className="w-3.5 h-3.5 text-gray-500" />
            <span className="text-xs text-gray-500 font-medium">Provider</span>
            <div className="flex gap-1">
              {PROVIDERS.map(p => (
                <Chip key={p} active={provider === p} onClick={() => setProvider(p)}>
                  {p === 'all' ? 'All' : p === 'onpremise' ? 'On-Prem' : p.toUpperCase()}
                </Chip>
              ))}
            </div>
          </div>
          <div className="w-px h-4 bg-gray-700 hidden lg:block" />
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-500 font-medium">Action</span>
            <div className="flex gap-1">
              {ACTIONS.map(a => (
                <Chip key={a} active={action === a} onClick={() => setAction(a)}>
                  {a === 'all' ? 'All' : a.replace('_', ' ')}
                </Chip>
              ))}
            </div>
          </div>
          {lastFetch && (
            <span className="ml-auto text-[11px] text-gray-600">
              Updated {lastFetch.toLocaleTimeString()}
            </span>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="bg-gray-900 border border-gray-800 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-800">
                {['Action', 'Reason', 'Provider', 'Instance', 'Timestamp'].map(h => (
                  <th key={h} className="text-left text-[11px] text-gray-500 font-semibold uppercase px-5 py-3">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {reversed.map((d, i) => {
                const as = actionStyle[d.action] || actionStyle['HOLD'];
                const ps = provStyle[d.provider] || { bg: 'bg-gray-800 border-gray-700', text: 'text-gray-400' };
                return (
                  <tr key={i} className="border-b border-gray-800/50 hover:bg-gray-800/30 transition-colors">
                    <td className="px-5 py-3">
                      <span className={`flex items-center gap-1.5 text-[11px] px-2 py-1 rounded border w-fit font-bold ${as.bg} ${as.color}`}>
                        {as.icon} {d.action}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-gray-300 text-xs max-w-xs">{d.reason}</td>
                    <td className="px-5 py-3">
                      <span className={`text-[10px] px-1.5 py-0.5 rounded border font-bold uppercase ${ps.bg} ${ps.text}`}>
                        {d.provider === 'onpremise' ? 'ON-PREM' : (d.provider || '?').toUpperCase()}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-gray-500 font-mono text-xs">{d.instance_id || '—'}</td>
                    <td className="px-5 py-3 text-gray-600 text-xs whitespace-nowrap">{d.timestamp}</td>
                  </tr>
                );
              })}
              {reversed.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-16 text-center text-gray-600 text-sm italic">
                    {decisions.length === 0 ? 'No decisions recorded yet. Connect a provider to start monitoring.' : 'No decisions match the current filters.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {reversed.length > 0 && (
          <div className="px-5 py-3 border-t border-gray-800 text-[11px] text-gray-600">
            Showing {reversed.length} of {decisions.length} decisions
          </div>
        )}
      </div>
    </div>
  );
}
