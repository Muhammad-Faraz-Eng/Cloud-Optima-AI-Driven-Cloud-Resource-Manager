import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar
} from 'recharts';
import { Activity, Cpu, Server, History, Play, Square, ArrowUp, ArrowDown, Zap, Cloud, Home } from 'lucide-react';

const API_BASE_URL = (typeof window !== 'undefined' && window.location && window.location.hostname === 'localhost' && window.location.port && window.location.port !== '80')
  ? 'http://localhost:5000/api'
  : '/api';

function App() {
  const [metrics, setMetrics] = useState([]);
  const [decisions, setDecisions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentMode, setCurrentMode] = useState(null);
  const [showPrompt, setShowPrompt] = useState(false);
  const [promptMessage, setPromptMessage] = useState("");

  const fetchData = useCallback(async () => {
    try {
      const [metricsRes, decisionsRes] = await Promise.all([
        axios.get(`${API_BASE_URL}/metrics`),
        axios.get(`${API_BASE_URL}/decisions`)
      ]);
      
      const mRaw = metricsRes.data;
      const dRaw = decisionsRes.data;
      const mArray = Array.isArray(mRaw) ? mRaw : (Array.isArray(mRaw?.data) ? mRaw.data : []);
      const dArray = Array.isArray(dRaw) ? dRaw : (Array.isArray(dRaw?.data) ? dRaw.data : []);
      const newMetrics = [...mArray].reverse();
      setMetrics(newMetrics);
      setDecisions(dArray);
      
      if (newMetrics.length > 0) {
        const latestMode = newMetrics[newMetrics.length - 1].mode;
        if (currentMode && latestMode !== currentMode) {
          let msg = "";
          if (latestMode === "SIMULATED") msg = "Switched to Built-in Simulation Engine";
          else if (latestMode === "ON_PREMISE") msg = "On-Premise Monitoring Active";
          else msg = "Switched to Real Cloud Engine";
          
          setPromptMessage(msg);
          setShowPrompt(true);
          setTimeout(() => setShowPrompt(false), 5000);
        }
        setCurrentMode(latestMode);
      }
      
      setLoading(false);
      setError(null);
    } catch (error) {
      console.error("Error fetching data:", error);
      setError("Unable to connect to the Cloud-Optima API. Please ensure the backend is running.");
      setLoading(false);
    }
  }, [currentMode]);

  useEffect(() => {
    const t = setTimeout(() => { fetchData(); }, 0);
    const interval = setInterval(fetchData, 5000);
    return () => { clearTimeout(t); clearInterval(interval); };
  }, [fetchData]);

  const handleManualScale = async (action) => {
    try {
      await axios.post(`${API_BASE_URL}/manual-scale`, { action });
      fetchData();
    } catch (error) {
      console.error("Error scaling:", error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 text-white flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 p-3 sm:p-4 md:p-6 lg:p-8 flex justify-center relative overflow-x-hidden">
      {/* Engine Switch Prompt */}
      {showPrompt && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-50 animate-bounce">
          <div className="bg-blue-600 text-white px-6 py-3 rounded-2xl shadow-2xl shadow-blue-900/40 flex items-center gap-3 border border-blue-400">
            <Zap className="w-5 h-5 fill-current" />
            <span className="font-bold tracking-wide">{promptMessage}</span>
          </div>
        </div>
      )}

      <div className="w-full max-w-screen-2xl">
        {/* Header */}
        <header className="mb-8 flex flex-col md:flex-row md:justify-between md:items-center gap-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-blue-400 to-emerald-400 bg-clip-text text-transparent">
            Cloud-Optima Dashboard
          </h1>
          <p className="text-sm sm:text-base text-gray-400 mt-1">AIOps Autonomous Resource Management</p>
        </div>
        <div className="flex flex-wrap gap-4">
          {error && (
            <div className="bg-rose-900/30 border border-rose-800 text-rose-400 px-4 py-2 rounded-xl text-xs flex items-center gap-2 animate-pulse">
              <Activity className="w-4 h-4" /> {error}
            </div>
          )}
          <div className="flex-1 min-w-[160px] bg-gray-900 border border-gray-800 p-3 rounded-xl flex items-center gap-3 relative overflow-hidden group">
            <div className={`absolute inset-0 opacity-10 ${
              currentMode === 'SIMULATED' ? 'bg-amber-500' : 
              currentMode === 'ON_PREMISE' ? 'bg-blue-500' : 'bg-emerald-500'
            }`}></div>
            {currentMode === 'SIMULATED' ? (
              <Zap className="text-amber-400 w-5 h-5 shrink-0" />
            ) : currentMode === 'ON_PREMISE' ? (
              <Home className="text-blue-400 w-5 h-5 shrink-0" />
            ) : (
              <Cloud className="text-emerald-400 w-5 h-5 shrink-0" />
            )}
            <div>
              <p className="text-[10px] text-gray-500 uppercase font-semibold">Engine Mode</p>
              <p className={`text-sm font-bold ${
                currentMode === 'SIMULATED' ? 'text-amber-400' : 
                currentMode === 'ON_PREMISE' ? 'text-blue-400' : 'text-emerald-400'
              }`}>
                {currentMode === 'SIMULATED' ? 'Built-in (Demo)' : 
                 currentMode === 'ON_PREMISE' ? 'On-Premise' : 'Cloud (Real)'}
              </p>
            </div>
          </div>
        </div>
      </header>

      <div className="w-full overflow-x-auto pb-2">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
        {/* Main Stats & Chart */}
        <div className="lg:col-span-2 xl:col-span-3 space-y-6">
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-3 sm:p-6 2xl:p-8 min-w-[280px]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-2">
              <h2 className="text-lg sm:text-xl 2xl:text-2xl font-semibold flex items-center gap-2">
                <Cpu className="text-blue-400 w-5 h-5 2xl:w-7 2xl:h-7" />
                Real-Time Performance
              </h2>
              <span className="text-[10px] sm:text-xs 2xl:text-sm text-gray-500">Ref: Chapter 4.1 (Monitoring Layer)</span>
            </div>
            
            <div className="h-[220px] sm:h-[300px] 2xl:h-[450px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={metrics} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                  <XAxis dataKey="timestamp" hide />
                  <YAxis stroke="#9ca3af" />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#111827', border: '1px solid #374151' }}
                    itemStyle={{ color: '#60a5fa' }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="cpu_util" 
                    stroke="#3b82f6" 
                    strokeWidth={2} 
                    dot={false}
                    name="CPU Utilization (%)"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 overflow-x-auto sm:overflow-visible">
            <div className="bg-gray-900 border border-gray-800 rounded-2xl p-3 sm:p-6 2xl:p-8">
              <h3 className="text-lg 2xl:text-xl font-semibold mb-4 flex items-center gap-2">
                <Server className="text-emerald-400 w-5 h-5 2xl:w-6 2xl:h-6" />
                Infrastructure Control
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 2xl:grid-cols-2 gap-3">
                <button 
                  onClick={() => handleManualScale('UP')}
                  className="flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white py-3 2xl:py-4 px-4 rounded-xl transition-all text-sm sm:text-base 2xl:text-lg w-full"
                >
                  <ArrowUp className="w-5 h-5 2xl:w-6 2xl:h-6 shrink-0" /> <span className="truncate">Manual Scale Up</span>
                </button>
                <button 
                  onClick={() => handleManualScale('DOWN')}
                  className="flex items-center justify-center gap-2 bg-rose-600 hover:bg-rose-700 active:scale-95 text-white py-3 2xl:py-4 px-4 rounded-xl transition-all text-sm sm:text-base 2xl:text-lg w-full"
                >
                  <ArrowDown className="w-5 h-5 2xl:w-6 2xl:h-6 shrink-0" /> <span className="truncate">Manual Scale Down</span>
                </button>
              </div>
            </div>

            <div className="bg-gray-900 border border-gray-800 rounded-2xl p-3 sm:p-6 2xl:p-8 min-w-[280px]">
              <h3 className="text-lg 2xl:text-xl font-semibold mb-4 flex items-center gap-2">
                <History className="text-purple-400 w-5 h-5 2xl:w-6 2xl:h-6" />
                Latest Metrics
              </h3>
              <div className="space-y-3 max-h-[180px] 2xl:max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                {metrics.slice(-5).map((m, idx) => (
                  <div key={idx} className="flex justify-between items-center text-sm p-2 bg-gray-800/50 rounded-lg">
                    <span className="text-gray-400">{m.timestamp || ''}</span>
                    <span className="font-mono text-blue-400">{m.cpu_util}% CPU</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* AI Decisions Sidebar */}
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-4 sm:p-6 2xl:p-8 flex flex-col h-full min-w-[280px] md:min-w-0">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg sm:text-xl 2xl:text-2xl font-semibold flex items-center gap-2">
              <Play className="text-amber-400 w-5 h-5 2xl:w-7 2xl:h-7" />
              AI Scaling Decisions
            </h2>
          </div>
          <div className="space-y-4 overflow-y-auto h-[240px] sm:h-[300px] pr-2 md:pr-0 custom-scrollbar">
            {decisions.length === 0 ? (
              <div className="text-center py-10 text-gray-500 italic">
                No decisions recorded yet.
              </div>
            ) : (
              [...decisions].reverse().map((d, idx) => (
                <div key={idx} className="p-4 bg-gray-800/30 border border-gray-700/50 rounded-xl space-y-2 hover:bg-gray-800/50 transition-colors">
                  <div className="flex flex-wrap justify-between items-center gap-2">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                      (d.action === 'UP' || d.action === 'SCALE_UP') ? 'bg-emerald-900/40 text-emerald-400 border border-emerald-800/50' :
                      (d.action === 'DOWN' || d.action === 'SCALE_DOWN') ? 'bg-rose-900/40 text-rose-400 border border-rose-800/50' :
                      'bg-blue-900/40 text-blue-400 border border-blue-800/50'
                    }`}>
                      {d.action}
                    </span>
                    <span className="text-[10px] text-gray-500 font-mono">{d.timestamp || ''}</span>
                  </div>
                  <p className="text-xs sm:text-sm text-gray-400 leading-relaxed">{d.reason}</p>
                </div>
              ))
            )}
          </div>
        </div>
        </div>
      </div>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #374151;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #4b5563;
        }
      `}} />
    </div>
  );
}

export default App;
